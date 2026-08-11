import { Router } from "express";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { requireAuth } from "../middleware/auth.js";
import { proposeSlots } from "../services/scheduling.js";

const r = Router();

r.get("/", requireAuth, async (req, res) => {
  const q = knex("availability");
  if (req.query.leaderId) q.where("leader_id", req.query.leaderId);
  res.json({ unavail: await q.orderBy("from") });
});

// Mark a leader unavailable for a date range (e.g. travelling abroad).
// Flags any meetings they host within the window for rescheduling.
r.post("/", requireAuth, async (req, res) => {
  const { leaderId, from, to, note } = req.body;
  const id = nanoid();
  await knex("availability").insert({ id, leader_id: leaderId, from, to, note: note || null, created_by: req.user.id });
  const affected = await knex("meetings").where({ host_id: leaderId }).andWhereBetween("date", [from, to]);
  await knex("meetings").where({ host_id: leaderId }).andWhereBetween("date", [from, to]).update({ needs_reschedule: true });
  res.json({ id, flagged: affected.length });
});

r.delete("/:id", requireAuth, async (req, res) => {
  await knex("availability").where({ id: req.params.id }).del();
  res.json({ ok: true });
});

// Mark hosted meetings on a single day for the PA to reschedule
r.post("/day-out", requireAuth, async (req, res) => {
  const { leaderId, date } = req.body;
  await knex("meetings").where({ host_id: leaderId, date }).update({ needs_reschedule: true });
  res.json({ ok: true });
});

// Suggest alternative slots for a meeting that needs rescheduling
r.get("/proposals/:meetingId", requireAuth, async (req, res) => {
  const m = await knex("meetings").where({ id: req.params.meetingId }).first();
  if (!m) return res.status(404).json({ error: "not_found" });
  const unavail = await knex("availability");
  res.json({ proposals: proposeSlots(m, unavail) });
});

export default r;
