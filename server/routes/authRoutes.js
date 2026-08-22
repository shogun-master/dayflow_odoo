const express = require("express");
const router = express.Router();

router.post("/register", (req, res) => {
  res.json({ message: "Auth register endpoint - will implement later" });
});

router.post("/login", (req, res) => {
  res.json({ message: "Auth login endpoint - will implement later" });
});

module.exports = router;