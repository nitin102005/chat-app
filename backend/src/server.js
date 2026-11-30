import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { connectDB } from "./lib/db.js";
import { app, server } from "./lib/socket.js";
import { ENV } from "./lib/env.js";
import { UPLOADS_ROOT } from "./lib/persistChatImage.js";


const PORT = process.env.PORT || 3000;


app.use(cors({
  origin: process.env.CLIENT_URI,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(UPLOADS_ROOT, { dotfiles: "deny", index: false }));

// routes
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

app.get("/", (req, res) => {
  res.send("API is running ");
});

// connect + listen
server.listen(PORT, () => {
  console.log("Server running on port: " + PORT);
  connectDB();
});
