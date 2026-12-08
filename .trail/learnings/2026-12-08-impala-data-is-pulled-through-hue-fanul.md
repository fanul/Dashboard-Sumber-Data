---
title: "Impala data is pulled through Hue's REST API, not by clicking the Hue editor, and results stay out of the public repo"
author: Fanul
date: 2026-12-08
branch: claude/project-thread-ebnyjj
cost: { minutes: 4, tokens: 112516 }
id: l-83f4d716
scope: repo
status: active
src: agent
touches:
  - ".env.example"
  - README.md
  - bot/__init__.py
  - bot/hue_impala/__init__.py
  - bot/hue_impala/__main__.py
  - bot/hue_impala/client.py
  - bot/hue_impala/config.py
  - bot/hue_impala/storage.py
  - bot/hue_impala/xlsx.py
  - docs/BOT_IMPALA.md
---

## Decided
- The bot calls Hue's public REST API (JWT token, then execute, check status, fetch pages, close) instead of driving Editor > Impala > Export > Excel in a browser. The API does not break when the screen layout changes and needs no browser.
- The Excel file is written by the bot itself from the fetched rows, with the standard library only (the project keeps zero dependencies).
- Query results go to a git-ignored exports folder with the same year/month/day naming as data/. The repo and its GitHub Pages site are public, and Impala results can be row-level data. Only aggregate numbers go into data/, through the existing add_record script.

## Tried and ruled out
- The API is not under /hue: /hue/api/... redirects to the login page. It lives at the domain root (/api/v1/...). The older /notebook/api/... endpoints need the full notebook JSON and a session cookie, so they were not used.
- There is no API endpoint for downloading as Excel (/api/v1/editor/download and /api/v1/notebook/download both return 404).

## Watch out
- Hue butik is reachable only from the office network, so the bot runs on the user's Mac, not in the cloud.
- Claude must not log in with the user's password itself. Testing against the real Hue has to be run by the user. The automated test runs against a fake Hue server on localhost.
- Credentials are only in a local .env file, which is git-ignored. Never commit them.

In the code: bot/hue_impala/ (client.py has the endpoints), queries/<indikator>.sql, tests/test_hue_impala.py, run with `python3 -m bot.hue_impala <indikator>`.
