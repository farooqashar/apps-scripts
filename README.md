# apps-scripts

My personal [Google Apps Script](https://developers.google.com/apps-script) automations. These are small JavaScript programs that run free on Google's servers, signed into my own Google account, on a schedule.

| Script | What it does | Schedule | Writes anything? |
|---|---|---|---|
| [**spam-digest**](spam-digest/) | Emails me a digest of my Gmail spam folder, which a Claude agent then reviews for misfiled real emails | Sun 6 pm | One email to me |
| [**dev-notifications-cleanup**](dev-notifications-cleanup/) | Archives GitHub, Vercel and Devin notification threads once they've been quiet for 2 days (never deletes) | Every 2 days, 7 am | Archives + labels threads |
| [**weekly-calendar-recap**](weekly-calendar-recap/) | Summarizes my week on Google Calendar (busy hours, meetings, 1:1s, the people I met with most) and logs trends to a Sheet | Fri 5 pm | One email to me, plus a Sheet row |

## Apps Script + AI agents

AI connectors can only see what their APIs expose. Gmail's API, for example, filters out the spam folder. Apps Script runs *inside* the account, so it can read things the connectors can't and turn them into something an agent can read, like a digest email:

```
Google account data ──▶ Apps Script (scheduled) ──▶ digest email / Sheet
                                                        │
                                          Claude scheduled task reads it
                                                        ▼
                                             summary / verdict → me
```

The agents are always read-only or flag-only, and they treat the content they read as untrusted data.

## Layout

Each folder is its own Apps Script project:

```
<script>/
├── Code.js          # the script
├── appsscript.json  # manifest (time zone America/New_York, V8 runtime)
└── README.md        # what it does, setup, config
```

`.clasp.json`, which links a folder to a specific Apps Script project, is gitignored. To deploy a script yourself, run `clasp create` in its folder.

## Working with clasp

```bash
npm install -g @google/clasp
clasp login                      # sign into the Google account the script should run in
cd weekly-calendar-recap
clasp create --type standalone --title "Weekly Calendar Recap"   # first time only
clasp push                       # upload local code to the Apps Script project
clasp pull                       # download edits made in the browser editor
```

Schedules are set up in code: each script has a `setup()` function that creates its time trigger. You can see them in the Apps Script editor under **Triggers** and the run history under **Executions**.

## Cost and limits

Everything here is free on a personal Gmail account. Google caps usage at roughly 90 minutes of trigger runtime per day, 6 minutes per execution and about 100 emails sent per day. These scripts use a few seconds a week.
