
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const prisma = require("../lib/prisma");
const {
  authenticateToken,
  authorizeRoles
} = require("../middleware/auth");

const router = express.Router();

router.use(authenticateToken, authorizeRoles("STUDENT"));

const uploadDir = path.join(__dirname, "../uploads/acceptance-letters");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Only PDF, JPG and PNG files are allowed."));
    }

    cb(null, true);
  }
});

// VIEW RECOMMENDED ORGANIZATIONS FOR STUDENT'S DEPARTMENT
router.get("/organizations", async (req, res) => {
  try {
    const student = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    if (!student || !student.departmentId) {
      return res.status(400).json({
        success: false,
        message: "Your account has no assigned department."
      });
    }

    const organizations = await prisma.recommendedOrganization.findMany({
      where: { departmentId: student.departmentId },
      orderBy: { name: "asc" }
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

// SUBMIT PLACEMENT APPLICATION WITH ACCEPTANCE LETTER
router.post(
  "/applications",
  upload.single("acceptanceLetter"),
  async (req, res) => {
    try {
      const {
        organizationType,
        organizationId,
        organizationName,
        specialty,
        address,
        contactPhone,
        contactEmail
      } = req.body;

      const student = await prisma.user.findUnique({
        where: { id: req.user.userId }
      });

      if (!student || !student.departmentId) {
        return res.status(400).json({
          success: false,
          message: "Your account has no assigned department."
        });
      }

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Acceptance letter is required."
        });
      }

      if (!["RECOMMENDED", "SELF_FOUND"].includes(organizationType)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({
          success: false,
          message: "Invalid organization type."
        });
      }

      let applicationData = {
        studentId: student.id,
        organizationType,
        acceptanceLetter: `/uploads/acceptance-letters/${req.file.filename}`
      };

      if (organizationType === "RECOMMENDED") {
        if (!organizationId) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({
            success: false,
            message: "Please select a recommended organization."
          });
        }

        const organization = await prisma.recommendedOrganization.findFirst({
          where: {
            id: organizationId,
            departmentId: student.departmentId
          }
        });

        if (!organization) {
          fs.unlinkSync(req.file.path);
          return res.status(404).json({
            success: false,
            message: "Organization not found in your department."
          });
        }

        applicationData = {
          ...applicationData,
          organizationId: organization.id,
          organizationName: organization.name,
          specialty: organization.specialty,
          address: organization.address,
          contactPhone: organization.phone,
          contactEmail: organization.email
        };
      } else {
        if (!organizationName || !specialty || !address || !contactPhone) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({
            success: false,
            message: "Organization name, specialty, address and phone are required."
          });
        }

        applicationData = {
          ...applicationData,
          organizationName: organizationName.trim(),
          specialty: specialty.trim(),
          address: address.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail?.trim() || null
        };
      }

      const pendingApplication = await prisma.placementApplication.findFirst({
        where: {
          studentId: student.id,
          status: "PENDING"
        }
      });

      if (pendingApplication) {
        fs.unlinkSync(req.file.path);
        return res.status(409).json({
          success: false,
          message: "You already have an application awaiting review."
        });
      }

      const application = await prisma.placementApplication.create({
        data: applicationData
      });

      res.status(201).json({
        success: true,
        message: "Application submitted successfully.",
        application
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      console.error(error);
      res.status(500).json({
        success: false,
        message: "Could not submit application."
      });
    }
  }
);

// VIEW STUDENT'S OWN APPLICATIONS
router.get("/applications", async (req, res) => {
  try {
    const applications = await prisma.placementApplication.findMany({
      where: { studentId: req.user.userId },
      include: { organization: true },
      orderBy: { createdAt: "desc" }
    });

    res.json({ success: true, applications });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Could not load your applications."
    });
  }
});


// VIEW ACCEPTANCE LETTER — STUDENT'S OWN APPLICATION ONLY
router.get("/applications/:id/acceptance-letter", async (req, res) => {
  try {
    const application = await prisma.placementApplication.findFirst({
      where: {
        id: req.params.id,
        studentId: req.user.userId
      }
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application or acceptance letter not found."
      });
    }

    const filename = path.basename(application.acceptanceLetter);
    const filePath = path.join(uploadDir, filename);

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
