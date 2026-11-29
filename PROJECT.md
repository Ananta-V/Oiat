# oiai-homemade-chocolates

## Product
OiAI ("Oops! I Ate It.") brings heartfelt, handmade chocolates to chocolate lovers and gifters in Hyderabad, India. Showcase catalog with transparent prices, customer taste notes & memory feedback, and studio admin dashboard. Direct orders handled via WhatsApp (+91 63036 48554).
Autonomy: auto

## Stack & Versions
- Framework: Next.js 15.5.x (App Router, Turbopack)
- React: 19.x
- TypeScript: ^5 (strict, noUncheckedIndexedAccess)
- Styling: Custom Artisanal CSS (oiai.css ~228 KB, globals.css, admin.css) + Tailwind v4 conventions
- UI Primitives: src/components/ui/ (Button, Card, Badge, Input)
- Validation: Zod 3.x (Boundary-only)
- Database & Auth: Supabase via supabase-mcp

## Structure (TokenCut)
- src/app/: Thin App Router routes (/admin, /api/*, /products/[slug])
- src/components/oiai/: Storefront experience components
- src/components/ui/: Shared atomic primitives
- src/lib/: Utilities (admin-auth, oiai-interactions, supabase, utils)
- src/data/: Fallback products & image registries
- docs/: ARCHITECTURE.md (symbol map), DECISIONS.md (ADRs), CURRENT-STATUS.md

## Decisions
- D1: Product cards open taste-note feedback form; quick-view/payment code is dormant.
- D2: Feedback thank-you is separate overlay #feedback-success-overlay.
- D3: Site settings live in products row id='site_settings' (JSON in notes).
- D4: Sample options editable in admin and stored in settings JSON.
- D5: Feedback modal has two modes: taste note (chocolates) and memory (Moments cards).
- D6: Admin price input is text + numeric.
- D7: Category rename is single atomic server call.
- D8: PRODUCT.md stays at repo root.
- D9: AI workflow: native-first, TokenCut context optimization protocol.
- D10: Category management supports inline creation in product modal, persists via site-settings JSON, and dynamically renders filter chips on storefront. Local product elements take priority over outdated Supabase rows.

## Status
- Supabase Phase: 1 (Rapid Dev)
- Foundation initialized & verified.

## Commands
- Dev: npm run dev
- Typecheck: npx tsc --noEmit
- Lint: npm run lint
- Build: npm run build
