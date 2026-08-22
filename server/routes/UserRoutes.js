const express = require("express");
const router = express.Router();

router.get("/profile", (req, res) => {
  res.json({ message: "User profile endpoint - will implement later" });
});

router.put("/profile", (req, res) => {
  res.json({ message: "User update profile endpoint - will implement later" });
});

module.exports = router;