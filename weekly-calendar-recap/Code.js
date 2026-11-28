// Weekly Calendar Recap — Google Apps Script. See README.md for setup.
// Every Friday ~5 pm it looks at the last 7 days of your calendars and emails you a summary,
// plus logs one row per week to a Google Sheet so you can see trends over months.
// Read-only: it never creates, edits or deletes calendar events.
//
// Run order:  1) weeklyRecap()  — try it now, sends this week's recap
//             2) setup()        — run once to schedule it every Friday

const CONFIG = {
  INCLUDE_SUBSCRIBED: false,               // false = only calendars you own; true = also shared/subscribed ones
  EXCLUDE_NAMES: ['Holidays', 'Birthdays', 'Week Numbers'], // skip calendars whose name contains any of these
  ONLY_CALENDARS: [],                      // e.g. ['Work', 'Personal'] to analyze just those (empty = all)
  LOG_TO_SHEET: true,                      // creates a "Weekly Calendar Log" Sheet in your Drive on first run
  SEND_HOUR: 17,
};

function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'weeklyRecap')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('weeklyRecap').timeBased()
    .onWeekDay(ScriptApp.WeekDay.FRIDAY).atHour(CONFIG.SEND_HOUR).create();
}

function weeklyRecap() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 864e5);
  const twoWeeksAgo = new Date(now.getTime() - 14 * 864e5);
  const nextWeek = new Date(now.getTime() + 7 * 864e5);

  const cals = pickCalendars_();
  const thisWeek = analyze_(cals, weekAgo, now);
  const lastWeek = analyze_(cals, twoWeeksAgo, weekAgo);
  const upcoming = analyze_(cals, now, nextWeek);

  const html = buildEmail_(thisWeek, lastWeek, upcoming, cals, weekAgo, now);
  GmailApp.sendEmail(Session.getActiveUser().getEmail(),
    `[Calendar Recap] Week of ${fmt_(weekAgo, 'MMM d')} – ${fmt_(now, 'MMM d')}`,
    'Your email app needs HTML to show this recap.', { htmlBody: html });

  if (CONFIG.LOG_TO_SHEET) logRow_(thisWeek, now);
}

// ---- analysis ----
function pickCalendars_() {
  const all = CONFIG.INCLUDE_SUBSCRIBED ? CalendarApp.getAllCalendars() : CalendarApp.getAllOwnedCalendars();
  return all.filter(c => {
    const name = c.getName();
    if (CONFIG.ONLY_CALENDARS.length) return CONFIG.ONLY_CALENDARS.includes(name);
    return !CONFIG.EXCLUDE_NAMES.some(x => name.includes(x));
  });
}

function analyze_(cals, start, end) {
  const me = Session.getActiveUser().getEmail().toLowerCase();
  const seen = new Set();
  const s = {
    events: 0, meetings: 0, oneOnOnes: 0, solo: 0, allDay: 0,
    meetingHrs: 0, soloHrs: 0, busyHrs: 0,
    byDay: {}, byCal: {}, people: {}, longest: null, earliest: null, latest: null,
  };
  const intervals = [];

  cals.forEach(cal => {
    cal.getEvents(start, end).forEach(ev => {
      const key = ev.getId() + '|' + ev.getStartTime().getTime();
      if (seen.has(key)) return;           // same event on two calendars
      seen.add(key);
      const status = safe_(() => ev.getMyStatus());
      if (status === CalendarApp.GuestStatus.NO) return; // skip declined

      s.events++;
      s.byCal[cal.getName()] = (s.byCal[cal.getName()] || 0) + 1;
      if (ev.isAllDayEvent()) { s.allDay++; return; }

      const st = ev.getStartTime(), en = ev.getEndTime();
      const hrs = (en - st) / 36e5;
      const guests = (safe_(() => ev.getGuestList()) || [])
        .map(g => g.getEmail().toLowerCase()).filter(e => e && e !== me);

      if (guests.length) {
        s.meetings++; s.meetingHrs += hrs;
        if (guests.length === 1) s.oneOnOnes++;
        guests.forEach(g => { s.people[g] = (s.people[g] || 0) + 1; });
      } else {
        s.solo++; s.soloHrs += hrs;
      }
      const day = fmt_(st, 'EEEE');
      s.byDay[day] = (s.byDay[day] || 0) + hrs;
      if (!s.longest || hrs > s.longest.hrs) s.longest = { title: ev.getTitle() || '(no title)', hrs };
      const startMin = st.getHours() * 60 + st.getMinutes(), endMin = en.getHours() * 60 + en.getMinutes();
      if (s.earliest === null || startMin < s.earliest) s.earliest = startMin;
      if (s.latest === null || endMin > s.latest) s.latest = endMin;
      intervals.push([st.getTime(), en.getTime()]);
    });
  });

  // Busy hours = time covered by at least one event (overlaps counted once).
  intervals.sort((a, b) => a[0] - b[0]);
  let cur = null;
  intervals.forEach(([a, b]) => {
    if (!cur || a > cur[1]) { if (cur) s.busyHrs += (cur[1] - cur[0]) / 36e5; cur = [a, b]; }
    else cur[1] = Math.max(cur[1], b);
  });
  if (cur) s.busyHrs += (cur[1] - cur[0]) / 36e5;
  return s;
}

// ---- output ----
function buildEmail_(w, prev, next, cals, start, end) {
  const delta = (a, b) => {
    const d = a - b;
    if (Math.abs(d) < 0.05) return '<span style="color:#888">same as last week</span>';
    return `<span style="color:${d > 0 ? '#c0392b' : '#27ae60'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)} vs last week</span>`;
  };
  const row = (label, val, extra = '') =>
    `<tr><td style="padding:4px 12px 4px 0;color:#555">${label}</td><td style="padding:4px 12px 4px 0"><b>${val}</b></td><td>${extra}</td></tr>`;
  const busiest = Object.entries(w.byDay).sort((a, b) => b[1] - a[1])[0];
  const topPeople = Object.entries(w.people).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([p, n]) => `${p} (${n})`).join('<br>') || '—';
  const byCal = Object.entries(w.byCal).sort((a, b) => b[1] - a[1])
    .map(([c, n]) => `${c}: ${n}`).join('<br>') || '—';
  const clock = m => m === null ? '—' : fmt_(new Date(2000, 0, 1, Math.floor(m / 60), m % 60), 'h:mm a');

  return `<div style="font-family:-apple-system,Segoe UI,Arial,sans-serif;font-size:14px;max-width:560px">
    <h2 style="margin:0 0 4px">Your week on the calendar</h2>
    <div style="color:#888;margin-bottom:16px">${fmt_(start, 'EEE MMM d')} – ${fmt_(end, 'EEE MMM d')}</div>
    <table style="border-collapse:collapse">
      ${row('Busy time', w.busyHrs.toFixed(1) + ' h', delta(w.busyHrs, prev.busyHrs))}
      ${row('Meetings', `${w.meetings} (${w.meetingHrs.toFixed(1)} h)`, delta(w.meetingHrs, prev.meetingHrs))}
      ${row('1:1s', w.oneOnOnes)}
      ${row('Solo blocks', `${w.solo} (${w.soloHrs.toFixed(1)} h)`)}
      ${row('All-day events', w.allDay)}
      ${row('Busiest day', busiest ? `${busiest[0]} (${busiest[1].toFixed(1)} h)` : '—')}
      ${row('Longest event', w.longest ? `${w.longest.title} (${w.longest.hrs.toFixed(1)} h)` : '—')}
      ${row('Earliest start / latest end', `${clock(w.earliest)} / ${clock(w.latest)}`)}
    </table>
    <h3 style="margin:20px 0 6px">Who you met with most</h3><div>${topPeople}</div>
    <h3 style="margin:20px 0 6px">By calendar</h3><div>${byCal}</div>
    <h3 style="margin:20px 0 6px">Coming up next 7 days</h3>
    <div>${next.events} events · ${next.meetings} meetings · ${next.busyHrs.toFixed(1)} h busy</div>
    <div style="color:#aaa;font-size:12px;margin-top:20px">Calendars analyzed: ${cals.map(c => c.getName()).join(', ')}</div>
  </div>`;
}

function logRow_(w, date) {
  const props = PropertiesService.getScriptProperties();
  let ss;
  const id = props.getProperty('SHEET_ID');
  try { ss = id && SpreadsheetApp.openById(id); } catch (_) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('Weekly Calendar Log');
    ss.getSheets()[0].appendRow(['Week ending', 'Events', 'Meetings', 'Meeting hrs', '1:1s',
      'Solo blocks', 'Solo hrs', 'All-day', 'Busy hrs', 'Unique people']);
    props.setProperty('SHEET_ID', ss.getId());
  }
  ss.getSheets()[0].appendRow([fmt_(date, 'yyyy-MM-dd'), w.events, w.meetings, +w.meetingHrs.toFixed(2),
    w.oneOnOnes, w.solo, +w.soloHrs.toFixed(2), w.allDay, +w.busyHrs.toFixed(2), Object.keys(w.people).length]);
}

function fmt_(d, pattern) { return Utilities.formatDate(d, Session.getScriptTimeZone(), pattern); }
function safe_(fn) { try { return fn(); } catch (_) { return null; } }
