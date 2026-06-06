require('dotenv').config({ path: '../../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.DB);
    console.log('MongoDB connected for seeding.');

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      console.error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
      process.exit(1);
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      console.log(`Admin already exists: ${existing.email}`);
      await mongoose.disconnect();
      process.exit(0);
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const admin = new User({
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'admin',
      approvalStatus: 'active',
    });

    // Override pre-save hook behavior — admin should be active
    admin.isNew = true;
    await User.create({ email: admin.email, passwordHash, role: 'admin', approvalStatus: 'active' });

    console.log(`Admin created successfully: ${email}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedAdmin();
