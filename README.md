# FamilyVerse 🌳

A private, invite-only family platform where the extended family lives as a Pixar-style
animated world — built from [FamilyVerse-Requirements.md](../FamilyVerse-Requirements.md).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000, pick any family member on the demo sign-in screen
(try **Anichettan** for the admin experience) and explore. The app self-seeds a
24-member, 4-generation demo family (`data/db.json`) on first run — delete that
file to reset the demo.

## What's inside

| Area | Requirement coverage |
|---|---|
| **Home feed** | Birthday/anniversary strip (celebration poses), posts + reactions + comments, page-scoped posts, upcoming events, live polls |
| **Family Tree** (`/tree`) | Pan/zoom/pinch canvas, animated character nodes, generation color-coding, couple + parent-child edges, search → focused subtree ("their tree"), deceased members with sepia + halo, tap → profile card |
| **Family** (`/members`) | Directory grouped by generation; rich profile pages with privacy-aware fields, mini relationship panel, activity |
| **Character studio** | Procedural Pixar-style SVG character per member (deterministic, cached everywhere); regenerate → pick flow with a per-member cap — the queued-AI pipeline states are all in place |
| **Events** (`/events`) | RSVP (yes/maybe/no + headcount), attendee roster as characters; get-together workspace: itinerary, activity committees, admin assignment, accept/decline with reason, task checklists, budget roll-up |
| **Polls** (`/polls`) | Single & multi-choice, deadlines, animated live results, change-vote-before-deadline |
| **Funds** (`/funds`) | Multi-fund ledger, contributions/expenses, reversal-only corrections, per-member contribution summary, CSV export, audit trail |
| **Admin** (`/admin`) | Approval queue, proposed-link reviews, invite links, quick-create, member stats, fund snapshot, event prep progress, audit log |
| **Profiles & mapping** | Edit any field with per-field privacy (family/admins/hidden); admins create profiles for elders & ancestors; relationship mapping with impossible-link validation — member proposals go through admin approval |
| **Pages** (`/pages`) | Family sub-groups with their own feed and membership; admins create pages |
| **Invites** (`/join/CODE`) | Single-use invite links; sign-up lands in the admin approval queue |
| **Relationship calculator** (`/relation`) | "How is X related to me?" path-finding with gendered terms, Malayalam kin names (Achan, Muthashi, Chettan…), in-law handling, and the path drawn through the tree |
| **Tree poster** (`/tree/poster`) | High-resolution printable SVG poster — print landscape or save as PDF |
| **Memories** (`/memories`) | Shared albums (linkable to events), real photo uploads (JPG/PNG/WEBP/GIF, 8 MB cap), member tagging, auth-gated private delivery |
| **Badges** | Computed participation badges on profiles (Committee star, Fund pillar, Memory keeper…) |
| **PWA** | Installable: web manifest, icons, theme color; private no-index metadata |
| **Roles** | Admin / member / viewer enforced in actions and UI |

Design per the spec: warm cream/sky palette with coral/teal/amber, Baloo 2 +
Nunito, spring-feel motion (compositor-driven CSS, `prefers-reduced-motion`
respected), 17px base font, fully responsive with bottom tabs on mobile.

## Production swap seams

The demo runs with zero external services. Each seam is one module:

- **Database** — done (Phase 1): `src/lib/store.ts` has two storage modes
  behind the same `readDb`/`mutateDb` seam. Set `DATABASE_URL` (Neon Postgres
  is the production target — see `.env.example` for the connection-string
  format) and ALL app data is persisted in Postgres as a single JSONB
  `app_state` row, self-seeding the database on first boot; `data/db.json` is
  never touched in this mode. With `DATABASE_URL` unset, the zero-config
  self-seeding local JSON store runs unchanged. Phase 2 (planned, separate
  ticket): full relational Prisma schema, one table per entity.
- **Auth** — done: Clerk is built in behind `src/lib/auth-config.ts`. Set
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` (see
  `.env.example`) and the app switches to real Clerk sign-in: accounts are
  matched to members by verified email (persisting `clerkUserId` on first
  match), unknown accounts must come through a `/join/CODE` invite into the
  admin approval queue. With no keys the zero-config demo picker below runs
  unchanged.
- **AI characters** — `src/lib/actions.ts` (`regenerateCharacter`/`finishCharacter`)
  and `src/components/PixarAvatar.tsx`. Today: deterministic procedural SVG.
  Production: photo upload → queued image-generation job → cache the character
  image URL on the member; the generating/choose/cap states are already wired.
- **Media** — add S3-compatible storage for photos/receipts (fields exist).
