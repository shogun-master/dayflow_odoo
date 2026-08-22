const router = require("express").Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/attendanceController");
router.post("/check-in", protect, controller.checkIn);
router.put("/check-out", protect, controller.checkOut);
router.get("/my", protect, controller.myAttendance);
router.get("/all", protect, authorize("admin"), controller.allAttendance);
module.exports = router;
