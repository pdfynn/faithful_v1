<h1 align="center">🕊️ Faithful</h1>

<p align="center">
  <b>A prayer journal with AI reflections.</b><br/>
  Write a prayer, tag it, follow it over time, and receive a short reflection,
  a Bible verse and a follow-up question, streamed to the page as it is written.
</p>

<p align="center">
  <a href="#-what-it-does">Features</a>
  &nbsp;·&nbsp;
  <a href="#-how-it-works">How it works</a>
  &nbsp;·&nbsp;
  <a href="#-security-model">Security</a>
  &nbsp;·&nbsp;
  <a href="#-setup--running">Setup</a>
  &nbsp;·&nbsp;
  <a href="#-testing">Testing</a>
</p>

<p align="center">
  <a href="https://github.com/pdfynn/faithful_v1/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/pdfynn/faithful_v1/actions/workflows/ci.yml/badge.svg" /></a>
  <img alt="Next.js" src="https://img.shields.io/badge/framework-Next.js%2016-000000?logo=nextdotjs&logoColor=white" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/database-Supabase%20Postgres-3FCF8E?logo=supabase&logoColor=white" />
  <img alt="Claude API" src="https://img.shields.io/badge/AI-Claude%20API-D97757?logo=anthropic&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/styling-Tailwind%204-06B6D4?logo=tailwindcss&logoColor=white" />
</p>

---

## Table of contents

1. [What it does](#-what-it-does)
2. [How it works](#-how-it-works)
3. [Pages](#-pages)
4. [Repository layout](#-repository-layout)
5. [Components in detail](#-components-in-detail)
6. [Security model](#-security-model)
7. [Requirements](#-requirements)
8. [Setup & running](#-setup--running)
9. [Testing](#-testing)
10. [Configuration reference](#-configuration-reference)
11. [Troubleshooting](#-troubleshooting)
12. [Known issues & limitations](#-known-issues--limitations)
13. [Code conventions](#-code-conventions)
14. [Roadmap](#-roadmap)

---

## ✨ What it does

Faithful is a private place to keep prayers and see how they unfold over time.

| | Feature | Details |
|---|---|---|
| ✍️ | **Prayer entries** | Write, edit and delete entries, each with a title, body and tags. |
| 🏷️ | **Custom tags** | Every account starts with Thanksgiving, Intercession, Confession and Petition. Create your own, then rename, recolor or delete tags in Settings. |
| 🪄 | **AI reflection** | A short reflection, a Bible verse and a follow-up question, streamed in as Claude writes them. Once saved, it is not regenerated. |
| 🧵 | **Update log** | Add dated updates under a prayer as things change. |
| ✅ | **Answered prayers** | Mark a prayer as answered and see it on a vertical timeline, with how long it took. |
| ⭐ | **Favorites** | Pin meaningful prayers to their own page. |
| 🔎 | **Search & filters** | Search the journal, filter by tag, answered or favorite, and sort newest or oldest first. |
| 📊 | **Dashboard** | Total prayers, answered rate, most-used tag, current daily streak and recent entries. |
| ⚙️ | **Settings** | Change your display name, manage tags, choose a reflection tone (gentle and pastoral, or direct and simple), log out or delete your account. |

---

## 🧠 How it works

Faithful is a **Next.js App Router** app backed by **Supabase** (Auth and Postgres). Server Components read data, **Server Actions** handle writes, and one **Route Handler** streams AI reflections. **Row Level Security** in Postgres decides which rows each user can reach.

```mermaid
flowchart TB
    B["📱 Browser<br/>React client components"]

    subgraph Next["▲ Next.js server"]
        P["proxy.ts<br/>session refresh + route guard"]
        SC["Server Components<br/>reads"]
        SA["Server Actions<br/>writes"]
        RH["/api/reflect<br/>streaming Route Handler"]
    end

    AUTH["🔑 Supabase Auth"]
    DB[("🗄️ Postgres<br/>Row Level Security")]
    AI["🤖 Claude API"]

    B --> P
    P --> SC
    P --> SA
    P --> RH
    P <--> AUTH
    SC --> DB
    SA --> DB
    RH --> DB
    RH <--> AI
```

### AI reflection flow

A reflection is requested the first time you open an entry that doesn't have one.

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant R as /api/reflect
    participant D as Postgres
    participant C as Claude API

    B->>R: POST { prayerId }
    R->>R: check the signed-in user (401 if none)
    R->>D: reflection already saved? (409 if yes)
    R->>D: load prayer and tags (404 if not visible)
    R->>D: load reflection tone
    R->>C: stream request
    loop each text delta
        C-->>R: text
        R-->>B: text chunk
        B->>B: parse partial text and render
    end
    R->>D: insert parsed reflection
    R-->>B: close stream
```

Two details make this work:

- **One parser for partial and final text.** Claude replies in a labeled format (`REFLECTION`, `VERSE`, `VERSE_REF`, `QUESTION`). `parseReflectionText` accepts an unfinished string, so the browser uses it for the live preview and the server uses it for the saved copy. It also strips duplicate quotation marks and a repeated verse reference.
- **Save, then close.** The route writes the reflection before closing the stream. Closing first would let the response finish while the save was still pending.

---

## 🗺 Pages

| Route | Sign-in | Purpose |
|---|:-:|---|
| `/login`, `/signup` | No | Email and password authentication |
| `/` | Yes | Landing page (see [known issues](#-known-issues--limitations)) |
| `/dashboard` | Yes | Stats and recent entries |
| `/journal` | Yes | Feed with search, filters and sorting |
| `/journal/new` | Yes | Write a prayer |
| `/journal/[id]` | Yes | Entry, AI reflection and update log |
| `/journal/[id]/edit` | Yes | Edit an entry |
| `/favorites` | Yes | Favorited prayers |
| `/answered` | Yes | Answered-prayers timeline |
| `/settings` | Yes | Profile, tags, reflection tone and account |

---

## 🗂 Repository layout

```text
faithful_v1/
├── .github/workflows/ci.yml     ← unit tests + database tests
├── src/
│   ├── proxy.ts                 ← runs on each matched request (Next.js 16 name for middleware)
│   ├── app/
│   │   ├── (app)/               ← journal, dashboard, favorites, answered, settings
│   │   ├── api/reflect/         ← streaming AI reflection endpoint
│   │   ├── auth/confirm/        ← email confirmation code exchange
│   │   ├── login/ · signup/
│   │   └── page.tsx             ← landing page
│   ├── components/              ← auth, layout, prayers, settings, ui
│   ├── lib/
│   │   ├── actions/             ← Server Actions (auth, prayers, tags, profile, account)
│   │   ├── data/                ← read helpers used by Server Components
│   │   ├── supabase/            ← browser, server, proxy and admin clients
│   │   ├── claude.ts            ← prompt and model settings
│   │   └── reflection-format.ts ← reflection parser
│   └── test/supabase-mock.ts    ← shared Supabase test double
└── supabase/
    ├── config.toml              ← local stack settings
    ├── migrations/              ← schema, RLS policies, grants
    └── tests/database/          ← pgTAP RLS tests
```

Unit tests sit in `__tests__/` folders next to the code they cover.

---

## 🧩 Components in detail

### 1. Frontend

React 19 and Tailwind CSS 4. Pages are Server Components by default. Interactive pieces, such as the journal feed, entry view, prayer form and settings controls, are Client Components. Favorite, answered and new-update controls update the screen immediately while the Server Action runs.

### 2. Server Actions

| File | Actions |
|---|---|
| `auth.ts` | `signup`, `login`, `logout` |
| `prayers.ts` | `createPrayer`, `updatePrayer`, `deletePrayer`, `toggleFavorite`, `toggleAnswered`, `addPrayerUpdate` |
| `tags.ts` | `createTag`, `renameTag`, `updateTagHue`, `deleteTag` |
| `profile.ts` | `updateDisplayName`, `updateReflectionTone` |
| `account.ts` | `deleteAccount` |

Apart from `signup` and `login`, data-changing actions check for a signed-in user. When a row needs an owner, the user ID comes from the session, never from the request. Actions that target an existing row by ID rely on Row Level Security to block other users' rows.

### 3. AI reflections

| Setting | Value |
|---|---|
| Model | `claude-haiku-4-5` |
| Output limit | 500 tokens |
| Input | Prayer title, body and tag names, plus the chosen tone |

**Why Haiku:** a reflection is a few sentences generated after journal entries, so cost grows with use and the task doesn't need a larger model. The prompt also tells the model not to present itself as spiritual authority.

> **Privacy note:** the title, body and tags of a prayer are sent to Anthropic's API to generate its reflection.

### 4. Data model

| Table | Holds |
|---|---|
| `profiles` | Display name and reflection tone, one row per user |
| `tags` | Name, color hue and default flag; names are unique per user |
| `prayers` | Title, body, favorite, answered and `answered_at` |
| `prayer_tags` | Links between prayers and tags |
| `prayer_updates` | Dated updates under a prayer |
| `ai_reflections` | Reflection text, verse, verse reference and question |

A database trigger creates the profile and the four default tags when a user signs up.

---

## 🔐 Security model

All six tables have **Row Level Security** enabled. Policies compare the row's owner with `auth.uid()`.

| Access | Own rows | Another user's rows | Signed out |
|---|:-:|:-:|:-:|
| Read | ✅ | — | — |
| Create, update, delete | ✅ * | — | — |

\* `profiles` rows are created by the sign-up trigger and removed when the account is deleted. Users can read and update their own, and have no delete policy.

Further protections:

- **Table grants are explicit.** Only the `authenticated` role is granted access to the app tables.
- **Ownership can't be forged.** `WITH CHECK` policies reject inserts that name another user as the owner.
- **Account deletion is narrow.** It needs the Supabase **service role key**, which bypasses Row Level Security. The key is used only on the server, and the ID being deleted always comes from the caller's session. Foreign keys with `on delete cascade` then remove the user's data.

---

## 🧰 Requirements

| Tool | Version | Why |
|---|---|---|
| **Node.js** | 22 (used in CI) | Next.js, Vitest and the Supabase CLI |
| **Docker** | Recent | Runs the local Supabase stack and database tests |
| **Anthropic API key** | — | AI reflections |

The Supabase CLI is installed by `npm install` as a dev dependency. Docker is only needed for the local stack, not if you use a hosted Supabase project.

---

## 🚀 Setup & running

### 1. Install

```bash
git clone https://github.com/pdfynn/faithful_v1.git
cd faithful_v1
npm install
```

### 2. Start Supabase locally

With Docker running:

```bash
npx supabase start
```

This applies the migrations to a new local database and prints the API URL and keys. To see them again, run `npx supabase status`.

### 3. Add environment variables

Create `.env.local` in the project root:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-or-secret-key
ANTHROPIC_API_KEY=your-anthropic-key
```

> **Never** prefix the service role key or the Anthropic key with `NEXT_PUBLIC_`. That would expose them to the browser. `.env*` files are ignored by Git.

### 4. Run the app

```bash
npm run dev
```

Open [http://localhost:3000/signup](http://localhost:3000/signup) and create an account.

### Using a hosted Supabase project

1. Link the project and push the migrations:
   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```
   ```bash
   npx supabase db push
   ```
2. Turn off email confirmation in the project's authentication settings. The sign-up flow expects a session right away.
3. Put the project's URL and keys in `.env.local`.

### Scripts

| Command | Does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Lint the code |
| `npm test` | Run the Vitest suite |

---

## 🧪 Testing

**68 tests** across two layers.

| Suite | Tests | Covers |
|---|:-:|---|
| **pgTAP**, against a real Postgres database | 28 | Owner-only access, rejected cross-user writes, anonymous requests and cascade deletion on account removal |
| **Vitest**: reflection pipeline | 24 | Prompt and tone settings, parsing of partial and complete replies, route guards, streaming and saving |
| **Vitest**: Server Actions | 16 | Selected prayer, tag, profile and account actions, including signed-out and failure cases |

Unit tests mock Supabase and the Anthropic SDK, so they need no keys or network access:

```bash
npm test
```

Database tests need the local Supabase stack running:

```bash
npx supabase test db
```

**CI:** GitHub Actions runs two jobs on pushes to `main` and on pull requests. One runs Vitest. The other starts a local Supabase stack on the runner and runs the pgTAP suite.

---

## 🔧 Configuration reference

| Setting | Location | Value |
|---|---|---|
| Model and output limit | `src/lib/claude.ts` | `claude-haiku-4-5`, 500 tokens |
| Tone instructions | `src/lib/claude.ts` → `TONE_INSTRUCTIONS` | `gentle` (default), `direct` |
| Default tags | `supabase/migrations/` → `handle_new_user()` | 4 tags |
| New-tag color choices | `src/components/prayers/NewPrayerForm.tsx` → `COLOR_HUES` | 6 hues |
| Preview length in lists | `src/lib/data/prayers.ts` | 140 characters |
| Minimum password length (sign-up form) | `src/app/signup/page.tsx` | 8 characters |
| Local ports | `supabase/config.toml` | API 54321 · database 54322 · Studio 54323 |

---

## 🩺 Troubleshooting

| Symptom | Fix |
|---|---|
| `supabase start` can't reach Docker | Open Docker and wait until it is running. |
| `Rate exceeded` while pulling images | Wait a moment and run `npx supabase start` again. |
| A container network is "not found" | Run `npx supabase stop`, then `npx supabase start`. |
| Every page sends you to `/login` | You're signed out. Check the Supabase URL and key if sign-in also fails. |
| "Couldn't generate a reflection right now." | Check `ANTHROPIC_API_KEY` and the server logs, then reload the entry. |
| Account deletion fails | Check `SUPABASE_SERVICE_ROLE_KEY`. |

Restart `npm run dev` after changing `.env.local`.

---

## 🚧 Known issues & limitations

- **Signed-out visitors can't see the landing page.** The route guard only exempts `/login` and `/signup`, so `/` redirects to login. The page's "No account needed to try it" line is also inaccurate.
- **Email confirmation links don't work for signed-out users.** The same guard covers `/auth/confirm`. This has no effect while email confirmation is off.
- **"Forgot password?" is a placeholder.** Password reset isn't built.
- **The month selector on the answered timeline is display-only.**
- **Some reflection failures aren't handled.** The result of the database insert isn't checked, and an error during streaming isn't caught.
- **Simultaneous requests could create duplicate reflections.** The route checks for an existing one first, but there is no unique constraint on `ai_reflections.prayer_id`.
- **Child rows don't verify the parent's owner.** Policies on tag links, updates and reflections check the row's own `user_id`, not who owns the referenced prayer or tag. Someone who knew another user's prayer ID could attach a row of their own to it. This would not give them access to the prayer.
- **Multi-step saves aren't transactional.** A prayer and its tag links are written separately.
- **Dates follow the server's time zone,** which can affect displayed dates and the daily streak.
- **No UI component or end-to-end tests yet.** Read helpers in `lib/data` are also untested.

---

## 📝 Code conventions

- **Authorization lives in the database.** Row Level Security is the boundary between users.
- **Reads and writes are separate:** reads in `lib/data`, writes in `lib/actions`.
- **Schema changes are migrations** in `supabase/migrations`.
- **Comments explain why,** especially security decisions and Next.js 16 behavior.

---

## 🗺 Roadmap

- AI insight when a prayer is marked answered, using its update log
- Ask-AI chat over journal history (retrieval-augmented generation)
- Password reset
- Fix the public landing page and confirmation route
- Unique constraint and error handling for reflections
- Ownership checks on child rows
- UI component and end-to-end tests

---

<p align="center"><sub>Built with Next.js, Supabase and the Claude API.</sub></p>
