import api from "./api";

/**
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ user: object, token: string }>}
 * Mirrors server/controllers/authController.js#authUser's response shape.
 * Throws (via Axios) on a non-2xx response — callers (AuthContext) handle
 * the error, this layer never swallows it.
 */
export const login = async (credentials) => {
  const { data } = await api.post("/auth/login", credentials);
  return data;
};

/**
 * @param {{ employeeId: string, name: string, email: string, password: string }} userData
 * @returns {Promise<{ user: object, token: string }>}
 * Mirrors registerUser's response shape. Note: the backend always
 * hardcodes role: "Employee" on public registration regardless of what's
 * sent — this layer doesn't (and shouldn't) attempt to pass a `role`.
 */
export const register = async (userData) => {
  const { data } = await api.post("/auth/register", userData);
  return data;
};

/**
 * @returns {Promise<{ message: string }>}
 * Clears the server-side httpOnly cookie. The client-side session
 * (localStorage token/user) is cleared separately by AuthContext.logout(),
 * which calls this first.
 */
export const logout = async () => {
  const { data } = await api.post("/auth/logout");
  return data;
};
