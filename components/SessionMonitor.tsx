"use client";

import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";

export default function SessionMonitor() {
  const { data: session, status } = useSession();
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    if (!session?.expires) return;

    const checkExpiration = () => {
      const expiresAt = new Date(session.expires).getTime();
      const now = Date.now();
      const timeLeft = expiresAt - now;

      // Show warning 5 minutes before expiration
      if (timeLeft > 0 && timeLeft < 5 * 60 * 1000) {
        setShowWarning(true);
      } else {
        setShowWarning(false);
      }

      // If expired, reload page to trigger auth
      if (timeLeft <= 0) {
        console.warn("Sesión expirada, recargando...");
        window.location.reload();
      }
    };

    // Check every minute
    const interval = setInterval(checkExpiration, 60 * 1000);
    checkExpiration(); // Initial check

    return () => clearInterval(interval);
  }, [session?.expires]);

  if (!showWarning) return null;

  return (
    <div className="fixed top-4 right-4 z-50 bg-yellow-500/20 border border-yellow-500 text-yellow-500 px-4 py-3 rounded-xl backdrop-blur-sm max-w-sm">
      <div className="flex items-start gap-3">
        <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <div className="flex-1">
          <p className="font-medium text-sm">Sesión por expirar</p>
          <p className="text-xs opacity-90 mt-1">
            Tu sesión está por vencer. Guarda tus cambios.
          </p>
        </div>
      </div>
    </div>
  );
}
