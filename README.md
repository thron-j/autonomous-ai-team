# Autonomous AI Team

A multi-agent coordination framework — multiple AI specialists running in parallel, each with a defined role, coordinated by an orchestrator that delegates tasks, audits work, and self-heals.

## What it does

Most "AI team" demos are one model wearing different hats. This is the real thing: separate agent processes, independent context windows, structured handoffs, audit trails, and an orchestrator that can fire and re-spawn agents that go off the rails.

## The team

| Member | Role |
|---|---|
| Orchestrator (`autonomous-launch-orchestrator.js`) | Delegates work, runs the audit loop, re-spawns failed agents |
| Implementation Handler (`claude-implementation-handler.js`) | Picks up implementation tickets, writes code, opens PRs |
| Code Quality Auditor | Reviews diffs, flags regressions, blocks merges on red |
| UI Auditor (`COMPREHENSIVE_UI_FIX.js`, `FOCUSED_UI_AUDIT.js`) | Visual + accessibility regression check |
| Syntax Checker | AST-level validation before commit |
| Code Generator | Pattern-based scaffolding (`SUPER_AI_TEAM_CODE_GENERATION_PATCHES.md`) |
| Specialists in `team-members/` | Domain-specific agents (UI, payments, infra, etc.) |

## Architecture

```
                       Orchestrator
                            │
        ┌─────────┬─────────┼─────────┬─────────┐
        ▼         ▼         ▼         ▼         ▼
    Impl       Audit      UI       Syntax    Specialist
    Handler    Loop      Audit     Check       Pool
        │         │         │         │         │
        └─────────┴────┬────┴─────────┴─────────┘
                       ▼
              Shared state + audit log
                       │
                       ▼
                Self-heal / re-spawn
```

## Why this is different

Most multi-agent frameworks (LangGraph, AutoGen, CrewAI) coordinate prompts within a single process. This framework treats agents as **independent processes** with their own resource budget, retries, and supervision tree — much closer to how a real distributed team actually works. Failures isolate. Retries are explicit. The orchestrator can kill and re-spawn an agent that's stuck without taking the rest of the team down.

It also includes a **BYOAI** (Bring Your Own AI) layer — you can plug Claude, GPT, Grok, or local models into any agent slot without rewriting the orchestrator.

## What it can do today

- Coordinate parallel implementation across multiple agents
- Run end-to-end UI audits with visual diffing
- Self-heal failed agents (3-strike re-spawn, then escalate)
- Generate scaffolding from architectural specs
- Maintain a structured audit trail of every action

## Getting started

```bash
git clone https://github.com/<username>/autonomous-ai-team.git
cd autonomous-ai-team
npm install
cp config/api_keys_template.json config/api_keys.json   # fill in your provider keys
node ai-team.js
```

Or via the supervisor wrapper:

```bash
./START_THIS_FOR_SUPERAI_TEAM.bat   # Windows
```

## Status

Working autonomous loop. The orchestrator + implementation handler + audit loop are battle-tested on a real production deployment (multiple thousand commits coordinated). The specialist pool in `team-members/` is being expanded.

## Documentation

- `SUPER_AI_TEAM_PROFICIENCY_AUDIT.md` — capability map
- `BYOAI_CRITICAL_ERROR_AUDIT.md` — pluggable AI provider layer
- `DUAL_MINING_ARCHITECTURE.md` — work-distribution patterns
- `CATEGORY_3_4_5_6_CODE_QUALITY_TESTING_INFRA_DOCS.md` — quality gates

## License

See repo for licensing. Educational and research use; production deployment requires contact.
