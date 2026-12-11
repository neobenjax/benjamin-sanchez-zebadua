"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { CV_DOWNLOAD_NAME, CV_ROUTE } from "@/lib/cv";

let botIdInitPromise: Promise<void> | null = null;
let unpatchedFetch: typeof fetch | null = null;

function ensureBotIdInit(): Promise<void> {
  if (!botIdInitPromise) {
    if (typeof window !== "undefined" && !unpatchedFetch) {
      unpatchedFetch = window.fetch.bind(window);
    }
    botIdInitPromise = import("botid/client/core")
      .then((m) =>
        m.initBotId({
          protect: [{ path: CV_ROUTE, method: "POST" }],
        }),
      )
      .catch(() => undefined);
  }
  return botIdInitPromise;
}

export interface CvDownloadButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  children: ReactNode;
}

export default function CvDownloadButton({
  className,
  children,
  disabled,
  onClick,
  ...rest
}: CvDownloadButtonProps) {
  const [status, setStatus] = useState<"idle" | "busy" | "error">("idle");

  useEffect(() => {
    void ensureBotIdInit();
  }, []);

  async function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (event.defaultPrevented || status === "busy") {
      return;
    }

    setStatus("busy");
    try {
      await ensureBotIdInit();
      let response: Response;
      try {
        response = await fetch(CV_ROUTE, { method: "POST" });
      } catch {
        if (!unpatchedFetch) {
          throw new Error("CV fetch failed");
        }
        response = await unpatchedFetch(CV_ROUTE, { method: "POST" });
      }
      if (!response.ok) {
        setStatus("error");
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = CV_DOWNLOAD_NAME;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled || status === "busy"}
        aria-busy={status === "busy" ? true : undefined}
        onClick={handleClick}
        {...rest}
      >
        {children}
      </button>
      {status === "error" ? (
        <p role="alert" className="text-xs font-medium mt-1">
          The CV download did not work. Please try again.
        </p>
      ) : null}
    </>
  );
}
