import api from "./api";

/**
 * @returns {Promise<object>} The caller's own profile.
 * Mirrors server/controllers/UserController.js#getUserProfile — no id is
 * ever passed; the backend derives the target user from the JWT.
 */
export const getCurrentUser = async () => {
  const { data } = await api.get("/users/profile");
  return data.user;
};

/**
 * Self-service profile update. Only send `phone`, `address`, and/or
 * `profilePicture` — the backend allow-lists to exactly those fields for
 * a Standard Employee and silently drops anything else (see
 * UserController.js#updateUserProfile), so there's no point sending more.
 * @param {{ phone?: string, address?: string, profilePicture?: string }} updates
 * @returns {Promise<object>} The updated profile.
 */
export const updateProfile = async (updates) => {
  const { data } = await api.put("/users/profile", updates);
  return data.user;
};

/**
 * Admin-only. Paginated/filterable list of all users.
 * @param {{ page?: number, limit?: number, role?: string, isActive?: boolean, search?: string }} [params]
 * @returns {Promise<{ users: object[], page: number, limit: number, totalCount: number, totalPages: number }>}
 */
export const getUsers = async (params = {}) => {
  const { data } = await api.get("/users", { params });
  return data;
};

/**
 * Admin-only. Full-record update of any user by id.
 * @param {string} id
 * @param {object} updates
 * @returns {Promise<object>} The updated user.
 */
export const updateUserByAdmin = async (id, updates) => {
  const { data } = await api.put(`/users/${id}`, updates);
  return data.user;
};
