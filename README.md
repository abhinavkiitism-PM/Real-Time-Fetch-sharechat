# ShareChat Trends — Real-Time Trending Tags for Bharat

A working prototype of an automated trending-tags system + ShareChat-style mobile feed.
Built for the ShareChat APM case study.

**Live**: see the replit preview / published URL.
**Stack**: TanStack Start (React 19 + Vite 7) on Cloudflare Workers · replit Cloud · replit AI Gateway (Gemini 3 Flash) · NewsData.io · Google Trends India RSS.

---

## How it works

### Sources (real-time, fetched on every invocation)

| Source | Why | What we pull |
|---|---|---|
| **NewsData.io** | India-specific news velocity, both Hindi & English | Latest 20 articles, `country=in`, `language=hi,en` |
| **Google Trends India RSS** | Daily search-volume spikes, free, no auth | Top ~25 trending queries with approx. traffic |

Both sources fire in parallel from a TanStack server function (`createServerFn`) so the client never sees raw signals or API keys.

### Ranking & metadata (replit AI Gateway → Gemini 3 Flash)

Raw signals (≈45–60 items) are passed to `google/gemini-3-flash-preview` via a strict OpenAI-style **tool call** (`emit_trending_tags`). The model is instructed to:

- Return ≥ 12 ranked tags
- **Merge duplicates** (5 cricket articles → one `#IndiaVsAustralia`)
- Reject obscure foreign stories — Bharat-relevant only
- Output **bilingual** metadata (Hindi titles/descriptions/hashtags + English equivalents)
- Assign a `category` (sports / news / entertainment / politics / finance / festival / weather / tech / viral)
- Compute a `heat` score (0–100) reflecting velocity × breadth
- Cite which `sources` backed each tag + 1–3 sample real headlines as evidence

Tool-calling guarantees a typed JSON shape — no regex parsing, no hallucinated keys.

### Trend detail (bonus)

Tap any tag → a second server function re-fetches signals, finds the matching tag, and asks Gemini to generate:

- A bilingual AI summary (Hindi primary)
- A **mock sample post** in native ShareChat style (emoji-rich Hindi, plausible Indian author/handle)
- A list of related tags

### Pipeline diagram

```
                ┌────────────────────┐    ┌───────────────────────┐
                │  NewsData.io (IN)  │    │ Google Trends India   │
                │  hi + en, top 20   │    │ RSS daily, top ~25    │
                └─────────┬──────────┘    └──────────┬────────────┘
                          │                          │
                          └────────────┬─────────────┘
                                       ▼
                          ┌─────────────────────────┐
                          │  Server Function        │
                          │  (TanStack createSrvFn) │
                          │  merges raw signals     │
                          └────────────┬────────────┘
                                       ▼
                          ┌─────────────────────────┐
                          │ Replit AI Gateway      │
                          │ google/gemini-3-flash   │
                          │ tool: emit_trending_tags│
                          │ • dedupe • rank • i18n  │
                          │ • category • heat       │
                          └────────────┬────────────┘
                                       ▼
                          ┌─────────────────────────┐
                          │ JSON: 12+ TrendingTags  │
                          │ → React Query cache     │
                          └────────────┬────────────┘
                                       ▼
                ┌──────────────────────┴──────────────────────┐
                ▼                                             ▼
       ┌────────────────┐                         ┌──────────────────────┐
       │ Feed UI (/)    │   tap tag →             │ Detail UI            │
       │ hero + list    │ ─────────────────────▶  │ /trend/:slug         │
       │ filters/search │                         │ + AI summary         │
       └────────────────┘                         │ + mock sample post   │
                                                  └──────────────────────┘
```

---

## UX rationale

**What I optimised for**: speed-to-context on a thumb-scroll. A user opening ShareChat should know what India is talking about in < 3 seconds, in their language.

**Decisions**:

- **Hindi-first**: Devanagari hashtags & descriptions are primary; Roman hashtags are secondary (matches how ShareChat actually surfaces tags). Hind + Noto Sans Devanagari fonts loaded for legibility.
- **Easy integratrion into current User Feed**: Multiple entry points on the main feed pafe, header and 1 in 4 post slot captured by a trending card
- **Hero card for #1**: the top trend gets full visual weight (gradient, large type, heat bar). Ranks 2–N collapse into a compact list — mirrors the inverted-pyramid attention curve on mobile feeds.
- **Heat bar, not just a number**: a pre-attentive visual lets users compare tag intensity at a glance.
- **Category chips on a horizontal strip**: standard mobile pattern, lets users filter without leaving the feed. Each category has an emoji + Hindi label for instant recognition.
- **Source transparency footer**: "X signals from NewsData + Google Trends" — builds trust that this isn't a static list.
- **Detail view = native ShareChat post mock**: rejected a "trend dashboard" approach. Users don't want analytics; they want content. The detail shows an AI summary then jumps straight into a believable post with like/comment/share affordances.
- **What I rejected**: a TikTok-style swipe-up trend reels view (overkill for a v1, harder to evaluate ranking quality); a desktop two-pane layout (brief explicitly said mobile-native).

---

## What I'd build next with 4 more weeks

1. **Multi-language**: extend beyond Hindi to Tamil, Telugu, Marathi, Bengali — same pipeline, language-specific NewsData calls + per-language tag generation.
2. **Better signal mix**: add YouTube India trending API, Reddit r/india velocity, Twitter/X trending (where available), Instagram Reels music trends.
3. **Persistent trend history**: store every invocation in Postgres (replit Cloud) — enables velocity charts ("up 40% in last 2 hours") and decay curves so the system can de-rank cooling tags.
4. **Real content**: replace the mock sample post with actual ShareChat posts joined on tag → top-performing post per trend (requires ShareChat content API access).
5. **Personalisation**: re-rank by user's followed categories + region. Same global pipeline, per-user re-ranking layer in front.
6. **Editorial overrides**: simple admin UI to pin/unpin/blacklist tags — humans-in-the-loop for sensitive content moderation that pure ML can't catch.
7. **A/B + telemetry**: tap-through rate per tag, dwell time on detail view, share rate — feed back into the heat formula as a learned weight.
8. **Pre-cache + scheduled refresh**: pg_cron job hits the pipeline every 10 minutes; UI reads from cache → < 200 ms TTFB instead of waiting on the AI call.

---

## What I used GenAI for

- **Code scaffolding**: replit (this build) generated the TanStack server functions, route files, and UI components.
- **Ranking & dedupe**: Gemini 3 Flash via replit AI Gateway — does the heavy lifting that would otherwise need a custom NLP pipeline (entity resolution, language detection, category classification).
- **AI summary & sample post**: same model, separate tool call.
- I wrote the prompts, schemas, source choice, weighting logic, UX, and design system by hand.

---

## Run locally

This is a replit project. The hosted preview is the canonical environment.

Required secrets (already configured in replit Cloud):
- `NEWSDATA_API_KEY` — from newsdata.io
- `replit_API_KEY` — auto-provisioned by replit Cloud

Routes:
- `/` — feed
- `/trend/:slug` — detail view

Server functions (in `src/lib/trends.functions.ts`):
- `getTrendingTags()` — fetches sources, calls AI, returns ranked list
- `getTrendDetail({ slug })` — returns tag + AI summary + mock post
