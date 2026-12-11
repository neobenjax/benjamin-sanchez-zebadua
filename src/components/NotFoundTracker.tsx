"use client";

import { useEffect } from "react";

export default function NotFoundTracker() {
  useEffect(() => {
    if (typeof window !== "undefined" && window.umami) {
      window.umami.track("System Error", { type: "404", path: window.location.pathname });
    }
  }, []);

  return null;
}
