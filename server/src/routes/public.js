import { Router } from "express";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { config } from "../config.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyWebhook, parseInboundReply } from "../services/whatsapp.js";
import { transcribe, parseIntent } from "../services/voice.js";
import { routeFor } from "./requests.js";

const r = Router();

// ---- Public booking (no auth): outsiders request an appointment ----
// Leaders list for the public booking page (name + role only)
r.get("/public/leaders", async (req, res) => {
  const rows = await knex("people")
    .join("sections", "people.section_id", "sections.id")
    .where("sections.name", "University Office")
    .andWhereNot("people.status", "Left")
    .select("people.id", "people.name", "people.role");
  res.json({ leaders: rows });
});

r.post("/public/requests", async (req, res) => {
  const { requesterName, requesterEmail, leaderId, date, start, subject, reason } = req.body;
  if (!requesterName || !requesterEmail || !leaderId || !subject) {
    return res.status(400).json({ error: "missing_fields" });
  }
  const leader = await knex("people").where({ id: leaderId }).first();
  const routedTo = await routeFor(leaderId);
  const id = nanoid();
  await knex("requests").insert({
    id, requester_name: requesterName, requester_email: requesterEmail,
    leader_id: leaderId, leader_name: leader?.name || "", date, start,
    subject, reason: reason || null, status: "Pending", routed_to: routedTo,
  });
  res.json({ id, routedTo });
});

// ---- RSVP by token (from email / WhatsApp links). No auth, token is the key ----
r.get("/rsvp/:token", async (req, res) => {
  const a = await knex("attendees").where({ token: req.params.token }).first();
  if (!a) return res.status(404).send("Invitation not found.");
  const m = await knex("meetings").where({ id: a.meeting_id }).first();

  // If an action query is present, record it and show confirmation
  const action = req.query.a;
  if (action === "accept" || action === "change") {
    const status = action === "accept" ? "Accepted" : "Change requested";
    await knex("attendees").where({ token: req.params.token }).update({ status });
    return res.send(rsvpPage(m, a, status));
  }
  return res.send(rsvpPage(m, a, a.status));
});

r.post("/rsvp/:token", async (req, res) => {
  const status = req.body.status === "Accepted" ? "Accepted" : "Change requested";
  const updated = await knex("attendees").where({ token: req.params.token }).update({ status });
  if (!updated) return res.status(404).json({ error: "not_found" });
  res.json({ ok: true, status });
});

// ---- WhatsApp webhook ----
r.get("/webhooks/whatsapp", (req, res) => {
  const challenge = verifyWebhook(req.query);
  if (challenge) return res.status(200).send(challenge);
  res.sendStatus(403);
});
r.post("/webhooks/whatsapp", async (req, res) => {
  const parsed = parseInboundReply(req.body);
  if (parsed?.token) {
    await knex("attendees").where({ token: parsed.token }).update({ status: parsed.decision });
  }
  res.sendStatus(200); // always ack
});

// ---- Voice: transcribe audio + parse into a meeting draft (auth) ----
// Expects raw audio body (application/octet-stream) or JSON { text } to parse only.
r.post("/voice/parse", requireAuth, async (req, res) => {
  let text = req.body?.text;
  if (!text && req.rawAudio) {
    const t = await transcribe(req.rawAudio, "audio.webm", req.headers["content-type"] || "audio/webm");
    if (t.skipped) return res.status(400).json({ error: "sarvam_not_configured" });
    text = t.text;
  }
  if (!text) return res.status(400).json({ error: "no_input" });

  const people = await knex("people").select("id", "name", "role", "institute");
  // Reuse the same group logic as directory
  const active = (p) => p.status !== "Left" && p.status !== "Vacant";
  const groups = [
    { id: "g_deans", name: "All Deans", leads: [], memberIds: people.filter((p) => p.role === "Dean").map((p) => p.id) },
    { id: "g_media", name: "Media & Outreach team", leads: ["dhruvil", "preet"],
      memberIds: (await knex("people").join("sections", "people.section_id", "sections.id")
        .select("people.*", "sections.name as section")).filter((p) => /media|communicat|outreach|branding|event/i.test(`${p.designation} ${p.institute} ${p.section}`)).map((p) => p.id) },
  ];
  const draft = await parseIntent(text, people, groups, req.body.currentLeaderId);
  res.json({ transcript: text, draft });
});

function rsvpPage(m, a, status) {
  const when = m ? `${m.date} at ${m.start}` : "";
  const color = status === "Accepted" ? "#1b7f43" : status === "Change requested" ? "#a5620a" : "#4A154B";
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meeting invitation</title>
  <style>body{font-family:Segoe UI,Arial,sans-serif;background:#f6f5f3;margin:0;padding:24px}.c{max-width:480px;margin:auto;background:#fff;border:1px solid #eee;border-radius:14px;overflow:hidden}.h{background:#4A154B;color:#fff;padding:18px 20px}.b{padding:18px 20px;color:#222;line-height:1.6}.btn{display:inline-block;padding:11px 18px;border-radius:9px;text-decoration:none;font-weight:600;margin-right:8px}.a{background:#1b7f43;color:#fff}.r{background:#fff;color:#4A154B;border:1px solid #4A154B}.s{padding:12px;border-radius:9px;font-weight:700;color:${color};background:#f4eef5}</style></head>
  <body><div class="c"><div class="h"><div style="font-size:12px;opacity:.85">Meeting invitation</div><div style="font-size:18px;font-weight:700">${m?.title || ""}</div></div>
  <div class="b"><p>Dear ${a.name || "Sir/Ma'am"},</p><p><b>When:</b> ${when}<br/><b>Venue:</b> ${m?.location || "To be confirmed"}<br/><b>Convened by:</b> ${m?.host_name || ""}</p>
  ${status === "Pending"
      ? `<div style="margin-top:16px"><a class="btn a" href="?a=accept">Accept</a><a class="btn r" href="?a=change">Request reschedule</a></div>`
      : `<div class="s">${status === "Accepted" ? "You have accepted. The host and PA are notified." : "Reschedule requested. The PA will reach out."}</div>`}
  </div></div></body></html>`;
}

export default r;
