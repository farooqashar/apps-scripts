# Weekly Calendar Recap

Every Friday at 5 pm, this script reviews the last 7 days of my Google Calendars and emails me an HTML summary. It also adds one row per week to a Google Sheet, so I can watch trends over months.

**Read-only:** it never creates, edits or deletes events.

## What's in the email

- **Busy hours.** Overlapping events are merged so each hour counts only once. Shows the change from the previous week (▲/▼).
- **Meetings** (events with other guests), with total hours and how many were **1:1s**
- **Solo blocks** (events with no guests, like focus time and reminders) and **all-day events**
- **Busiest day**, **longest event**, and the **earliest start and latest end** of the week
- **The 5 people I met with most**
- **A count of events per calendar**
- **A preview of the next 7 days**

Declined events are skipped. An event that appears on more than one calendar is counted once.

## Trend log

The first run creates a **Weekly Calendar Log** spreadsheet in Drive and saves its ID in Script Properties. Each week adds one row:

`Week ending · Events · Meetings · Meeting hrs · 1:1s · Solo blocks · Solo hrs · All-day · Busy hrs · Unique people`

## Setup

**In the browser:** create a new project at [script.google.com](https://script.google.com) in the account that owns the calendars, and paste in `Code.js`. Run `weeklyRecap` to get a recap right away, then run `setup` once to schedule it every Friday.

**With clasp:**
```bash
cd weekly-calendar-recap
clasp create --type standalone --title "Weekly Calendar Recap"
clasp push
clasp open   # run weeklyRecap() to test, then setup() once
```

## Config

| Option | Default | Meaning |
|---|---|---|
| `INCLUDE_SUBSCRIBED` | `false` | `true` also includes calendars shared with or subscribed by you |
| `EXCLUDE_NAMES` | Holidays, Birthdays, Week Numbers | Skip calendars whose names contain any of these |
| `ONLY_CALENDARS` | `[]` | Analyze only these calendar names (an empty list means all) |
| `LOG_TO_SHEET` | `true` | Add a weekly row to the trend Sheet |
| `SEND_HOUR` | `17` | Hour of the day on Friday to send the recap |
