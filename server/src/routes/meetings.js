import { Router } from "express";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { requireAuth } from "../middleware/auth.js";
import { dispatchInvites } from "../services/notify.js";
import { findConflicts } from "../services/scheduling.js";

const r = Router();

async function withAttendees(meetings) {
  const ids = meetings.map((m) => m.id);
  const att = ids.length ? await knex("attendees").whereIn("meeting_id", ids) : [];
  return meetings.map((m) => ({ ...m, attendees: att.filter((a) => a.meeting_id === m.id) }));
}

// List meetings for a date, optionally filtered by leader (host or attendee)
r.get("/", requireAuth, async (req, res) => {
  const { date, leaderId, from, to } = req.query;
  let q = knex("meetings");
  if (date) q = q.where("date", date);
  if (from && to) q = q.whereBetween("date", [from, to]);
  let meetings = await q.orderBy(["date", "start"]);
  meetings = await withAttendees(meetings);
  if (leaderId) {
    meetings = meetings.filter((m) => m.host_id === leaderId || m.attendees.some((a) => a.person_id === leaderId));
  }
  const conflicts = [...findConflicts(meetings)];
  res.json({ meetings, conflicts });
});

// Create a meeting and dispatch invitations
r.post("/", requireAuth, async (req, res) => {
  const { title, hostId, hostName, date, start, durationMin, location, notes, attendees = [] } = req.body;
  const id = nanoid();
  await knex("meetings").insert({
    id, title, host_id: hostId, host_name: hostName, date, start,
    duration_min: durationMin || 30, location: location || null, notes: notes || null,
    created_by: req.user.id,
  });
  for (const a of attendees) {
    await knex("attendees").insert({
      id: nanoid(), meeting_id: id, person_id: a.personId || a.person_id || null,
      name: a.name, mobile: a.mobile || null, email: a.email || null,
      status: a.status || "Pending", token: nanoid(24),
    });
  }
  const dispatch = await dispatchInvites(id).catch((e) => ({ error: String(e) }));
  res.json({ id, dispatch });
});

// Reschedule (used by out of office proposals)
r.post("/:id/reschedule", requireAuth, async (req, res) => {
  const { date, start } = req.body;
  await knex("meetings").where({ id: req.params.id }).update({ date, start, needs_reschedule: false });
  await knex("attendees").where({ meeting_id: req.params.id }).update({ status: "Pending" });
  res.json({ ok: true });
});

// Update an attendee's response status
r.post("/:id/attendee/:personId/status", requireAuth, async (req, res) => {
  await knex("attendees").where({ meeting_id: req.params.id, person_id: req.params.personId }).update({ status: req.body.status });
  res.json({ ok: true });
});

// Resend invitations
r.post("/:id/notify", requireAuth, async (req, res) => {
  const dispatch = await dispatchInvites(req.params.id);
  res.json(dispatch);
});

r.delete("/:id", requireAuth, async (req, res) => {
  await knex("meetings").where({ id: req.params.id }).del();
  res.json({ ok: true });
});

export default r;
