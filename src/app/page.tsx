"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to chat page
    router.push("/chat");
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center" style={{ background: "#131314" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{
          fontFamily: "JetBrains Mono",
          fontSize: "24px",
          color: "var(--accent)",
          marginBottom: "16px",
          animation: "pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        }}>
          ◯◯◯
        </div>
        <p style={{
          fontFamily: "Inter",
          fontSize: "16px",
          color: "#e5e2e3",
        }}>
          Initializing AURA...
        </p>
      </div>
    </div>
  );
}
