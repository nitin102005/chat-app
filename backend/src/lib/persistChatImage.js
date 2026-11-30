import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import cloudinary from "./cloudinary.js";
import { ENV } from "./env.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.join(__dirname, "../../uploads");
const MESSAGE_UPLOAD_DIR = path.join(UPLOADS_ROOT, "messages");

const EXTENSION_BY_MIME = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

function parseDataUriImage(image) {
  const match = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (!match) return null;
  return { mime: match[1].toLowerCase(), base64: match[2] };
}

async function saveLocalImage(image, req) {
  const parsed = parseDataUriImage(image);
  if (!parsed) {
    const error = new Error("Invalid image format.");
    error.statusCode = 400;
    throw error;
  }

  const ext = EXTENSION_BY_MIME[parsed.mime];
  if (!ext) {
    const error = new Error("Unsupported image type.");
    error.statusCode = 400;
    throw error;
  }

  await fs.mkdir(MESSAGE_UPLOAD_DIR, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(MESSAGE_UPLOAD_DIR, filename), Buffer.from(parsed.base64, "base64"));

  const origin = `${req.protocol}://${req.get("host")}`;
  return `${origin}/uploads/messages/${filename}`;
}

export async function persistChatImage(image, req) {
  const hasCloudinary =
    ENV.CLOUDINARY_CLOUD_NAME && ENV.CLOUDINARY_API_KEY && ENV.CLOUDINARY_API_SECRET;

  if (hasCloudinary) {
    try {
      const uploadResponse = await cloudinary.uploader.upload(image, {
        folder: "chat-app",
        resource_type: "image",
      });
      if (uploadResponse?.secure_url) {
        return uploadResponse.secure_url;
      }
    } catch (err) {
      const cloudinaryMessage = err?.error?.message || err?.message || "Cloudinary upload failed";
      console.log("Cloudinary Error:", cloudinaryMessage);
    }
  }

  return saveLocalImage(image, req);
}
