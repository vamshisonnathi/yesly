import { describe, expect, it } from "vitest";
import { buildIcs, eventWindow, googleCalendarUrl, type CalendarInput } from "@/lib/calendar";
import { zonedTimeToUtc } from "@/lib/dates";

const TZ = "America/Chicago";

const base: CalendarInput = {
  title: "Aarav's Birthday",
  eventDate: "2027-03-05",
  eventTime: "6:30 PM",
  venue: "Community Hall",
  address: "12 Main St, Plano",
  message: "Cake; games,\nbring a gift",
  hostName: "The Sharmas",
};

describe("eventWindow", () => {
  it("makes a 2 hour event at the host's local time, in UTC", () => {
    // 6:30 PM CST (UTC-6) is 00:30 UTC the next day.
    expect(eventWindow("2027-03-05", "6:30 PM", TZ)).toEqual({ allDay: false, start: "20270306T003000Z", end: "20270306T023000Z" });
  });
  it("follows daylight saving time", () => {
    // July: CDT is UTC-5.
    expect(eventWindow("2027-07-04", "6:30 PM", TZ)).toMatchObject({ start: "20270704T233000Z" });
  });
  it("crosses the year boundary in UTC", () => {
    expect(eventWindow("2027-12-31", "11:30 PM", TZ)).toEqual({ allDay: false, start: "20280101T053000Z", end: "20280101T073000Z" });
  });
  it("works for zones with half-hour offsets and for UTC", () => {
    expect(eventWindow("2027-03-05", "6:30 PM", "Asia/Kolkata")).toMatchObject({ start: "20270305T130000Z" });
    expect(eventWindow("2027-03-05", "6:30 PM", "UTC")).toMatchObject({ start: "20270305T183000Z" });
  });
  it("falls back to all-day when the time is missing or ambiguous", () => {
    expect(eventWindow("2027-02-28", null, TZ)).toEqual({ allDay: true, start: "20270228", end: "20270301" });
    expect(eventWindow("2027-03-05", "6:30", TZ)).toMatchObject({ allDay: true });
    expect(eventWindow("2027-03-05", "Evening", TZ)).toMatchObject({ allDay: true });
  });
  it("returns null for a bad date", () => {
    expect(eventWindow("nope", "6 PM", TZ)).toBeNull();
  });
});

describe("zonedTimeToUtc", () => {
  it("handles the hour right after spring-forward", () => {
    // 2027-03-14: Chicago jumps from 2:00 CST to 3:00 CDT. 3:00 AM CDT is 08:00 UTC.
    expect(zonedTimeToUtc(2027, 3, 14, 3, 0, TZ).toISOString()).toBe("2027-03-14T08:00:00.000Z");
  });
  it("gives a real instant for a time the clock skips", () => {
    expect(zonedTimeToUtc(2027, 3, 14, 2, 30, TZ).toISOString()).toBe("2027-03-14T07:30:00.000Z");
  });
});

describe("googleCalendarUrl", () => {
  it("encodes the event", () => {
    const u = new URL(googleCalendarUrl(base, "https://x.test/i/abc", TZ)!);
    expect(u.hostname).toBe("calendar.google.com");
    expect(u.searchParams.get("text")).toBe("Aarav's Birthday");
    expect(u.searchParams.get("dates")).toBe("20270306T003000Z/20270306T023000Z");
    expect(u.searchParams.get("location")).toBe("Community Hall, 12 Main St, Plano");
    expect(u.searchParams.get("details")).toContain("https://x.test/i/abc");
  });
});

describe("buildIcs", () => {
  const ics = buildIcs(base, "abc@yesly", "https://x.test/i/abc", TZ, new Date("2027-01-01T10:00:00Z"))!;
  it("is a CRLF calendar with the event fields", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).toContain("DTSTART:20270306T003000Z\r\n");
    expect(ics).toContain("DTEND:20270306T023000Z\r\n");
    expect(ics).toContain("DTSTAMP:20270101T100000Z\r\n");
    expect(ics).toContain("UID:abc@yesly\r\n");
  });
  it("escapes commas, semicolons and newlines", () => {
    expect(ics).toContain("LOCATION:Community Hall\\, 12 Main St\\, Plano");
    expect(ics.replace(/\r\n /g, "")).toContain("Cake\\; games\\,\\nbring a gift");
  });
  it("folds long lines at 75 octets without splitting characters", () => {
    const long = buildIcs({ ...base, title: "é".repeat(100) }, "u", null, TZ)!;
    for (const line of long.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(long.replace(/\r\n /g, "")).toContain(`SUMMARY:${"é".repeat(100)}`);
  });
  it("uses date values for all-day events", () => {
    const d = buildIcs({ ...base, eventTime: null }, "u", null, TZ)!;
    expect(d).toContain("DTSTART;VALUE=DATE:20270305");
    expect(d).toContain("DTEND;VALUE=DATE:20270306");
  });
});
