"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode; }) {
  // The big screen (/home) has its own snow, background and controls.
  const isBigScreen = usePathname() === "/home";

  useEffect(() => {
    if (isBigScreen) return;
    const createSnow = () => {
      const snow = document.createElement("div");
      snow.className = "snowflake";
      snow.textContent = "❄";

      snow.style.left = Math.random() * 100 + "vw";
      snow.style.fontSize = 8 + Math.random() * 14 + "px";
      snow.style.opacity = String(0.7 + Math.random() * 0.3);
      snow.style.animationDuration = 4 + Math.random() * 5 + "s";
      snow.style.setProperty("--moveX", -20 + Math.random() * 40 + "vw");

      document.body.appendChild(snow);
      setTimeout(() => snow.remove(), 30000);
    };

    const interval = setInterval(createSnow, 3000);
    return () => clearInterval(interval);
  }, [isBigScreen]);

  return (
    <html lang="vi">
      <body>
        {!isBigScreen && <LogoutButton />}
        {children}
      </body>
    </html>
  );
}
