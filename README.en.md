# Chorus

> A multi-agent collaboration harness for DSH (DeepSeek Harness). Goal: rebuild the current Agent Teams plugin on top of a measurable, rollback-safe *emergence layer* — reliability first (L0), then mechanisms enabled one at a time (L1), with project parameters and baselines owned by this repository (L2).

**Status (2026-11-16)**: P0 skeleton initialized, **L0 acceptance not yet passed**.

- Mechanisms: M2 fitness = `measure` (collection only); all other mechanisms `off` (with M6 off, behavior = hub);
- Baselines: not collected yet; P1 fills [`.chorus/metrics.yaml`](.chorus/metrics.yaml) after ≥10 same-class tasks;
- CLI, Covenant/AOCI/XERJ toolchain, resident team members: not wired yet — see [`todo/plan.md`](todo/plan.md);
- This repository currently delivers contracts, skeleton and measurement definitions only — **no runnable agent team yet**.

## Principles

1. **Measure before delegating**: no mechanism may become `active` without a `stable`-grade baseline;
2. **Do not fake emergence**: every mechanism must state the new decision freedom (Δ), the stable metric/baseline proving it, the kill switch, and its new failure mode;
3. **L0 wins**: on conflict with the L0 team contract, L0 prevails (see [`AGENTS.md`](AGENTS.md));
4. **Single source of truth**: metrics/switches live only in [`.chorus/metrics.yaml`](.chorus/metrics.yaml); experiments only in [`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md); decisions only in [`todo/decisions.md`](todo/decisions.md).

## Layout

| Directory | Responsibility |
|---|---|
| [`src/`](src/README.md) | Production source; every subdirectory is one semantic module |
| [`tests/`](tests/README.md) | Unit / integration / end-to-end tests |
| [`docs/`](docs/README.md) | Documentation center |
| [`team/`](team/README.md) | Team runtime artifacts: dispatch log, member memory cards |
| [`todo/`](todo/README.md) | Plan, decision index, user requests |
| [`.chorus/`](.chorus/README.md) | Metrics/switch source of truth, event log, traces, reviews |
| [`arch/`](arch/README.md) | Diagram contract (Covenant board, pending) |
| [`scripts/`](scripts/README.md) | Reusable dev scripts |
| [`benchmarks/`](benchmarks/README.md) | Baselines and benchmark data |
| [`resources/`](resources/README.md) | Distributed static resources |
| [`config/`](config/README.md) | Local config samples |
| [`packaging/`](packaging/README.md) | Packaging/release scripts |
| [`artifacts/`](artifacts/README.md) | The only temporary area (gitignored) |
| [`logs/`](logs/README.md) | Debug logs (gitignored) |

## Docs

- Team contracts: [`AGENTS.md`](AGENTS.md)
- Agent onboarding: [`AGENT.md`](AGENT.md)
- Docs index: [`docs/README.md`](docs/README.md)
- Metrics dictionary and switches: [`.chorus/metrics.yaml`](.chorus/metrics.yaml)
- Experiment pre-registration: [`docs/experiments/experiment-log.md`](docs/experiments/experiment-log.md)
- Review protocol: [`docs/conventions/review-protocol.md`](docs/conventions/review-protocol.md)
- Glossary: [`docs/reference/glossary.md`](docs/reference/glossary.md)

## Language

Chinese documentation is authoritative; this English file is a synchronized summary. On conflict, the Chinese version wins.
