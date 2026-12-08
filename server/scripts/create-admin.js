
require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const fullName = process.env.ADMIN_NAME || "SIWESMate Administrator";

    if (!email || !password) {
      throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env");
    }

    if (password.length < 8) {
      throw new Error("Admin password must contain at least 8 characters.");
    }

    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      console.log("An account with this email already exists.");
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        fullName,
        email,
        password: hashedPassword,
        role: "ADMIN",
        accountStatus: "APPROVED"
      }
    });

    console.log("Admin account created successfully.");
    console.log("Email:", email);

  } finally {
    await prisma.$disconnect();
  }
}

createAdmin().catch(error => {
  console.error("Admin creation failed:", error);
  process.exitCode = 1;
});
