import apiClient from "./apiClient";

const getViteEnv = () => {
  try {
    // eslint-disable-next-line no-eval
    return eval('import.meta.env');
  } catch {
    return null;
  }
};

const API_URL = 
  (typeof globalThis !== "undefined" && globalThis.__TEST_API_URL__) ||
  (getViteEnv()?.VITE_API_URL) ||
  (typeof process !== "undefined" && process.env.VITE_API_URL) ||
  "http://localhost:5050";

/**
 * Get all users (Admin only)
 */
export async function getAllUsers() {
  const token = localStorage.getItem("authToken");
  const res = await fetch(`${API_URL}/api/users`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to fetch users");
  }

  return res.json();
}

/**
 * Get current user profile
 */
export async function getCurrentUser() {
  const token = localStorage.getItem("authToken");
  const res = await fetch(`${API_URL}/api/users/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to fetch user profile");
  }

  return res.json();
}

/**
 * Update user role (Admin only)
 */
export async function updateUserRole(userId, role) {
  const token = localStorage.getItem("authToken");
  const res = await fetch(`${API_URL}/api/users/${userId}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ role }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to update user role");
  }

  return res.json();
}

/**
 * Delete user (Admin only)
 */
export async function deleteUser(userId) {
  const token = localStorage.getItem("authToken");
  const res = await fetch(`${API_URL}/api/users/${userId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to delete user");
  }

  return res.json();
}

/**
 * Update user password
 */
export async function updatePassword(userId, currentPassword, newPassword) {
  const token = localStorage.getItem("authToken");
  const res = await fetch(`${API_URL}/api/users/${userId}/password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.message || "Failed to update password");
  }

  return res.json();
}
