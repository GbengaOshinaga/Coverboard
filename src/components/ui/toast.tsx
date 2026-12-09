"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { CheckCircle, XCircle, AlertTriangle, Info, X } from "lucide-react";

type ToastVariant = "success" | "error" | "warning" | "info";

type ToastLink = { href: string; label: string };

type Toast = {
  id: string;
  message: string;
  variant: ToastVariant;
  link?: ToastLink;
};

type ToastContextType = {
  toast: (message: string, variant?: ToastVariant, link?: ToastLink) => void;
};

const ToastContext = createContext<ToastContextType>({
  toast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

const icons: Record<ToastVariant, typeof CheckCircle> = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles: Record<ToastVariant, string> = {
  success: "border-available/25 bg-available-wash text-available",
  error: "border-short/25 bg-short-wash text-short",
  warning: "border-rest/25 bg-rest-wash text-rest",
  info: "border-brand/25 bg-brand-wash text-brand-pressed",
};

const iconStyles: Record<ToastVariant, string> = {
  success: "text-available",
  error: "text-short",
  warning: "text-rest",
  info: "text-brand-pressed",
};

let toastCounter = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, variant: ToastVariant = "success", link?: ToastLink) => {
    const id = `toast-${++toastCounter}`;
    setToasts((prev) => [...prev, { id, message, variant, link }]);

    // A toast with a link stays longer so there's time to follow it.
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, link ? 8000 : 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}

      {/* Toast container */}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none sm:bottom-6 sm:right-6">
        <MotionConfig reducedMotion="user">
          <AnimatePresence initial={false}>
            {toasts.map((t) => {
              const Icon = icons[t.variant];
              return (
                // After React Bits' Swipe Toast (https://reactbits.dev): drag
                // sideways to dismiss. Its own component needs Tailwind v4, so
                // this keeps our toast and adds the gesture with motion.
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
                  transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.6}
                  dragSnapToOrigin
                  onDragEnd={(_, info) => {
                    if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 500) {
                      removeToast(t.id);
                    }
                  }}
                  className={cn(
                    "pointer-events-auto flex cursor-grab touch-pan-y items-start gap-2.5 rounded-lg border px-4 py-3 shadow-raised active:cursor-grabbing",
                    styles[t.variant]
                  )}
                  role="alert"
                >
                  <Icon className={cn("h-4 w-4 mt-0.5 shrink-0", iconStyles[t.variant])} />
                  <p className="flex-1 text-sm font-medium">
                    {t.message}
                    {t.link && (
                      <>
                        {" "}
                        <Link href={t.link.href} onClick={() => removeToast(t.id)} className="underline underline-offset-2">
                          {t.link.label}
                        </Link>
                      </>
                    )}
                  </p>
                  <button
                    onClick={() => removeToast(t.id)}
                    className="shrink-0 rounded p-0.5 opacity-60 hover:opacity-100 transition-opacity"
                    aria-label="Dismiss"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </MotionConfig>
      </div>
    </ToastContext.Provider>
  );
}
