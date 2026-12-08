
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

const router = express.Router();

// STUDENT AND COORDINATOR REGISTRATION
router.post("/register", async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      phone,
      matricNumber,
      departmentId,
      role
    } = req.body;

    if (!fullName || !email || !password || !departmentId || !role) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields."
      });
    }

    if (!["STUDENT", "COORDINATOR"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration role."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters."
      });
    }

    if (role === "STUDENT" && !matricNumber) {
      return res.status(400).json({
        success: false,
        message: "Matriculation number is required for students."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail }
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists."
      });
    }

    const department = await prisma.department.findUnique({
      where: { id: departmentId }
    });

    if (!department) {
      return res.status(404).json({
        success: false,
        message: "Selected department was not found."
      });
    }

    if (role === "STUDENT") {
      const existingMatric = await prisma.user.findUnique({
        where: { matricNumber }
      });

      if (existingMatric) {
        return res.status(409).json({
          success: false,
          message: "This matriculation number is already registered."
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone || null,
        matricNumber: role === "STUDENT" ? matricNumber.trim() : null,
        role,
        departmentId,
        accountStatus: role === "STUDENT" ? "APPROVED" : "PENDING"
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        accountStatus: true,
        departmentId: true
      }
    });

    return res.status(201).json({
      success: true,
      message: role === "STUDENT"
        ? "Student account created successfully."
        : "Coordinator registration submitted. Await Admin approval.",
      user
    });

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed. Please try again."
    });
  }
});


// LOGIN
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase()
      },
      include: {
        department: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    if (user.accountStatus === "PENDING") {
      return res.status(403).json({
        success: false,
        status: "PENDING",
        message: "Your coordinator account is awaiting Admin approval."
      });
    }

    if (user.accountStatus === "REJECTED") {
      return res.status(403).json({
        success: false,
        status: "REJECTED",
        message: "Your account registration was rejected. Contact the Admin."
      });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
        department: user.department
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed. Please try again."
    });
  }
});

module.exports = router;
