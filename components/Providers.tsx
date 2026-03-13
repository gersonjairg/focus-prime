"use client";

import { SessionProvider } from "next-auth/react";
import SessionMonitor from "./SessionMonitor";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SessionMonitor />
      {children}
    </SessionProvider>
  );
}
