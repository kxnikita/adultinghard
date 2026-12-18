# Second Brain

A personal workload, time-tracking and health dashboard: Work, Home and Second Brain workspaces, AI quick capture, a global timer, a calendar, a workload planner, time analytics, a sleep log and a completed archive.

This repository holds the source of the Claude artifact of the same name.

## Files

- `index.html`: the built single-file page. This is what the artifact serves.
- `src/shell.html`: page shell and styles.
- `src/app1.js`, `src/app2.js`, `src/app3.js`: the application script, in three parts (storage and task logic; shared pieces, overview, school pages and the task table; the remaining pages, capture, timer panel and drawing).
- `build.py`: joins the three script parts into the shell to produce `index.html`.

## Build

```
python3 build.py
```

## Where the data lives

No tasks, time entries or health entries are stored in this repository. Inside Claude the page keeps them in the artifact's own database, which syncs across devices, and it uses Claude for AI quick capture and for file downloads.

Opened anywhere else (for example straight from this repository) the page still runs, but it saves to that browser only, and AI quick capture is unavailable.
