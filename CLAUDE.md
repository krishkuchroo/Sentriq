# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

AI-SOC is a local-first, microservice-based AI security operations center. A stream of security alerts (from Wazuh/Suricata/Zeek) is routed through cooperating FastAPI services that perform ML intrusion detection, LLM alert triage, knowledge retrieval, incident correlation, attack-campaign simulation, and response planning. LLM inference is served locally via Ollama; there is no hosted-LLM dependency.

## Commands

All Python tooling targets Python 3.10+/3.11.

```bash
# Tests (config in pytest.ini; markers: unit, integration, e2e, security, load, browser, slow, requires_ollama, requires_docker, requires_gpu)
pip install -r tests/requirements.txt
pytest tests/                       # full suite
pytest tests/unit/                  # one layer
pytest tests/unit/test_ml_inference.py::test_name   # single test
pytest -m unit                      # only unit-marked tests
pytest -m "not requires_ollama and not requires_docker"   # skip tests needing live services
PYTHONIOENCODING=utf-8 python tests/validate_tests.py     # structural validator (no services needed)

# Lint / format (line length 120 everywhere)
black .          # config in pyproject.toml
isort .
pylint services ml_training   # config in .pylintrc
mypy .           # config in pyproject.toml; tests/ are ignored

# Full stack (Docker). deploy-ai-soc.sh runs three phases: SIEM core -> AI services -> monitoring.
./deploy-ai-soc.sh            # or deploy-ai-soc.ps1 on Windows
./deploy-ai-soc.sh --stop
./deploy-ai-soc.sh --status

# AI services only (the layer you usually iterate on)
docker compose -f docker-compose/ai-services.yml up -d --build

# Run one service locally (no Docker): cd into it; imports are FLAT (see below)
cd services/alert-triage && uvicorn main:app --reload --port 8100

# Docs site
mkdocs serve
```

## Architecture

The system is a pipeline of independent FastAPI services, each in its own directory under `services/` (plus `ml_training/` for the ML API). They communicate over HTTP and are wired together in `docker-compose/ai-services.yml`.

**Data flow:** events → `wazuh-integration` (:8002, webhook receiver + router) → `alert-triage` (:8100, LLM analysis) which calls `ml-inference` (:8500) and `rag-service` (:8300) for enrichment → results feed `feedback-service` (:8400, Postgres) and `correlation-engine` (:8600, incident grouping + kill-chain + swarm simulation) → `response-orchestrator` (:8800, D3FEND mapping + approval tiers + adapter execution). `rule-generator` (:8700) drafts Sigma rules. Ollama (:11434) and ChromaDB (:8200) are backing stores.

### Conventions that span multiple files

- **Flat imports, per-service.** Each service's Dockerfile sets `WORKDIR /app` and copies only that service's directory, so code uses flat imports (`from config import settings`, `from models import ...`) — *not* package-qualified paths. When running a service locally you must be inside its directory. `tests/conftest.py` replicates this by inserting each service dir onto `sys.path`.
- **Port indirection.** Every service listens on **8000 inside its container**; the distinct host ports (8100, 8300, 8500, …) come from `docker-compose/ai-services.yml` port mappings. Inter-service URLs in compose therefore use the in-container port, e.g. `TRIAGE_ML_API_URL=http://ml-inference:8000`. Don't hardcode host ports in service-to-service calls.
- **Config via Pydantic settings with per-service env prefixes.** Each `config.py` defines a `Settings(BaseSettings)` with a prefix (e.g. alert-triage uses `TRIAGE_`, so `TRIAGE_OLLAMA_HOST`). Defaults assume Docker service names as hostnames.
- **`services/common/`** holds shared utilities (`OllamaClient`, logging, Prometheus `ServiceMetrics`, `validate_input`/`sanitize_log`/`detect_prompt_injection`, auth, rate limiting, pipeline). It is on the path in tests; services that need it get it via build context, not a published package.
- **FastAPI lifespan pattern.** Services initialize clients/worker pools in an `@asynccontextmanager lifespan` (see `services/alert-triage/main.py`) and expose `/health`, `/docs`, and Prometheus `/metrics`.

### ML contract (important)

The inference API (`ml_training/inference_api.py`) expects **exactly 77 features** in the order stored in `models/feature_names.pkl`. Trained artifacts in `models/` (`random_forest_ids.pkl`, `xgboost_ids.pkl`, `decision_tree_ids.pkl`, plus `scaler.pkl`, `label_encoder.pkl`, `feature_names.pkl`) are binary `BENIGN` vs `ATTACK`. Some older tests/CI snippets still assume **78** features — when touching the ML path, treat 77 as correct and fix the stragglers rather than matching them.

### Correlation engine + swarm simulation

`services/correlation-engine/` is the largest service: beyond incident correlation (`correlator.py`, `predictor.py`, `risk_scorer.py`) it contains a Monte Carlo attack-campaign simulator (`swarm.py`, `simulator.py`, `archetypes.py`, `defender_archetypes.py`, `follower.py`, `environment.py`). Simulation runs are exposed as `/simulate*` endpoints and produce experiment artifacts under `experiments*/`. Treat simulator output as directional research evidence, not validated breach forecasts.

### Response orchestrator

`services/response-orchestrator/` maps ATT&CK techniques to D3FEND countermeasures (`d3fend.py`), scores and plans actions (`planner.py`, `orchestrator.py`), and gates them through approval tiers in `safety.py`. **Safety invariant:** actions on critical assets or high-blast-radius actions require human approval regardless of model confidence. Firewall/EDR/identity adapters under `adapters/` are stubs — use `dry_run: true` when exercising `/defend`.

## Gotchas

- `docker-compose/integrated-stack.yml` is stale/experimental (references services not in this checkout). Use `deploy-ai-soc.sh` or the individual `phase1-siem-core*.yml`, `ai-services.yml`, `monitoring-stack.yml` files instead.
- On Windows/macOS use `phase1-siem-core-windows.yml` for the SIEM core.
- Browser, load, e2e, and integration tests require the relevant services to be running; `pytest.ini` does not skip them automatically — select with markers.
- Default credentials in compose files and `.env.example` are dev-only.
