// createAdmin.js
import 'dotenv/config';
import mongoose from 'mongoose';
import Admin from './models/Admin.js';
import { hashPassword } from './utils/hashPassword.js';
import { connectDB } from './config/db.js';

const run = async () => {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('✅ MongoDB connected!');

    // Admin details
    const email = 'ruchachavan08@gmail.com';
    const password = 'admin123';
    const name = 'Super Admin';

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      console.log('⚠️ Admin already exists with this email.');
      process.exit(0);
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Create new admin
    const newAdmin = await Admin.create({
      name,
      email,
      password: hashedPassword,
    });

    console.log('✅ Admin created successfully:', newAdmin.email);
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to create admin:', err.message);
    process.exit(1);
  }
};

run();
