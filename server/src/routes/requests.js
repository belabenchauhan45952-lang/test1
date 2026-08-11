import { Router } from "express";
import { nanoid } from "nanoid";
import { knex } from "../db/knex.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { dispatchInvites } from "../services/notify.js";

const r = Router();

async function routeFor(leaderId) {
  const per = await knex("routing_config").where({ key: leaderId }).first();
  if (per) return per.route_to;
  const def = await knex("routing_config").where({ key: "default" }).first();
  return def?.route_to || "PA";
}

// Internal: list requests (PA / leader / admin)
r.get("/", requireAuth, async (req, res) => {
  let q = knex("requests").orderByRaw("CASE status WHEN 'Pending' THEN 0 ELSE 1 END").orderBy("created_at", "desc");
  // PAs see requests for the leader they manage; leaders see their own
  if (req.user.role === "pa" && req.user.managesLeaderId) q = q.where("leader_id", req.user.managesLeaderId);
  else if (req.user.role === "leader" && req.user.personId) q = q.where("leader_id", req.user.personId);
  res.json({ requests: await q });
});

// Approve -> create a meeting with the requester as an accepted attendee
r.post("/:id/approve", requireAuth, async (req, res) => {
  const reqRow = await knex("requests").where({ id: req.params.id }).first();
  if (!reqRow) return res.status(404).json({ error: "not_found" });
  const meetingId = nanoid();
  await knex("meetings").insert({
    id: meetingId, title: reqRow.subject, host_id: reqRow.leader_id, host_name: reqRow.leader_name,
    date: req.body.date || reqRow.date, start: req.body.start || reqRow.start, duration_min: 30,
    location: req.body.location || "To be confirmed",
    notes: reqRow.reason ? `Requested by ${reqRow.requester_name}: ${reqRow.reason}` : `Requested by ${reqRow.requester_name}`,
    from_request: true, created_by: req.user.id,
  });
  await knex("attendees").insert({
    id: nanoid(), meeting_id: meetingId, person_id: "req_" + reqRow.id,
    name: reqRow.requester_name, email: reqRow.requester_email, status: "Accepted", token: nanoid(24),
  });
  await knex("requests").where({ id: reqRow.id }).update({ status: "Approved", meeting_id: meetingId });
  const dispatch = await dispatchInvites(meetingId).catch((e) => ({ error: String(e) }));
  res.json({ ok: true, meetingId, dispatch });
});

r.post("/:id/decline", requireAuth, async (req, res) => {
  await knex("requests").where({ id: req.params.id }).update({ status: "Declined" });
  res.json({ ok: true });
});

// Routing config
r.get("/config/routing", requireAuth, async (req, res) => {
  const rows = await knex("routing_config");
  const perLeader = {};
  let defaultRouting = "PA";
  rows.forEach((x) => { if (x.key === "default") defaultRouting = x.route_to; else perLeader[x.key] = x.route_to; });
  res.json({ defaultRouting, perLeader });
});
r.put("/config/routing", requireAuth, requireRole("admin", "leader"), async (req, res) => {
  const { key, routeTo } = req.body; // key = "default" or a leader id; routeTo = PA|Leader|default
  if (routeTo === "default" && key !== "default") {
    await knex("routing_config").where({ key }).del();
  } else {
    const exists = await knex("routing_config").where({ key }).first();
    if (exists) await knex("routing_config").where({ key }).update({ route_to: routeTo });
    else await knex("routing_config").insert({ key, route_to: routeTo });
  }
  res.json({ ok: true });
});

export { routeFor };
export default r;
