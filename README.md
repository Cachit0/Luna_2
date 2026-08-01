# Challenge 2 — Product Launch Management Panel

App where marketing creates launches and moves them through a four-stage
approval flow, with different permissions per role.

Design artifacts: [docs/user-flows.md](docs/user-flows.md) (approval lifecycle
and launch-discovery flows) and [docs/wireframes.md](docs/wireframes.md)
(low-fidelity layouts for the three main views).

Video link: https://youtu.be/7GvBtS3knQE
---

## Project Overview and Goals

The marketing team needs a single place to plan and track product launches
(name, date, market, assets) as they move through an approval flow, instead
of chasing status over spreadsheets and chat threads. The goals for this
challenge were to build:

- **CRUD** for launches (create, edit, delete, list).
- A **four-stage approval flow** — Draft → In review → Approved → Published —
  enforced by the server, not just suggested by the UI.
- A **calendar/timeline view** of upcoming launches.
- **Filters and search** by market, status, and date.
- **Basic roles** (creator vs. approver) with genuinely different
  permissions, not just a different label in the header.

The technical focus was balancing a polished UI with non-trivial backend
logic. Two decisions carry most of that weight and show up throughout this
document: the state machine is defined once, declaratively, on the server,
and every status change is stored as an immutable row instead of overwriting
a single column — see "Core idea" below.

---

## Setup Instructions

Three commands:

```bash
npm install
```

```bash
npm run reset
```

```bash
npm run dev
```

- Client: <http://localhost:5173>
- API: <http://localhost:3001/api/v1>

`npm run dev` starts both at once. `npm run reset` rebuilds the database with
4 users, 4 markets, and 24 launches spread across the four statuses.

### Tests

```bash
npm test
```

15 API tests (`node:test` + `supertest`) covering CRUD, the two business
guards, role-based permissions, and the full happy path with its history.

There are no React component tests: a conscious time trade-off, prioritizing
backend logic (where the non-trivial part of the challenge lives) over
frontend coverage. The frontend was verified by hand in the browser (list,
detail with role switching, calendar, and creation with validation).

---

## Technologies Used

**Runtime**

| Package | What it's used for |
|---|---|
| `express` | HTTP server and routing for the API (`/api/v1/...`). |
| `better-sqlite3` | The database. Embedded SQLite, no separate server to install — the `.db` file lives inside the project. |
| `date-fns` | Date math: the calendar grid, relative/absolute date formatting. |
| `react` / `react-dom` | The frontend UI. |
| `react-router-dom` | The client's three routes (`/launches`, `/launches/:id`, `/calendar`) and navigation between them. |
| `dotenv` | Loads environment variables from a `.env` file if one exists (mostly unused now that config was simplified to fixed values). |

**Development only**

| Package | What it's used for |
|---|---|
| `vite` | Frontend dev server (instant reload) and production bundler. |
| `@vitejs/plugin-react` | Teaches Vite to understand `.jsx` files. |
| `concurrently` | Lets `npm run dev` start the backend and frontend together with one command. |
| `supertest` | Simulates HTTP requests against the API in tests, without needing a real open port. |

`node:test` (for tests) and `node:crypto` (for generating launch IDs) aren't
listed because they ship with Node.js — no install required.

---

## Core idea

> **The state machine lives in the backend and is the sole authority.**

The frontend doesn't know what "approve" means or who can do it. Every API
response includes `available_transitions` for the current user:

```jsonc
"available_transitions": [
  { "action": "approve", "label": "Approve", "enabled": false,
    "reason": "You can't approve a launch you created yourself.",
    "requires_comment": false },
  { "action": "reject",  "label": "Reject", "enabled": true,
    "reason": null, "requires_comment": true }
]
```

[`TransitionActions.jsx`](src/frontend/components/TransitionActions.jsx) walks
that array and renders one button per entry. **It doesn't contain a single
role condition.** A disabled button in React is a courtesy; the server's
`403`/`409`/`422` is the rule.

The second decision: **every transition is an immutable historical fact.**
`status` is never overwritten — a row is inserted into `status_history` and
the projection is updated in the same transaction (`db.transaction()` in
[`launches.js`](src/backend/launches.js)). The audit timeline comes free from
that model; it isn't a separate feature.

### Adding a status to the flow

Edit an object in [`stateMachine.js`](src/backend/domain/stateMachine.js):

```js
scheduled: {
  from: ['APPROVED'], to: 'SCHEDULED',
  roles: ['APPROVER'],
  guards: ['dateHasArrived'],
  label: 'Schedule',
},
```

No routes and no components change.

---

## Roles and demo users

Identity travels in the `X-User-Id` header and is chosen from the selector in
the panel's header bar.

| User | Role | |
|---|---|---|
| `u-maps` · Maria Paula Suarez | CREATOR | creates and edits their own |
| `u-juli` · Maria Juliana Cerquera | CREATOR | |
| `u-lau` · Laura Ceron | APPROVER | approves, rejects, publishes |
| `u-juan` · Juan Pablo Castaño | APPROVER | |

Switching person in the selector rebuilds the interface: buttons, edit
permissions, and blocking reasons are recalculated on the backend and arrive
the next time the view requests its data (there's no cache to invalidate:
every hook in [`api/hooks.js`](src/frontend/api/hooks.js) includes the active
user among its dependencies, so switching person triggers the refetch on its
own).

### Business guards

| Guard | Rule | Status code |
|---|---|---|
| `hasName` | Name ≥ 3 characters | `422` |
| `hasFutureDate` | Future date when submitting for review | `422` |
| `hasAtLeastOneAsset` | At least one asset | `422` |
| `dateHasArrived` | Can't publish before the scheduled date | `422` |

`dateHasArrived` is the one that lifts the exercise above a plain CRUD: it's a
real business rule, impossible to guarantee from the client.

In addition, **creating a launch is an exclusive privilege of the `CREATOR`
role** (`403` if an `APPROVER` tries) — it's a simple "basic roles" directive,
not a state-machine guard: an `APPROVER` is never the owner of anything, so
they only approve, reject, or publish other people's work.

That's also why there's no separate "can't approve your own launch" guard in
`stateMachine.js`: since only a `CREATOR` can own a launch, the condition
"the approver is also the owner" can never be true, so a guard written for
it would be dead code. The permission matrix below is the single source of
truth for who can do what:

| Action | CREATOR (owner) | CREATOR (other) | APPROVER |
|---|:---:|:---:|:---:|
| View list / calendar / detail | Yes | Yes | Yes |
| Create a launch | Yes | — | No |
| Edit / delete (`DRAFT` only) | Yes | No | Yes |
| Manage assets (`DRAFT` only) | Yes | No | Yes |
| `submit` | Yes | No | No |
| `approve` / `reject` / `publish` | No | No | Yes |

Order of checks inside a transition is deliberate — status (`409`) before
role (`403`) before guards (`422`) — so an approver hitting an already-closed
launch always gets "wrong status," never a misleading validation message.

---

## Endpoints

| Method | Route | Permission |
|---|---|---|
| `GET` | `/api/v1/health` | public |
| `GET` | `/api/v1/session` · `/markets` · `/workflow` · `/stats` | anyone |
| `GET` | `/api/v1/launches` | anyone (filters: `q`, `status`, `market`, `from`, `to`, `owner_id`, one value each) |
| `POST` | `/api/v1/launches` | anyone |
| `GET` | `/api/v1/launches/:id` | anyone |
| `PATCH` · `DELETE` | `/api/v1/launches/:id` | owner or APPROVER, `DRAFT` only |
| `POST` | `/api/v1/launches/:id/transitions` | per the state machine |
| `GET` | `/api/v1/launches/:id/history` | anyone |
| `POST` · `DELETE` | `/api/v1/launches/:id/assets` | owner or APPROVER, `DRAFT` only |
| `GET` | `/api/v1/calendar?from=&to=` | anyone |

Ready-to-run collection: [docs/api.http](docs/api.http).

`GET /workflow` exposes the state machine as data: proof that the flow is
defined in a single place.

Every error follows the same shape, and `message` is written to be shown
directly in a toast — no extra `details` object to parse:

```jsonc
{ "error": { "code": "GUARD_FAILED", "message": "You can't approve a launch you created yourself." } }
```

---

## Data model and invariants

Four tables: `users`, `markets`, `launches`, `assets`, plus the append-only
`status_history` that every transition writes to. The invariants below are
what keep the model honest, and what the guards and the transaction exist to
protect:

| Invariant | Guaranteed by |
|---|---|
| `launches.status` always equals the `to_status` of the last `status_history` row | Single transaction in `transition()` |
| Every `status_history` row has a valid actor | FK + identity middleware |
| A `PUBLISHED` launch doesn't accept edits to business fields | Guard in `canEdit()` |
| Deleting a launch cascades to its assets and history | `ON DELETE CASCADE` |

---

## Structure

```
src/shared/schemas.js         Shared constants (statuses, roles, labels)
src/backend/
  domain/                     stateMachine.js · guards.js
  launches.js                 * all business logic and data access
  httpError.js                HTTP error helper (status + code + message)
  middleware/                 identity · errorHandler
  routes/                     HTTP <-> use case
src/frontend/
  api/                        HTTP client (client.js) + hand-rolled data hooks (hooks.js)
  context/                    SessionContext (identity) · FiltersContext (URL)
  views/                      ListView · DetailView · CalendarView
  components/                 * TransitionActions.jsx
tests/                        15 API tests
```

### Client-side state management

| Concern | Solution |
|---|---|
| Server data | `fetch` + `useState`/`useEffect` in [`api/hooks.js`](src/frontend/api/hooks.js), no cache |
| Refresh after a mutation | Every component calls `reload()` after an action; there's no cross-invalidation because there's no cache to invalidate |
| Filters | `useSearchParams` — the URL is the source of truth |
| Identity | `SessionContext`; `userId` travels as a dependency of every data hook |
| Forms | Controlled inputs + one `validate()` function per form, duplicating the backend's rules by hand |

Every hook in `api/hooks.js` re-fetches from the server rather than keeping
a shared cache, so each one stays simple: fetch, store, render. In practice,
a brief "loading…" moment appears right after an action, and the launch's
validation rules live in two small places — the backend and the form —
short enough in each to keep them in sync by inspection.

---

## What's verified

The 15 API tests and the manual browser pass cover the cases that actually
prove the rules are enforced server-side, not just hidden in the UI:

| Case | Expected result |
|---|---|
| `approve` on a `DRAFT` launch | `409 INVALID_TRANSITION` |
| A `CREATOR` calling `approve` / `reject` / `publish` | `403 ROLE_NOT_ALLOWED` |
| An `APPROVER` trying to create a launch | `403` |
| `reject` without a comment | `400 COMMENT_REQUIRED` |
| `submit` with no assets attached | `422 GUARD_FAILED` |
| `submit` with a past launch date | `422 GUARD_FAILED` |
| Editing a launch outside `DRAFT` | `403` |
| After any transition | `launches.status` matches the last `status_history` row |

Forcing a blocked action with `curl` (bypassing the UI entirely) returns the
same error as clicking the disabled button would have — confirmation that
the rule lives in the backend, not in whether a button is greyed out.

---

## Known Issues and Limitations

**No real authentication.** Conscious decision: the demo prioritizes
demonstrating *authorization* — where the interesting logic lives — over
*authentication*, which is a solved problem. The only point to replace is
[`identity.js`](src/backend/middleware/identity.js): verify a JWT and
populate `req.actor` with the same contract.

**Assets by URL, not upload.** The data model already supports binaries;
adding `multer` and storage would be additive, without touching the domain.

**Permission before validation.** `PATCH` and the assets routes check whether
the launch is editable *before* validating the body. Without that order,
editing a published launch with a too-short name would respond "name needs 3
characters" when the correct response is "this can no longer be edited."

**No concurrent-edit locking.** Two people editing the same draft can step on
each other. The planned evolution is `updated_at` as an ETag and `409` on
`PATCH`.

**No pagination or configurable sorting.** With ~24 demo launches it isn't
needed; filtering by status/market/date/text is enough to navigate the list.

**Home-grown calendar.** A monthly grid is ~80 lines with `date-fns`; a
library would bring in 200 kB and a styling system foreign to the app's own.

---

## Use of AI assistance

Claude (Anthropic) was used while building this project as a learning and
review tool — to get explanations of concepts and feedback on decisions
already being made, not to generate the domain logic that ended up in the
repository. Some examples of the kind of prompts used:

- "I have a status column that gets overwritten on every update, and I also
  need an audit trail of who changed it and when. Is there a data model that
  gives me both without keeping two things in sync by hand?"
- "Explain what `db.transaction()` does in `better-sqlite3` and why updating
  a row and inserting a history row need to happen inside the same one."
- "I only want one guard to run per action, but some actions need several
  business rules checked at once (name length, future date, at least one
  asset). What's a clean way to model a list of guards per transition
  instead of one big `if` block?"
- "If only one role is allowed to own something, do I still need a separate
  check for 'you can't approve your own work'? Help me reason through
  whether that guard would ever actually run."
- "Walk me through what happens, step by step, when a `PATCH` request hits a
  launch that's already `PUBLISHED` — I want to make sure the permission
  check happens before the field validation, not after."
- "How would you structure a REST error response so the frontend can show
  it directly in a toast without needing a switch statement per error code?"

The final code, the reasoning behind each decision, and what to simplify or
leave as a known limitation were all reviewed and understood before being
included here — the goal was to learn the concepts this challenge actually
tests (transactions, a declarative state machine, guard composition, and the
backend-as-sole-authority boundary), not to submit logic without being able
to explain it.
