"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useState,
  useRef,
} from "react";
import { CheckCircle2, AlertCircle, Sparkles } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant, durationMs?: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, variant: ToastVariant = "info", durationMs = 2800) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }

      const id = Date.now();
      setToast({ id, message, variant });

      timerRef.current = setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, durationMs);
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="animate-toast-in fixed left-1/2 top-5 z-[100] w-max max-w-[90vw] -translate-x-1/2 rounded-full border border-white/15 bg-zinc-900/85 px-4 py-2.5 shadow-2xl shadow-black/70 backdrop-blur-2xl"
          style={{
            marginTop: "env(safe-area-inset-top, 0px)",
          }}
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-white">
            {toast.variant === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />
            )}
            {toast.variant === "error" && (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            {toast.variant === "info" && (
              <Sparkles className="h-4 w-4 shrink-0 text-zinc-200" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
