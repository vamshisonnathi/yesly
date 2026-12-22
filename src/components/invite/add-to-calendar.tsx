"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { CalendarPlus } from "lucide-react";
import { todayIso } from "@/lib/dates";
import { buildIcs, googleCalendarUrl, type CalendarInput } from "@/lib/calendar";
import type { Palette } from "@/lib/themes";

/** Google Calendar link plus a .ics download (Apple Calendar, Outlook). Hidden once the day has passed. */
export function AddToCalendar({
  invite,
  slug,
  timeZone,
  palette: p,
}: {
  invite: CalendarInput;
  slug: string;
  timeZone: string; // APP_TIMEZONE: the event's time is the host's local time
  palette: Palette;
}) {
  const [upcoming, setUpcoming] = useState(false);
  // After mount so the server HTML and the first client render match.
  useEffect(() => setUpcoming(invite.eventDate >= todayIso()), [invite.eventDate]);
  if (!upcoming) return null;

  const pageUrl = () => `${window.location.origin}/i/${slug}`;

  function openGoogle() {
    const href = googleCalendarUrl(invite, pageUrl(), timeZone);
    if (href) window.open(href, "_blank", "noopener,noreferrer");
  }

  function downloadIcs() {
    const ics = buildIcs(invite, `${slug}@yesly`, pageUrl(), timeZone);
    if (!ics) return;
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "invitation.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const btn: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    padding: "0 14px",
    borderRadius: 999,
    border: `1px solid ${p.border}`,
    background: p.chip,
    color: p.chipInk,
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
  };

  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 12, letterSpacing: "0.16em", fontWeight: 700, color: p.accent }}>ADD TO CALENDAR</div>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 8 }}>
        <button type="button" onClick={openGoogle} style={btn} aria-label="Add to Google Calendar">
          <CalendarPlus size={16} aria-hidden /> Google
        </button>
        <button type="button" onClick={downloadIcs} style={btn} aria-label="Add to Apple Calendar or Outlook">
          <CalendarPlus size={16} aria-hidden /> Apple / Outlook
        </button>
      </div>
    </div>
  );
}
