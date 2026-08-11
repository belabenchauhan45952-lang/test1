import { knex } from "../db/knex.js";
import { sendInvite } from "./whatsapp.js";
import { sendInviteEmail } from "./email.js";
import { fromMin, toMin, endMin } from "./scheduling.js";

function prettyWhen(m) {
  const d = new Date(m.date + "T00:00:00");
  const day = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  return `${day}, ${fmt(toMin(m.start))} to ${fmt(endMin(m))}`;
}
function fmt(mins) {
  let h = Math.floor(mins / 60) % 24, mm = mins % 60;
  const ap = h < 12 ? "AM" : "PM"; let hh = h % 12 || 12;
  return `${hh}:${String(mm).padStart(2, "0")} ${ap}`;
}

/**
 * Dispatch invitations for every attendee of a meeting over WhatsApp and email.
 * Returns a per attendee result so the UI can show what actually went out.
 * Safe to call when integrations are not configured (returns skipped).
 */
export async function dispatchInvites(meetingId) {
  const m = await knex("meetings").where({ id: meetingId }).first();
  if (!m) return { error: "meeting_not_found" };
  const attendees = await knex("attendees").where({ meeting_id: meetingId });
  const when = prettyWhen(m);
  const results = [];

  for (const a of attendees) {
    const one = { attendee: a.name, whatsapp: null, email: null };
    if (a.mobile) {
      one.whatsapp = await sendInvite({
        toMobile: a.mobile, attendeeName: a.name, subject: m.title,
        when, venue: m.location, host: m.host_name, token: a.token,
      }).catch((e) => ({ ok: false, error: String(e) }));
    }
    if (a.email) {
      one.email = await sendInviteEmail({
        to: a.email, attendeeName: a.name, subject: m.title,
        when, venue: m.location, host: m.host_name, notes: m.notes, token: a.token,
      }).catch((e) => ({ ok: false, error: String(e) }));
    }
    results.push(one);
  }
  return { ok: true, when, results };
}
