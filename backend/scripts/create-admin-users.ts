import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env vars
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/JWB-CORE';

// Simple User schema for this script
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password_hash: { type: String, required: true },
  emailVerified: { type: Boolean, default: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema, 'ADMIN');

async function createAdminUsers() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    const adminUsers = [
      {
        name: 'Admin User',
        email: 'admin@gmail.com',
        password: '12345678'
      },
      {
        name: 'Kojoben Admin',
        email: 'kojoben29@gmail.com',
        password: '12345678'
      }
    ];

    for (const userData of adminUsers) {
      const existingUser = await User.findOne({ email: userData.email });
      
      if (existingUser) {
        console.log(`User ${userData.email} already exists. Updating role to admin...`);
        existingUser.role = 'admin';
        await existingUser.save();
        console.log(`✅ Updated ${userData.email} to admin role`);
      } else {
        const password_hash = await bcrypt.hash(userData.password, 10);
        const user = new User({
          name: userData.name,
          email: userData.email,
          password_hash,
          emailVerified: true,
          role: 'admin'
        });
        await user.save();
        console.log(`✅ Created admin user: ${userData.email}`);
      }
    }

    console.log('\nAdmin users created/updated successfully!');
    console.log('You can now login with:');
    console.log('  - admin@gmail.com / 12345678');
    console.log('  - kojoben29@gmail.com / 12345678');

  } catch (error) {
    console.error('Error creating admin users:', error);
  } finally {
    await mongoose.disconnect();
  }
}

createAdminUsers();
