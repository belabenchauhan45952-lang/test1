export const toMin = (hhmm) => { const [h, m] = String(hhmm).split(":").map(Number); return h * 60 + m; };
export const fromMin = (mins) => `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
export const endMin = (m) => toMin(m.start) + (m.duration_min || m.durationMin || 30);
export const overlaps = (a, b) => a.date === b.date && toMin(a.start) < endMin(b) && toMin(b.start) < endMin(a);

export function shiftDate(iso, days) {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
export const todayISO = () => new Date().toISOString().slice(0, 10);

// meetings: array for the same host; returns first free HH:MM between 09:00 and 18:30
export function nextFreeSlot(meetings, date, dur = 30) {
  const busy = meetings.filter((m) => m.date === date).map((m) => [toMin(m.start), endMin(m)]);
  for (let s = 9 * 60; s + dur <= 18 * 60 + 30; s += 15) {
    if (!busy.some(([bs, be]) => s < be && bs < s + dur)) return fromMin(s);
  }
  return "14:00";
}

// propose up to 3 alternative days at the same time, skipping days the leader is unavailable
export function proposeSlots(meeting, unavail, count = 3) {
  const out = [];
  let d = meeting.date;
  for (let i = 0; i < 30 && out.length < count; i++) {
    d = shiftDate(d, 1);
    const away = unavail.some((u) => u.leader_id === meeting.host_id && d >= u.from && d <= u.to);
    if (!away) out.push({ date: d, start: meeting.start });
  }
  return out;
}

export function findConflicts(dayMeetings) {
  const set = new Set();
  for (let i = 0; i < dayMeetings.length; i++)
    for (let j = i + 1; j < dayMeetings.length; j++)
      if (dayMeetings[i].host_id === dayMeetings[j].host_id && overlaps(dayMeetings[i], dayMeetings[j])) {
        set.add(dayMeetings[i].id); set.add(dayMeetings[j].id);
      }
  return set;
}

export function isUnavailable(unavail, leaderId, date) {
  return unavail.some((u) => u.leader_id === leaderId && date >= u.from && date <= u.to);
}
