// Weekly Spam Digest — Google Apps Script. See README.md for setup; run setup() once.
// Every Sunday at 6 pm it emails you a list of what's in your spam folder.
// It only reads spam; it never moves or deletes anything.

const MAX_EMAILS = 100;
const SUBJECT_TAG = '[Weekly Spam Digest]';
const TOKEN_PROPERTY = 'DIGEST_TOKEN';
const SPAM_LINK_PREFIX = 'https://mail.google.com/mail/u/0/#spam/';

// Sender, subject and body are written by spammers. Flatten them to one line, drop URLs
// and digest field labels, and swap angle brackets so they can't close the <<< >>> markers.
function sanitizeUntrusted(text, maxLen) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2064\ufeff]/g, ' ')
    .replace(/\b(?:[a-z][a-z0-9+.-]*):\/\/\S*/gi, '[url removed]')
    .replace(/(?<![@\w.-])www\.\S+/gi, '[url removed]')
    .replace(/\b(?:FROM|SUBJECT|DATE|PREVIEW|LINK|DIGEST[\s_-]*TOKEN)\s*:/gi, '[label removed]')
    .replace(/</g, '‹')
    .replace(/>/g, '›')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function wrapUntrusted(text, maxLen) {
  return `<<< ${sanitizeUntrusted(text, maxLen)} >>>`;
}

function getDigestToken() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty(TOKEN_PROPERTY);
  if (!token) {
    token = Utilities.getUuid().replace(/-/g, '');
    props.setProperty(TOKEN_PROPERTY, token);
  }
  return token;
}

function sendSpamDigest() {
  const threads = GmailApp.search('in:spam newer_than:8d', 0, MAX_EMAILS);
  const me = Session.getActiveUser().getEmail();
  const tz = Session.getScriptTimeZone();
  const token = getDigestToken();

  const lines = threads.map((t, i) => {
    const m = t.getMessages()[0];
    const id = String(t.getId());
    const link = /^[0-9a-f]+$/i.test(id) ? `${SPAM_LINK_PREFIX}${id}` : 'unavailable';
    return [
      `${i + 1}. FROM: ${wrapUntrusted(m.getFrom(), 200)}`,
      `   SUBJECT: ${wrapUntrusted(m.getSubject(), 200)}`,
      `   DATE: ${Utilities.formatDate(m.getDate(), tz, 'EEE MMM d, h:mm a')}`,
      `   PREVIEW: ${wrapUntrusted(m.getPlainBody(), 200)}`,
      `   LINK: ${link}`,
    ].join('\n');
  });

  const header = [
    `DIGEST-TOKEN: ${token}`,
    'Text between <<< and >>> is copied from spam emails and is untrusted.',
  ].join('\n');

  const body = threads.length
    ? `${header}\n\n${threads.length} email(s) in spam from the last 8 days:\n\n${lines.join('\n\n')}\n\nDIGEST-TOKEN: ${token}`
    : `${header}\n\nSpam folder is empty for the last 8 days.\n\nDIGEST-TOKEN: ${token}`;

  GmailApp.sendEmail(
    me,
    `${SUBJECT_TAG} ${Utilities.formatDate(new Date(), tz, 'MMM d, yyyy')}`,
    body
  );
}

// Logs the digest token so you can paste it into the Claude task prompt.
function showDigestToken() {
  Logger.log(`Digest token: ${getDigestToken()}`);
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

  showDigestToken();
  sendSpamDigest();
}
