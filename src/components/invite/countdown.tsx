"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { countdownState } from "@/lib/event-time";
import type { Palette } from "@/lib/themes";

const DISPLAY_FONT = "var(--font-display), Georgia, 'Times New Roman', serif";

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hrs: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
  };
}

/**
 * Recomputed from the wall clock on every tick (never decremented), so a
 * throttled background tab comes back correct. The interval only runs while
 * a seconds-level countdown is on screen.
 */
export function Countdown({
  eventDate,
  eventTime,
  timeZone,
  palette: p,
}: {
  eventDate: string;
  eventTime: string | null;
  timeZone: string; // APP_TIMEZONE: the event's date and time are the host's
  palette: Palette;
}) {
  const [now, setNow] = useState<Date | null>(null); // null on the server: no hydration mismatch

  useEffect(() => setNow(new Date()), []);

  const state = now ? countdownState(eventDate, eventTime, now, timeZone) : null;
  const ticking = state?.kind === "ticking";

  useEffect(() => {
    if (!ticking) return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    const onVisible = () => document.visibilityState === "visible" && setNow(new Date());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [ticking]);

  if (!state || !now) return null;

  if (state.kind !== "ticking") {
    return (
      <div
        style={{
          margin: "18px 0 0",
          padding: "14px 16px",
          borderRadius: 16,
          background: p.chip,
          color: p.chipInk,
          fontFamily: DISPLAY_FONT,
          fontSize: 22,
          fontWeight: 600,
        }}
      >
        {state.kind === "now" ? "Happening now" : state.label}
      </div>
    );
  }

  const t = split(state.target - now.getTime());
  const units: [number, string][] = [
    [t.days, t.days === 1 ? "Day" : "Days"],
    [t.hrs, t.hrs === 1 ? "Hour" : "Hours"],
    [t.mins, "Mins"],
    [t.secs, "Secs"],
  ];

  return (
    <div style={{ margin: "18px 0 0" }}>
      <div style={{ fontSize: 12, letterSpacing: "0.16em", fontWeight: 700, color: p.accent }}>COUNTING DOWN</div>
      <div
        role="timer"
        aria-label={`${t.days} days ${t.hrs} hours ${t.mins} minutes left`}
        style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginTop: 8 }}
      >
        {units.map(([value, label]) => (
          <Tile key={label.slice(0, 3)} value={value} label={label} palette={p} />
        ))}
      </div>
    </div>
  );
}

function Tile({ value, label, palette: p }: { value: number; label: string; palette: Palette }) {
  const reduce = useReducedMotion();
  const text = String(value).padStart(2, "0");
  return (
    <div
      aria-hidden
      style={{
        borderRadius: 14,
        background: p.chip,
        border: `1px solid ${p.border}`,
        color: p.chipInk,
        padding: "10px 2px 8px",
        boxShadow: `inset 0 -10px 18px -14px rgba(0,0,0,0.35)`,
      }}
    >
      <div style={{ position: "relative", height: 34, overflow: "hidden" }}>
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            key={text}
            initial={reduce ? false : { y: "-100%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={reduce ? undefined : { y: "100%", opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            style={{
              display: "block",
              fontFamily: DISPLAY_FONT,
              fontSize: 30,
              lineHeight: "34px",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </div>
      <div style={{ marginTop: 2, fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{label}</div>
    </div>
  );
}
