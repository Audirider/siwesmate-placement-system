
require("dotenv").config();

const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const prisma = require("../lib/prisma");

async function generateAdminStaffNumber() {
  let staffNumber;

  while (true) {
    staffNumber = `SM-ADMIN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const existing = await prisma.user.findUnique({
      where: { staffNumber }
    });

    if (!existing) return staffNumber;
  }
}

async function createAdmin() {
  try {
    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;
    const fullName = process.env.ADMIN_NAME || "SIWESMate Administrator";
    const departmentId = process.env.ADMIN_DEPARTMENT_ID?.trim();

    if (!email || !password || !departmentId) {
      throw new Error(
        "ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_DEPARTMENT_ID must be set in .env"
      );
    }

    if (password.length < 8) {
      throw new Error("Admin password must contain at least 8 characters.");
    }

    const department = await prisma.department.findUnique({
      where: { id: departmentId }
    });

    if (!department) {
      throw new Error("Admin department was not found. Check ADMIN_DEPARTMENT_ID.");
    }

    const existing = await prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      if (existing.role !== "ADMIN") {
        throw new Error("That email belongs to a non-admin account.");
      }

      const staffNumber = existing.staffNumber || await generateAdminStaffNumber();

      await prisma.user.update({
        where: { email },
        data: {
          fullName,
          staffNumber,
          departmentId,
          accountStatus: "APPROVED"
        }
      });

      console.log("Existing Admin profile updated successfully.");
      console.log("Admin Staff ID:", staffNumber);
    } else {
      const staffNumber = await generateAdminStaffNumber();
      const hashedPassword = await bcrypt.hash(password, 12);

      await prisma.user.create({
        data: {
          fullName,
          email,
          password: hashedPassword,
          staffNumber,
          departmentId,
          role: "ADMIN",
          accountStatus: "APPROVED"
        }
      });

      console.log("Admin account created successfully.");
      console.log("Admin Staff ID:", staffNumber);
    }

    console.log("Admin email:", email);
    console.log("Admin department:", department.name);

  } finally {
    await prisma.$disconnect();
  }
}

createAdmin().catch(error => {
  console.error("Admin setup failed:", error);
  process.exitCode = 1;
});
