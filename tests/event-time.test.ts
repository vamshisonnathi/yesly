import { describe, expect, it } from "vitest";
import { countdownState, formatRemaining, parseEventTime } from "@/lib/event-time";

describe("parseEventTime", () => {
  it.each([
    ["6:30 PM", { h: 18, m: 30 }],
    ["6: 30 PM", { h: 18, m: 30 }],
    ["6:30PM", { h: 18, m: 30 }],
    ["6.30 pm", { h: 18, m: 30 }],
    ["7:15 p.m.", { h: 19, m: 15 }],
    ["7 PM", { h: 19, m: 0 }],
    ["18:30", { h: 18, m: 30 }],
    ["6:30 PM - 9:00 PM", { h: 18, m: 30 }],
    ["సాయంత్రం 6:30 PM", { h: 18, m: 30 }],
    ["12 PM", { h: 12, m: 0 }],
    ["12 AM", { h: 0, m: 0 }],
    ["12:30 am", { h: 0, m: 30 }],
    ["11 AM", { h: 11, m: 0 }],
    ["6 - 9 PM", { h: 18, m: 0 }],
    ["11 - 2 PM", { h: 11, m: 0 }],
    ["00:15", { h: 0, m: 15 }],
  ])("%s", (input, expected) => {
    expect(parseEventTime(input)).toEqual(expected);
  });

  it.each(["6:30", "12:30", "", "evening", "Hall 7", "13 PM", "6:75 PM"])("refuses %j", (input) => {
    expect(parseEventTime(input)).toBeNull();
  });
});

describe("countdownState", () => {
  const TZ = "America/Chicago";
  const now = new Date("2027-01-10T18:00:00Z"); // Jan 10 2027, noon in Chicago (CST, UTC-6)

  it("ticks toward a readable future time in the host's zone", () => {
    const s2 = countdownState("2027-01-11", "2:10 PM", now, TZ);
    expect(s2).toEqual({ kind: "ticking", target: Date.parse("2027-01-11T20:10:00Z") });
    if (s2?.kind === "ticking") expect(formatRemaining(s2.target - now.getTime())).toBe("1 day 2 hrs 10 mins 0 secs");
  });
  it("counts to the same moment whatever the guest's zone, with the host's offset", () => {
    expect(countdownState("2027-01-11", "6:30 PM", now, "Asia/Kolkata")).toEqual({
      kind: "ticking",
      target: Date.parse("2027-01-11T13:00:00Z"),
    });
  });
  it("happening now once started today", () => {
    expect(countdownState("2027-01-10", "11 AM", now, TZ)).toEqual({ kind: "now" });
  });
  it("falls back to days without a readable time", () => {
    expect(countdownState("2027-01-14", "6:30", now, TZ)).toEqual({ kind: "days", label: "4 days to go" });
    expect(countdownState("2027-01-11", null, now, TZ)).toEqual({ kind: "days", label: "Tomorrow" });
    expect(countdownState("2027-01-10", "evening", now, TZ)).toEqual({ kind: "days", label: "Today" });
  });
  it("disappears once the date is past", () => {
    expect(countdownState("2027-01-09", "6 PM", now, TZ)).toBeNull();
    expect(countdownState("2027-01-09", null, now, TZ)).toBeNull();
  });
  it("uses the host's date, not UTC or the guest's", () => {
    // 9 PM Jan 10 in Chicago is already Jan 11 in UTC and in India.
    const late = new Date("2027-01-11T03:00:00Z");
    expect(countdownState("2027-01-10", null, late, TZ)).toEqual({ kind: "days", label: "Today" });
    expect(countdownState("2027-01-10", "11:30 PM", late, TZ)).toEqual({
      kind: "ticking",
      target: Date.parse("2027-01-11T05:30:00Z"),
    });
  });
});

describe("formatRemaining", () => {
  it("formats with plurals and drops leading zero units", () => {
    expect(formatRemaining((86400 + 2 * 3600 + 10 * 60 + 25) * 1000)).toBe("1 day 2 hrs 10 mins 25 secs");
    expect(formatRemaining((3600 + 60 + 1) * 1000)).toBe("1 hr 1 min 1 sec");
    expect(formatRemaining(5000)).toBe("5 secs");
    expect(formatRemaining(-1)).toBe("0 secs");
  });
});
