# Trader Hub

A personal forex trading journal and analytics dashboard with AI-powered coaching reports.

## Stack

- **Frontend**: React + Vite + Tailwind CSS (dark terminal theme)
- **Backend**: Node.js + Express
- **Database**: SQLite (local, no external dependencies)
- **AI**: Anthropic Claude (`claude-sonnet-4-20250514`)

## Setup

### 1. Install dependencies

```bash
npm install
cd backend && npm install
cd ../frontend && npm install
```

Or from the root:

```bash
npm run install:all
```

### 2. Configure environment

Create a `.env` file in the `backend/` directory:

```bash
cp .env.example backend/.env
```

Edit `backend/.env` and add your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-...
PORT=3001
```

### 3. Seed the database

```bash
cd backend && npm run seed
```

This creates 2 sample accounts and 15 sample trades so the UI is populated immediately.

### 4. Run the app

From the project root:

```bash
npm run dev
```

This starts both servers concurrently:
- Backend API: `http://localhost:3001`
- Frontend: `http://localhost:5173`

Open `http://localhost:5173` in your browser.

## Features

- **Dashboard** — Combined P&L, win rate, session breakdown, setup performance, cumulative P&L chart
- **Accounts** — Multi-account tracking with per-account metrics and trade history
- **Trade Journal** — Full trade log with filtering by account, pair, session, setup, outcome, emotion, date range
- **AI Analysis** — Claude-powered coaching reports saved to history

## Notes

- R:R ratio is auto-calculated from entry/stop/take-profit on trade entry
- Session is auto-suggested from entry time (UTC): Asian 00–08, London 07–16, NY 13–22
- Setup type field has autocomplete from your previously used setups
- The AI report button requires a valid `ANTHROPIC_API_KEY` in `backend/.env`
