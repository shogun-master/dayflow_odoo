const express = require("express");
const dotenv = require("dotenv");
const connectDB = require("./config/db").default;
const cors = require("cors");

dotenv.config();

connectDB()
  .then(() => {
    const app = express();
    const PORT = process.env.PORT || 5000;

    // Middleware
    app.use(express.json());
    app.use(cors());

    // Health check route
    app.get("/", (req, res) => {
      res.json({ message: "Dayflow API is running" });
    });

    // API routes
    app.use("/api/auth", require("./routes/authRoutes"));
    app.use("/api/users", require("./routes/userRoutes"));
    app.use("/api/attendance", require("./routes/attendanceRoutes"));
    app.use("/api/leave", require("./routes/leaveRoutes"));
    app.use("/api/payroll", require("./routes/payrollRoutes"));

    // Error middleware
    app.use((req, res) => {
      res.status(404).json({ message: "Route not found" });
    });

    app.use((err, req, res, next) => {
      const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
      res.status(statusCode).json({
        message: err.message || "Internal Server Error",
      });
    });

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error);
    process.exit(1);
  });