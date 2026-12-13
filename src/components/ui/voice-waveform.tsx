"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface VoiceWaveformProps {
  active: boolean;
  className?: string;
}

const BARS = [
  { delay: "0ms", height: "h-4" },
  { delay: "120ms", height: "h-8" },
  { delay: "240ms", height: "h-11" },
  { delay: "80ms", height: "h-7" },
  { delay: "200ms", height: "h-12" },
  { delay: "300ms", height: "h-8" },
  { delay: "140ms", height: "h-5" },
];

export function VoiceWaveform({ active, className }: VoiceWaveformProps) {
  return (
    <div
      className={cn("flex items-center justify-center gap-1.5 h-12", className)}
      aria-hidden="true"
    >
      {BARS.map((bar, idx) => (
        <span
          key={idx}
          style={{ animationDelay: active ? bar.delay : undefined }}
          className={cn(
            "w-1.5 rounded-full transition-all duration-200",
            active
              ? cn(bar.height, "bg-primary animate-pulse-bar")
              : "h-2 bg-border"
          )}
        />
      ))}
    </div>
  );
}
