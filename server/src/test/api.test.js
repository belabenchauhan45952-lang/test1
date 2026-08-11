import { createApp } from "../index.js";
import { migrate } from "../db/migrate.js";
import { knex } from "../db/knex.js";

const BASE = "http://127.0.0.1:4111";
let server;
const results = [];
function check(name, cond, extra = "") { results.push({ name, pass: !!cond, extra }); if (!cond) console.log("FAIL:", name, extra); }

async function api(path, opts = {}, dev = "ceo@paruluniversity.ac.in") {
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (dev) headers["X-Dev-User"] = dev;
  const res = await fetch(BASE + path, { ...opts, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function run() {
  await migrate();
  const app = createApp();
  await new Promise((r) => { server = app.listen(4111, r); });

  // health
  let r = await api("/health", {}, null);
  check("health ok", r.json.ok === true);

  // auth: password login (seeded)
  r = await api("/auth/password", { method: "POST", body: { email: "ceo@paruluniversity.ac.in", password: "changeme123" } }, null);
  check("password login returns token", !!r.json.token, JSON.stringify(r.json).slice(0, 120));
  const token = r.json.token;
  check("login role admin", r.json.user?.role === "admin");

  // directory tree with JWT
  r = await api("/directory", { headers: { Authorization: `Bearer ${token}` } }, null);
  check("directory has 4 campuses", r.json.campuses?.length === 4);
  const vad = r.json.campuses.find((c) => c.name === "Vadodara");
  const office = vad.sections.find((s) => s.name === "University Office");
  check("VPs present in office", office.people.filter((p) => p.role === "Vice President").length === 3);
  check("removed users gone", !office.people.some((p) => /Shalin Brahmbhatt|Niraj Tevar/.test(p.name)));

  // leaders + groups
  r = await api("/directory/leaders");
  const leaders = r.json.leaders;
  check("leaders include VPs", leaders.some((l) => l.role === "Vice President"));
  const provost = leaders.find((l) => /provost/i.test(l.role));
  const dhruvil = leaders.find((l) => /Dhruvil/.test(l.name));
  r = await api("/directory/groups");
  check("groups has deans", r.json.groups.some((g) => g.id === "g_deans" && g.memberIds.length > 0));

  // people pool
  r = await api("/directory/people");
  const people = r.json.people;
  const kunjal = people.find((p) => /Kunjal/.test(p.name));

  // create meeting hosted by Provost with two attendees (one with mobile+email)
  r = await api("/meetings", { method: "POST", body: {
    title: "Admissions review", hostId: provost.id, hostName: provost.name,
    date: "2026-08-20", start: "14:00", durationMin: 30, location: "Conf Room, Admin Block",
    attendees: [
      { personId: dhruvil.id, name: dhruvil.name, mobile: dhruvil.mobile, email: dhruvil.email },
      { personId: kunjal.id, name: kunjal.name, mobile: kunjal.mobile, email: kunjal.email },
    ],
  }});
  check("meeting created", !!r.json.id, JSON.stringify(r.json).slice(0,160));
  const meetingId = r.json.id;
  check("dispatch returns per-attendee results", Array.isArray(r.json.dispatch?.results) && r.json.dispatch.results.length === 2);
  check("dispatch skipped when wa/email off", r.json.dispatch.results[0].email?.skipped === true || r.json.dispatch.results[0].whatsapp?.skipped === true);

  // list meetings for the day filtered by leader
  r = await api(`/meetings?date=2026-08-20&leaderId=${provost.id}`);
  check("meeting listed for leader/day", r.json.meetings.length === 1 && r.json.meetings[0].attendees.length === 2);
  const tok = r.json.meetings[0].attendees[0].token;
  check("attendee has rsvp token", !!tok);

  // RSVP accept via token (public, no auth)
  r = await api(`/rsvp/${tok}`, { method: "POST", body: { status: "Accepted" } }, null);
  check("rsvp accept ok", r.json.ok === true && r.json.status === "Accepted");
  r = await api(`/meetings?date=2026-08-20&leaderId=${provost.id}`);
  check("status reflected after rsvp", r.json.meetings[0].attendees.find((a) => a.token === tok).status === "Accepted");

  // conflict detection: second overlapping meeting for same host
  await api("/meetings", { method: "POST", body: { title: "Clash", hostId: provost.id, hostName: provost.name, date: "2026-08-20", start: "14:15", durationMin: 30, attendees: [] } });
  r = await api(`/meetings?date=2026-08-20`);
  check("conflicts detected", r.json.conflicts.length >= 2);

  // availability: mark provost away for a week -> flags hosted meetings
  r = await api("/availability", { method: "POST", body: { leaderId: provost.id, from: "2026-08-19", to: "2026-08-25", note: "Travelling" } });
  check("availability added and flagged", r.json.flagged >= 2, JSON.stringify(r.json));
  r = await api(`/availability?leaderId=${provost.id}`);
  check("availability listed", r.json.unavail.length === 1);

  // proposals for the flagged meeting skip unavailable days
  r = await api(`/availability/proposals/${meetingId}`);
  check("proposals skip away window", r.json.proposals.every((p) => p.date > "2026-08-25"), JSON.stringify(r.json.proposals));

  // routing config
  r = await api("/requests/config/routing");
  check("default routing PA", r.json.defaultRouting === "PA");
  await api("/requests/config/routing", { method: "PUT", body: { key: dhruvil.id, routeTo: "Leader" } });
  r = await api("/requests/config/routing");
  check("per-leader routing saved", r.json.perLeader[dhruvil.id] === "Leader");

  // public request routed per config
  r = await api("/public/requests", { method: "POST", body: {
    requesterName: "Rahul Mehta", requesterEmail: "rahul@gmail.com", leaderId: dhruvil.id,
    date: "2026-08-21", start: "11:00", subject: "Research collaboration", reason: "MoU discussion",
  }}, null);
  check("public request created", !!r.json.id && r.json.routedTo === "Leader", JSON.stringify(r.json));
  const reqId = r.json.id;

  // internal inbox lists it; approve -> creates meeting
  r = await api("/requests");
  check("request in inbox", r.json.requests.some((x) => x.id === reqId && x.status === "Pending"));
  r = await api(`/requests/${reqId}/approve`, { method: "POST", body: {} });
  check("request approved -> meeting", !!r.json.meetingId);
  r = await api("/requests");
  check("request now approved", r.json.requests.find((x) => x.id === reqId).status === "Approved");

  // voice parse (heuristic fallback, no Sarvam/Claude keys)
  r = await api("/voice/parse", { method: "POST", body: { text: "Schedule with Dhruvil today at 4, bring his media crew, and involve Kunjal", currentLeaderId: provost.id } });
  check("voice parse returns draft", !!r.json.draft, JSON.stringify(r.json).slice(0,160));
  check("voice resolved dhruvil+kunjal", r.json.draft.attendeeIds.includes(dhruvil.id) && r.json.draft.attendeeIds.includes(kunjal.id), JSON.stringify(r.json.draft));
  check("voice parsed 4pm", r.json.draft.start === "16:00", r.json.draft.start);

  // templates: list, edit, preview, and confirm email uses edited copy
  r = await api("/templates");
  check("templates listed (email+whatsapp)", r.json.templates?.length >= 2 && r.json.placeholders.includes("attendeeName"));
  r = await api("/templates/invite_email", { method: "PUT", body: { subject: "Invite: {{subject}}", body: "Namaste {{attendeeName}}, meeting on {{when}} at {{venue}}." } });
  check("template updated", r.json.ok === true);
  r = await api("/templates/invite_email/preview", { method: "POST", body: {} });
  check("preview renders placeholders", /Namaste Dr\. Kunjal/.test(r.json.body) && /Invite:/.test(r.json.subject), JSON.stringify(r.json).slice(0, 160));

  // non-admin cannot edit templates
  r = await api("/templates", { method: "GET" }, "pa.provost@paruluniversity.ac.in");
  check("pa forbidden from templates", r.status === 403);

  // done
  await new Promise((res) => server.close(res));
  await knex.destroy();

  const passed = results.filter((x) => x.pass).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  results.filter((x) => !x.pass).forEach((x) => console.log("  FAIL:", x.name, x.extra));
  process.exit(passed === results.length ? 0 : 1);
}

run().catch((e) => { console.error(e); process.exit(1); });
