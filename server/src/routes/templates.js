import { Router } from "express";
import { knex } from "../db/knex.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getTemplate, render, PLACEHOLDERS, DEFAULT_TEMPLATES } from "../services/templates.js";

const r = Router();

const SAMPLE = {
  attendeeName: "Dr. Kunjal Sinha",
  subject: "Admissions review",
  when: "Wed, 20 Aug 2026, 2:00 PM to 2:30 PM",
  venue: "Conf Room, Admin Block",
  host: "Prof. (Dr.) K. N. Madhusoodanan",
  notes: "Agenda: design faculty intake",
  acceptUrl: "https://…/rsvp/abc?a=accept",
  changeUrl: "https://…/rsvp/abc?a=change",
  viewUrl: "https://…/rsvp/abc",
};

// List all templates (admin)
r.get("/", requireAuth, requireRole("admin"), async (req, res) => {
  const rows = await knex("templates").orderBy("channel");
  // Fall back to defaults for any not yet stored
  const byKey = Object.fromEntries(rows.map((x) => [x.key, x]));
  const merged = DEFAULT_TEMPLATES.map((d) => byKey[d.key] || d);
  res.json({ templates: merged, placeholders: PLACEHOLDERS });
});

// Update a template (admin)
r.put("/:key", requireAuth, requireRole("admin"), async (req, res) => {
  const { subject, body } = req.body;
  const def = DEFAULT_TEMPLATES.find((d) => d.key === req.params.key);
  if (!def) return res.status(404).json({ error: "unknown_template" });
  const existing = await knex("templates").where({ key: req.params.key }).first();
  const patch = { subject: subject ?? null, body, updated_at: knex.fn.now(), updated_by: req.user.email };
  if (existing) await knex("templates").where({ key: req.params.key }).update(patch);
  else await knex("templates").insert({ key: def.key, channel: def.channel, label: def.label, ...patch });
  res.json({ ok: true });
});

// Reset a template to its default (admin)
r.post("/:key/reset", requireAuth, requireRole("admin"), async (req, res) => {
  const def = DEFAULT_TEMPLATES.find((d) => d.key === req.params.key);
  if (!def) return res.status(404).json({ error: "unknown_template" });
  await knex("templates").where({ key: req.params.key }).del();
  res.json({ ok: true, template: def });
});

// Live preview with sample data (admin)
r.post("/:key/preview", requireAuth, requireRole("admin"), async (req, res) => {
  const body = req.body.body ?? (await getTemplate(req.params.key))?.body ?? "";
  const subject = req.body.subject ?? (await getTemplate(req.params.key))?.subject ?? "";
  res.json({ subject: render(subject, SAMPLE), body: render(body, SAMPLE) });
});

export default r;
