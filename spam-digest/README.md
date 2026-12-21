# Spam Digest

Every Sunday at 6 pm, this script emails me a plain-text list of everything in my Gmail spam folder from the past 8 days: sender, subject, date, a 200-character preview and a direct link to each email. Sender, subject and preview have URLs and field labels removed and are wrapped in `<<< >>>`, and the digest carries a secret token so the agent can reject forged copies.

## Why it exists

I wanted an AI agent to review my spam folder every week and point out the real emails that had been misfiled. Claude's Gmail connector can't read the spam folder; Gmail filters spam out of API access on purpose. Apps Script runs inside my own Google account, though, so it **can** read spam. It sends the contents to my inbox as a single digest email, and the agent can read that.

```
Spam folder ──(Apps Script, Sun 6 pm)──▶ digest email in inbox
                                              │
                         (Claude scheduled task, Sun 7:43 pm)
                                              ▼
                     "worth moving / marketing / scam" verdict → phone
```

The agent's prompt is in [`claude-task-prompt.md`](claude-task-prompt.md).

## What it does and doesn't do

- ✅ Reads spam (the last 8 days, up to 100 threads) and sends one email to me
- ❌ Never moves, un-spams, labels or deletes anything. Gmail already auto-deletes spam after 30 days.

## Setup

**In the browser:** create a new project at [script.google.com](https://script.google.com), paste in `Code.js`, choose `setup` from the function dropdown and click **Run**. Approve the Gmail permission prompt. Because it's your own unverified script, you'll need to click Advanced, then Go to project.

**With clasp:**
```bash
cd spam-digest
clasp create --type standalone --title "Spam Digest"
clasp push
clasp open   # then run setup() once from the editor
```

`setup()` creates a weekly time trigger (Sunday, 6 pm hour), creates a secret `DIGEST_TOKEN` in Script Properties, and sends the first digest straight away. Copy `DIGEST_TOKEN` from **Project Settings → Script Properties** in the Apps Script editor into the Claude task prompt in place of `<PASTE_DIGEST_TOKEN_HERE>`. Don't commit it.

## Config

| Constant | Default | Meaning |
|---|---|---|
| `MAX_EMAILS` | `100` | Maximum spam threads listed per digest |
| `SUBJECT_TAG` | `[Weekly Spam Digest]` | Subject prefix the Claude task searches for |
