"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { ArrowRight, Mic, Sparkles, Clock, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/store/use-app-store";

export default function WelcomePage() {
  const language = useAppStore((s) => s.language);
  const level = useAppStore((s) => s.level);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasPlacement = mounted && Boolean(level);

  return (
    <AppShell showNav={false}>
      <div className="flex min-h-[calc(100vh-8rem)] flex-col justify-between py-4 sm:py-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="flex flex-1 flex-col items-center justify-center text-center space-y-7"
        >
          {/* Clean CSS geometric speech mark — no images, no gradients */}
          <div
            className="relative flex h-24 w-24 items-center justify-center rounded-full bg-primary-soft border border-primary/15"
            aria-hidden="true"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Mic className="h-7 w-7" strokeWidth={1.9} />
            </div>
          </div>

          <div className="space-y-3 max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {language === "ta"
                ? "தமிழ் வழி ஆங்கிலத் துணை"
                : "Tamil-first English partner"}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground leading-[1.2] tamil-text">
              {language === "ta"
                ? "வணக்கம்! தயங்காமல் ஆங்கிலம் பேசலாம்."
                : "Hello! Let’s speak English calmly."}
            </h1>
            <p className="text-[0.98rem] text-muted-foreground leading-relaxed tamil-text">
              {language === "ta"
                ? "புத்தகம் போல் அல்லாமல், பொறுமையான நண்பர் போல் தமிழில் வழிமுறைகளும் நிஜ வாழ்க்கை குரல் பயிற்சியும்."
                : "Not a textbook — a patient speaking partner with Tamil guidance and real-life voice practice."}
            </p>
          </div>

          {/* Three minimal calm highlights */}
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-muted-foreground">
            <li className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {language === "ta" ? "5 நிமிட நிலை சோதனை" : "5-min placement"}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Mic className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {language === "ta" ? "குரல் பயிற்சி" : "Voice role-play"}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {language === "ta" ? "மென்மையான திருத்தம்" : "Gentle recast tips"}
            </li>
          </ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.1, ease: "easeOut" }}
          className="space-y-3 pt-6 max-w-sm mx-auto w-full"
        >
          <Link href="/placement" className="block w-full">
            <Button size="lg" className="w-full">
              {language === "ta"
                ? "நிலை சோதனையைத் தொடங்கு"
                : "Start Placement"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>

          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => void signIn("firefox", { callbackUrl: "/dashboard" })}
          >
            <ShieldCheck className="h-4 w-4 text-warning" aria-hidden="true" />
            {language === "ta"
              ? "Firefox மூலம் உள்நுழை"
              : "Sign in with Firefox"}
          </Button>

          <Link href="/dashboard" className="block w-full">
            <Button variant="ghost" className="w-full text-muted-foreground">
              {hasPlacement
                ? language === "ta"
                  ? "என் கற்றல் பாதைக்குச் செல்"
                  : "Continue to my dashboard"
                : language === "ta"
                ? "நேரடியாகப் பாடங்களைப் பார்"
                : "Skip to dashboard"}
            </Button>
          </Link>

          <p className="text-center text-xs text-muted-foreground pt-1">
            {language === "ta" ? "ஏற்கனவே கணக்கு உள்ளதா?" : "Already have an account?"}{" "}
            <Link
              href="/auth/signin"
              className="font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              {language === "ta" ? "உள்நுழைக" : "Sign in"}
            </Link>
          </p>
        </motion.div>
      </div>
    </AppShell>
  );
}
