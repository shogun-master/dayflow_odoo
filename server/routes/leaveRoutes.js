const express = require("express");
const router = express.Router();

router.post("/request", (req, res) => {
  res.json({ message: "Create leave request endpoint - will implement later" });
});

router.get("/requests", (req, res) => {
  res.json({ message: "Get leave requests endpoint - will implement later" });
});

module.exports = router;