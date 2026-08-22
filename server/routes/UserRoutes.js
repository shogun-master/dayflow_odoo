const express = require("express");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const {
  getUserProfile,
  updateUserProfile,
  updateUserByAdmin,
  getEmployeesList,
} = require("../controllers/UserController");

const router = express.Router();

// GET /api/users/profile — any authenticated user, returns their own profile
router.get("/profile", protect, getUserProfile);

// PUT /api/users/profile — any authenticated user, self-service update
// (allow-listed to phone/address/profilePicture inside the controller)
router.put("/profile", protect, updateUserProfile);

// GET /api/users/ — Admin-only, paginated list of all users
router.get("/", protect, authorizeRoles("Admin"), getEmployeesList);

// PUT /api/users/:id — Admin-only, full-record update of any user
router.put("/:id", protect, authorizeRoles("Admin"), updateUserByAdmin);

module.exports = router;
