const Leave = require("../models/Leave");
const User = require("../models/User");

/**
 * POST /api/leaves
 * Authenticated employee only
 */
exports.createLeave = async (req, res) => {
  try {
    const employeeId = req.user.id || req.user._id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated: no user ID in request",
      });
    }

    const { type, startDate, endDate, reason } = req.body;

    // Validate leave type
    const validTypes = ["paid", "sick", "unpaid"];
    if (!type || !validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave type. Must be one of: paid, sick, unpaid",
      });
    }

    // Validate start date
    if (!startDate) {
      return res.status(400).json({
        success: false,
        message: "Missing start date",
      });
    }

    // Validate end date
    if (!endDate) {
      return res.status(400).json({
        success: false,
        message: "Missing end date",
      });
    }

    // Validate date format and end >= start
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid start date format. Use YYYY-MM-DD",
      });
    }
    if (isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid end date format. Use YYYY-MM-DD",
      });
    }

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "End date must be after start date",
      });
    }

    // Validate reason is provided and not empty
    if (!reason || reason.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Reason is required",
      });
    }

    // Create leave request with status = pending
    const leave = new Leave({
      user: employeeId,
      type,
      startDate: start,
      endDate: end,
      reason: reason.trim(),
      status: "pending",
    });

    await leave.save();

    return res.status(201).json({
      success: true,
      message: "Leave request submitted",
      leave: {
        id: leave._id,
        user: leave.user,
        type: leave.type,
        startDate: leave.startDate,
        endDate: leave.endDate,
        reason: leave.reason,
        status: leave.status,
        createdAt: leave.createdAt,
      },
    });
  } catch (error) {
    console.error("Create leave error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during leave creation",
    });
  }
};

/**
 * GET /api/leaves/my
 * Authenticated employee only - return only the employee's own leave requests
 */
exports.myLeave = async (req, res) => {
  try {
    const employeeId = req.user.id || req.user._id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated: no user ID in request",
      });
    }

    // Build query filter
    const filter = { user: employeeId };

    // Optional status filter
    const { status } = req.query;
    if (status) {
      const validStatuses = ["pending", "approved", "rejected"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter. Must be one of: pending, approved, rejected",
        });
      }
      filter.status = status;
    }

    const leaves = await Leave.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      leaves: leaves.map((leave) => ({
        id: leave._id,
        type: leave.type,
        startDate: leave.startDate,
        endDate: leave.endDate,
        reason: leave.reason,
        status: leave.status,
        createdAt: leave.createdAt,
      })),
    });
  } catch (error) {
    console.error("myLeave error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error retrieving leave requests",
    });
  }
};

/**
 * GET /api/leaves/all
 * Admin/HR only - return all leave requests with optional filters
 */
exports.allLeave = async (req, res) => {
  try {
    // Admin role check - will integrate with Member 1's auth middleware
    const adminId = req.user.id || req.user._id;
    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated",
      });
    }

    // Build query filter
    const filter = {};

    // Optional status filter
    const { status } = req.query;
    if (status) {
      const validStatuses = ["pending", "approved", "rejected"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status filter. Must be one of: pending, approved, rejected",
        });
      }
      filter.status = status;
    }

    // Optional userId filter
    const { userId } = req.query;
    if (userId) {
      const validObjectId = /^[0-9a-f]{24}$/i.test(userId);
      if (!validObjectId) {
        return res.status(400).json({
          success: false,
          message: "Invalid userId format",
        });
      }
      filter.user = userId;
    }

    // Optional startDate/endDate filter
    const { startDate, endDate } = req.query;
    if (startDate || endDate) {
      if (startDate) {
        const validStartDate = new Date(startDate);
        if (isNaN(validStartDate)) {
          return res.status(400).json({
            success: false,
            message: "Invalid startDate format. Use YYYY-MM-DD",
          });
        }
        if (!filter.startDate) {
          filter.startDate = {};
        }
        filter.startDate.$gte = new Date(startDate + "T00:00:00.000Z");
      }
      if (endDate) {
        const validEndDate = new Date(endDate);
        if (isNaN(validEndDate)) {
          return res.status(400).json({
            success: false,
            message: "Invalid endDate format. Use YYYY-MM-DD",
          });
        }
        if (!filter.endDate) {
          filter.endDate = {};
        }
        filter.endDate.$lte = new Date(endDate + "T23:59:59.999Z");
      }
    }

    // If both startDate and endDate are provided, validate startDate <= endDate
    if (startDate && endDate) {
      if (new Date(startDate) > new Date(endDate)) {
        return res.status(400).json({
          success: false,
          message: "startDate must be before or equal to endDate",
        });
      }
    }

    // Populate employee name from User model
    const leaves = await Leave.find(filter)
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      leaves: leaves.map((l) => ({
        id: l._id,
        employee: l.user ? l.user.name : "Unknown",
        type: l.type,
        startDate: l.startDate,
        endDate: l.endDate,
        reason: l.reason,
        status: l.status,
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    console.error("allLeave error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error retrieving all leave requests",
    });
  }
};

/**
 * PUT /api/leaves/:id/approve
 * Admin/HR only
 */
exports.approveLeave = async (req, res) => {
  try {
    const leaveId = req.params.id;

    // Validate ObjectId format
    const validObjectId = /^[0-9a-f]{24}$/i.test(leaveId);
    if (!validObjectId) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID format",
      });
    }

    // Find leave request
    const leave = await Leave.findById(leaveId).lean();
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    // Business rule: cannot approve rejected leave
    if (leave.status === "rejected") {
      return res.status(400).json({
        success: false,
        message: "Cannot approve rejected leave",
      });
    }

    // Business rule: already approved
    if (leave.status === "approved") {
      return res.status(200).json({
        success: true,
        message: "Already approved",
        leave: {
          id: leave._id,
          status: leave.status,
        },
      });
    }

    // Update status to approved
    const updatedLeave = await Leave.findByIdAndUpdate(
      leaveId,
      {
        status: "approved",
        adminComment: req.body.comment || "",
        reviewedBy: req.user.id || req.user._id,
        reviewedAt: new Date(),
      },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Leave approved",
      leave: {
        id: updatedLeave._id,
        status: updatedLeave.status,
        adminComment: updatedLeave.adminComment,
        reviewedBy: updatedLeave.reviewedBy,
        reviewedAt: updatedLeave.reviewedAt,
      },
    });
  } catch (error) {
    console.error("Approve leave error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during leave approval",
    });
  }
};

/**
 * PUT /api/leaves/:id/reject
 * Admin/HR only
 */
exports.rejectLeave = async (req, res) => {
  try {
    const leaveId = req.params.id;

    // Validate ObjectId format
    const validObjectId = /^[0-9a-f]{24}$/i.test(leaveId);
    if (!validObjectId) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave ID format",
      });
    }

    // Find leave request
    const leave = await Leave.findById(leaveId).lean();
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: "Leave request not found",
      });
    }

    // Update status to rejected
    const updatedLeave = await Leave.findByIdAndUpdate(
      leaveId,
      {
        status: "rejected",
        adminComment: req.body.comment || "",
        reviewedBy: req.user.id || req.user._id,
        reviewedAt: new Date(),
      },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: "Leave rejected",
      leave: {
        id: updatedLeave._id,
        status: updatedLeave.status,
        adminComment: updatedLeave.adminComment,
        reviewedBy: updatedLeave.reviewedBy,
        reviewedAt: updatedLeave.reviewedAt,
      },
    });
  } catch (error) {
    console.error("Reject leave error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during leave rejection",
    });
  }
};