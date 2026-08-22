import { createContext, useContext, useState, useEffect, useCallback } from "react";
import * as authService from "../services/authService";
import * as userService from "../services/userService";
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "../constants/storageKeys";

const AuthContext = createContext(undefined);

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    // Corrupt/unparseable localStorage value — treat as "no session"
    // rather than throwing during render.
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  // Starts true: we don't know yet whether a stored token is still valid
  // until the initial verification call below resolves. Route guards in
  // AppRoutes.jsx watch this so they don't redirect to /login for a split
  // second on every page refresh.
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const persistSession = useCallback((nextUser, nextToken) => {
    setUser(nextUser);
    setToken(nextToken);

    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  }, []);

  const clearSession = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  // On mount (i.e. every full page refresh), re-verify whatever session
  // was in localStorage against the backend rather than trusting the
  // cached copy blindly — the token may have expired, or the account may
  // have been deactivated, since the last visit.
  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!storedToken) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    (async () => {
      try {
        const freshUser = await userService.getCurrentUser();
        if (isMounted) {
          persistSession(freshUser, storedToken);
        }
      } catch {
        // Invalid/expired token or deactivated account — drop the stale
        // session so route guards send the user back to /login.
        if (isMounted) {
          clearSession();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
    // Intentionally run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If any API call anywhere in the app gets a 401 mid-session (token
  // expired while the tab was open), api.js's response interceptor
  // clears localStorage and fires this event. Sync in-memory state to
  // match so the route guards immediately redirect to /login.
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener("dayflow:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("dayflow:unauthorized", handleUnauthorized);
  }, []);

  const login = useCallback(
    async (credentials) => {
      setError(null);
      try {
        const { user: loggedInUser, token: issuedToken } = await authService.login(credentials);
        persistSession(loggedInUser, issuedToken);
        return loggedInUser;
      } catch (err) {
        setError(err?.response?.data?.message || "Login failed. Please try again.");
        throw err;
      }
    },
    [persistSession]
  );

  const register = useCallback(
    async (userData) => {
      setError(null);
      try {
        const { user: newUser, token: issuedToken } = await authService.register(userData);
        // Backend issues a token on registration, so we log the user in
        // immediately rather than bouncing them to a separate login step.
        persistSession(newUser, issuedToken);
        return newUser;
      } catch (err) {
        setError(err?.response?.data?.message || "Registration failed. Please try again.");
        throw err;
      }
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Even if the network call fails (e.g. offline, already expired),
      // still clear the local session below so the UI doesn't stay
      // "logged in" against a session the server no longer honors.
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const updateProfile = useCallback(async (updates) => {
    setError(null);
    try {
      const updatedUser = await userService.updateProfile(updates);
      setUser(updatedUser);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
      return updatedUser;
    } catch (err) {
      setError(err?.response?.data?.message || "Profile update failed. Please try again.");
      throw err;
    }
  }, []);

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    loading,
    error,
    login,
    register,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an <AuthProvider>");
  }
  return context;
};
