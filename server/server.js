
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from the .env file.");
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "SIWESMate API is running."
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy."
  });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api/coordinator", require("./routes/coordinator"));
app.use("/api/student", require("./routes/student"));
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`SIWESMate server running on port ${PORT}`);
});

const prisma = require("./lib/prisma");

app.get("/api/departments", async (req, res) => {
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
