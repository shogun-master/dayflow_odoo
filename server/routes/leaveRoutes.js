const router = require("express").Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const controller = require("../controllers/leaveController");
router.post("/", protect, controller.createLeave); router.get("/my", protect, controller.myLeave); router.get("/all", protect, authorize("admin"), controller.allLeave); router.put("/:id/approve", protect, authorize("admin"), controller.approveLeave); router.put("/:id/reject", protect, authorize("admin"), controller.rejectLeave);
module.exports = router;
