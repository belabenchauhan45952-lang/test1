import { config } from "../config.js";

/**
 * Transcribe audio using Sarvam AI (Saaras handles Gujarati, Hindi and English,
 * including code mixed speech). `audioBuffer` is the raw file bytes.
 * Returns { text } or { skipped }.
 */
export async function transcribe(audioBuffer, filename = "audio.webm", mime = "audio/webm") {
  if (!config.sarvam.enabled || !config.sarvam.apiKey) {
    return { skipped: true, reason: "sarvam_not_configured" };
  }
  const form = new FormData();
  form.append("file", new Blob([audioBuffer], { type: mime }), filename);
  form.append("model", config.sarvam.model);

  const res = await fetch(config.sarvam.endpoint, {
    method: "POST",
    headers: { "api-subscription-key": config.sarvam.apiKey },
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, status: res.status, error: json };
  return { ok: true, text: json.transcript || json.text || "" };
}

/**
 * Turn a free text instruction into a structured meeting draft.
 * Uses Claude when configured; otherwise falls back to a rule based parser
 * so the endpoint always returns something usable.
 * `people` is [{id,name,role,institute}], `groups` is [{id,name,memberIds,leads}].
 */
export async function parseIntent(text, people, groups, currentLeaderId) {
  if (config.claude.enabled && config.claude.apiKey) {
    try {
      const out = await parseWithClaude(text, people, groups, currentLeaderId);
      if (out) return out;
    } catch (e) {
      // fall through to heuristic
    }
  }
  return heuristicParse(text, people, groups, currentLeaderId);
}

async function parseWithClaude(text, people, groups, currentLeaderId) {
  const directory = people.map((p) => `${p.id}: ${p.name} (${p.role})`).join("\n");
  const grp = groups.map((g) => `${g.id}: ${g.name} -> [${g.memberIds.join(", ")}] leads:[${(g.leads || []).join(", ")}]`).join("\n");
  const sys = `You convert a scheduling instruction into JSON. Resolve names to directory ids. Today is ${new Date().toISOString().slice(0, 10)}. Return ONLY JSON: {"hostId":string,"date":"YYYY-MM-DD","start":"HH:MM"|null,"durationMin":number,"attendeeIds":string[],"title":string}. Use ${currentLeaderId} as hostId unless the instruction names a different convener.`;
  const user = `Directory:\n${directory}\n\nGroups:\n${grp}\n\nInstruction: "${text}"`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": config.claude.apiKey,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: config.claude.model,
      max_tokens: 500,
      system: sys,
      messages: [{ role: "user", content: user }],
    }),
  });
  const json = await res.json();
  const textOut = (json.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
  const clean = textOut.replace(/```json|```/g, "").trim();
  const draft = JSON.parse(clean);
  draft.attendeeIds = (draft.attendeeIds || []).filter((id) => id !== draft.hostId);
  return draft;
}

// Rule based fallback parser (same logic as the prototype)
function heuristicParse(text, people, groups, currentLeaderId) {
  const t = " " + String(text).toLowerCase() + " ";
  const first = (n) => (n || "").replace(/^(Prof\.|Dr\.|Shri|Smt\.|Mr\.|Ms\.|Mrs\.|Capt\.?|Commander)\s*/i, "").trim().split(/\s+/)[0] || "";
  const set = new Set();
  people.forEach((p) => {
    const fn = first(p.name).toLowerCase();
    if (fn.length >= 3 && new RegExp(`\\b${fn}\\b`).test(t)) set.add(p.id);
  });
  const teamWord = /(team|crew|members|staff|people|folks)/.test(t);
  groups.forEach((g) => {
    const nameHit = g.name.toLowerCase().split(/[\s&]+/).some((w) => w.length >= 4 && t.includes(w));
    const leadHit = (g.leads || []).some((l) => t.includes(l));
    if (nameHit || (leadHit && teamWord)) g.memberIds.forEach((id) => set.add(id));
  });
  const today = new Date().toISOString().slice(0, 10);
  let date = today;
  if (/tomorrow/.test(t)) date = shift(today, 1);
  else if (/day after/.test(t)) date = shift(today, 2);
  let start = null;
  const m = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/) || t.match(/\bat\s+(\d{1,2})(?::(\d{2}))?\b/);
  if (m) {
    let h = parseInt(m[1], 10); const min = m[2] ? parseInt(m[2], 10) : 0; const ap = m[3];
    if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0;
    if (!ap && h < 8) h += 12;
    start = `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  return { hostId: currentLeaderId, date, start, durationMin: 30, title: "", attendeeIds: [...set].filter((id) => id !== currentLeaderId) };
}
function shift(iso, d) { const x = new Date(iso + "T00:00:00"); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); }
