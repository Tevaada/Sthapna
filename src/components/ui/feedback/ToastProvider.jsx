
"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from "react";

import Toast from "./Toast";

const ToastContext = createContext(null);

const MAX_TOASTS = 3;

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((currentToasts) =>
      currentToasts.filter((toast) => toast.id !== id)
    );
  }, []);

  const showToast = useCallback((options) => {
    const id = crypto.randomUUID();

    const newToast = {
      id,
      type: options.type ?? "info",
      title: options.title,
      description: options.description ?? "",
      duration: options.duration ?? 5000,
    };

    setToasts((currentToasts) =>
      [...currentToasts, newToast].slice(-MAX_TOASTS)
    );

    return id;
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const contextValue = useMemo(
    () => ({
      showToast,
      dismissToast,
      clearToasts,
    }),
    [showToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      <div
        className="
          pointer-events-none fixed inset-x-4 bottom-4
          z-[100] flex flex-col gap-3
          sm:inset-x-auto sm:bottom-6 sm:right-6
          sm:w-96
        "
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            {...toast}
            onDismiss={dismissToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error(
      "useToast must be used within a ToastProvider."
    );
  }

  return context;
}
