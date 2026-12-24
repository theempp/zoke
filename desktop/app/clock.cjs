// Schedules keep the wall-clock time and zone the person chose, so 09:00 stays 09:00 across clock changes.
const parts = (ms, tz) => Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
  .formatToParts(ms).map((p) => [p.type, p.value]));
const asUTC = (ms, tz) => { const p = parts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
function instant(day, time, tz) {
  const wall = Date.parse(`${day}T${time}:00Z`);
  let at = wall - (asUTC(wall, tz) - wall);
  at = wall - (asUTC(at, tz) - at);
  return at;
}
const addDays = (day, n) => new Date(Date.parse(day + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
const localDay = (ms, tz) => { const p = parts(ms, tz); return `${p.year}-${p.month}-${p.day}`; };
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const validZone = (tz) => { try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; } };
module.exports = { instant, addDays, localDay, zone, validZone };
