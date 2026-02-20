import jwt from "jsonwebtoken";
import "dotenv/config";

export const signToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: "150d",
  });
};
