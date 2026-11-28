// Weekly Spam Digest — Google Apps Script. See README.md for setup; run setup() once.
// Every Sunday at 6 pm it emails you a list of what's in your spam folder.
// It only reads spam; it never moves or deletes anything.

const MAX_EMAILS = 100;
const SUBJECT_TAG = '[Weekly Spam Digest]';

function sendSpamDigest() {
  const threads = GmailApp.search('in:spam newer_than:8d', 0, MAX_EMAILS);
  const me = Session.getActiveUser().getEmail();
  const tz = Session.getScriptTimeZone();

  const lines = threads.map((t, i) => {
    const m = t.getMessages()[0];
    const preview = m.getPlainBody().replace(/\s+/g, ' ').trim().slice(0, 200);
    return [
      `${i + 1}. FROM: ${m.getFrom()}`,
      `   SUBJECT: ${m.getSubject()}`,
      `   DATE: ${Utilities.formatDate(m.getDate(), tz, 'EEE MMM d, h:mm a')}`,
      `   PREVIEW: ${preview}`,
      `   LINK: https://mail.google.com/mail/u/0/#spam/${t.getId()}`,
    ].join('\n');
  });

  const body = threads.length
    ? `${threads.length} email(s) in spam from the last 8 days:\n\n${lines.join('\n\n')}`
    : 'Spam folder is empty for the last 8 days.';

  GmailApp.sendEmail(
    me,
    `${SUBJECT_TAG} ${Utilities.formatDate(new Date(), tz, 'MMM d, yyyy')}`,
    body
  );
}

// Run this ONCE. It schedules the weekly run and sends a first digest right away.
function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sendSpamDigest')
    .forEach(t => ScriptApp.deleteTrigger(t));

  ScriptApp.newTrigger('sendSpamDigest')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.SUNDAY)
    .atHour(18)
    .create();

  sendSpamDigest();
}
