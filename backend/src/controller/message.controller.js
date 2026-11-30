import { persistChatImage } from "../lib/persistChatImage.js";
import { getReceiverSocketId, io } from "../lib/socket.js";
import Message from "../models/message.js";
import User from "../models/user.model.js";

export const getAllContacts = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const filteredUsers = await User.find({ _id: { $ne: loggedInUserId } }).select("-password");

    res.status(200).json(filteredUsers);
  } catch (error) {
    console.log("Error in getAllContacts:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getMessagesByUserId = async (req, res) => {
  try {
    const myId = req.user._id;
    const { id: userToChatId } = req.params;

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    });

    res.status(200).json(messages);
  } catch (error) {
    console.log("FULL ERROR:", error);
    res.status(500).json({ message: error?.message || "Internal Server Error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const rawText = req.body?.text;
    const rawImage = req.body?.image;
    const text = typeof rawText === "string" ? rawText.trim() : "";
    const image = typeof rawImage === "string" ? rawImage.trim() : "";
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!text && !image) {
      return res.status(400).json({ message: "Text or image is required." });
    }
    if (senderId.equals(receiverId)) {
      return res.status(400).json({ message: "Cannot send messages to yourself." });
    }
    const receiverExists = await User.exists({ _id: receiverId });
    if (!receiverExists) {
      return res.status(404).json({ message: "Receiver not found." });
    }

    let imageUrl;

    if (image) {
      const isDataUriImage = /^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(image);
      if (!isDataUriImage) {
        return res.status(400).json({ message: "Invalid image format." });
      }

      const base64Payload = image.split(",")[1] || "";
      const approxBytes = Math.ceil((base64Payload.length * 3) / 4);
      const maxImageBytes = 8 * 1024 * 1024; // 8MB pre-upload limit
      if (approxBytes > maxImageBytes) {
        return res.status(413).json({ message: "Image is too large. Please upload one under 8MB." });
      }

      try {
        imageUrl = await persistChatImage(image, req);
      } catch (err) {
        const statusCode = err?.statusCode || 500;
        return res.status(statusCode).json({
          message: err?.message || "Image upload failed. Please try a smaller image.",
        });
      }
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text,
      image: imageUrl,
    });

    await newMessage.save();

    const receiverSocketId = getReceiverSocketId(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error);
    res.status(500).json({ message: error?.message || "Internal server error" });
  }
};

export const getChatPartners = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;

    // find all the messages where the logged-in user is either sender or receiver
    const messages = await Message.find({
      $or: [{ senderId: loggedInUserId }, { receiverId: loggedInUserId }],
    });

    const chatPartnerIds = [
      ...new Set(
        messages.map((msg) =>
          msg.senderId.toString() === loggedInUserId.toString()
            ? msg.receiverId.toString()
            : msg.senderId.toString()
        )
      ),
    ];

    const chatPartners = await User.find({ _id: { $in: chatPartnerIds } }).select("-password");

    res.status(200).json(chatPartners);
  } catch (error) {
    console.error("Error in getChatPartners: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
