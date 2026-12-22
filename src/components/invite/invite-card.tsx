"use client";

import type { CSSProperties } from "react";
import { motion } from "motion/react";
import { Clock, Globe, MapPin } from "lucide-react";
import { parseIsoDate } from "@/lib/dates";
import type { PublicInvite } from "@/lib/invites";
import type { SiteInfo } from "@/lib/site";
import { PALETTES, type Palette } from "@/lib/themes";
import BackgroundPaths from "@/components/kokonutui/background-paths";
import { AddToCalendar } from "@/components/invite/add-to-calendar";
import { Countdown } from "@/components/invite/countdown";
import { RsvpForm } from "@/components/invite/rsvp-form";
import { FrameCorners, OrnamentDivider, ThemeArt } from "@/components/invite/theme-art";
import { ThemeEffects } from "@/components/invite/theme-effects";

export type CardInvite = Omit<PublicInvite, "counts" | "slug"> & {
  slug: string | null;
  counts: PublicInvite["counts"] | null;
};

export const DISPLAY_FONT = "var(--font-display), Georgia, 'Times New Roman', serif";
const SCRIPT_FONT = "var(--font-script), 'Brush Script MT', cursive";

/** Weekday, day, month and year of a YYYY-MM-DD date, the same on server and client. */
function dateParts(iso: string) {
  const p = parseIsoDate(iso);
  if (!p) return null;
  const d = new Date(Date.UTC(p.y, p.m - 1, p.d));
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(d);
  return { weekday: f({ weekday: "long" }), day: p.d, month: f({ month: "long" }), year: p.y };
}

/**
 * The guest's card. Inline styles throughout: global admin CSS (p, label,
 * input rules) must not be able to repaint it.
 */
export function InviteCard({
  invite,
  site,
  imageSrc,
  preview = false,
}: {
  invite: CardInvite;
  site: SiteInfo;
  imageSrc: string | null;
  preview?: boolean;
}) {
  const p = PALETTES[invite.theme] ?? PALETTES.marigold;
  const date = dateParts(invite.eventDate);
  const mapHref =
    invite.address || invite.venue
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          [invite.venue, invite.address].filter(Boolean).join(", "),
        )}`
      : null;
  const plain = !p.effect;

  const row: CSSProperties = { display: "flex", gap: 10, alignItems: "flex-start", textAlign: "left" };
  const icon = { color: p.accent, flexShrink: 0, marginTop: 3 } as const;

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        background: `radial-gradient(120% 70% at 50% 0%, color-mix(in oklab, ${p.accent} 20%, ${p.page}) 0%, ${p.page} 62%)`,
        backgroundColor: p.page,
        minHeight: preview ? undefined : "100dvh",
        padding: preview ? 0 : "28px 14px 44px",
        fontFamily: "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif",
        color: p.ink,
      }}
    >
      {plain && !preview && (
        // Pinned to the viewport so the ribbon of lines stays beside the card while scrolling.
        <div aria-hidden style={{ position: "fixed", inset: 0, color: p.accent, opacity: 0.9, pointerEvents: "none" }}>
          <BackgroundPaths
            className="absolute inset-0 min-h-0 bg-transparent text-inherit dark:bg-transparent dark:text-inherit"
            count={30}
            speed={0.45}
            interactive={false}
          >
            {null}
          </BackgroundPaths>
        </div>
      )}

      <motion.article
        initial={preview ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: 480,
          margin: "0 auto",
          background: p.card,
          border: `1px solid ${p.border}`,
          borderRadius: 28,
          overflow: "hidden",
          boxShadow: `0 30px 70px -30px rgba(0,0,0,0.45), 0 0 0 6px color-mix(in oklab, ${p.card} 55%, transparent)`,
        }}
      >
        {imageSrc && (
          // Anchored to the top so a portrait keeps the face; capped tall enough
          // that square and landscape photos are never cropped.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt=""
            style={{
              display: "block",
              width: "100%",
              height: "auto",
              maxHeight: 620,
              objectFit: "cover",
              objectPosition: "top",
            }}
          />
        )}

        <div style={{ position: "relative", padding: "0 22px 24px", textAlign: "center" }}>
          {/* Inner printed-card frame. */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 10,
              border: `1px solid ${p.border}`,
              borderRadius: 20,
              pointerEvents: "none",
            }}
          >
            {plain && <FrameCorners color={p.accent} />}
          </div>

          <div style={{ position: "relative", margin: "0 -22px" }}>
            <ThemeArt art={p.art} palette={p} />
          </div>

          <div style={{ position: "relative" }}>
            <p
              style={{
                margin: plain ? "4px 0 0" : "2px 0 0",
                fontFamily: SCRIPT_FONT,
                fontSize: 27,
                lineHeight: 1.2,
                fontWeight: 600,
                color: p.accent,
              }}
            >
              {invite.hostName ? `${invite.hostName} invites you` : "You're invited"}
            </p>
            <h1
              style={{
                margin: "6px 0 0",
                fontFamily: DISPLAY_FONT,
                fontSize: "clamp(30px, 8.6vw, 42px)",
                lineHeight: 1.08,
                fontWeight: 600,
                letterSpacing: "-0.01em",
                color: p.ink,
                wordBreak: "break-word",
              }}
            >
              {invite.title || "Your event title"}
            </h1>

            <OrnamentDivider color={p.accent} />

            {/* Ticket: the date on the left, time and place on the right. */}
            <div
              style={{
                display: "flex",
                alignItems: "stretch",
                borderRadius: 18,
                border: `1px solid ${p.border}`,
                background: `color-mix(in oklab, ${p.chip} 55%, ${p.card})`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  flex: "0 0 96px",
                  padding: "14px 6px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRight: `2px dashed ${p.border}`,
                  color: p.ink,
                }}
              >
                {date ? (
                  <>
                    <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: p.accent }}>
                      {date.weekday.slice(0, 3)}
                    </span>
                    <span style={{ fontFamily: DISPLAY_FONT, fontSize: 40, lineHeight: 1.05, fontWeight: 600 }}>{date.day}</span>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{date.month.slice(0, 3)} {date.year}</span>
                  </>
                ) : (
                  <span style={{ fontSize: 14, fontWeight: 600 }}>{invite.eventDate}</span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0, padding: "14px 14px", display: "grid", gap: 10, alignContent: "center", fontSize: 15.5, lineHeight: 1.4 }}>
                {invite.eventTime && (
                  <div style={row}>
                    <Clock size={17} style={icon} aria-hidden />
                    <span>{invite.eventTime}</span>
                  </div>
                )}
                {(invite.venue || invite.address) && (
                  <div style={row}>
                    <MapPin size={17} style={icon} aria-hidden />
                    <span style={{ minWidth: 0, wordBreak: "break-word" }}>
                      {invite.venue && <span style={{ display: "block", fontWeight: 600 }}>{invite.venue}</span>}
                      {invite.address && <span style={{ display: "block", color: p.muted }}>{invite.address}</span>}
                      {mapHref && !preview && (
                        <a
                          href={mapHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            minHeight: 44,
                            color: p.accent,
                            fontWeight: 700,
                            textDecoration: "underline",
                            textUnderlineOffset: 3,
                          }}
                        >
                          Open in Maps
                        </a>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {!preview && (
              <Countdown eventDate={invite.eventDate} eventTime={invite.eventTime} timeZone={site.timeZone} palette={p} />
            )}
            {!preview && invite.slug && (
              <AddToCalendar invite={invite} slug={invite.slug} timeZone={site.timeZone} palette={p} />
            )}

            {invite.message && (
              <p
                style={{
                  margin: "22px 4px 0",
                  fontFamily: DISPLAY_FONT,
                  fontSize: 18,
                  lineHeight: 1.6,
                  fontStyle: "italic",
                  whiteSpace: "pre-wrap",
                  color: p.ink,
                }}
              >
                {invite.message}
              </p>
            )}

            <OrnamentDivider color={p.accent} margin="24px auto 20px" />

            <RsvpForm
              slug={invite.slug}
              palette={p}
              allowMaybe={invite.allowMaybe}
              askHeadcount={invite.askHeadcount}
              closed={invite.status === "closed"}
              rsvpDeadline={invite.rsvpDeadline}
              preview={preview}
            />

            {invite.counts && invite.counts.replies > 0 && (
              <p style={{ margin: "20px 0 0", textAlign: "center", fontSize: 14, color: p.muted }}>
                {invite.counts.replies} {invite.counts.replies === 1 ? "reply" : "replies"} so far ·{" "}
                {invite.counts.attending} coming
              </p>
            )}
          </div>
        </div>

        <Footer site={site} palette={p} />
      </motion.article>
      {p.effect && <ThemeEffects effect={p.effect} fixed={!preview} />}
    </div>
  );
}

function Footer({ site, palette: p }: { site: SiteInfo; palette: Palette }) {
  return (
    <footer
      style={{
        borderTop: `1px solid ${p.border}`,
        padding: "14px 18px 16px",
        textAlign: "center",
        color: p.muted,
        fontSize: 14,
        background: `color-mix(in oklab, ${p.chip} 35%, ${p.card})`,
      }}
    >
      <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 600, fontSize: 16, color: p.ink }}>{site.name}</div>
      {site.links.length > 0 && (
        <nav style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
          {site.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minHeight: 44,
                minWidth: 44,
                padding: "0 12px",
                color: p.muted,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              <Globe size={16} aria-hidden />
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </footer>
  );
}
