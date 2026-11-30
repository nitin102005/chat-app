import "dotenv/config";

const trimEnv = (value) => (typeof value === "string" ? value.trim() : value);

export const ENV = {
  PORT: trimEnv(process.env.PORT),
  MONGO_URI: trimEnv(process.env.MONGO_URI),
  JWT_SECRET: trimEnv(process.env.JWT_SECRET),
  NODE_ENV: trimEnv(process.env.NODE_ENV),
  CLIENT_URL: trimEnv(process.env.CLIENT_URL),
  RESEND_API_KEY: trimEnv(process.env.RESEND_API_KEY),
  EMAIL_FROM: trimEnv(process.env.EMAIL_FROM),
  EMAIL_FROM_NAME: trimEnv(process.env.EMAIL_FROM_NAME),
  CLOUDINARY_CLOUD_NAME: trimEnv(process.env.CLOUDINARY_CLOUD_NAME),
  CLOUDINARY_API_KEY: trimEnv(process.env.CLOUDINARY_API_KEY),
  CLOUDINARY_API_SECRET: trimEnv(process.env.CLOUDINARY_API_SECRET),
  ARCJET_KEY: trimEnv(process.env.ARCJET_KEY),
  ARCJET_ENV: trimEnv(process.env.ARCJET_ENV),
};
