# blindspot

> _"Faithful are the wounds of a friend." — Proverbs 27:6_

blindspot is a free, mobile-friendly web app for sharing **anonymous, thoughtful observations ("thoughts")** that help people spot blind spots and grow.  
Built with **Supabase (PostgreSQL + Auth)**, Vite + React + TypeScript, Tailwind CSS, and a lightweight AI review powered by Together AI / OpenRouter.

---

## ✨ Core Idea

1. **One personal link** per user.
2. Anyone can share a **thought** (anonymous, 15 s).
3. An **Instant Review** step uses a free LLM to keep thoughts constructive & block hate-speech.
4. Optional delivery delay (immediate / 1 week / 1 month).
5. Recipient sees thoughts once at least _N_ unique senders have shared (safety).
6. Dark-mode by default (system theme, manual toggle).
7. Everything is—and always will be—**free**. _Soli Deo Gloria._

---

## ✅ Implemented So Far

| Area                         | Status | Notes                              |
| ---------------------------- | ------ | ---------------------------------- |
| Auth (email / password)      | ✔      | Supabase Auth                      |
| Dashboard                    | ✔      | Stats, copy-link, dark-mode        |
| Public thought form          | ✔      | Instant Review, delay, AI approval |
| RLS-secured `feedback` table | ✔      | UUID PKs, policies set             |
| Responsive UI                | ✔      | Tailwind, theme provider           |
| Dark / light / system        | ✔      | Toggle component                   |

---

## 🗺️ Project Structure

```
src/
  components/      reusable UI
  lib/             Supabase + AI helpers
  types/           shared TS types
  App.tsx          router & theme
supabase/
  migrations/      SQL schema & RLS
```

---

## 🔧 Local Setup

```bash
# 1. clone & install
git clone https://github.com/tristdrum/blindspot.git
cd blindspot
npm install

# 2. copy env vars
cp .env.example .env
# fill in: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_TOGETHER_API_KEY

# 3. start dev server
npm run dev
```

---

## 🚀 Build & Deploy

```bash
npm run build        # creates dist/
supabase db push     # run SQL in migrations/
# host dist/ on Vercel / Netlify / Supabase Storage
```

Point blindspot.ltd (or any domain) to the deployed frontend.
Supabase handles the API, DB, and Auth out of the box.

---

## 🤝 Contributing

The repo is public—PRs welcome.
A tiny GitHub logo appears in the footer to hint at the source.

---

## 📜 License

Functional Source License, Version 1.1, Apache 2.0 Future License — see LICENSE.
