<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

---

## Project overview — AI marketplace assistant

Bechedaw is a community buy/sell marketplace. This package is the Next.js 16
(App Router, Turbopack, Tailwind CSS v4, TypeScript strict) client; the Express
API lives in the sibling `../bechedaw-server` repository.

### Feature: floating Gemini AI assistant

A site-wide AI shopping assistant that answers marketplace questions from
approved listings only. All replies come from the real backend — there are no
mock responses in the client.

**Files**

| File | Role |
| --- | --- |
| `src/app/layout.tsx` | Mounts `<AssistantWidget />` once in the root layout, so the launcher is available on every page. |
| `src/components/assistant-widget.tsx` | Floating "Ask AI" launcher button + fixed chat panel (`role="dialog"`, Escape to close, focus returns to the button). The panel is kept mounted and hidden with CSS when closed, so the conversation, scroll position and draft input survive reopening and the page stays interactive. |
| `src/components/assistant-chat.tsx` | Chat UI and state. Messages live in `useState` only (no persistence, no auth). Handles Enter-to-send / Shift+Enter newline, a disabled send button for empty or over-limit drafts, a typing indicator, auto-scroll of the message log, a "New chat" clear action, and inline error bubbles with a Retry button. |
| `src/components/assistant-listing-card.tsx` | Compact recommendation card for one returned listing (title, price, category, condition, location) linking to `/listings/[id]`. |
| `src/lib/api.ts` (section "AI assistant") | `askAssistant()` → `POST {API_BASE}/api/assistant` with `{ message }`, expecting `{ success: true, reply, listings }`. Also exports `describeAssistantFailure()` (status → user-facing copy + whether retry makes sense), `MAX_ASSISTANT_MESSAGE_LENGTH` (1000, mirrors the backend), and the `AssistantListing`/`AssistantResult`/`AssistantFailure` types. |

**Conventions to follow**

- `API_BASE` comes from `NEXT_PUBLIC_API_URL` (see `.env.local`), never a
  hardcoded production URL. The API key stays server-side in
  `bechedaw-server` (`GEMINI_API_KEY`) — nothing secret is sent to the client.
- All requests go through the shared `requestJson()` helper in
  `src/lib/api.ts`: JSON parsing, `credentials: "include"`, and non-2xx bodies
  translated into `ApiError(status, message)`.
- Error copy: the backend's `{ success: false, message }` is preferred;
  `describeAssistantFailure()` falls back to per-status text for proxy/HTML
  error pages (400, 413, 429, 500, 502, 503, 504) and treats status `0`
  (network), 429 and 5xx as retryable, 400/413 as not.
- Styling is Tailwind utility classes matching the marketplace design
  (emerald primary, zinc neutrals, rounded-2xl cards, `z-[60]`/`z-[70]`
  above the sticky header's `z-50`).
- Strict TypeScript: no `any`; unknown payloads are narrowed with type
  guards (see `isAssistantListing`).

**Manual test**

1. `npm run dev` in `bechedaw-server` (needs `.env` with MongoDB + Gemini),
   then `npm run dev` here.
2. Click the emerald **Ask AI** button (bottom-right) on any page.
3. Send a prompt (Enter or the send button); verify the reply plus any
   listing cards link to `/listings/<id>`; try an empty message (send stays
   disabled), a rate-limit burst (429 → Retry), and stopping the backend
   (network error → Retry).

