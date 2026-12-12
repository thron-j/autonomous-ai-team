# Autonomous AI Team

A multi-agent coordination framework — multiple AI specialists running in parallel, each with a defined role, coordinated by an orchestrator that delegates tasks, audits work, and self-heals.

**Community:** [Join the JE Horizon Discord][je-horizon-discord] for questions, benchmarks, and early access.

## What it does

Separate agent processes with independent context windows, structured handoffs, an audit trail, and an orchestrator that can stop and re-spawn an agent that stalls.

## The team

| Member | Role |
|---|---|
| Orchestrator (`autonomous-launch-orchestrator.js`) | Delegates work, runs the audit loop, re-spawns failed agents |
| Implementation Handler (`claude-implementation-handler.js`) | Picks up implementation tickets, writes code, opens PRs |
| Code Quality Auditor | Reviews diffs, flags regressions, blocks merges on red |
| Syntax Checker (`syntax-checker.js`) | Validation before commit |
| Live dashboards (`servers/`) | Real-time view of agent activity and the LLM communication hub |
| ML job runner (`ai-execution/`) | Python job executor with Docker isolation |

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

## Design

Many multi-agent frameworks coordinate prompts within a single process. This framework treats agents as **independent processes** with their own resource budget, retries, and supervision tree — Failures isolate. Retries are explicit. The orchestrator can kill and re-spawn an agent that's stuck without taking the rest of the team down.

It also includes a **BYOAI** (Bring Your Own AI) layer — you can plug Claude, GPT, Grok, or local models into any agent slot without rewriting the orchestrator.

## What it does

- Coordinates parallel implementation work across multiple agents
- Re-spawns failed agents and escalates repeat failures
- Streams agent activity to local real-time dashboards
- Keeps a structured audit trail of agent actions

## Getting started

```bash
git clone https://github.com/thron-j/autonomous-ai-team.git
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

Early prototype, kept as a reference. This work grew into a larger multi-model engineering workflow (spec, implementation, independent review and escalation lanes) that is used privately.

## License

See repo for licensing. Educational and research use; production deployment requires contact.

## Attribution

Credit for the original repository material.

> Thomas D. Jarvis, JE Horizon LLC (https://jehorizon.com)

```bibtex
@misc{jarvis2026autonomousaiteam,
  author = {Jarvis, Thomas D.},
  title = {Autonomous AI Team},
  year = {2026},
  url = {https://github.com/thron-j/autonomous-ai-team},
  note = {Thomas D. Jarvis, JE Horizon LLC (https://jehorizon.com)}
}
```

Questions or feedback? [Join the JE Horizon Discord][je-horizon-discord].

[je-horizon-discord]: https://discord.gg/PtuHZDv5ju
