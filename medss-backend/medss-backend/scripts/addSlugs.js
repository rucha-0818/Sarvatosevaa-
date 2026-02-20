import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "../models/Product.js";

dotenv.config();

const connectDB = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
};

const slugify = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, "-")
    .trim();
};

const addSlugs = async () => {
  try {
    await connectDB();

    const products = await Product.find();

    let updated = 0;

    for (const product of products) {
      if (!product.slug) {
        const slug = slugify(product.name);

        await Product.updateOne(
          { _id: product._id },
          { $set: { slug } }
        );

        updated++;
      }
    }

    console.log(`Slugs added to ${updated} products`);
    process.exit();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

addSlugs();
