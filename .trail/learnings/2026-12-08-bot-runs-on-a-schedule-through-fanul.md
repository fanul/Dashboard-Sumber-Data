---
title: "Bot runs on a schedule through each OS's own scheduler, driven by one jobs file"
author: Fanul
date: 2026-12-08
branch: main
id: l-25198e6c
scope: repo
status: active
src: agent
touches:
  - jadwal.json
  - bot/jadwal/launchd.py
  - bot/jadwal/cron.py
  - bot/jadwal/windows.py
  - bot/jadwal/runner.py
  - jadwal.py
---

## Decided
- One jobs file (jadwal.json) lists every script that runs automatically, with its name, description, command and schedule. Installing replaces all of the bot's old schedule entries, so the system always matches the file.
- Each OS uses its built-in scheduler: launchd on macOS (one LaunchAgent per job, and missed runs happen when the laptop wakes), a marked block in the user's crontab on Linux (other lines are left alone), and a \BotImpala\ folder in Task Scheduler on Windows.
- The scheduler calls the root entry script with absolute paths. The runner changes into the repo root and writes a dated log per job.

## Watch out
- macOS privacy (TCC) can block a launchd job from reading a repo inside Documents or Desktop ("Operation not permitted" in the launchd error log). Grant Python Full Disk Access, or move the repo out of those folders.
- The Windows /TR command is limited to 261 characters, so keep the repo on a short path.
- A job only succeeds when the machine is on the office network or VPN.

In the code: bot/jadwal/launchd.py, bot/jadwal/cron.py, bot/jadwal/windows.py, bot/jadwal/runner.py, jadwal.py, jadwal.json. Preview without changing the system: `python3 jadwal.py pasang --coba --sistem linux`.
