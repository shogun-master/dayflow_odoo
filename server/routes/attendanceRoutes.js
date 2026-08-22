const express = require("express");
const router = express.Router();

router.post("/log", (req, res) => {
  res.json({ message: "Log attendance endpoint - will implement later" });
});

router.get("/records", (req, res) => {
  res.json({ message: "Get attendance records endpoint - will implement later" });
});

module.exports = router;