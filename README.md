# LOCKIN — Learning Vault

**LOCKIN** is a student learning platform that transforms raw study materials (PDFs, Word docs, notes) into structured, interactive learning paths — so nobody has to stare at 150 pages wondering where to start.

Upload once → LOCKIN extracts, structures and indexes the material → you learn through short explanations, quizzes, flashcards and a personal study plan, while XP, daily quests, streaks, a leaderboard and achievements keep you locked in.

## Features

- **Upload & process** — PDF, DOCX, TXT, MD (up to 25 MB, max 20 docs). Text extraction with chapter/topic detection, concept/definition/formula/fact extraction, common-mistake detection and extractive summaries.
- **Learning path** — every material becomes an ordered path of topics with status (`NOT STARTED → LEARNING → DEVELOPING → STRONG → MASTERED`) and estimated study time (250 wpm reading pace).
- **Explain it simply** — Quick / Simple / Detailed explanation modes per topic, grounded in the uploaded text.
- **Ask LOCKIN** — a grounded AI tutor over the selected document: chapter explanations, definitions, comparisons, “what should I memorize?”, weakness reports and retrieval-based answers with page citations. If the material can't answer, it says so instead of inventing.
- **PDF → Quiz** — 5/10/20 questions, Easy/Medium/Hard/Mixed, MCQ / True-False / Short Answer, all generated from the material, with explanations, scoring, weakness detection and automatic review recommendations.
- **PDF → Flashcards** — generated decks with Again / Hard / Good / Easy spaced-repetition ratings.
- **PDF → Study plan** — set an exam date and daily minutes; LOCKIN packs topics into days, schedules spaced review, adapts to weak topics and keeps progress.
- **Progress & smart review** — mastery per topic/subject, weak-topic detection, “needs attention” recommendations.
- **Gamification** — XP, levels, daily quests, streaks, leaderboard and achievements.
- **Accounts** — create an account, log in later, delete your account (real deletion request + sign-out). All data is per-user and private.

## Tech

- **React 18 + Vite**, `react-router-dom`, `framer-motion` (page transitions), `vaul` (bottom sheets), `lucide-react` icons.
- **pdfjs-dist** for PDF text extraction, **mammoth** for DOCX.
- **Client-side analysis engine** (`src/lib/analyze.js`, `retrieval.js`, `quiz.js`, `flashcards.js`, `plan.js`, `tutor.js`) — works fully offline, no AI API required. The engine is modular, so an LLM adapter can be plugged into the same pipeline (extract → chunk → index → retrieve → generate) later.
- **Storage design** — metadata/progress in `localStorage`, large extracted content in `IndexedDB` (per-user keys), so huge documents never bloat the database. Deleting a material cleans up its extracted content.

## Scripts

```bash
npm install
npm run dev      # dev server
npm run build    # production build
npm run preview  # preview the build
```

## Privacy & copyright

Uploaded materials are used only to help the individual student study. Nothing is public, searchable or shareable. Generated explanations, quizzes and flashcards are original transformations — the app never reproduces large verbatim portions of the source document, and refuses requests to bypass copyright.
