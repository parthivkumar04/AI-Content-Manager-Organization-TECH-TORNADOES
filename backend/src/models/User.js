import mongoose from "mongoose";

// Define available roles and their hierarchy
export const ROLES = {
  ADMIN: "admin",
  POWER_USER: "power_user",
  VIEWER: "viewer",
};

// Define permissions for each role
export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: ["create", "read", "update", "delete", "manage_users", "manage_settings"],
  [ROLES.POWER_USER]: ["create", "read", "update"],
  [ROLES.VIEWER]: ["read"],
};

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { 
    type: String, 
    enum: Object.values(ROLES), 
    default: ROLES.VIEWER 
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Update timestamp on save
userSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

// Method to check if user has a specific permission
userSchema.methods.hasPermission = function (permission) {
  const permissions = ROLE_PERMISSIONS[this.role] || [];
  return permissions.includes(permission);
};

// Method to get all permissions for the user
userSchema.methods.getPermissions = function () {
  return ROLE_PERMISSIONS[this.role] || [];
};

export default mongoose.model("User", userSchema);
