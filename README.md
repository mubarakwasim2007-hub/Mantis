# Mantis

A local-first productivity workspace for planning, staying focused, and keeping everyday work organized.

## Features

- **Dashboard** — See your tasks, habits, goals, and activity at a glance.
- **Tasks** — Manage priorities, deadlines, recurring tasks, and subtasks.
- **Calendar** — Organize academic and personal events.
- **Study planner** — Plan study work and track study sessions.
- **Habit tracker** — Build routines with daily check-ins and streaks.
- **Goals** — Set goals and follow progress and milestones.
- **Notes** — Create and organize personal notes.
- **Focus** — Use a Pomodoro timer or stopwatch and review focus sessions.
- **Search and quick capture** — Find items with `Ctrl + K`; open quick capture with `Ctrl + N`.
- **Backup and restore** — Export your Mantis data and restore it when needed.

## Tech stack

- React 19 and TypeScript
- Vite
- Tauri 2 desktop shell
- Tailwind CSS
- Dexie.js and IndexedDB
- FullCalendar
- Lucide React
- Motion

## Run locally

**Requirements:** Node.js, npm, and the Rust toolchain required by Tauri.

1. Clone the repository:

   ```bash
   git clone https://github.com/mubarakwasim2007-hub/Mantis.git
   cd Mantis
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open the local URL printed in your terminal (the project is configured to use port `3000`).

To run the desktop application through Tauri:

```bash
npm run tauri dev
```

To create a production build:

```bash
npm run build
```

## Local data

Mantis stores app data in the browser's IndexedDB database on the device and browser profile where it is used. No account or cloud sync is required for the local workspace.

- Data is not automatically synced between browsers or devices.
- Clearing browser site data or deleting the browser profile can remove locally stored data.
- Use the backup and restore feature to keep a separate copy of your data.

## Project status

Mantis is a personal productivity project with a Tauri desktop shell and a browser-based development workflow.

## Repository

[github.com/mubarakwasim2007-hub/Mantis](https://github.com/mubarakwasim2007-hub/Mantis)
