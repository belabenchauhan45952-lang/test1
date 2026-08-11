import { Router } from "express";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const r = Router();

// Full directory tree (campuses -> sections -> people)
r.get("/", requireAuth, async (req, res) => {
  const campuses = await knex("campuses").orderBy("sort");
  const sections = await knex("sections").orderBy("sort");
  const people = await knex("people").orderBy("sort");
  const tree = campuses.map((c) => ({
    ...c,
    sections: sections.filter((s) => s.campus_id === c.id).map((s) => ({
      ...s,
      people: people.filter((p) => p.section_id === s.id),
    })),
  }));
  res.json({ campuses: tree });
});

// Flat list of everyone, for pickers
r.get("/people", requireAuth, async (req, res) => {
  const rows = await knex("people")
    .join("sections", "people.section_id", "sections.id")
    .join("campuses", "sections.campus_id", "campuses.id")
    .select("people.*", "sections.name as section", "campuses.name as campus");
  res.json({ people: rows });
});

// Leaders = University Office members (schedulable, own a calendar)
r.get("/leaders", requireAuth, async (req, res) => {
  const rows = await knex("people")
    .join("sections", "people.section_id", "sections.id")
    .where("sections.name", "University Office")
    .andWhereNot("people.status", "Left")
    .select("people.*");
  res.json({ leaders: rows });
});

// Smart groups derived from the directory (deans, principals, media team, office)
r.get("/groups", requireAuth, async (req, res) => {
  const people = await knex("people")
    .join("sections", "people.section_id", "sections.id")
    .select("people.*", "sections.name as section");
  const active = (p) => p.status !== "Left" && p.status !== "Vacant";
  const byRole = (role) => people.filter((p) => p.role === role && active(p)).map((p) => p.id);
  const media = people.filter((p) => /media|communicat|outreach|branding|event|international/i.test(
    `${p.designation} ${p.institute} ${p.section}`) && active(p)).map((p) => p.id);
  const office = people.filter((p) => /university office/i.test(p.section) && active(p)).map((p) => p.id);
  res.json({
    groups: [
      { id: "g_deans", name: "All Deans", leads: [], memberIds: byRole("Dean") },
      { id: "g_principals", name: "All Principals", leads: [], memberIds: byRole("Principal") },
      { id: "g_media", name: "Media & Outreach team", leads: ["dhruvil", "preet"], memberIds: media },
      { id: "g_office", name: "University Office", leads: [], memberIds: office },
    ].filter((g) => g.memberIds.length > 0),
  });
});

// ---- Editing (admin) ----
r.post("/people", requireAuth, requireRole("admin"), async (req, res) => {
  const { section_id, name, role, designation, institute, mobile, email, status, note } = req.body;
  const id = nanoid();
  await knex("people").insert({ id, section_id, name, role, designation, institute, mobile, email, status: status || "Active", note });
  res.json({ id });
});
r.put("/people/:id", requireAuth, requireRole("admin"), async (req, res) => {
  const fields = ["name", "role", "designation", "institute", "mobile", "email", "status", "note", "section_id"];
  const patch = {};
  fields.forEach((f) => { if (f in req.body) patch[f] = req.body[f]; });
  await knex("people").where({ id: req.params.id }).update(patch);
  res.json({ ok: true });
});
r.delete("/people/:id", requireAuth, requireRole("admin"), async (req, res) => {
  await knex("people").where({ id: req.params.id }).del();
  res.json({ ok: true });
});

r.post("/sections", requireAuth, requireRole("admin"), async (req, res) => {
  const id = nanoid();
  await knex("sections").insert({ id, campus_id: req.body.campus_id, name: req.body.name, sort: req.body.sort || 0 });
  res.json({ id });
});
r.post("/campuses", requireAuth, requireRole("admin"), async (req, res) => {
  const id = nanoid();
  await knex("campuses").insert({ id, name: req.body.name, sort: req.body.sort || 0 });
  res.json({ id });
});

export default r;
