
const express = require("express");
const prisma = require("../lib/prisma");
const {
  authenticateToken,
  authorizeRoles
} = require("../middleware/auth");

const router = express.Router();

// Protect every route in this file
router.use(authenticateToken, authorizeRoles("ADMIN"));

// CREATE DEPARTMENT
router.post("/departments", async (req, res) => {
  try {
    const { name, code } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Department name is required."
      });
    }

    const department = await prisma.department.create({
      data: {
        name: name.trim(),
        code: code?.trim() || null
      }
    });

    res.status(201).json({
      success: true,
      message: "Department created successfully.",
      department
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "Department name or code already exists."
      });
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not create department."
    });
  }
});

// VIEW ALL DEPARTMENTS
router.get("/departments", async (req, res) => {
  try {
    const departments = await prisma.department.findMany({
      orderBy: { name: "asc" }
    });

    res.json({ success: true, departments });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load departments."
    });
  }
});

// VIEW PENDING COORDINATORS
router.get("/coordinators/pending", async (req, res) => {
  try {
    const coordinators = await prisma.user.findMany({
      where: {
        role: "COORDINATOR",
        accountStatus: "PENDING"
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        createdAt: true,
        department: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: "asc" }
    });

    res.json({ success: true, coordinators });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load pending coordinators."
    });
  }
});

// APPROVE OR REJECT COORDINATOR
router.patch("/coordinators/:id/status", async (req, res) => {
  try {
    const { status } = req.body;

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be APPROVED or REJECTED."
      });
    }

    const coordinator = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: "COORDINATOR"
      }
    });

    if (!coordinator) {
      return res.status(404).json({
        success: false,
        message: "Coordinator not found."
      });
    }

    const updatedCoordinator = await prisma.user.update({
      where: { id: coordinator.id },
      data: { accountStatus: status },
      select: {
        id: true,
        fullName: true,
        email: true,
        accountStatus: true
      }
    });

    res.json({
      success: true,
      message: `Coordinator ${status.toLowerCase()} successfully.`,
      coordinator: updatedCoordinator
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not update coordinator status."
    });
  }
});

module.exports = router;

