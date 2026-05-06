# Command F161 — IT Revision Tool

> Free, open revision tool for **OCR Cambridge Technical Level 3 IT — Unit F161 (Developing Application Software)**.
> No accounts, no AI APIs, no costs. Just hand-written content for the six topic areas, packaged as a clean offline-friendly web app.

![Status](https://img.shields.io/badge/status-ready-green) ![Built with](https://img.shields.io/badge/Next.js-14-blue)

---

## What's inside

| Mode | What you get |
|---|---|
| **Notes** | Full revision notes covering TA1–TA6, with table of contents and search |
| **Definitions** | ~250 key terms auto-extracted into a searchable glossary; Browse / Study mode with hide-and-reveal |
| **Flashcards** | Term/definition flip cards with Known / Learning tracking |
| **Quiz** | **180 hand-written multiple-choice questions** (30 per TA) — filter by topic and difficulty |
| **Exam** | **60 OCR-style exam questions** (10 per TA) — short and extended answer with mark schemes and model answers; self-graded |
| **Mock** | Timed full-paper simulation — covers all six TAs, builds a paper to your chosen mark target and time limit |
| **Stats** | Per-topic accuracy (saved on this device only, no account needed) — spots your weakest topic at a glance |
| **Command words** | Built-in OCR command-word reference: Describe / Explain / Discuss / Evaluate / Justify with examples |

### Topic Areas covered
1. **TA1** — Application Software Considerations
2. **TA2** — Data and Flow in Application Software
3. **TA3** — APIs and Protocols
4. **TA4** — Application Software Security
5. **TA5** — Operational Considerations
6. **TA6** — Legal Considerations

---

## How to use this for revision

1. **Read the Notes** end-to-end first (or jump to weak topics via the table of contents).
2. **Drill the Definitions** in Study mode — hide all, click each to test recall.
3. **Cycle the Flashcards** for the topics that didn't stick.
4. **Run a Quiz** filtered to a single TA at a time, working from easy → hard.
5. **Tackle the Exam Mode**: write a real answer in the textarea, reveal the mark scheme + model answer, then self-grade against the bullets.
   - Short answer (2–4 marks): focus on hitting every bullet.
   - Extended answer (8–12 marks): structure with intro / points / balanced conclusion.
6. Repeat the next day with topic filters set to whatever scored worst.

---

## Run it locally

```bash
git clone <this-repo>
cd command-v2
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No API keys, no environment variables, no database. Everything is bundled.

---

## Deploy for free

Push the repo to GitHub and connect it to **Vercel** (https://vercel.com/new). Zero configuration. Done in under a minute.

You can also export a fully static build:

```bash
npm run build
```

then host the `.next` output on any Node-compatible host (Vercel, Netlify, Render, Railway, your own VPS).

---

## Editing the content

All revision content lives in human-editable files:

| File | What it controls |
|---|---|
| `content/revision/it-f161.md` | The full revision notes (Markdown) |
| `data/quiz.json` | The 180 multiple-choice questions |
| `data/exam.json` | The 48 OCR-style exam questions, with mark schemes and model answers |

Add, remove or fix questions and the UI updates automatically — definitions and flashcards are auto-extracted from the Markdown notes.

### Adding a quiz question

```jsonc
{
  "id": "ta1-q31",
  "topic": "TA1",
  "difficulty": "medium",
  "question": "Which is the main advantage of …?",
  "options": ["A", "B", "C", "D"],
  "answer": 2,
  "explanation": "Brief explanation of why C is correct."
}
```

### Adding an exam question

```jsonc
{
  "id": "ta3-e9",
  "topic": "TA3",
  "type": "extended",
  "marks": 10,
  "commandWord": "Discuss",
  "question": "Discuss…",
  "markScheme": ["1 mark for…", "1 mark for…"],
  "modelAnswer": "Full prose model answer worth full marks…"
}
```

---

## A note on accuracy

Every model answer was hand-written to match the OCR command-word style and the latest specification (including the 2025/2026 PECR reforms, the £17.5m UK GDPR cap and the 2026 ICO investigation powers). They are written to be **examiner-realistic**, not perfect — always cross-check against the OCR specification and recent past papers.

If you spot a factual issue, fix it directly in `data/quiz.json` or `data/exam.json` and submit a pull request — the next student will thank you.

---

## Credits

Built by a student, for students. Free to share, copy and modify.
