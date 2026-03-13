"use client";

import { useState, useCallback } from "react";
import Toast, { ToastType } from "@/components/Toast";

interface ToastConfig {
  message: string;
  type: ToastType;
  duration?: number;
}

export function useToast() {
  const [toast, setToast] = useState<ToastConfig | null>(null);

  const showToast = useCallback((config: ToastConfig) => {
    setToast(config);
  }, []);

  const hideToast = useCallback(() => {
    setToast(null);
  }, []);

  const ToastComponent = toast ? (
    <Toast
      message={toast.message}
      type={toast.type}
      duration={toast.duration}
      onClose={hideToast}
    />
  ) : null;

  return {
    showToast,
    hideToast,
    ToastComponent,
    success: (message: string, duration?: number) =>
      showToast({ message, type: "success", duration }),
    error: (message: string, duration?: number) =>
      showToast({ message, type: "error", duration }),
    warning: (message: string, duration?: number) =>
      showToast({ message, type: "warning", duration }),
    info: (message: string, duration?: number) =>
      showToast({ message, type: "info", duration }),
  };
}
