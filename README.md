# TaskFlow

A simple, modern, open-source task manager. **No account, no login, no tracking.**
Open it and start working — everything is stored privately in your own browser.

![TaskFlow](img/Kc.webp)

## Why TaskFlow?

Most task managers make you sign up, then store your data on someone else's
server. TaskFlow does neither. It is a small, dependency-light React app that
keeps all of your tasks in `localStorage`, so it works offline, loads instantly,
and never phones home.

## Features

- **Dashboard** with real productivity statistics — totals, status breakdown,
  overdue count, completion rate, upcoming deadlines, and per-project progress.
- **Profile & avatars** — set a display name and pick from illustrated avatars,
  upload your own photo, or fall back to your initials. Everything stays local.
- **Tasks** — create, view, edit, complete, and delete tasks with titles,
  descriptions, priorities, due dates, and project associations.
- **Kanban board** — To Do / In Progress / Completed columns with per-column
  counts, drag & drop (mouse), and an accessible status selector on every card
  for touch and keyboard. Filter and search the board by project, priority, and
  due date, and add tasks straight into any column.
- **Projects** — group related tasks, give each a colour, and track progress.
  Open a project to see its description, live task totals (completed, pending,
  completion %), and its full task list — and add tasks straight to it. Deleting
  a project keeps its tasks and simply unassigns them.
- **Priorities** — Low, Medium, High, and Urgent.
- **Deadlines & overdue detection** — due dates are surfaced with relative
  labels such as "Due tomorrow" or "3 days overdue".
- **Global search & filters** — a header search that jumps straight to results,
  plus filtering by keyword, status, priority, project, and due date
  (overdue, due today, due this week, or no due date).
- **List & card views** — switch how the Tasks page displays your work.
- **Task details** — a read-only overview of any task before you edit it.
- **Preferences** — default task view, confirm-before-delete, and a collapsed
  sidebar by default.
- **Themes** — Light, Dark, Green, and Pink, remembered in your browser and
  applied before first paint. Colours are centralised in CSS variables, so cards,
  dialogs, menus, inputs, badges, and hover/focus states stay consistent in every
  theme.
- **Data portability** — export and import a full JSON backup at any time.
- **Responsive** — a collapsible sidebar on desktop and a keyboard-accessible
  slide-over menu on mobile, with full-width layouts, tap-friendly controls, and
  viewport-safe dialogs from 360px upward.
- **Accessible** — semantic landmarks, labelled form controls, keyboard-friendly
  dialogs and drawers with focus trapping, visible focus indicators, and subtle
  transitions that respect your reduced-motion preference.

## Tech stack

- [React 19](https://react.dev) + TypeScript
- [Vite](https://vite.dev) (with the React Compiler enabled)
- [Tailwind CSS v4](https://tailwindcss.com) via `@tailwindcss/vite`
- Browser `localStorage` — no backend, no database, no external services

No authentication, no server, no telemetry.

## Getting started

Requires Node.js 20+ and npm.

```bash
# install dependencies
npm install

# start the dev server (http://localhost:5173)
npm run dev

# type-check and build for production (outputs to dist/)
npm run build

# preview the production build locally
npm run preview

# run ESLint
npm run lint
```

## Your data & privacy

All tasks, projects, and settings are saved in your browser's **localStorage**
under versioned `taskflow.*` keys (`taskflow.tasks.v1`, `taskflow.projects.v1`,
`taskflow.settings.v1`). Each export carries a schema `version` so backups stay
compatible as the format evolves.

- Data is **never uploaded** to a server.
- Data is **not synchronized** between browsers or devices.
- Clearing your browser storage, using a private window, or switching browsers
  will make the data unavailable there.
- This is **local storage, not a cloud backup**.
- Use **Settings → Export JSON** to download a `taskflow-backup-YYYY-MM-DD.json`
  backup, and **Import JSON** to restore it. Imports are validated first and only
  replace your data after you confirm.

TaskFlow validates everything it reads from storage. If saved data is ever
corrupted or malformed, the original value is backed up under a
`taskflow.*.corrupt.<timestamp>` key and the app falls back to a clean state
instead of silently destroying your data. When set-aside copies exist, Settings
offers a **Download set-aside data** button so you can inspect or recover them —
clearing live data never removes these backups. If data from a *newer* TaskFlow
schema is found, it is left untouched and you are told to update the app.

## Project structure

```
src/
├── App.tsx                     # providers + hash-router view switching
├── main.tsx                    # React entry point
├── index.css                   # Tailwind theme tokens & base styles
├── types.ts                    # Task, Project, Settings models & constants
├── lib/
│   ├── storage.ts              # versioned localStorage with validation
│   ├── store.tsx               # app state + persistence
│   ├── uiContext.tsx           # global search + profile dialog context
│   ├── utils.ts                # ids, dates, overdue checks, filter/sort
│   ├── useHashRoute.ts         # tiny hash-based router
│   └── navigation.ts           # nav items & page metadata
├── components/
│   ├── layout/                 # sidebar, topbar, mobile nav, shell
│   ├── tasks/                  # task card, filters, details, form, actions
│   ├── projects/               # project form modal + actions
│   ├── profile/                # avatars, image processing, profile dialog
│   └── ui/                     # buttons, cards, modal, inputs, toasts…
└── pages/                      # Dashboard, Tasks, Kanban, Projects, ProjectDetails, Settings
```

## Data model

Tasks use stable `crypto.randomUUID()` identifiers and never rely on array
indexes. Each task stores: `id`, `title`, `description`, `status`, `priority`,
`dueDate`, `projectId`, `createdAt`, `updatedAt`, and `completedAt`. Projects
store `id`, `name`, `description`, `color`, `createdAt`, and `updatedAt`
(bumped whenever the project is edited). Older saved projects without an
`updatedAt` are migrated automatically. Settings store the chosen theme,
preferences, and your profile (display name and avatar).

Uploaded avatars are cropped to a square and resized on-device before being
saved as a small data URL in `localStorage` — they are never uploaded anywhere.

## Contributing

Contributions are welcome.

1. Fork the repository and create a feature branch.
2. Keep dependencies minimal and follow the existing code style.
3. Run `npm run lint` and `npm run build` before opening a pull request.
4. Describe your change and any relevant screenshots in the PR.

Found a bug or have an idea? Please open an issue.

## License

Released under the MIT License. See the repository for details.
