---
name: tokencut
description: Universal Token Reduction & Context Optimization Architecture for AI Coding Agents. Enforces bounded retrieval, O(1) symbol maps, quad-document memory, dynamic skill sharding, and zero context waste.
version: 2.0.0
author: OiAI Agent Architecture
---

# TokenCut: The Sophisticated Agent Context & Token Optimization System

TokenCut is a battle-tested context management framework engineered to reduce LLM token expenditure by **85% to 98%**, eliminate context-window exhaustion, and accelerate coding agent tasks while maintaining senior-grade engineering rigor.

---

## 1. The Mathematics of Token Compounding

Every token loaded into context is not paid for once—**it is re-processed on every subsequent turn**:

$$\text{Total Conversation Cost} = \sum_{t=1}^{N} \Big( \text{System Prompt} + \text{Accumulated History}_t + \text{File Reads}_t \Big)$$

- **The Naive Approach**: Reading an entire 1,500-line file (~6,000 tokens) on Turn 1 of a 15-turn task costs **90,000 tokens** in accumulated re-reads.
- **The TokenCut Approach**: A 40-line bounded read (~200 tokens) on Turn 1 costs **3,000 tokens** over 15 turns (**96.7% reduction**).

---

## 2. Pillar 1: The Quad-Document Knowledge Stack

Instead of dumping an entire project history, architecture, and backlog into a giant system prompt or README, partition repository knowledge into four distinct, hyper-lean layers:

```
┌────────────────────────────────────────────────────────┐
│  PRODUCT.md (Business & Product Truth)                 │
│  - Invariant platform, customer persona, tone, brand   │
│  - Prevents user having to explain business each turn  │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│  docs/ARCHITECTURE.md (Structural Map & Symbol Index)  │
│  - Component topology, API routing table               │
│  - O(1) Symbol Map for hotspot monolithic files        │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│  docs/DECISIONS.md (Append-Only Decision Log)          │
│  - Chronological ADRs (ID, Decision, Why, Commit Ref)  │
│  - Permanently halts architectural rediscovery loops   │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│  docs/CURRENT-STATUS.md (Volatile Working State)       │
│  - Live features, in-flight work, known watch items    │
│  - Read on-demand only when checking project status    │
└────────────────────────────────────────────────────────┘
```

### Retrieval Protocol:
- Start only with `GEMINI.md` / `CLAUDE.md`.
- Open **only the single document section** the active task demands.
- Never reload the entire doc suite per task.

---

## 3. Pillar 2: The O(1) Symbol Map Pattern

For hotspot files over 500 lines (e.g. monolithic UI controllers, complex admin pages, huge stylesheets), vector search (RAG) and whole-file reads are prohibitively expensive.

### How It Works:
In `docs/ARCHITECTURE.md`, maintain a compact line-indexed symbol map:

```markdown
### `src/lib/app-interactions.ts` Symbol Map (1300 lines)
init 6 · cart load/save 44/52 · productCard 58 · renderProducts 84 · escapeHTML 104 ·
toasts 134/141 · dormant quick-view 177-450 · setFilter 505 · openFeedback 684 ·
closeFeedback 889 · feedback submit handler 920 · shelf listeners 984 · live fetch 1110.
```

### Retrieval Hierarchy:
1. **Index Lookup (Cost: ~60 tokens)**: Agent consults the symbol map in `ARCHITECTURE.md` to find the exact line range.
2. **Pinpoint Grep (Cost: ~200 tokens)**: If line numbers drifted, run a targeted regex/grep for that symbol only:
   ```bash
   git grep -n "function setFilter" src/
   ```
3. **Bounded Read (Cost: ~300 tokens)**: Read strictly the target line range (`StartLine: 500, EndLine: 535`).
4. **Never Full Read**: Explicitly forbid reading monolithic files in full.

---

## 4. Pillar 3: Domain-Sharded Micro-Skills (`.agents/skills/`)

A monolithic prompt that teaches the agent about your database, API, CSS quirks, and state machines consumes 4,000+ tokens on every single turn, even when the user just asks for a CSS color change.

### Sharding Architecture:
Split domain expertise into isolated sub-skills under `.agents/skills/<skill-name>/SKILL.md`:

```
.agents/skills/
├── db-admin-supabase/
│   └── SKILL.md       # ~20 lines: RLS rules, auth checks, query patterns
└── storefront-runtime/
    └── SKILL.md       # ~20 lines: DOM ID binds, event listeners, modal modes
```

### Semantic Frontmatter Activation:
Each skill uses YAML frontmatter to describe when it should be loaded:
```yaml
---
name: db-admin-supabase
description: Use ONLY when editing /admin, Supabase schemas, API routes, or admin auth.
---
```
The agent harness loads the skill **only when relevant**, keeping zero-overhead for 90% of turns.

---

## 5. Pillar 4: Preemptive Negative Scoping (Strict Blacklists)

Agents frequently burn 100,000+ tokens by accidentally reading generated files, build outputs, or offline HTML references.

### Absolute Ban List (Enforce in System Prompts):
```markdown
Do NOT read or search inside:
- node_modules/
- .next/, dist/, build/, out/
- package-lock.json, pnpm-lock.yaml, yarn.lock
- *.tsbuildinfo, tsconfig.tsbuildinfo
- Large offline reference dumps (*.html, *.dump, *.sql dumps)
- public/images/, assets/
- .env* (security + token waste)
```

---

## 6. Pillar 5: Micro-Probing & Zero-Context Sidecars

Instead of asking database tools or terminal commands to dump entire tables into chat (which floods context with thousands of JSON tokens), use **ephemeral micro-probes**.

### Example: The Scratch Script Pattern
Create a tiny, disposable script in the workspace (e.g. `scratch_check.js`) that outputs only the exact answer:

```javascript
// scratch_check.js - Runs locally, prints 1 line of output
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(url, key);

async function probe() {
  const { data, count } = await supabase.from('products').select('id, category', { count: 'exact' });
  console.log(`COUNT: ${count}, CATEGORIES:`, [...new Set(data.map(d => d.category))]);
}
probe();
```

- **Output in Context**: `COUNT: 10, CATEGORIES: ['Filled Centres', 'Milk & Marble']` (~20 tokens).
- **Alternative (Full dump)**: 10 full product records with image paths, long descriptions, and timestamps (~3,500 tokens).

---

## 7. Pillar 6: Append-Only Overrides for Hotspot Monoliths

Large CSS bundles (e.g. `src/app/globals.css` or `oiai.css` at 200+ KB) should **never be rewritten or re-read in full**.

### The Append-Only CSS Rule:
1. Grep the target selector to understand existing properties.
2. Read 10 lines maximum around the selector.
3. Append a new override block at the **very bottom of the file** using higher specificity or `!important`.
4. Overwrites stay isolated; the agent never parses 15,000 lines of CSS.

---

## 8. Pillar 7: Milestone Compaction & Ephemeral Session Lifecycle

The longest conversations are the most expensive and error-prone. Context degradation occurs after 20–30 turns as context fills up.

### The Milestone Protocol:
1. **Deliver the feature**: Complete code edits and verify with automated checks (`npx tsc --noEmit ; npx next build`).
2. **Compact into `DECISIONS.md`**: Propose a 2-3 line decision update:
   ```markdown
   | D10 | Categories support inline modal creation and site-settings persistence. Local elements take priority over Supabase rows. | Prevents missing chips, fixes modal lock, and protects UI from stale DB records. |
   ```
3. **Terminate & Spawn Fresh**: Once recorded, recommend starting a fresh conversation for the next task.
4. **Result**: The next agent starts with 0 token debt, reads the 3-line decision entry, and immediately understands the architectural state without re-analyzing the previous 40 turns.

---

## 9. Pillar 8: Parallel Tool Batching & Command Chaining

Turn churn multiplies token cost. When an agent executes tools one by one, each turn re-sends the entire history.

### The Rule of Parallel Execution:
- **Parallel Searches & Reads**: If a task requires inspecting 3 components, issue all 3 tool calls in **one turn**.
- **Parallel Writes**: Write all affected files in the same turn.
- **Chained Commands**: Never separate compile, build, and git status across multiple turns:
  ```powershell
  # PowerShell
  npx tsc --noEmit ; npx next build ; git status --short

  # Bash
  npx tsc --noEmit && npx next build && git status --short
  ```

---

## 10. Drop-In Configuration Files

### Option A: `.cursorrules` / `CLAUDE.md` / `GEMINI.md` Drop-In

Copy and paste this exact block into your project's root agent configuration:

```markdown
# AGENT RULES: TOKENCUT CONTEXT OPTIMIZATION PROTOCOL

## 1. RETRIEVAL HIERARCHY (CHEAPEST FIRST)
1. docs/ARCHITECTURE.md Symbol Map -> 2. git grep -n "<symbol>" -> 3. Read bounded line range (30-60 lines max).
- NEVER read files >150 lines in full. Always pass StartLine and EndLine.
- NEVER read: node_modules/, dist/, .next/, package-lock.json, pnpm-lock.yaml, *.tsbuildinfo, *.html dumps, public/images/, .env*.

## 2. CONTEXT SHARDING & MEMORY
- PRODUCT.md holds product/brand truth. ARCHITECTURE.md holds topology. DECISIONS.md holds append-only ADRs.
- Read only the section required for the active task. Do not re-read the entire repo.
- When an architectural choice is completed, compact it into a 2-line entry in DECISIONS.md.
- Prefer starting fresh conversations per distinct milestone.

## 3. PARALLEL BATCHING & PROBING
- Batch all independent searches, reads, and edits into a single turn.
- Chain terminal verification in one command (PowerShell: `;`, Unix: `&&`).
- For DB or API checks, use targeted micro-probes (scratch scripts) that output counts or keys—never dump raw table records into context.

## 4. HOTSPOT MONOLITHS
- For monolithic stylesheets or large controllers, grep the selector/function and append overrides at the bottom rather than rewriting the file.

## 5. OUTPUT COMPRESSION
- Never print entire modified files in chat responses.
- Provide concise bullet summaries with clickable `[file.ts:line](file:///path/to/file#L10-L40)` links.
```
