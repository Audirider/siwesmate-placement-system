
const path = require("path");
const fs = require("fs");
const express = require("express");
const prisma = require("../lib/prisma");
const {
  authenticateToken,
  authorizeRoles
} = require("../middleware/auth");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("COORDINATOR"));

async function checkCoordinator(req, res) {
  const coordinator = await prisma.user.findUnique({
    where: { id: req.user.userId }
  });

  if (!coordinator || coordinator.accountStatus !== "APPROVED") {
    res.status(403).json({
      success: false,
      message: "Coordinator account is not approved."
    });
    return null;
  }

  return coordinator;
}

// VIEW DEPARTMENT ORGANIZATIONS
router.get("/organizations", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const organizations = await prisma.recommendedOrganization.findMany({
      where: { departmentId: coordinator.departmentId },
      orderBy: { createdAt: "desc" }
    });

    res.json({ success: true, organizations });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not load organizations."
    });
  }
});

// ADD RECOMMENDED ORGANIZATION
router.post("/organizations", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const { name, specialty, address, phone, email } = req.body;

    if (!name || !specialty || !address || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name, specialty, address and phone are required."
      });
    }

    const organization = await prisma.recommendedOrganization.create({
      data: {
        name: name.trim(),
        specialty: specialty.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email?.trim() || null,
        departmentId: coordinator.departmentId
      }
    });

    res.status(201).json({
      success: true,
      message: "Organization added successfully.",
      organization
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not add organization."
    });
  }
});

// DELETE ORGANIZATION
router.delete("/organizations/:id", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const organization = await prisma.recommendedOrganization.findFirst({
      where: {
        id: req.params.id,
        departmentId: coordinator.departmentId
      }
    });

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: "Organization not found in your department."
      });
    }

    await prisma.recommendedOrganization.delete({
      where: { id: organization.id }
    });

    res.json({
      success: true,
      message: "Organization deleted."
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not delete organization."
    });
  }
});

// VIEW DEPARTMENT APPLICATIONS
router.get("/applications", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const applications = await prisma.placementApplication.findMany({
      where: {
        student: {
          departmentId: coordinator.departmentId
        }
      },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            matricNumber: true,
            department: {
              select: {
                name: true
              }
            }
          }
        },
        organization: true
      },
      orderBy: { createdAt: "desc" }
    });

    res.json({
      success: true,
      applications
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not load applications."
    });
  }
});

// APPROVE OR REJECT APPLICATION
router.patch("/applications/:id/review", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const { status, reviewReason } = req.body;

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Choose APPROVED or REJECTED."
      });
    }

    if (status === "REJECTED" && !reviewReason?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a rejection reason."
      });
    }

    const application = await prisma.placementApplication.findFirst({
      where: {
        id: req.params.id,
        student: {
          departmentId: coordinator.departmentId
        }
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found in your department."
      });
    }

    if (application.status !== "PENDING") {
      return res.status(409).json({
        success: false,
        message: "This application has already been reviewed."
      });
    }

    const updated = await prisma.placementApplication.update({
      where: { id: application.id },
      data: {
        status,
        reviewReason: status === "REJECTED"
          ? reviewReason.trim()
          : null,
        reviewedAt: new Date()
      }
    });

    res.json({
      success: true,
      message: `Application ${status.toLowerCase()}.`,
      application: updated
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not review application."
    });
  }
});

// VIEW ACCEPTANCE LETTER — COORDINATOR'S DEPARTMENT ONLY
router.get("/applications/:id/acceptance-letter", async (req, res) => {
  try {
    const coordinator = await checkCoordinator(req, res);
    if (!coordinator) return;

    const application = await prisma.placementApplication.findFirst({
      where: {
        id: req.params.id,
        student: {
          departmentId: coordinator.departmentId
        }
      }
    });

    if (!application || !application.acceptanceLetter) {
      return res.status(404).json({
        success: false,
        message: "Application or acceptance letter not found."
      });
    }

    const filename = path.basename(application.acceptanceLetter);

    const filePath = path.join(
      __dirname,
      "../uploads/acceptance-letters",
      filename
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Acceptance letter file not found."
      });
    }

    return res.sendFile(filePath);
  } catch (error) {
    console.error("Acceptance letter error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not open acceptance letter."
    });
  }
});

module.exports = router;
