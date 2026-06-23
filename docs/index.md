# Sentriq

## An AI-Augmented Security Operations Center

Documentation for the Sentriq platform — a local-first implementation of an AI-augmented security operations center that combines SIEM infrastructure with machine learning, local LLM triage, knowledge retrieval, incident correlation, attack-campaign simulation, and response planning.

---

## Project Overview

Sentriq integrates Security Information and Event Management (SIEM) infrastructure with machine learning models and local LLM inference to support automated threat detection, intelligent alert prioritization, and context-aware security analysis. It is built as a set of cooperating microservices that can be deployed together with a single command.

### Highlights

- **99.28% ML accuracy** on the CICIDS2017 benchmark dataset
- Single-command Docker deployment of SIEM, AI services, and monitoring
- Cooperating microservices with health monitoring and Prometheus metrics
- Local LLM inference via Ollama — no hosted-LLM dependency

---

## Quick Start

```bash
# Clone the repository
git clone https://github.com/krishkuchroo/Sentriq.git
cd Sentriq

# Windows: Double-click START-AI-SOC.bat
# Linux/macOS: ./quickstart.sh

# Access dashboard
open http://localhost:3000
```

**[View Complete Installation Guide →](getting-started/quickstart.md)**

---

## Documentation Sections

### [Getting Started](getting-started/quickstart.md)
- Quick start guide
- Installation instructions
- System requirements
- User documentation

### [Architecture](architecture/overview.md)
- System architecture overview
- Network topology diagrams
- Component design details
- Data flow analysis

### [Experimental Results](experiments/ml-performance.md)
- ML model performance metrics
- Baseline model comparisons
- Training reports and validation
- Production testing results

### [Deployment](deployment/guide.md)
- Deployment procedures
- Docker architecture
- Production deployment guide
- Performance optimization

### [Security](security/guide.md)
- Security configuration guide
- Baseline security settings
- Hardening procedures
- Incident response playbooks

### [API Reference](api/ml-inference.md)
- ML Inference API documentation
- Alert Triage API specifications
- RAG Service API reference

### [Development](development/status.md)
- Project status and roadmap
- Contributing guidelines
- Development workflows

---

## System Performance

| Metric | Value |
|--------|-------|
| ML Classification Accuracy | 99.28% |
| Inference Latency | 2.5s average |
| Throughput Capacity | 10,000 events/second |
| Deployment Success Rate | 100% |
| Service Uptime | 99%+ (validated) |

---

## License

Apache License 2.0 - Free for commercial and academic use.

**[View License Details →](about/license.md)**
