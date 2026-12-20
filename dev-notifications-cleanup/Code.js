/**
 * Dev Notifications Cleanup
 * Leaves GitHub / Vercel / Devin emails in your inbox while they're fresh,
 * then archives them once a thread has been quiet for DAYS days.
 * Nothing is deleted: archived threads keep the "Dev Notifications" label
 * and stay searchable in All Mail.
 *
 * Setup: paste into a new Apps Script project (script.google.com) signed in
 * as ashar744@gmail.com, run setup() once, and approve Gmail access.
 */

const SENDERS = [
  'notifications@github.com',
  'notifications@vercel.com',
  'notifications@devin.ai',
];
const LABEL_NAME = 'Dev Notifications';
const DAYS = 2;            // archive threads with no new message for this long
const MARK_READ = true;    // set false to keep unread state when archiving

function cleanupDevNotifications() {
  const label = GmailApp.getUserLabelByName(LABEL_NAME) || GmailApp.createLabel(LABEL_NAME);
  const cutoff = Date.now() - DAYS * 24 * 60 * 60 * 1000;
  const query = `in:inbox from:(${SENDERS.join(' OR ')}) -is:starred`;

  // Only threads whose *latest* message is older than the cutoff, so an
  // active PR conversation stays in the inbox until it goes quiet.
  const stale = GmailApp.search(query, 0, 500)
    .filter(t => t.getLastMessageDate().getTime() < cutoff);

  for (let i = 0; i < stale.length; i += 100) {
    const batch = stale.slice(i, i + 100);
    label.addToThreads(batch);
    if (MARK_READ) GmailApp.markThreadsRead(batch);
    GmailApp.moveThreadsToArchive(batch);
  }
  console.log(`Archived ${stale.length} dev notification thread(s).`);
}

/** Run once: schedules the cleanup every 2 days around 7am (your account's time zone). */
function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'cleanupDevNotifications')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('cleanupDevNotifications')
    .timeBased()
    .everyDays(2)
    .atHour(7)
    .create();
}
