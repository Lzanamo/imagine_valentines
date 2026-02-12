# Apology Bot 3000

The Slack/Discord-native contrition concierge that crafts escalatingly dramatic apologies, tracks accountability, and auto-bribes your loved ones when guilt hits 100%.

## Core Loop

1. **Confession Intake** – User pastes the misdeed ("I ate the leftovers you were saving").
2. **Emotional Dialing** – Sliders (0–100%) for `Guilt Level`, `Flowery Language`, `Sincerity`, and the new `Toxic Level` (Weeknd mode) plus tone presets and a "Spicy Mode" toggle for sensual escalations.
3. **LLM Alchemy** – Structured prompt blends the confession, slider metadata, prior apology history, and recipient persona cues.
4. **Delivery** – Preview stream updates live; user can post to Slack/Discord, optionally schedule, or save drafts.
5. **Tribute Protocol** – When guilt hits 100%, the bot dispatches a $15 Starbucks gift card code via DM and logs the transaction.

## Dashboard Design Notes

- **Visual direction**: rich velvet gradient background with animated light falloff; glassy cards for controls.
- **Typography**: emotional copy in Cormorant Garamond (or similar high-drama serif); UI chrome in Space Grotesk for contrast.
- **Motion**: staggered slider reveals on load, gentle wobble when values change, confetti of wilted roses when apologies send.
- **Layout**:
  - Left rail: confession text area and optional uploads (photo evidence).
  - Center: sliders with numeric badges, contextual tips, "panic" max-out button.
  - Right: real-time apology preview with highlighted metaphors, plus auto-tracker showing last three apologies to the same recipient.

## Prompt & Content Strategy

- **System rules** enforce sincerity tiers, throttle repetition, and block harmful or disallowed content.
- **Slider mapping**:
  - `Guilt Level`: scales self-flagellation intensity, controls bribery trigger, adds restitution promises.
  - `Flowery Language`: toggles metaphor bank usage (Shakespearean, cosmic, culinary, etc.).
  - `Sincerity`: tunes hedging vs. accountability, adds action items when >70.
  - `Toxic Level`: unlocks romantically toxic, Weeknd-inspired lines and glam-chaos references.
- **Spicy button**: when enabled, nudges the LLM toward sensual, heat-forward restorations.
- **Context stitching**: include prior offenses, time since last apology, and recipient vibe descriptors so the LLM stays specific.

## Slack & Discord Integration

- Slash commands: `/apology confess <text>` opens modal; `/apology history @user` lists apologies + gift card ledger.
- Interactive components: slider-style blocks rendered as buttons with incremental adjustments, mirrored across both platforms.
- Delivery options: DM recipient, post in channel thread, or schedule send; all payloads include "undo in 30s" option.

## Gift Card Automation

- When `Guilt Level === 100`, invoke stored Starbucks gift card API token, mint $15 code, attach redemption instructions, and log to Firestore table `tribute_payments`.
- If token pool depleted, bot nudges owner privately to restock before completing the apology.

## Safeguards

- Content moderation pass before sending (toxicity, impersonation).
- Rate limiting per workspace + cooldown per recipient to avoid spam.
- Audit log accessible to admins with filters for slider values and spend.

## Implementation Milestones

1. **LLM prompt contract** with regression tests for slider extremes.
2. **UI prototype** (web + Slack/Discord modals) with live preview pipeline.
3. **Gift card microservice** secured with rotating credentials and ledger export.
4. **Analytics & delight** layer (forgiveness probability scoring, leaderboard of redeemed coffees).

Let the Apology Bot 3000 keep relationships caffeinated, contrite, and just melodramatic enough.

## Local Development

1. Install dependencies: `npm install`.
2. Start the Hugging Face proxy: `npm run dev` (listens on `http://localhost:4000`).
3. In a second terminal, serve the front-end (e.g., `npx serve .` or use VS Code Live Server) and open `index.html`.
4. Ensure `.env` contains `HF_TOKEN` and `API_URL` so the proxy can reach the model. Front-end dials now hit the proxy automatically when hosted on localhost.
5. Tweak slider defaults or copy tweaks in `script.js`; CSS tokens live at the top of `styles.css`.

## Integration TODOs

- Harden the Hugging Face integration (streaming, caching, retries) or swap in a production-grade provider when ready.
- Wire the "Schedule Send" button to Slack reminders or Discord scheduled messages via their APIs.
- Implement the Starbucks gift card call inside `sendTributeBtn`'s click handler and log responses to Firestore `tribute_payments`.
- Persist slider presets (including toxic/spicy states) and apology history on the backend so they follow users across browsers/workspaces.
- Add auth + workspace routing before exposing the dashboard publicly.
