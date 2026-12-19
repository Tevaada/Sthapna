
"use client";

import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  loginUser,
  registerUser,
  logoutUser,
} from "../services/authService";

const AuthContext = createContext(null);

const SESSION_KEY = "sthapna_session";
const SESSION_EVENT = "sthapna-session-change";

// Subscribe to session changes.

function subscribe(callback) {
  window.addEventListener(SESSION_EVENT, callback);
  window.addEventListener("storage", callback);

  return () => {
    window.removeEventListener(SESSION_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

// Read the browser session.

function getSnapshot() {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

// Safe snapshot for server rendering.

function getServerSnapshot() {
  return undefined;
}

// Validate the saved user.

function parseSession(session) {
  if (!session) return null;

  try {
    const user = JSON.parse(session);

    if (
      typeof user?.id !== "string" ||
      typeof user?.email !== "string" ||
      typeof user?.fullName !== "string" ||
      !["student", "teacher"].includes(user.role)
    ) {
      return null;
    }

    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatar: user.avatar ?? null,
    };
  } catch {
    return null;
  }
}

// Save the authenticated user.

function saveSession(user) {
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify(user)
  );

  window.dispatchEvent(new Event(SESSION_EVENT));
}

// Remove the authenticated session.

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);

  window.dispatchEvent(new Event(SESSION_EVENT));
}

export default function AuthProvider({ children }) {
  const session = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const user = useMemo(
    () => parseSession(session),
    [session]
  );

  const isInitializing = session === undefined;

  // Login.

  const login = useCallback(async (credentials) => {
    const response = await loginUser(credentials);

    saveSession(response.user);

    return response.user;
  }, []);

  // Register.

  const register = useCallback(async (userData) => {
    const response = await registerUser(userData);

    saveSession(response.user);

    return response.user;
  }, []);

  // Logout.

  const logout = useCallback(async () => {
    await logoutUser();

    clearSession();
  }, []);

  const value = useMemo(
    () => ({
      user,
      isInitializing,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
    }),
    [
      user,
      isInitializing,
      login,
      register,
      logout,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within an AuthProvider."
    );
  }

  return context;
}
