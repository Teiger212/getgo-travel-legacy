# Channel Policy

Where to reply, where not to. Adapted from `~/.claude/plans/twinkling-cooking-raccoon.md` lines 100-114, with Phase-0 reality grafted on.

## Channel matrix

| Channel | Phase-0 primary | Phase-2+ primary | Fallback if primary down |
|---|---|---|---|
| Website contact form | API route → Resend email to staff | API route → Twenty CRM + Resend fallback | Resend email (always) |
| Email | Google Workspace shared inbox | Chatwoot | Google Workspace shared inbox |
| Facebook Messenger | Meta Business Suite (native) | Chatwoot | Meta Business Suite |
| WhatsApp | WhatsApp Business app (native) | Chatwoot | WhatsApp Business app |
| Zalo | Zalo OA app (native) | Native + Chatwoot bridge (Phase 4+) | Zalo OA app |
| Walk-in | Pen + paper, then enter into emergency sheet | `/staff/walk-in` mobile form → Twenty CRM | Pen + paper, reconcile |

## Hard rules

1. **Never reply in two places for the same conversation.** When Chatwoot ships in Phase 2, the rule is "reply in Chatwoot xor native app, never both." Split threads create duplicate context and missed messages. Pre-stating it now so habits form correctly.
2. **Every confirmed booking gets logged in the emergency sheet.** Even if the deal closed entirely in Zalo and never touched a CRM. The sheet is the authoritative ledger when no other system is.
3. **Attribution sticks.** Whatever channel the *first* contact came through is `first_touch_channel`. Never overwrite. Subsequent channels populate `latest_channel`.
4. **Staff names on outbound messages.** No "Lantern Route Bot" / no anonymous "Team." Sign with a real first name from the team. (Per `project_team_framing.md`: don't promise specific founders — but a real first name on the reply is fine.)

## Phase-0 reality

Until Twenty CRM and Chatwoot ship, the team works in native apps. To keep Phase 1 from inheriting a tangle:

- **Daily reconciliation:** End of each day, on-shift agent enters every new lead and every status change into the emergency sheet. 10 minutes max. Skip = data loss.
- **One-conversation-one-owner:** The agent who replied first owns the thread to resolution. Hand-off requires explicit "transferring to X" message in the thread + sheet update.
- **No reply outside business hours unless tagged urgent.** Out-of-hours replies confuse the SLA tracker and create expectation creep.

## Phase-2+ behaviour (preview)

Once Chatwoot is live:
- All inbound (email, FB, WhatsApp) routes into Chatwoot
- Native apps become **read-only fallback** when Chatwoot is down
- Zalo stays native through Phase 3; Phase 4 brings the n8n bridge
- Auto-acknowledgment fires only out-of-hours, per `response-sla.md`

## Channel-down log

When any channel's primary inbox is unavailable (Chatwoot down, Zalo bridge broken, Twenty unreachable):

1. Note in the emergency sheet's **Channel-down log** tab: `<channel>`, `<down_at>`, `<up_at>`, `<who_noticed>`, `<incident_summary>`
2. Switch to the fallback per the matrix above
3. After restore, replay any messages that need to land in the primary system (Phase 2+ only — Phase 0 is just sheet + native)
4. Reconcile in the next morning's standup

## What this is not

- Not a marketing position. Don't describe these channels on the website until Phase 2 is live and tested.
- Not exhaustive — LINE / WeChat / TikTok DMs are explicitly deferred per the raccoon plan's "what's deferred" list.
