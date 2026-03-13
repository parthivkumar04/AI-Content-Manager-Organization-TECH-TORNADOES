import User, { ROLES } from "../models/User.js";
import bcrypt from "bcrypt";

export async function ensureAdminExists() {
  const adminUser = await User.findOne({ username: "admin" });
  if (adminUser) {
    // Update existing admin to new role system if needed
    if (adminUser.role !== ROLES.ADMIN) {
      adminUser.role = ROLES.ADMIN;
      await adminUser.save();
      console.log("Admin user role updated to new RBAC system.");
    } else {
      console.log("Admin already exists.");
    }
    return;
  }

  const passwordHash = await bcrypt.hash("admin4", 10);
  const user = new User({ username: "admin", passwordHash, role: ROLES.ADMIN });
  await user.save();
  console.log("Admin user created: username=admin password=admin4");
  console.log("Permissions:", user.getPermissions());
}
