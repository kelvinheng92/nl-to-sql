# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a natural language to SQL (NL-to-SQL) project. Users should be able to type in natural language, which will then convert to SQL statements to run against a database of tables with clear columns and metadata, followed by presenting the output in whichever kind of visualisation the user reequested

As code is added, update this file with relevant build commands, architecture notes, and development workflows.

## Architecture

```
React (port 5173) --/api/* proxy--> FastAPI (port 8000) --> PostgreSQL
                                            |
                                     Anthropic API (Claude claude-sonnet-4-6)
```

**Request flow:** NL question → schema introspection (60s cache) → Claude generates SQL → execute with 30s timeout → return {sql, columns, rows, viz_type, error}

## File Structure

```
nl_to_sql/
├── backend/
│   ├── main.py          # FastAPI app, CORS, /api/query, /health
│   ├── db.py            # schema introspection + caching + query execution
│   ├── llm.py           # Claude API call + prompt
│   ├── requirements.txt
│   ├── .env.example
│   └── seed.sql         # DROP/CREATE/INSERT for customers, products, account_holdings
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   ├── index.css
│   │   └── components/
│   │       ├── QueryInput.jsx    # textarea + viz selector + Ctrl+Enter submit
│   │       ├── SqlDisplay.jsx    # syntax-highlighted SQL + copy button
│   │       ├── ResultsTable.jsx  # scrollable table, null badges, row count
│   │       └── ResultsChart.jsx  # Recharts bar/line/pie
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js            # proxy /api -> :8000
│   ├── tailwind.config.js
│   └── postcss.config.js
└── CLAUDE.md
```

## Database Schema

Three tables (seeded via `backend/seed.sql`):
- **customers**: customer_id, name, age, tenure (years), country — 50 rows
- **products**: id, customer_id, product, date — ~200 rows
- **account_holdings**: id, customer_id, account_type, balance — ~150 rows

## Dev Commands

```bash
# First-time database setup
psql $DATABASE_URL -f backend/seed.sql

# Backend
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL and ANTHROPIC_API_KEY
uvicorn main:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

## Key Implementation Details

- **SQL guard:** Only SELECT or WITH … SELECT queries are allowed; others are rejected before execution
- **Viz auto-detection:** 2-col results with numeric col[1] → line (if col[0] has date keyword), pie (≤6 rows), bar (>6 rows); else table
- **Schema cache:** 60-second in-process cache (thread-safe) to avoid repeated `information_schema` queries
- **Error handling:** SQL errors returned as HTTP 200 with `error` field so the frontend can display them gracefully
- **Viz override:** User can switch between table/bar/line/pie tabs without re-querying
