const Attendance = require("../models/Attendance");
const User = require("../models/User");

// Helper function to normalize date to server local midnight
function normalizeDate(dateObj) {
  if (!(dateObj instanceof Date)) return null;
  const normalized = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate()
  );
  return normalized;
}

// Helper function to get today's date normalized
function getToday() {
  return normalizeDate(new Date());
}

/**
 * POST /api/attendance/check-in
 * Authenticated employee only
 */
exports.checkIn = async (req, res) => {
  try {
    const employeeId = req.user.id || req.user._id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated: no user ID in request",
      });
    }

    const today = getToday();

    // Check whether an attendance record already exists for today
    const existingRecord = await Attendance.findOne({
      user: employeeId,
      date: today,
    }).lean();

    if (existingRecord && existingRecord.checkIn) {
      return res.status(409).json({
        success: false,
        message: "Already checked in today",
      });
    }

    // If record exists but checkIn is missing, or no record exists, create one
    let attendance;
    if (existingRecord) {
      // Update existing record with check-in
      attendance = await Attendance.findByIdAndUpdate(
        existingRecord._id,
        { checkIn: new Date() },
        { new: true, runValidators: true }
      );
    } else {
      // Create new record
      attendance = new Attendance({
        user: employeeId,
        date: today,
        checkIn: new Date(),
        status: "present",
      });
      await attendance.save();
    }

    return res.status(201).json({
      success: true,
      message: "Check-in successful",
      attendance: {
        id: attendance._id,
        user: attendance.user,
        date: attendance.date,
        checkIn: attendance.checkIn,
        checkOut: attendance.checkOut,
        status: attendance.status,
      },
    });
  } catch (error) {
    console.error("Check-in error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during check-in",
    });
  }
};

/**
 * PUT /api/attendance/check-out
 * Authenticated employee only
 */
exports.checkOut = async (req, res) => {
  try {
    const employeeId = req.user.id || req.user._id;
    if (!employeeId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated: no user ID in request",
      });
    }

    const today = getToday();

    // Find today's attendance record for the employee
    const attendanceRecord = await Attendance.findOne({
      user: employeeId,
      date: today,
    }).lean();

    if (!attendanceRecord) {
      return res.status(404).json({
        success: false,
        message: "No attendance record found for today",
      });
    }

    // If check-in does not exist, reject
    if (!attendanceRecord.checkIn) {
      return res.status(400).json({
        success: false,
        message: "Check-in not completed: record exists but no check-in time",
      });
    }

    // If check-out already exists, reject
    if (attendanceRecord.checkOut) {
      return res.status(400).json({
        success: false,
        message: "Check-out already recorded for today",
      });
    }

    // Update check-out time
    const updatedRecord = await Attendance.findByIdAndUpdate(
      attendanceRecord._id,
      { checkOut: new Date() },
      { new: true, runValidators: true }
    );

    // Status is "present" if checkIn exists (regardless of check-out per business rules)
    const status = "present";

    return res.status(200).json({
      success: true,
      message: "Check-out successful",
      attendance: {
        id: updatedRecord._id,
        user: updatedRecord.user,
        date: updatedRecord.date,
        checkIn: updatedRecord.checkIn,
        checkOut: updatedRecord.checkOut,
        status: status,
      },
    });
  } catch (error) {
    console.error("Check-out error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error during check-out",
    });
  }
};

/**
 * GET /api/attendance/my
 * Authenticated employee only - return only the employee's own attendance
 */
exports.myAttendance = async (req, res) => {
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

    // Optional date range filtering
    const { startDate, endDate } = req.query;
    if (startDate || endDate) {
      // Validate date formats
      const parseDate = (str) => {
        const valid = new Date(str);
        if (isNaN(valid)) return null;
        return valid;
      };

      const start = parseDate(startDate);
      const end = parseDate(endDate);

      if (startDate && !start) {
        return res.status(400).json({
          success: false,
          message: "Invalid startDate format. Use YYYY-MM-DD",
        });
      }
      if (endDate && !end) {
        return res.status(400).json({
          success: false,
          message: "Invalid endDate format. Use YYYY-MM-DD",
        });
      }
      if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
        return res.status(400).json({
          success: false,
          message: "startDate must be before endDate",
        });
      }

      // Apply date filters - normalize to compare at day level
      filter.date = {};
      if (startDate && endDate) {
        // Both provided: range inclusive
        filter.date.$gte = new Date(startDate + "T00:00:00.000Z");
        filter.date.$lte = new Date(endDate + "T23:59:59.999Z");
      } else if (startDate) {
        // Only start date: from this date forward
        filter.date.$gte = new Date(startDate + "T00:00:00.000Z");
      } else if (endDate) {
        // Only end date: up to this date
        filter.date.$lte = new Date(endDate + "T23:59:59.999Z");
      }
    }

    const attendanceRecords = await Attendance.find(filter)
      .sort({ date: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      attendance: attendanceRecords.map((record) => ({
        id: record._id,
        date: record.date,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        status: record.status,
      })),
    });
  } catch (error) {
    console.error("myAttendance error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error retrieving attendance",
    });
  }
};

/**
 * GET /api/attendance/all
 * Admin/HR only - return all attendance records with optional filters
 */
exports.allAttendance = async (req, res) => {
  try {
    // Admin role check - will integrate with Member 1's auth middleware
    // For now, proceed if user exists; role check is delegated to middleware
    const adminId = req.user.id || req.user._id;
    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Unauthenticated",
      });
    }

    // Build query filter
    const filter = {};

    // Optional date filters
    const { date, startDate, endDate, userId } = req.query;

    if (userId) {
      // Validate that userId is a valid ObjectId format (24 hex characters)
      const validObjectId = /^[0-9a-f]{24}$/i.test(userId);
      if (!validObjectId) {
        return res.status(400).json({
          success: false,
          message: "Invalid userId format",
        });
      }
      filter.user = userId;
    }

    if (date) {
      // Validate date format YYYY-MM-DD
      const validDate = new Date(date);
      if (isNaN(validDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid date format. Use YYYY-MM-DD",
        });
      }
      // Normalize to compare at day level - filter for specific date
      filter.date = {
        $gte: new Date(date + "T00:00:00.000Z"),
        $lte: new Date(date + "T23:59:59.999Z"),
      };
    }

    if (startDate) {
      const validStartDate = new Date(startDate);
      if (isNaN(validStartDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid startDate format. Use YYYY-MM-DD",
        });
      }
      if (!filter.date) {
        filter.date = {};
      }
      filter.date.$gte = new Date(startDate + "T00:00:00.000Z");
    }

    if (endDate) {
      const validEndDate = new Date(endDate);
      if (isNaN(validEndDate)) {
        return res.status(400).json({
          success: false,
          message: "Invalid endDate format. Use YYYY-MM-DD",
        });
      }
      if (!filter.date) {
        filter.date = {};
      }
      // When both startDate and endDate are provided, endDate should be inclusive end
      // But if only endDate is provided (without startDate), use it as upper bound
      filter.date.$lte = new Date(endDate + "T23:59:59.999Z");
    }

    // If both startDate and endDate are provided, ensure startDate <= endDate
    if (startDate && endDate) {
      if (new Date(startDate) > new Date(endDate)) {
        return res.status(400).json({
          success: false,
          message: "startDate must be before or equal to endDate",
        });
      }
    }

    // Populate employee name from User model
    const attendanceRecords = await Attendance.find(filter)
      .populate("user", "name")
      .sort({ date: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      attendance: attendanceRecords.map((record) => ({
        id: record._id,
        employee: record.user ? record.user.name : "Unknown",
        date: record.date,
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        status: record.status,
      })),
    });
  } catch (error) {
    console.error("allAttendance error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error retrieving all attendance",
    });
  }
};