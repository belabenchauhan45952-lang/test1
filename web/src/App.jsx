import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Search, Plus, Trash2, Phone, Mail, ChevronDown, ChevronRight, ChevronLeft,
  Building2, Users, X, Pencil, Check, CalendarDays, Send, Copy, Mic, MicOff,
  Plane, Inbox, Globe, Settings, Sparkles, Eye, Clock, UserPlus, ArrowRight, LogIn, LogOut, AlertCircle,
} from "lucide-react";
import { api } from "./api.js";
import {
  PLUM, PLUM_SOFT, inp, primaryBtn, ghostBtn, navBtn, miniBtn, Modal, Chip, ChipLabel, FieldRow, Tag,
  firstName, initials, toMin, fmtTime, prettyDate, shiftDate, todayISO,
  STATUS_STYLE, RESP_STYLE, DURATIONS, SUBJECTS,
} from "./ui.jsx";

const mapMeeting = (m) => ({
  id: m.id, title: m.title, hostId: m.host_id, hostName: m.host_name, date: m.date, start: m.start,
  durationMin: m.duration_min, location: m.location, notes: m.notes, needsReschedule: !!m.needs_reschedule,
  attendees: (m.attendees || []).map((a) => ({ personId: a.person_id, name: a.name, mobile: a.mobile, email: a.email, status: a.status, token: a.token })),
});
const endMin = (m) => toMin(m.start) + (m.durationMin || 30);

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [publicMode] = useState(() => new URLSearchParams(location.search).get("book") === "1");
  useEffect(() => {
    if (publicMode) { setBooting(false); return; }
    api.me().then((r) => setUser(r.user)).catch(() => setUser(null)).finally(() => setBooting(false));
  }, [publicMode]);
  if (publicMode) return <PublicBooking />;
  if (booting) return <Center>Loading…</Center>;
  if (!user) return <Login onLogin={setUser} />;
  return <Main user={user} onLogout={() => { localStorage.removeItem("pulead_token"); localStorage.removeItem("pulead_dev_user"); setUser(null); }} onBook={() => { location.search = "?book=1"; }} />;
}
function Center({ children }) { return <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "system-ui", color: "#888" }}>{children}</div>; }

function Login({ onLogin }) {
  const [email, setEmail] = useState("ceo@paruluniversity.ac.in");
  const [password, setPassword] = useState("changeme123");
  const [err, setErr] = useState(""); const [status, setStatus] = useState(null);
  useEffect(() => { api.status().then(setStatus).catch(() => {}); }, []);
  const pwLogin = async () => { try { const r = await api.loginPassword(email, password); localStorage.setItem("pulead_token", r.token); onLogin(r.user); } catch { setErr("Login failed. Check email and password."); } };
  const devLogin = (e) => { localStorage.setItem("pulead_dev_user", e); location.reload(); };
  return (
    <div style={{ minHeight: "100vh", background: "#f6f5f3", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Segoe UI', system-ui, sans-serif", padding: 20 }}>
      <div style={{ background: "#fff", borderRadius: 16, boxShadow: "0 12px 40px rgba(0,0,0,0.1)", width: "100%", maxWidth: 400, overflow: "hidden" }}>
        <div style={{ background: PLUM, color: "#fff", padding: "22px 24px" }}><div style={{ fontSize: 18, fontWeight: 700 }}>Parul University Leadership</div><div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>Directory, scheduler and appointments</div></div>
        <div style={{ padding: 24 }}>
          {status?.integrations?.google ? <div id="g_signin" style={{ marginBottom: 16 }} /> : <div style={{ fontSize: 12.5, color: "#9a929f", marginBottom: 16, textAlign: "center" }}>Google sign in activates once GOOGLE_CLIENT_ID is configured.</div>}
          <ChipLabel>Sign in with email</ChipLabel>
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" style={{ ...inp, marginBottom: 8 }} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" style={{ ...inp, marginBottom: 12 }} />
          {err && <div style={{ color: "#b0322b", fontSize: 12.5, marginBottom: 10 }}>{err}</div>}
          <button onClick={pwLogin} style={{ ...primaryBtn, width: "100%", justifyContent: "center" }}><LogIn size={16} />Sign in</button>
          <div style={{ marginTop: 18, borderTop: "1px solid #f0ebec", paddingTop: 14 }}>
            <ChipLabel>Quick dev sign in (disable in production)</ChipLabel>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Chip onClick={() => devLogin("ceo@paruluniversity.ac.in")}>Admin (CEO)</Chip>
              <Chip onClick={() => devLogin("provost@paruluniversity.ac.in")}>Leader (Provost)</Chip>
              <Chip onClick={() => devLogin("pa.provost@paruluniversity.ac.in")}>PA</Chip>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Main({ user, onLogout, onBook }) {
  const [tab, setTab] = useState("directory");
  const [pendingReq, setPendingReq] = useState(0);
  useEffect(() => { api.requests().then((r) => setPendingReq(r.requests.filter((x) => x.status === "Pending").length)).catch(() => {}); }, [tab]);
  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", background: "#f6f5f3", minHeight: "100vh", color: "#1c1c1e" }}>
      <div style={{ background: PLUM, color: "#fff", padding: "16px 20px 0" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div><div style={{ fontSize: 19, fontWeight: 700 }}>Parul University Leadership</div><div style={{ fontSize: 12.5, opacity: 0.8, marginTop: 2 }}>Directory, scheduler and appointments</div></div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}><span style={{ fontSize: 12.5, opacity: 0.9 }}>{user.name || user.email} · {user.role}</span><button onClick={onLogout} style={{ ...miniBtn("rgba(255,255,255,0.15)", false), padding: "6px 10px" }}><LogOut size={13} />Sign out</button></div>
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 14 }}>
            <TopTab active={tab === "directory"} onClick={() => setTab("directory")} icon={<Users size={15} />} label="Directory" />
            <TopTab active={tab === "schedule"} onClick={() => setTab("schedule")} icon={<CalendarDays size={15} />} label="Schedule" />
            <TopTab active={tab === "requests"} onClick={() => setTab("requests")} icon={<Inbox size={15} />} label="Requests" badge={pendingReq || null} />
            {user.role === "admin" && <TopTab active={tab === "templates"} onClick={() => setTab("templates")} icon={<Mail size={15} />} label="Templates" />}
          </div>
        </div>
      </div>
      {tab === "directory" && <DirectoryView user={user} />}
      {tab === "schedule" && <ScheduleView />}
      {tab === "requests" && <RequestsView onBook={onBook} />}
      {tab === "templates" && user.role === "admin" && <TemplatesView />}
    </div>
  );
}
function TopTab({ active, onClick, icon, label, badge }) {
  return <button onClick={onClick} style={{ border: "none", cursor: "pointer", padding: "10px 18px", fontSize: 14, fontWeight: 700, borderRadius: "9px 9px 0 0", display: "flex", alignItems: "center", gap: 7, background: active ? "#f6f5f3" : "rgba(255,255,255,0.1)", color: active ? PLUM : "#fff" }}>{icon}{label}{badge ? <span style={{ fontSize: 11, fontWeight: 700, background: active ? PLUM_SOFT : "rgba(255,255,255,0.2)", color: active ? PLUM : "#fff", borderRadius: 10, padding: "1px 7px" }}>{badge}</span> : null}</button>;
}

function DirectoryView({ user }) {
  const [tree, setTree] = useState(null); const [ci, setCi] = useState(0); const [q, setQ] = useState(""); const [expanded, setExpanded] = useState({});
  const load = useCallback(() => api.directory().then((r) => setTree(r.campuses)), []);
  useEffect(() => { load(); }, [load]);
  if (!tree) return <Center>Loading directory…</Center>;
  const campus = tree[ci] || tree[0];
  const match = (p) => { const t = q.toLowerCase(); return !t || p.name.toLowerCase().includes(t) || (p.institute || "").toLowerCase().includes(t) || (p.designation || "").toLowerCase().includes(t); };
  return (
    <div>
      <div style={{ background: PLUM, padding: "0 20px" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", display: "flex", gap: 4, flexWrap: "wrap", paddingTop: 6 }}>
          {tree.map((c, i) => <button key={c.id} onClick={() => setCi(i)} style={{ border: "none", cursor: "pointer", padding: "9px 16px", fontSize: 13.5, fontWeight: 600, borderRadius: "8px 8px 0 0", background: i === ci ? "#f6f5f3" : "rgba(255,255,255,0.12)", color: i === ci ? PLUM : "#fff", display: "flex", alignItems: "center", gap: 6 }}><Building2 size={14} />{c.name}<span style={{ fontSize: 11, fontWeight: 700, opacity: 0.7, background: i === ci ? PLUM_SOFT : "rgba(255,255,255,0.15)", color: i === ci ? PLUM : "#fff", borderRadius: 10, padding: "1px 7px" }}>{c.sections.reduce((n, s) => n + s.people.length, 0)}</span></button>)}
        </div>
      </div>
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "16px 20px 60px" }}>
        <div style={{ position: "relative", marginBottom: 16 }}><Search size={16} style={{ position: "absolute", left: 11, top: 11, color: "#9a929f" }} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, institute, designation" style={{ ...inp, paddingLeft: 34 }} /></div>
        {campus.sections.map((s) => { const visible = s.people.filter(match); if (visible.length === 0 && q) return null; return (
          <div key={s.id} style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: PLUM, margin: "0 0 8px" }}>{s.name} <span style={{ fontSize: 12, color: "#9a929f" }}>{visible.length}</span></h3>
            <div style={{ display: "grid", gap: 8 }}>{visible.map((p) => <PersonCard key={p.id} person={p} expanded={!!expanded[p.id]} onToggle={() => setExpanded((e) => ({ ...e, [p.id]: !e[p.id] }))} canEdit={user.role === "admin"} onSaved={load} />)}</div>
          </div>
        ); })}
      </div>
    </div>
  );
}
function PersonCard({ person, expanded, onToggle, canEdit, onSaved }) {
  const s = STATUS_STYLE[person.status] || STATUS_STYLE["Active"];
  const [editing, setEditing] = useState(false); const [f, setF] = useState(person);
  const save = async () => { await api.updatePerson(person.id, f); setEditing(false); onSaved && onSaved(); };
  const del = async () => { if (confirm("Remove this person?")) { await api.deletePerson(person.id); onSaved && onSaved(); } };
  if (editing) return (
    <div style={{ background: "#fff", borderRadius: 11, border: "1px solid #eee6e8", padding: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>{[["name", "Name", true], ["role", "Role", false], ["status", "Status", false], ["designation", "Designation", true], ["institute", "Institute", true], ["mobile", "Mobile", false], ["email", "Email", false]].map(([k, lbl, span]) => <label key={k} style={{ gridColumn: span ? "1 / -1" : "auto" }}><span style={{ fontSize: 10.5, fontWeight: 700, color: "#9a929f", textTransform: "uppercase" }}>{lbl}</span><input value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} style={{ ...inp, marginTop: 3 }} /></label>)}</div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 10 }}><button onClick={del} style={miniBtn("#d94b42", true)}><Trash2 size={13} />Delete</button><button onClick={() => setEditing(false)} style={ghostBtn}>Cancel</button><button onClick={save} style={primaryBtn}><Check size={15} />Save</button></div>
    </div>
  );
  return (
    <div style={{ background: "#fff", borderRadius: 11, border: "1px solid #eee6e8", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
        <div onClick={onToggle} style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, cursor: "pointer", minWidth: 0 }}>
          <div style={{ width: 38, height: 38, borderRadius: 9, flexShrink: 0, background: PLUM_SOFT, color: PLUM, fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center" }}>{initials(person.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span style={{ fontWeight: 650, fontSize: 14 }}>{person.name}</span><span style={{ fontSize: 11, fontWeight: 700, color: PLUM, background: PLUM_SOFT, borderRadius: 5, padding: "1px 7px" }}>{person.role}</span><span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: s.fg, background: s.bg, borderRadius: 5, padding: "1px 7px" }}><span style={{ width: 6, height: 6, borderRadius: 6, background: s.dot }} />{person.status}</span></div>
            <div style={{ fontSize: 12.5, color: "#6b6570", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{person.institute}</div>
          </div>
        </div>
        {person.mobile && <a href={`tel:${person.mobile}`} style={{ color: PLUM, display: "flex" }}><Phone size={16} /></a>}
        {canEdit && <button onClick={() => { setF(person); setEditing(true); }} style={{ ...miniBtn(PLUM, true), padding: "5px 8px" }}><Pencil size={12} /></button>}
        <div onClick={onToggle} style={{ cursor: "pointer" }}>{expanded ? <ChevronDown size={17} color="#b3aab5" /> : <ChevronRight size={17} color="#b3aab5" />}</div>
      </div>
      {expanded && <div style={{ padding: "0 14px 14px 64px", fontSize: 13 }}><div style={{ borderTop: "1px solid #f1ecee", paddingTop: 10, display: "grid", gap: 6 }}>{person.designation && <Detail k="Designation" v={person.designation} />}{person.mobile && <Detail k="Mobile" v={<a href={`tel:${person.mobile}`} style={{ color: PLUM }}>{person.mobile}</a>} />}{person.email && <Detail k="Email" v={<a href={`mailto:${person.email}`} style={{ color: PLUM }}>{person.email}</a>} />}</div></div>}
    </div>
  );
}
function Detail({ k, v }) { return <div style={{ display: "flex", gap: 10 }}><span style={{ color: "#9a929f", minWidth: 100 }}>{k}</span><span style={{ color: "#38333b", wordBreak: "break-word" }}>{v}</span></div>; }

function ScheduleView() {
  const [leaders, setLeaders] = useState([]); const [pool, setPool] = useState([]); const [groups, setGroups] = useState([]);
  const [leaderId, setLeaderId] = useState("all"); const [date, setDate] = useState(todayISO());
  const [meetings, setMeetings] = useState([]); const [conflicts, setConflicts] = useState([]); const [unavail, setUnavail] = useState([]);
  const [quick, setQuick] = useState(false); const [voice, setVoice] = useState(false); const [avail, setAvail] = useState(false);
  const [detailId, setDetailId] = useState(null); const [preview, setPreview] = useState(null);
  useEffect(() => { api.leaders().then((r) => { setLeaders(r.leaders); setLeaderId((id) => id === "all" ? (r.leaders[0]?.id || "all") : id); }); api.people().then((r) => setPool(r.people)); api.groups().then((r) => setGroups(r.groups)); }, []);
  const loadDay = useCallback(() => { const params = { date }; if (leaderId !== "all") params.leaderId = leaderId; api.meetings(params).then((r) => { setMeetings(r.meetings.map(mapMeeting)); setConflicts(r.conflicts); }); api.availability(leaderId !== "all" ? leaderId : undefined).then((r) => setUnavail(r.unavail)); }, [date, leaderId]);
  useEffect(() => { loadDay(); }, [loadDay]);
  const leaderObj = leaders.find((l) => l.id === leaderId);
  const leaderAway = leaderId !== "all" && unavail.some((u) => u.leader_id === leaderId && date >= u.from && date <= u.to);
  const detail = meetings.find((m) => m.id === detailId);
  const previewAtt = detail && preview && detail.attendees.find((a) => a.personId === preview);
  const onCreate = async (m) => { await api.createMeeting(m); setQuick(false); setVoice(false); setDate(m.date); if (m.hostId) setLeaderId(m.hostId); loadDay(); };
  return (
    <div>
      <div style={{ background: PLUM, padding: "0 20px 12px" }}>
        <div style={{ maxWidth: 1080, margin: "0 auto", display: "flex", gap: 6, flexWrap: "wrap", paddingTop: 8 }}>
          <LeaderChip active={leaderId === "all"} onClick={() => setLeaderId("all")} label="All leaders" />
          {leaders.map((l) => <LeaderChip key={l.id} active={leaderId === l.id} onClick={() => setLeaderId(l.id)} label={firstName(l.name)} sub={l.role} />)}
        </div>
      </div>
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "16px 20px 60px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <button onClick={() => setDate(shiftDate(date, -1))} style={navBtn}><ChevronLeft size={18} /></button>
          <div style={{ fontWeight: 700, fontSize: 15.5, minWidth: 190, textAlign: "center" }}>{prettyDate(date)}</div>
          <button onClick={() => setDate(shiftDate(date, 1))} style={navBtn}><ChevronRight size={18} /></button>
          <button onClick={() => setDate(todayISO())} style={{ ...miniBtn(PLUM, true), padding: "7px 12px" }}>Today</button>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ padding: "8px 10px", borderRadius: 8, border: "1px solid #e2ddd9", fontSize: 13 }} />
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, flexWrap: "wrap" }}>
            {leaderId !== "all" && <button onClick={() => setAvail(true)} style={{ ...ghostBtn, padding: "9px 13px", color: leaderAway ? "#b0322b" : "#6b6570", borderColor: leaderAway ? "#f0c3bf" : "#e2ddd9" }}><Plane size={15} />Availability</button>}
            <button onClick={() => setVoice(true)} style={{ ...ghostBtn, padding: "9px 13px" }}><Mic size={15} />Voice</button>
            <button onClick={() => setQuick(true)} style={primaryBtn}><Sparkles size={16} />Quick schedule</button>
          </div>
        </div>
        {leaderAway && <div style={{ background: "#fdecec", border: "1px solid #f3c9c5", color: "#b0322b", borderRadius: 10, padding: "10px 14px", fontSize: 13, display: "flex", gap: 8, alignItems: "center", marginBottom: 12, fontWeight: 600 }}><Plane size={16} />{firstName(leaderObj?.name)} is marked unavailable on this date.</div>}
        {meetings.length === 0 ? <div style={{ padding: 30, textAlign: "center", color: "#9a929f", fontSize: 13.5, background: "#fff", borderRadius: 12, border: "1px dashed #e2ddd9" }}>Nothing scheduled. Use Quick schedule to add one.</div> : <div style={{ display: "grid", gap: 10 }}>{meetings.map((m) => <MeetingRow key={m.id} mtg={m} conflict={conflicts.includes(m.id)} onOpen={() => setDetailId(m.id)} />)}</div>}
      </div>
      {quick && <ReviewAndSend heading="Quick schedule" draft={{ hostId: leaderId === "all" ? leaders[0]?.id : leaderId, date, start: null, durationMin: 30, title: "", location: "Conf Room, Admin Block", attendeeIds: [] }} pool={pool} leaders={leaders} groups={groups} existing={meetings} onClose={() => setQuick(false)} onConfirm={onCreate} />}
      {voice && <VoiceSchedule pool={pool} leaders={leaders} groups={groups} existing={meetings} currentLeaderId={leaderId === "all" ? leaders[0]?.id : leaderId} onClose={() => setVoice(false)} onConfirm={onCreate} />}
      {avail && leaderObj && <AvailabilityModal leader={leaderObj} date={date} meetings={meetings} unavail={unavail} onClose={() => setAvail(false)} onChanged={loadDay} />}
      {detail && <MeetingDetail mtg={detail} onClose={() => setDetailId(null)} onChanged={loadDay} onPreview={(pid) => setPreview(pid)} />}
      {detail && previewAtt && <InvitePreview mtg={detail} attendee={previewAtt} onClose={() => setPreview(null)} onResponded={loadDay} />}
    </div>
  );
}
function LeaderChip({ active, onClick, label, sub }) { return <button onClick={onClick} style={{ border: "none", cursor: "pointer", borderRadius: 8, padding: "7px 12px", background: active ? "#fff" : "rgba(255,255,255,0.12)", color: active ? PLUM : "#fff", fontSize: 12.5, fontWeight: 600, display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.25 }}><span>{label}</span>{sub && <span style={{ fontSize: 10, opacity: 0.7 }}>{sub}</span>}</button>; }
function MeetingRow({ mtg, conflict, onOpen }) {
  const counts = mtg.attendees.reduce((a, x) => { a[x.status] = (a[x.status] || 0) + 1; return a; }, {});
  return (
    <button onClick={onOpen} style={{ textAlign: "left", cursor: "pointer", background: "#fff", width: "100%", border: conflict ? "1.5px solid #e08a1e" : "1px solid #eee6e8", borderRadius: 12, padding: "12px 14px", display: "flex", gap: 14, alignItems: "stretch" }}>
      <div style={{ textAlign: "center", minWidth: 74, borderRight: "1px solid #f1ecee", paddingRight: 12, display: "flex", flexDirection: "column", justifyContent: "center" }}><div style={{ fontWeight: 800, color: PLUM, fontSize: 14 }}>{fmtTime(toMin(mtg.start))}</div><div style={{ fontSize: 11, color: "#9a929f" }}>{mtg.durationMin}m</div></div>
      <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 650, fontSize: 14.5 }}>{mtg.title}</div><div style={{ fontSize: 12.5, color: "#6b6570", marginTop: 2 }}>{mtg.hostName}{mtg.location ? ` · ${mtg.location}` : ""}</div><div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}><Tag icon={<Users size={12} />}>{mtg.attendees.length} invited</Tag>{counts["Accepted"] > 0 && <Tag tone="#1b7f43" bg="#e7f5ec">{counts["Accepted"]} accepted</Tag>}{mtg.needsReschedule && <Tag tone="#b0322b" bg="#fdecec"><Plane size={12} /> needs reschedule</Tag>}{conflict && <Tag tone="#a5620a" bg="#fff4e5"><AlertCircle size={12} /> clashes</Tag>}</div></div>
      <ChevronRight size={18} color="#b3aab5" style={{ alignSelf: "center" }} />
    </button>
  );
}
function nextFree(existing, date, dur = 30) { const busy = existing.filter((m) => m.date === date).map((m) => [toMin(m.start), endMin(m)]); for (let s = 9 * 60; s + dur <= 18 * 60 + 30; s += 15) if (!busy.some(([bs, be]) => s < be && bs < s + dur)) return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; return "14:00"; }
function ReviewAndSend({ draft, pool, leaders, groups, existing, onClose, onConfirm, heading = "Review and send" }) {
  const [hostId, setHostId] = useState(draft.hostId || leaders[0]?.id);
  const [date, setDate] = useState(draft.date || todayISO());
  const [start, setStart] = useState(draft.start || nextFree(existing, draft.date || todayISO()));
  const [durationMin, setDurationMin] = useState(draft.durationMin || 30);
  const [subject, setSubject] = useState(draft.title || "");
  const [location, setLocation] = useState(draft.location || "Conf Room, Admin Block");
  const [ids, setIds] = useState(draft.attendeeIds || []); const [picking, setPicking] = useState(false);
  const host = pool.find((p) => p.id === hostId) || leaders.find((l) => l.id === hostId);
  const free = nextFree(existing, date);
  const slots = Array.from(new Set([free, "10:00", "11:30", "14:00", "15:30", "16:30"]));
  const days = [{ label: "Today", v: todayISO() }, { label: "Tomorrow", v: shiftDate(todayISO(), 1) }, { label: prettyDate(shiftDate(todayISO(), 2)).split(",")[0], v: shiftDate(todayISO(), 2) }];
  const dm = { date, start, durationMin };
  const clash = existing.filter((m) => m.hostId === hostId && m.date === date && toMin(m.start) < endMin(dm) && toMin(dm.start) < endMin(m));
  const toggle = (id) => setIds((a) => a.includes(id) ? a.filter((x) => x !== id) : [...a, id]);
  const sentence = () => { const names = ids.slice(0, 3).map((id) => firstName(pool.find((p) => p.id === id)?.name || "")); const extra = ids.length > 3 ? ` and ${ids.length - 3} more` : ""; return `${subject || "Meeting"} with ${names.length ? names.join(", ") + extra : "no one yet"}, ${prettyDate(date)} at ${fmtTime(toMin(start))}, ${location || "venue TBD"}.`; };
  const confirm = () => { if (!ids.length) { alert("Add at least one person."); return; } const attendees = ids.map((id) => { const p = pool.find((x) => x.id === id); return { personId: id, name: p?.name, mobile: p?.mobile, email: p?.email, status: "Pending" }; }); onConfirm({ title: subject || "Meeting", hostId, hostName: host?.name || "", date, start, durationMin, location, notes: "", attendees }); };
  return (
    <Modal onClose={onClose} title={heading} wide>
      <div style={{ background: PLUM_SOFT, borderRadius: 10, padding: "12px 14px", fontSize: 14.5, color: PLUM, fontWeight: 600, marginBottom: 14, lineHeight: 1.4 }}>{sentence()}</div>
      <ChipLabel>Who</ChipLabel>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>{leaders.map((l) => <Avatar key={l.id} name={l.name} active={ids.includes(l.id)} onClick={() => toggle(l.id)} />)}<button onClick={() => setPicking(true)} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3, cursor: "pointer", border: "1px dashed #cdbfd0", background: "#fff", width: 46, height: 46, borderRadius: 12, color: PLUM }}><UserPlus size={18} /></button></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>{groups.map((g) => { const allIn = g.memberIds.length && g.memberIds.every((id) => ids.includes(id)); return <Chip key={g.id} active={allIn} onClick={() => setIds((a) => allIn ? a.filter((x) => !g.memberIds.includes(x)) : [...new Set([...a, ...g.memberIds])])}><Users size={12} /> {g.name} ({g.memberIds.length})</Chip>; })}</div>
      {ids.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "8px 0 14px" }}>{ids.map((id) => { const pp = pool.find((x) => x.id === id); return <span key={id} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, background: "#faf9f8", border: "1px solid #eee6e8", borderRadius: 6, padding: "3px 8px", fontWeight: 600 }}>{pp?.name}<X size={12} style={{ cursor: "pointer" }} onClick={() => toggle(id)} /></span>; })}</div>}
      <ChipLabel>Convened by</ChipLabel>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>{leaders.map((l) => <Chip key={l.id} active={hostId === l.id} onClick={() => setHostId(l.id)}>{firstName(l.name)} · {l.role}</Chip>)}</div>
      <ChipLabel>Subject</ChipLabel>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>{SUBJECTS.map((sj) => <Chip key={sj} active={subject === sj} onClick={() => setSubject(sj)}>{sj}</Chip>)}<input value={SUBJECTS.includes(subject) ? "" : subject} onChange={(e) => setSubject(e.target.value)} placeholder="or type" style={{ ...inp, width: 120, padding: "6px 10px" }} /></div>
      <ChipLabel>When</ChipLabel>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>{days.map((d) => <Chip key={d.v} active={date === d.v} onClick={() => setDate(d.v)}>{d.label}</Chip>)}<input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ ...inp, width: 150, padding: "6px 10px" }} /></div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>{slots.map((sl) => <Chip key={sl} active={start === sl} onClick={() => setStart(sl)}>{sl === free ? <><Sparkles size={12} /> Next free </> : null}{fmtTime(toMin(sl))}</Chip>)}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>{DURATIONS.map((d) => <Chip key={d} active={durationMin === d} onClick={() => setDurationMin(d)}>{d} min</Chip>)}</div>
      {clash.length > 0 && <div style={{ background: "#fff4e5", border: "1px solid #f0c887", color: "#a5620a", borderRadius: 8, padding: "9px 12px", fontSize: 12.5, display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}><AlertCircle size={15} /> {firstName(host?.name)} already has {clash.length} meeting(s) in this slot. You can still send.</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><button onClick={onClose} style={ghostBtn}>Cancel</button><button onClick={confirm} style={primaryBtn}><Send size={15} />Send invites</button></div>
      {picking && <AttendeePicker pool={pool} selected={ids} onClose={() => setPicking(false)} onDone={(x) => { setIds(x); setPicking(false); }} />}
    </Modal>
  );
}
function Avatar({ name, active, onClick }) { return <button onClick={onClick} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, cursor: "pointer", border: "none", background: "transparent", width: 62 }}><span style={{ width: 46, height: 46, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 15, position: "relative", background: active ? PLUM : PLUM_SOFT, color: active ? "#fff" : PLUM }}>{initials(name)}{active && <span style={{ position: "absolute", right: -3, bottom: -3, background: "#22a35a", borderRadius: 8, width: 16, height: 16, display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #fff" }}><Check size={9} color="#fff" /></span>}</span><span style={{ fontSize: 10.5, fontWeight: 600, color: "#38333b", textAlign: "center" }}>{firstName(name)}</span></button>; }
function AttendeePicker({ pool, selected, onClose, onDone }) {
  const [q, setQ] = useState(""); const [sel, setSel] = useState(new Set(selected));
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const filtered = pool.filter((p) => { const t = q.toLowerCase(); return !t || p.name.toLowerCase().includes(t) || (p.institute || "").toLowerCase().includes(t) || (p.role || "").toLowerCase().includes(t) || (p.campus || "").toLowerCase().includes(t); });
  const groups = {}; filtered.forEach((p) => { const k = `${p.campus} · ${p.section}`; (groups[k] = groups[k] || []).push(p); });
  return (
    <Modal onClose={onClose} title="Choose stakeholders" wide overlay2>
      <div style={{ position: "relative", marginBottom: 10 }}><Search size={16} style={{ position: "absolute", left: 11, top: 11, color: "#9a929f" }} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people" style={{ ...inp, paddingLeft: 34 }} /></div>
      <div style={{ maxHeight: 360, overflowY: "auto", display: "grid", gap: 12 }}>{Object.entries(groups).map(([k, ppl]) => <div key={k}><div style={{ fontSize: 11, fontWeight: 700, color: "#9a929f", textTransform: "uppercase", marginBottom: 5 }}>{k}</div><div style={{ display: "grid", gap: 4 }}>{ppl.map((p) => <label key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, cursor: "pointer", background: sel.has(p.id) ? PLUM_SOFT : "#faf9f8", border: "1px solid " + (sel.has(p.id) ? "#d9c9db" : "#f0ebec") }}><input type="checkbox" checked={sel.has(p.id)} onChange={() => toggle(p.id)} /><span style={{ flex: 1 }}><span style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</span><span style={{ fontSize: 11.5, color: "#6b6570", marginLeft: 6 }}>{p.role} · {p.institute}</span></span></label>)}</div></div>)}</div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}><span style={{ fontSize: 13, color: "#6b6570", fontWeight: 600 }}>{sel.size} selected</span><div style={{ display: "flex", gap: 8 }}><button onClick={onClose} style={ghostBtn}>Cancel</button><button onClick={() => onDone([...sel])} style={primaryBtn}><Check size={16} />Add selected</button></div></div>
    </Modal>
  );
}
function VoiceSchedule({ pool, leaders, groups, existing, currentLeaderId, onClose, onConfirm }) {
  const [text, setText] = useState(""); const [listening, setListening] = useState(false); const [draft, setDraft] = useState(null); const recRef = useRef(null);
  const supported = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const start = () => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return; const r = new SR(); r.lang = "en-IN"; r.interimResults = true; r.continuous = true; r.onresult = (e) => { let s = ""; for (let i = 0; i < e.results.length; i++) s += e.results[i][0].transcript; setText(s); }; r.onend = () => setListening(false); recRef.current = r; r.start(); setListening(true); };
  const stop = () => { recRef.current?.stop(); setListening(false); };
  const parse = async () => { if (!text.trim()) return; try { const r = await api.voiceParse(text, currentLeaderId); setDraft(r.draft); } catch { setDraft({ hostId: currentLeaderId, date: todayISO(), start: null, durationMin: 30, title: "", attendeeIds: [] }); } };
  if (draft) return <ReviewAndSend draft={draft} pool={pool} leaders={leaders} groups={groups} existing={existing} heading="Confirm what I understood" onClose={onClose} onConfirm={onConfirm} />;
  return (
    <Modal onClose={onClose} title="Voice scheduling">
      <div style={{ fontSize: 12.5, color: "#6b6570", marginBottom: 12 }}>Speak naturally, for example: "Schedule with Dhruvil today at 4, bring his media crew, and involve Kunjal."</div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, marginBottom: 14 }}><button onClick={listening ? stop : start} disabled={!supported} style={{ width: 84, height: 84, borderRadius: 50, border: "none", cursor: supported ? "pointer" : "not-allowed", background: listening ? "#d94b42" : (supported ? PLUM : "#cdbfd0"), color: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>{listening ? <MicOff size={30} /> : <Mic size={30} />}</button><span style={{ fontSize: 12, color: "#9a929f" }}>{listening ? "Listening… tap to stop" : supported ? "Tap to speak" : "Browser voice not available; type below"}</span></div>
      <ChipLabel>Transcript (edit if needed)</ChipLabel>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Or type your instruction here" style={{ ...inp, resize: "vertical", marginBottom: 6 }} />
      <div style={{ fontSize: 11, color: "#b3aab5", marginBottom: 14 }}>Server uses Sarvam for Gujarati, Hindi and English speech and Claude to read the instruction when configured; otherwise a rule based parser runs.</div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}><button onClick={onClose} style={ghostBtn}>Cancel</button><button onClick={parse} style={primaryBtn}><ArrowRight size={15} />Build the meeting</button></div>
    </Modal>
  );
}
function AvailabilityModal({ leader, date, meetings, unavail, onClose, onChanged }) {
  const hosted = meetings.filter((m) => m.hostId === leader.id && m.date === date);
  const periods = unavail.filter((u) => u.leader_id === leader.id);
  const [from, setFrom] = useState(date); const [to, setTo] = useState(shiftDate(date, 6)); const [note, setNote] = useState("Travelling"); const [proposals, setProposals] = useState({});
  const addPeriod = async () => { if (to < from) { alert("End before start."); return; } await api.addAvailability({ leaderId: leader.id, from, to, note }); onChanged(); };
  const removePeriod = async (id) => { await api.removeAvailability(id); onChanged(); };
  const move = async (mId, pr) => { await api.reschedule(mId, pr); onChanged(); };
  useEffect(() => { hosted.forEach((m) => api.proposals(m.id).then((r) => setProposals((p) => ({ ...p, [m.id]: r.proposals })))); /* eslint-disable-next-line */ }, [date]);
  return (
    <Modal onClose={onClose} title={`Availability · ${firstName(leader.name)}`} wide>
      {periods.length > 0 && <div style={{ marginBottom: 16 }}><ChipLabel>Marked unavailable</ChipLabel><div style={{ display: "grid", gap: 6 }}>{periods.map((u) => <div key={u.id} style={{ display: "flex", alignItems: "center", gap: 8, background: "#fdecec", border: "1px solid #f3c9c5", borderRadius: 8, padding: "8px 12px", fontSize: 13 }}><Plane size={14} color="#b0322b" /><span style={{ color: "#b0322b", fontWeight: 600 }}>{prettyDate(u.from)} to {prettyDate(u.to)}</span>{u.note && <span style={{ color: "#8a5652" }}>· {u.note}</span>}<X size={15} style={{ marginLeft: "auto", cursor: "pointer", color: "#b0322b" }} onClick={() => removePeriod(u.id)} /></div>)}</div></div>}
      <div style={{ border: "1px solid #eee6e8", borderRadius: 12, padding: 14, marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}><Plane size={16} color={PLUM} /><span style={{ fontWeight: 700, color: PLUM, fontSize: 14 }}>Out for a period</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}><FieldRow label="From"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={inp} /></FieldRow><FieldRow label="To"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={inp} /></FieldRow><FieldRow label="Reason"><input value={note} onChange={(e) => setNote(e.target.value)} style={inp} /></FieldRow></div>
        <button onClick={addPeriod} style={primaryBtn}><Plane size={15} />Mark unavailable for these dates</button>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 8 }}><CalendarDays size={16} color={PLUM} /><span style={{ fontWeight: 700, color: PLUM, fontSize: 14 }}>Out on {prettyDate(date)}</span></div>
      {hosted.length === 0 ? <div style={{ fontSize: 12.5, color: "#6b6570" }}>No meetings hosted on this day.</div> : <div style={{ display: "grid", gap: 10 }}>{hosted.map((m) => <div key={m.id} style={{ border: "1px solid #eee6e8", borderRadius: 10, padding: 12 }}><div style={{ fontWeight: 650, fontSize: 14 }}>{m.title}</div><div style={{ fontSize: 12.5, color: "#6b6570", marginBottom: 8 }}>was {fmtTime(toMin(m.start))} · {m.attendees.length} invited</div><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{(proposals[m.id] || []).map((pr, i) => <button key={i} onClick={() => move(m.id, pr)} style={{ ...miniBtn(PLUM, true), padding: "7px 11px" }}><Clock size={12} />{prettyDate(pr.date).split(",").slice(0, 2).join(",")} · {fmtTime(toMin(pr.start))}</button>)}</div></div>)}</div>}
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}><button onClick={onClose} style={primaryBtn}>Done</button></div>
    </Modal>
  );
}
function MeetingDetail({ mtg, onClose, onChanged, onPreview }) {
  const when = `${prettyDate(mtg.date)} · ${fmtTime(toMin(mtg.start))} to ${fmtTime(endMin(mtg))}`;
  const [dispatch, setDispatch] = useState(null);
  const setStatus = async (pid, status) => { await api.setAttendeeStatus(mtg.id, pid, status); onChanged(); };
  const notify = async () => { const r = await api.notify(mtg.id); setDispatch(r); };
  const del = async () => { if (confirm("Delete this meeting?")) { await api.deleteMeeting(mtg.id); onChanged(); onClose(); } };
  const waLink = (a) => { const n = (a.mobile || "").replace(/\D/g, ""); const num = n.length === 10 ? "91" + n : n; const msg = encodeURIComponent(`Dear ${a.name}, a meeting has been scheduled.\nSubject: ${mtg.title}\nWhen: ${when}\nVenue: ${mtg.location || "TBC"}\nConvened by: ${mtg.hostName}\nReply ACCEPT to confirm or CHANGE to reschedule.`); return num ? `https://wa.me/${num}?text=${msg}` : null; };
  return (
    <Modal onClose={onClose} title={mtg.title} wide>
      <div style={{ fontSize: 13, color: "#38333b", display: "grid", gap: 5, marginBottom: 14 }}><div><b style={{ color: "#9a929f", fontWeight: 600 }}>When </b>{when}</div><div><b style={{ color: "#9a929f", fontWeight: 600 }}>Host </b>{mtg.hostName}</div>{mtg.location && <div><b style={{ color: "#9a929f", fontWeight: 600 }}>Venue </b>{mtg.location}</div>}{mtg.notes && <div><b style={{ color: "#9a929f", fontWeight: 600 }}>Notes </b>{mtg.notes}</div>}</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}><div style={{ fontSize: 13, fontWeight: 700, color: PLUM }}>Stakeholders ({mtg.attendees.length})</div><button onClick={notify} style={{ ...miniBtn(PLUM, true), padding: "6px 10px" }}><Send size={13} />Resend invites</button></div>
      {dispatch && <div style={{ fontSize: 12, color: dispatch.ok ? "#1b7f43" : "#b0322b", marginBottom: 8 }}>{dispatch.ok ? "Invites dispatched (WhatsApp and email send only when those integrations are configured)." : "Dispatch reported an issue."}</div>}
      <div style={{ display: "grid", gap: 8, maxHeight: 320, overflowY: "auto" }}>{mtg.attendees.map((a) => { const rs = RESP_STYLE[a.status] || RESP_STYLE["Pending"]; const wa = waLink(a); return (
        <div key={a.personId} style={{ border: "1px solid #eee6e8", borderRadius: 10, padding: "10px 12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span style={{ fontWeight: 600, fontSize: 13.5 }}>{a.name}</span><span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: rs.fg, background: rs.bg, borderRadius: 5, padding: "1px 7px" }}><span style={{ width: 6, height: 6, borderRadius: 6, background: rs.dot }} />{a.status}</span><div style={{ marginLeft: "auto", display: "flex", gap: 6 }}><button onClick={() => onPreview(a.personId)} style={{ ...miniBtn(PLUM, true), padding: "5px 9px" }}><Eye size={12} />Preview</button>{wa && <a href={wa} target="_blank" rel="noreferrer" style={{ ...miniBtn("#25925a", false), padding: "5px 9px" }}><Send size={12} />WhatsApp</a>}{a.email && <a href={`mailto:${a.email}?subject=${encodeURIComponent("Meeting: " + mtg.title)}`} style={{ ...miniBtn(PLUM, true), padding: "5px 9px" }}><Mail size={12} />Email</a>}</div></div>
          <div style={{ display: "flex", gap: 5, marginTop: 8, flexWrap: "wrap" }}>{["Pending", "Accepted", "Change requested", "Declined"].map((r) => <button key={r} onClick={() => setStatus(a.personId, r)} style={{ cursor: "pointer", border: "1px solid " + (a.status === r ? "transparent" : "#e2ddd9"), background: a.status === r ? RESP_STYLE[r].dot : "#fff", color: a.status === r ? "#fff" : "#6b6570", borderRadius: 6, padding: "3px 9px", fontSize: 11.5, fontWeight: 600 }}>{r}</button>)}</div>
        </div>
      ); })}</div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18 }}><button onClick={del} style={{ ...miniBtn("#d94b42", false), padding: "9px 14px" }}><Trash2 size={14} />Delete meeting</button><button onClick={onClose} style={primaryBtn}>Done</button></div>
    </Modal>
  );
}
function InvitePreview({ mtg, attendee, onClose, onResponded }) {
  const when = `${prettyDate(mtg.date)} · ${fmtTime(toMin(mtg.start))} to ${fmtTime(endMin(mtg))}`; const [done, setDone] = useState(null);
  const respond = async (status) => { setDone(status); await api.setAttendeeStatus(mtg.id, attendee.personId, status); onResponded(); };
  return (
    <Modal onClose={onClose} title="Invitation preview" overlay2>
      <div style={{ fontSize: 12, color: "#9a929f", marginBottom: 10 }}>What {firstName(attendee.name)} sees in the email and WhatsApp message.</div>
      <div style={{ border: "1px solid #eee6e8", borderRadius: 12, overflow: "hidden" }}><div style={{ background: PLUM, color: "#fff", padding: "14px 16px" }}><div style={{ fontSize: 12, opacity: 0.85 }}>Meeting invitation</div><div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>{mtg.title}</div></div><div style={{ padding: "14px 16px", fontSize: 13.5, display: "grid", gap: 6 }}><div><b style={{ color: "#9a929f", fontWeight: 600 }}>When </b>{when}</div>{mtg.location && <div><b style={{ color: "#9a929f", fontWeight: 600 }}>Venue </b>{mtg.location}</div>}<div><b style={{ color: "#9a929f", fontWeight: 600 }}>Convened by </b>{mtg.hostName}</div></div><div style={{ display: "flex", gap: 8, padding: "0 16px 16px" }}>{done ? <div style={{ flex: 1, textAlign: "center", padding: 10, borderRadius: 9, background: done === "Accepted" ? "#e7f5ec" : "#fff4e5", color: done === "Accepted" ? "#1b7f43" : "#a5620a", fontWeight: 700, fontSize: 13.5 }}>{done === "Accepted" ? "You accepted. Host and PA notified." : "Reschedule requested. PA will reach out."}</div> : <><button onClick={() => respond("Accepted")} style={{ flex: 1, ...primaryBtn, justifyContent: "center", background: "#1b7f43" }}><Check size={16} />Accept</button><button onClick={() => respond("Change requested")} style={{ flex: 1, ...ghostBtn, justifyContent: "center" }}><Clock size={15} />Request reschedule</button></>}</div></div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}><button onClick={onClose} style={ghostBtn}>Close preview</button></div>
    </Modal>
  );
}
function RequestsView({ onBook }) {
  const [requests, setRequests] = useState([]); const [leaders, setLeaders] = useState([]); const [routing, setRouting] = useState({ defaultRouting: "PA", perLeader: {} });
  const load = useCallback(() => { api.requests().then((r) => setRequests(r.requests)); api.routing().then(setRouting); }, []);
  useEffect(() => { load(); api.leaders().then((r) => setLeaders(r.leaders)); }, [load]);
  const pending = requests.filter((r) => r.status === "Pending");
  const setDefault = async (v) => { await api.setRouting("default", v); load(); };
  const setLeader = async (id, v) => { await api.setRouting(id, v); load(); };
  const approve = async (id) => { await api.approveRequest(id); load(); };
  const decline = async (id) => { await api.declineRequest(id); load(); };
  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "18px 20px 60px" }}>
      <div style={{ background: "#fff", border: "1px solid #eee6e8", borderRadius: 12, padding: 16, marginBottom: 18 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}><Settings size={16} color={PLUM} /><span style={{ fontWeight: 700, color: PLUM, fontSize: 14 }}>Approval routing</span></div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}><span style={{ fontSize: 13, color: "#6b6570" }}>By default, requests go to</span><Chip active={routing.defaultRouting === "PA"} onClick={() => setDefault("PA")}>The PA / office</Chip><Chip active={routing.defaultRouting === "Leader"} onClick={() => setDefault("Leader")}>The leader directly</Chip></div>
        <div style={{ display: "grid", gap: 6 }}>{leaders.map((l) => { const cur = routing.perLeader?.[l.id] || "default"; return <div key={l.id} style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13, flexWrap: "wrap" }}><span style={{ minWidth: 210, fontWeight: 600 }}>{l.name} <span style={{ color: "#9a929f", fontWeight: 500 }}>· {l.role}</span></span>{[["default", "Use default"], ["PA", "PA / office"], ["Leader", "Leader"]].map(([v, lbl]) => <Chip key={v} active={cur === v} onClick={() => setLeader(l.id, v)}>{lbl}</Chip>)}</div>; })}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><Inbox size={17} color={PLUM} /><span style={{ fontWeight: 700, fontSize: 15, color: PLUM }}>Appointment requests</span>{pending.length > 0 && <span style={{ fontSize: 12, fontWeight: 700, background: PLUM_SOFT, color: PLUM, borderRadius: 10, padding: "1px 8px" }}>{pending.length} pending</span>}</div><button onClick={onBook} style={primaryBtn}><Globe size={16} />Open public booking</button></div>
      {requests.length === 0 ? <div style={{ padding: 30, textAlign: "center", color: "#9a929f", fontSize: 13.5, background: "#fff", borderRadius: 12, border: "1px dashed #e2ddd9" }}>No requests yet.</div> : <div style={{ display: "grid", gap: 10 }}>{requests.map((r) => { const st = r.status === "Pending" ? { bg: "#f1f0f2", fg: "#6b6570" } : r.status === "Approved" ? { bg: "#e7f5ec", fg: "#1b7f43" } : { bg: "#fdecec", fg: "#b0322b" }; return <div key={r.id} style={{ background: "#fff", border: "1px solid #eee6e8", borderRadius: 12, padding: "12px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span style={{ fontWeight: 650, fontSize: 14 }}>{r.subject}</span><span style={{ fontSize: 11, fontWeight: 700, color: st.fg, background: st.bg, borderRadius: 5, padding: "1px 8px" }}>{r.status}</span><span style={{ fontSize: 11, fontWeight: 600, color: PLUM, background: PLUM_SOFT, borderRadius: 5, padding: "1px 8px" }}>to {r.routed_to === "PA" ? "PA / office" : "leader"}</span></div><div style={{ fontSize: 12.5, color: "#6b6570", marginTop: 4 }}>{r.requester_name} ({r.requester_email}) wants to meet <b style={{ color: "#38333b" }}>{r.leader_name}</b></div><div style={{ fontSize: 12.5, color: "#6b6570", marginTop: 2 }}>Preferred: {prettyDate(r.date)} at {fmtTime(toMin(r.start))}{r.reason ? ` · ${r.reason}` : ""}</div>{r.status === "Pending" && <div style={{ display: "flex", gap: 8, marginTop: 10 }}><button onClick={() => approve(r.id)} style={{ ...miniBtn("#1b7f43", false), padding: "7px 12px" }}><Check size={13} />Approve and schedule</button><button onClick={() => decline(r.id)} style={{ ...miniBtn("#d94b42", true), padding: "7px 12px" }}><X size={13} />Decline</button></div>}{r.status === "Approved" && <div style={{ fontSize: 12, color: "#1b7f43", marginTop: 8, fontWeight: 600 }}>Added to {firstName(r.leader_name)}'s calendar. Requester notified.</div>}</div>; })}</div>}
    </div>
  );
}
function TemplatesView() {
  const [templates, setTemplates] = useState([]); const [placeholders, setPlaceholders] = useState([]);
  const [sel, setSel] = useState(null); const [subject, setSubject] = useState(""); const [body, setBody] = useState("");
  const [preview, setPreview] = useState(null); const [saved, setSaved] = useState(false);
  const load = useCallback(() => api.templates().then((r) => { setTemplates(r.templates); setPlaceholders(r.placeholders); if (!sel && r.templates[0]) pick(r.templates[0]); }), [sel]);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  const pick = (t) => { setSel(t.key); setSubject(t.subject || ""); setBody(t.body || ""); setPreview(null); setSaved(false); };
  const current = templates.find((t) => t.key === sel);
  const save = async () => { await api.updateTemplate(sel, { subject: current?.channel === "email" ? subject : null, body }); setSaved(true); load(); };
  const reset = async () => { const r = await api.resetTemplate(sel); setSubject(r.template.subject || ""); setBody(r.template.body || ""); setPreview(null); load(); };
  const doPreview = async () => { const r = await api.previewTemplate(sel, { subject, body }); setPreview(r); };
  const insert = (ph) => setBody((b) => b + `{{${ph}}}`);

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "18px 20px 60px" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        {templates.map((t) => <button key={t.key} onClick={() => pick(t)} style={{ cursor: "pointer", border: "1px solid " + (sel === t.key ? PLUM : "#e2ddd9"), background: sel === t.key ? PLUM : "#fff", color: sel === t.key ? "#fff" : "#38333b", borderRadius: 9, padding: "9px 14px", fontSize: 13.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 7 }}>{t.channel === "email" ? <Mail size={14} /> : <Send size={14} />}{t.label}</button>)}
      </div>

      {current && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ background: "#fff", border: "1px solid #eee6e8", borderRadius: 12, padding: 16 }}>
            {current.channel === "email" && <div style={{ marginBottom: 12 }}><ChipLabel>Subject</ChipLabel><input value={subject} onChange={(e) => { setSubject(e.target.value); setSaved(false); }} style={inp} /></div>}
            <ChipLabel>Message body</ChipLabel>
            <textarea value={body} onChange={(e) => { setBody(e.target.value); setSaved(false); }} rows={12} style={{ ...inp, resize: "vertical", fontFamily: "inherit", lineHeight: 1.5 }} />
            <div style={{ marginTop: 10 }}>
              <ChipLabel>Insert a placeholder</ChipLabel>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{placeholders.map((ph) => <button key={ph} onClick={() => insert(ph)} style={{ cursor: "pointer", border: "1px solid #e2ddd9", background: "#faf9f8", color: PLUM, borderRadius: 6, padding: "3px 8px", fontSize: 11.5, fontWeight: 600, fontFamily: "monospace" }}>{`{{${ph}}}`}</button>)}</div>
            </div>
            {current.channel === "whatsapp" && <div style={{ marginTop: 12, background: "#fff8e6", border: "1px solid #f0d98a", borderRadius: 8, padding: "9px 12px", fontSize: 12, color: "#8a6d1a", lineHeight: 1.5 }}>This text drives the tappable WhatsApp link and is the wording to register as your approved template in Meta Business Manager. The automated Cloud API send uses the template you approve there with the same five fields.</div>}
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <button onClick={save} style={primaryBtn}><Check size={15} />Save</button>
              <button onClick={doPreview} style={ghostBtn}><Eye size={15} />Preview</button>
              <button onClick={reset} style={{ ...miniBtn("#6b6570", true), padding: "9px 12px" }}>Reset to default</button>
              {saved && <span style={{ alignSelf: "center", color: "#1b7f43", fontSize: 12.5, fontWeight: 600 }}>Saved</span>}
            </div>
          </div>

          <div style={{ background: "#fff", border: "1px solid #eee6e8", borderRadius: 12, padding: 16 }}>
            <ChipLabel>Preview with sample data</ChipLabel>
            {!preview ? <div style={{ color: "#9a929f", fontSize: 13, padding: "20px 0", textAlign: "center" }}>Tap Preview to see it filled in.</div> : (
              current.channel === "email" ? (
                <div style={{ border: "1px solid #eee6e8", borderRadius: 10, overflow: "hidden" }}>
                  <div style={{ background: PLUM, color: "#fff", padding: "12px 14px", fontSize: 14, fontWeight: 700 }}>{preview.subject}</div>
                  <div style={{ padding: "14px 16px", fontSize: 13.5, color: "#222", whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{preview.body}<div style={{ marginTop: 14, display: "flex", gap: 8 }}><span style={{ background: "#1b7f43", color: "#fff", padding: "8px 14px", borderRadius: 8, fontSize: 12.5, fontWeight: 600 }}>Accept</span><span style={{ background: "#fff", color: PLUM, border: "1px solid " + PLUM, padding: "8px 14px", borderRadius: 8, fontSize: 12.5, fontWeight: 600 }}>Request reschedule</span></div></div>
                </div>
              ) : (
                <div style={{ background: "#e5ddd5", borderRadius: 10, padding: 14 }}><div style={{ background: "#dcf8c6", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#222", whiteSpace: "pre-wrap", lineHeight: 1.5, boxShadow: "0 1px 1px rgba(0,0,0,0.1)" }}>{preview.body}</div></div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PublicBooking() {
  const [leaders, setLeaders] = useState([]); const [account, setAccount] = useState(null);
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [leaderId, setLeaderId] = useState("");
  const [date, setDate] = useState(shiftDate(todayISO(), 1)); const [start, setStart] = useState("11:00"); const [subject, setSubject] = useState(""); const [reason, setReason] = useState("");
  const [sent, setSent] = useState(null); const [err, setErr] = useState("");
  useEffect(() => { api.publicLeaders().then((r) => { setLeaders(r.leaders); setLeaderId(r.leaders[0]?.id || ""); }); }, []);
  const signIn = () => { setAccount({ name: "Rahul Mehta", email: "rahul.mehta@gmail.com" }); setName("Rahul Mehta"); setEmail("rahul.mehta@gmail.com"); };
  const submit = async () => { if (!name || !email || !subject) { setErr("Please add your name, email and subject."); return; } try { const r = await api.publicRequest({ requesterName: name, requesterEmail: email, leaderId, date, start, subject, reason }); setSent(r); } catch { setErr("Could not send. Try again."); } };
  return (
    <div style={{ minHeight: "100vh", background: "#f6f5f3", fontFamily: "'Segoe UI', system-ui, sans-serif", padding: 20 }}>
      <div style={{ maxWidth: 520, margin: "0 auto", background: "#fff", borderRadius: 16, overflow: "hidden", boxShadow: "0 12px 40px rgba(0,0,0,0.08)" }}>
        <div style={{ background: PLUM, color: "#fff", padding: "20px 22px" }}><div style={{ fontSize: 18, fontWeight: 700 }}>Request an appointment</div><div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 2 }}>Parul University leadership</div></div>
        <div style={{ padding: 22 }}>
          {sent ? <div style={{ textAlign: "center", padding: "10px 0" }}><div style={{ width: 54, height: 54, borderRadius: 30, background: "#e7f5ec", color: "#1b7f43", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}><Check size={26} /></div><div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Your request has been sent</div><div style={{ fontSize: 13, color: "#6b6570" }}>It has gone to {sent.routedTo === "PA" ? "the office" : "the leader"} for approval. You will be notified by email.</div></div> : <>
            {!account ? <div style={{ textAlign: "center", marginBottom: 16 }}><button onClick={signIn} style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "#fff", border: "1px solid #dadce0", borderRadius: 10, padding: "11px 18px", cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#3c4043" }}><Globe size={18} color="#4285F4" />Sign in with Google</button><div style={{ margin: "14px 0", fontSize: 12, color: "#9a929f" }}>or enter your details</div><div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" style={inp} /><input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" style={inp} /></div></div> : <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#f1f7f3", border: "1px solid #cfe6d8", borderRadius: 8, padding: "8px 12px", marginBottom: 14, fontSize: 13 }}><Check size={15} color="#1b7f43" />Signed in as <b>{account.name}</b></div>}
            <ChipLabel>Whom do you want to meet</ChipLabel>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>{leaders.map((l) => <Chip key={l.id} active={leaderId === l.id} onClick={() => setLeaderId(l.id)}>{firstName(l.name)} · {l.role}</Chip>)}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}><FieldRow label="Preferred date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inp} /></FieldRow><FieldRow label="Preferred time"><input type="time" value={start} onChange={(e) => setStart(e.target.value)} style={inp} /></FieldRow></div>
            <FieldRow label="Subject"><input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="What is it about" style={{ ...inp, marginBottom: 12 }} /></FieldRow>
            <FieldRow label="Details (optional)"><textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} style={{ ...inp, resize: "vertical" }} /></FieldRow>
            {err && <div style={{ color: "#b0322b", fontSize: 12.5, marginTop: 8 }}>{err}</div>}
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 16 }}><button onClick={submit} style={primaryBtn}><Send size={15} />Send request</button></div>
          </>}
        </div>
      </div>
    </div>
  );
}
