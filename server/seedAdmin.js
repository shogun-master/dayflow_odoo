const dotenv = require("dotenv");
const connectDB = require("./config/db");
const User = require("./models/User");

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = "admin@dayflow.com";
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      existing.role = "admin";
      existing.isActive = true;
      await existing.save();
      console.log(`Updated existing user (${adminEmail}) to role: admin`);
    } else {
      await User.create({
        name: "HR Admin",
        email: adminEmail,
        password: "AdminPassword123!",
        role: "admin",
        employeeId: "ADM-001",
        designation: "HR Officer",
        department: "Human Resources",
        isVerified: true,
        isActive: true,
      });
      console.log(`Created default admin account: ${adminEmail} / AdminPassword123!`);
    }

    process.exit(0);
  } catch (error) {
    console.error("Failed to seed admin:", error);
    process.exit(1);
  }
};

seedAdmin();
