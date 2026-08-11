const BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

function authHeaders() {
  const token = localStorage.getItem("pulead_token");
  const dev = localStorage.getItem("pulead_dev_user");
  const h = { "Content-Type": "application/json" };
  if (token) h.Authorization = `Bearer ${token}`;
  else if (dev) h["X-Dev-User"] = dev; // dev login fallback
  return h;
}

async function req(path, opts = {}) {
  const res = await fetch(BASE + path, {
    ...opts,
    headers: { ...authHeaders(), ...(opts.headers || {}) },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (res.status === 401) { /* let caller decide */ }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || "request_failed"), { status: res.status, json });
  return json;
}

export const api = {
  base: BASE,
  // auth
  status: () => req("/auth/status"),
  me: () => req("/auth/me"),
  loginPassword: (email, password) => req("/auth/password", { method: "POST", body: { email, password } }),
  loginGoogle: (idToken) => req("/auth/google", { method: "POST", body: { idToken } }),

  // directory
  directory: () => req("/directory"),
  people: () => req("/directory/people"),
  leaders: () => req("/directory/leaders"),
  groups: () => req("/directory/groups"),
  addPerson: (b) => req("/directory/people", { method: "POST", body: b }),
  updatePerson: (id, b) => req(`/directory/people/${id}`, { method: "PUT", body: b }),
  deletePerson: (id) => req(`/directory/people/${id}`, { method: "DELETE" }),
  addSection: (b) => req("/directory/sections", { method: "POST", body: b }),
  addCampus: (b) => req("/directory/campuses", { method: "POST", body: b }),

  // meetings
  meetings: (params) => req("/meetings?" + new URLSearchParams(params)),
  createMeeting: (b) => req("/meetings", { method: "POST", body: b }),
  reschedule: (id, b) => req(`/meetings/${id}/reschedule`, { method: "POST", body: b }),
  setAttendeeStatus: (id, personId, status) => req(`/meetings/${id}/attendee/${personId}/status`, { method: "POST", body: { status } }),
  notify: (id) => req(`/meetings/${id}/notify`, { method: "POST" }),
  deleteMeeting: (id) => req(`/meetings/${id}`, { method: "DELETE" }),

  // availability
  availability: (leaderId) => req("/availability?" + new URLSearchParams(leaderId ? { leaderId } : {})),
  addAvailability: (b) => req("/availability", { method: "POST", body: b }),
  removeAvailability: (id) => req(`/availability/${id}`, { method: "DELETE" }),
  dayOut: (b) => req("/availability/day-out", { method: "POST", body: b }),
  proposals: (meetingId) => req(`/availability/proposals/${meetingId}`),

  // requests + routing
  requests: () => req("/requests"),
  approveRequest: (id, b = {}) => req(`/requests/${id}/approve`, { method: "POST", body: b }),
  declineRequest: (id) => req(`/requests/${id}/decline`, { method: "POST" }),
  routing: () => req("/requests/config/routing"),
  setRouting: (key, routeTo) => req("/requests/config/routing", { method: "PUT", body: { key, routeTo } }),

  // voice
  voiceParse: (text, currentLeaderId) => req("/voice/parse", { method: "POST", body: { text, currentLeaderId } }),

  // templates (admin)
  templates: () => req("/templates"),
  updateTemplate: (key, b) => req(`/templates/${key}`, { method: "PUT", body: b }),
  resetTemplate: (key) => req(`/templates/${key}/reset`, { method: "POST" }),
  previewTemplate: (key, b) => req(`/templates/${key}/preview`, { method: "POST", body: b }),

  // public
  publicLeaders: () => req("/public/leaders"),
  publicRequest: (b) => req("/public/requests", { method: "POST", body: b }),
};
