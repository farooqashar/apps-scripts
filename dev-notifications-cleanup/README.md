# Dev Notifications Cleanup

Every 2 days around 7 am, this script archives GitHub, Vercel and Devin notification threads that have gone quiet, so they stop cluttering my inbox. Nothing is deleted.

## Why it exists

I like getting PR pings from GitHub while the work is happening. But AI agents (Devin, CodeRabbit, Vercel's bot) open and comment on lots of PRs, and one PR can send me 5 to 8 emails. Once a thread is done, I don't need it in my inbox.

## What it does and doesn't do

- ✅ Finds inbox threads from `notifications@github.com`, `notifications@vercel.com` and `notifications@devin.ai`
- ✅ Archives only threads whose **latest** message is more than 2 days old, so an active PR conversation stays put
- ✅ Adds a `Dev Notifications` label and marks them read, so they're easy to find in All Mail
- ❌ Never touches starred threads
- ❌ Never deletes anything

## Setup

**In the browser:** create a new project at [script.google.com](https://script.google.com), paste in `Code.js`, choose `setup` from the function dropdown and click **Run**. Approve the Gmail permission prompt. Because it's your own unverified script, you'll need to click Advanced, then Go to project. To clear a backlog right away, run `cleanupDevNotifications` once by hand.

**With clasp:**
```bash
cd dev-notifications-cleanup
clasp create --type standalone --title "Dev Notifications Cleanup"
clasp push
```
Then run `setup` once from the editor.

## Config

At the top of `Code.js`:

| Setting | Default | Meaning |
|---|---|---|
| `SENDERS` | GitHub, Vercel, Devin | Notification senders to clean up |
| `LABEL_NAME` | `Dev Notifications` | Label added to archived threads |
| `DAYS` | `2` | How long a thread must be quiet before it's archived |
| `MARK_READ` | `true` | Mark threads read when archiving |

`setup()` replaces any existing trigger for this script, so it's safe to run again after changing the schedule.
