const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getUserProfile,
  updateUserProfile,
  updateUserByAdmin,
  getEmployeesList,
  createEmployeeByAdmin,
} = require("../controllers/UserController");

const router = express.Router();

// GET /api/users/profile — any authenticated user, returns their own profile
router.get("/profile", protect, getUserProfile);

// PUT /api/users/profile — any authenticated user, self-service update
router.put("/profile", protect, updateUserProfile);

// GET /api/users/ — Admin-only, paginated list of all users
router.get("/", protect, authorize("admin"), getEmployeesList);

// POST /api/users/ — Admin-only, create new employee
router.post("/", protect, authorize("admin"), createEmployeeByAdmin);

// PUT /api/users/:id — Admin-only, full-record update of any user
router.put("/:id", protect, authorize("admin"), updateUserByAdmin);

module.exports = router;
