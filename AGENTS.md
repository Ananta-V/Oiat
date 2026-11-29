# AGENTS.md

## Universal Preflight Protocol
Before executing any file modifications, schema changes, or commands, check:
1. **Autonomy Mode:** Read `autonomy: auto | careful` from `PROJECT.md` (default: `auto`).
2. **Phase:** Check `Supabase Phase: 1 | 2` from `PROJECT.md`.
3. **Primitives:** Check `src/components/ui/` before generating JSX elements.
4. **Verification:** Silent validation (`tsc --noEmit && npm run lint`) after changes.
5. **Retrieval Hierarchy:** Read `docs/ARCHITECTURE.md` symbol maps first -> grep symbol -> bounded read (30-60 lines).
