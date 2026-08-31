# Access AI — Multi-Tenant AI Decisioning Gateway

<p align="center">
  <strong>Enterprise Multi-Tenant AI Decisioning & Model Orchestration Gateway for Core Banking & Fintech</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-orange.svg" alt="Java 21" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3.x-brightgreen.svg" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Next.js-14-black.svg" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-5.x-blue.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Security-AES--256--GCM-red.svg" alt="Security" />
  <img src="https://img.shields.io/badge/Architecture-Multi--Tenant-blueviolet.svg" alt="Multi-Tenant" />
</p>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Why Access AI?](#-why-access-ai)
- [System Architecture](#-system-architecture)
- [Core Features](#-core-features)
- [Supported AI Providers & Adapters](#-supported-ai-providers--adapters)
- [Security & Isolation Model](#-security--isolation-model)
- [API Reference](#-api-reference)
  - [Bank Consumer Endpoints (`/v1/analyze*`)](#1-bank-consumer-endpoints-v1analyze)
  - [Operator Management Endpoints (`/v1/admin/*`, `/v1/plugins*`)](#2-operator-management-endpoints)
- [Admin Console UI](#-admin-console-ui)
- [Repository Structure](#-repository-structure)
- [Configuration & Environment Variables](#-configuration--environment-variables)
- [Getting Started & Local Development](#-getting-started--local-development)
  - [Prerequisites](#prerequisites)
  - [Running ai-gateway (Backend)](#1-running-the-backend)
  - [Running frontend (Standalone Dev UI)](#2-running-the-frontend-in-development)
  - [Unified Production Build (Single Process)](#3-unified-production-build)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [License](#-license)

---

## 🌟 Overview

**Access AI** is a standalone, production-ready AI Gateway and Decisioning Platform purpose-built for financial institutions, core banking systems, and FinTech applications.

Instead of each bank integrating, configuring, and managing direct connections with different Large Language Model (LLM) vendors (such as OpenAI, Google Gemini, Groq, Anthropic, or private self-hosted LLMs), banks connect to **Access AI** via clean, dedicated, authenticated REST endpoints.

Access AI decouples banking business logic from underlying AI models, ensuring:
- **Zero Provider Lock-in:** The operator can switch or upgrade the AI model powering a bank with zero downtime and zero code changes on the bank's side.
- **Strict Tenant Isolation:** Each tenant has an isolated subscription, designated model instance, rate limit, and hashed API key credentials.
- **Deterministic Structured Output:** B2B calls enforce rigid JSON schemas with validation and parsing flags (`parsed: true/false`), preventing unformatted conversational drift.
- **Complete Token & Cost Auditing:** Every inference request logs input/output tokens, latency, template code, model metadata, and tenant attribution for precise financial reconciliation.
- **Unified Single-Jar Deployment:** The Next.js Operator Console builds into a static bundle and is embedded directly into the Spring Boot JAR, serving both the API and Admin UI from a single port with zero external runtime dependencies.

---

## 💡 Why Access AI?

| Challenge in Traditional AI Integration | How Access AI Solves It |
| :--- | :--- |
| **Vendor Lock-In**: Codebases are tightly coupled to OpenAI/Gemini SDKs. | **Unified Adapter Interface (`LlmProviderAdapter`)**: Swap models globally or per-tenant dynamically via database configuration. |
| **Data Privacy & Security Risks**: Storing API keys in plain text or central config. | **Encrypted Local Secrets Manager**: AES-256-GCM envelope encryption with master key derivation. Keys never leave the secure store. |
| **Unpredictable Free-text Output**: LLMs returning conversational filler instead of JSON. | **Strict Structured Decisioning**: Prompts force schema-compliant JSON payloads; gateway parses and validates responses before returning. |
| **Lack of Cost Attribution**: Difficult to map shared OpenAI bills to individual tenants. | **Per-Call Ledger (`AiUsageLog`)**: Every prompt execution is attributed to a `tenant_id` with exact token counts and costs. |
| **Operational Overhead**: Multiple microservices and complex frontends to deploy. | **Single Deployable JAR**: Spring Boot serves both backend APIs and the pre-rendered Next.js Admin UI out of the box. |

---

## 🏗 System Architecture

```
                    ┌─────────────────────────┐     ┌─────────────────────────┐
                    │    Bank A (Client)      │     │    Bank B (Client)      │
                    │   Header: X-Api-Key     │     │   Header: X-Api-Key     │
                    └────────────┬────────────┘     └────────────┬────────────┘
                                 │                               │
                                 ▼                               ▼
                 ┌───────────────────────────────────────────────────────────────┐
                 │       POST /v1/analyze/loan-eligibility (or /cashflow)        │
                 └───────────────────────────────┬───────────────────────────────┘
                                                 │
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────┐
│                                     ai-gateway (Spring Boot)                                │
│                                                                                             │
│  ┌─────────────────────────┐                         ┌───────────────────────────────────┐  │
│  │   TenantApiKeyFilter    │                         │        ServiceAuthFilter          │  │
│  │   (Validates X-Api-Key) │                         │   (Validates X-Service-Token)     │  │
│  └────────────┬────────────┘                         └─────────────────┬─────────────────┘  │
│               │                                                        │                    │
│               ▼                                                        ▼                    │
│  ┌─────────────────────────┐                         ┌───────────────────────────────────┐  │
│  │    AnalyzeController    │                         │  Tenant / Plugin Admin Controllers│  │
│  └────────────┬────────────┘                         └─────────────────┬─────────────────┘  │
│               │                                                        │                    │
│               ▼                                                        │                    │
│  ┌─────────────────────────┐                         ┌─────────────────┴─────────────────┐  │
│  │     AnalyzeService      │                         │      PluginRegistry Service       │  │
│  │ (Resolves Tenant Model) ├────────────────────────►│  (Resolves Tenant/Global Adapter) │  │
│  └────────────┬────────────┘                         └─────────────────┬─────────────────┘  │
│               │                                                        │                    │
│               ▼                                                        ▼                    │
│  ┌───────────────────────────────────────────────────────────────────────────────────────┐  │
│  │                              LlmProviderAdapter Interface                             │  │
│  │   ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌───────────────────┐   │  │
│  │   │ OpenAI     │ │ Google     │ │ Groq       │ │ Ollama /   │ │ Generic HTTP      │   │  │
│  │   │ Adapter    │ │ Gemini     │ │ Adapter    │ │ LLaMA      │ │ (OpenAI-Compat)   │   │  │
│  │   └────────────┘ └────────────┘ └────────────┘ └────────────┘ └───────────────────┘   │  │
│  └────────────────────────────────────────┬──────────────────────────────────────────────┘  │
│                                           │                                                 │
│                                           ▼                                                 │
│  ┌───────────────────────────────────────────────────────────────────────────────────────┐  │
│  │  Persistence Layer: TenantSession (Audit) + AiUsageLog (Billing) + Tenant + Plugins   │  │
│  └───────────────────────────────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────┬─────────────────────────────────────────────────┘
                                            │
                                            ▼
                             ┌─────────────────────────────┐
                             │ PostgreSQL / H2 Persistence │
                             └─────────────────────────────┘
```

### Request Lifecycle
1. **Authentication**: `TenantApiKeyFilter` intercepts `/v1/analyze*` requests, hashes the `X-Api-Key` with SHA-256, looks up the tenant, and verifies active status.
2. **Template & Plugin Resolution**: `AnalyzeService` fetches the prompt template (`LOAN_ELIGIBILITY`, `CASHFLOW_ANALYSIS`, etc.) and queries `PluginRegistry.getAdapter(tenant.getAssignedPluginId())`.
3. **Execution**: The assigned provider adapter formats the prompt, executes the HTTP call, extracts token usage, and attempts strict JSON deserialization.
4. **Audit & Logging**: `TenantSession` records full input/output/metadata, and `AiUsageLog` creates an immutable record linked to the `tenant_id`.
5. **Structured Response**: Returns clean JSON containing `{ output, parsed: true|false, provider, model, inputTokens, outputTokens }`.

---

## ⚡ Core Features

### 1. Dedicated & Generic Decisioning Endpoints
- **Dedicated Routes**: `/v1/analyze/loan-eligibility`, `/v1/analyze/cashflow-analysis` with tailored schemas.
- **Generic Route**: `/v1/analyze` accepting `{ "promptId": "...", "data": { ... } }` for runtime-defined templates.

### 2. Multi-Tenant Subscriptions
- Onboard banks with distinct company identifiers, contact info, and quota limits.
- Assign specific AI models per bank (e.g., Bank A on `gpt-4o`, Bank B on `gemini-1.5-pro`, Bank C on self-hosted `llama-3-70b`).
- Instant API key rotation and account suspension via the Admin UI.

### 3. Dynamic Plugin System
- **Built-in Beans**: Standard integrations for OpenAI, Gemini, Groq, Ollama, and Mock.
- **Generic HTTP Provider**: Add any OpenAI-compatible endpoint (vLLM, DeepSeek, Together AI, Mistral, Anyscale) dynamically via the UI without recompiling or redeploying the service.

### 4. Enterprise-Grade Secrets Vault
- Encrypted secrets management using **AES-256-GCM** with PBKDF2 key derivation.
- API keys are never stored in plaintext in the database or config files.
- Master encryption key is stored securely in `data/.master.key` (or provided via environment variable `ACCESS_AI_MASTER_KEY`).

### 5. Operator Console (Single-Process UI)
- Built with Next.js 14, Tailwind CSS, and Lucide icons.
- Includes **Dashboard Overview**, **Tenant Manager**, **Provider Registry**, **Real-Time Analytics**, **Live Audit Logs**, **System Health Diagnostic**, and **Interactive API Documentation**.

---

## 🔌 Supported AI Providers & Adapters

| Provider Adapter | ID | Config Required | Supported Models |
| :--- | :--- | :--- | :--- |
| **OpenAI** | `openai` | `apiKey` | `gpt-4o`, `gpt-4o-mini`, `gpt-4-turbo`, `gpt-3.5-turbo` |
| **Google Gemini** | `gemini` | `apiKey` | `gemini-1.5-pro`, `gemini-1.5-flash`, `gemini-pro` |
| **Groq** | `groq` | `apiKey` | `llama-3.3-70b-versatile`, `llama-3.1-8b-instant`, `mixtral-8x7b-32768` |
| **Ollama / Local** | `llama` | `baseUrl` (optional) | Any locally running model (e.g. `llama3:8b`, `mistral`) |
| **Generic HTTP** | Custom (e.g. `vllm-prod`) | `baseUrl`, `apiKey`, `model` | Any OpenAI-compatible REST API |
| **Mock Adapter** | `mock` | *None* | Fast, offline mocked financial responses for testing & CI |

---

## 🔒 Security & Isolation Model

Access AI enforces strict security boundaries:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          Trust Boundary Separation                          │
├──────────────────────────────────────┬──────────────────────────────────────┤
│          Bank Tenants                │          Platform Operators          │
├──────────────────────────────────────┼──────────────────────────────────────┤
│ • Header: `X-Api-Key`                │ • Header: `X-Service-Token`          │
│ • Filter: `TenantApiKeyFilter`       │ • Filter: `ServiceAuthFilter`        │
│ • Route: `/v1/analyze*`              │ • Route: `/v1/admin/*`, `/v1/plugins`│
│ • Scoped ONLY to decisioning APIs    │ • Scoped ONLY to management APIs     │
│ • SHA-256 Hashed Key Verification    │ • Constant-Time Token Verification   │
└──────────────────────────────────────┴──────────────────────────────────────┘
```

> [!IMPORTANT]
> A Bank's `X-Api-Key` **cannot** access `/v1/admin/*` routes.
> An Operator's `X-Service-Token` **cannot** call `/v1/analyze*` routes.
> Both filters operate independently to prevent credential crossover.

---

## 📡 API Reference

### 1. Bank Consumer Endpoints (`/v1/analyze*`)

#### 🔹 Loan Eligibility Assessment
Evaluates applicant financial data, income, liabilities, and bureau scores to return eligibility and risk metrics.

- **URL:** `POST /v1/analyze/loan-eligibility`
- **Headers:**
  - `Content-Type: application/json`
  - `X-Api-Key: <BANK_API_KEY>`

**Request Body:**
```json
{
  "data": {
    "applicantName": "John Doe",
    "monthlyIncome": 85000,
    "existingEmi": 12000,
    "requestedLoanAmount": 500000,
    "creditScore": 760,
    "employmentType": "SALARIED",
    "accountAgeMonths": 48
  }
}
```

**Response (`200 OK`):**
```json
{
  "output": {
    "decision": "APPROVED",
    "confidenceScore": 0.92,
    "maxEligibleAmount": 650000,
    "riskTier": "LOW",
    "debtToIncomeRatio": 0.141,
    "reasons": [
      "Healthy debt-to-income ratio below 20%",
      "Excellent credit score (>750)",
      "Consistent salaried employment history"
    ]
  },
  "parsed": true,
  "provider": "openai",
  "model": "gpt-4o",
  "inputTokens": 342,
  "outputTokens": 118
}
```

---

#### 🔹 Cash Flow Analysis
Analyzes account statement transactions, inflows, outflows, and burn rates.

- **URL:** `POST /v1/analyze/cashflow-analysis`
- **Headers:** `X-Api-Key: <BANK_API_KEY>`

**Request Body:**
```json
{
  "data": {
    "accountNumber": "ACC-992811",
    "periodMonths": 6,
    "totalInflow": 540000,
    "totalOutflow": 380000,
    "averageMonthlyBalance": 72000,
    "recurringExpenses": [
      { "category": "RENT", "amount": 25000 },
      { "category": "UTILITIES", "amount": 4500 }
    ]
  }
}
```

---

#### 🔹 Generic Template Execution
- **URL:** `POST /v1/analyze`
- **Headers:** `X-Api-Key: <BANK_API_KEY>`

**Request Body:**
```json
{
  "promptId": "FRAUD_RISK_CHECK",
  "data": {
    "transactionId": "TX-10928",
    "amount": 145000,
    "location": "Lagos, NG",
    "deviceFingerprint": "new_device_883"
  }
}
```

---

### 2. Operator Management Endpoints

All admin endpoints require the header `X-Service-Token: <SERVICE_TOKEN>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/v1/admin/tenants` | List all registered banking tenants |
| `POST` | `/v1/admin/tenants` | Onboard a new tenant and generate API key |
| `GET` | `/v1/admin/tenants/{id}` | Get tenant details and assigned model |
| `PUT` | `/v1/admin/tenants/{id}` | Update tenant name, assigned plugin, quota |
| `POST` | `/v1/admin/tenants/{id}/rotate-key` | Invalidate current key and issue new API key |
| `POST` | `/v1/admin/tenants/{id}/suspend` | Suspend tenant access |
| `POST` | `/v1/admin/tenants/{id}/activate` | Re-activate suspended tenant |
| `GET` | `/v1/plugins` | List all available AI providers & status |
| `POST` | `/v1/plugins/{id}/test` | Execute diagnostic test connection for provider |
| `POST` | `/v1/plugins/instances` | Register a new OpenAI-compatible custom provider |
| `GET` | `/v1/admin/usage` | Query paginated AI usage logs |
| `GET` | `/v1/admin/usage/summary` | Get aggregated token usage and cost metrics |
| `GET` | `/health` | Live system health check (*no auth required*) |

---

## 🖥 Admin Console UI

The frontend is a modern, responsive web application located in `frontend/`.

- **Dashboard:** Real-time metrics on total API requests, active tenants, configured plugins, average response times, and token burn rate.
- **Tenants View:** Full lifecycle management (Add Bank, Reassign Plugin, Rotate Secret, Suspend/Delete).
- **AI Providers View:** Interactive provider cards showing configuration state, default selection, and one-click connection diagnostics.
- **Usage & Audit Logs:** Granular table of all inferences with filtering by tenant, template, and parsed status.
- **Interactive Documentation:** In-browser API explorer with copy-paste code snippets for integrating banks.

---

## 📂 Repository Structure

```
access-ai/
├── .agents/                    # Agent & automation guidelines
├── ai-gateway/                 # Spring Boot Backend Service
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/unacores/aigateway/
│   │   │   │   ├── config/       # WebMvc, Security, Schema Migration
│   │   │   │   ├── controller/   # REST Controllers (Analyze, Tenant, Plugin, Usage)
│   │   │   │   ├── dto/          # Request/Response Data Transfer Objects
│   │   │   │   ├── entity/       # JPA Entities (Tenant, UsageLog, ProviderConfig)
│   │   │   │   ├── exception/    # Global Exception Handling
│   │   │   │   ├── provider/     # Provider Adapters (OpenAI, Gemini, Groq, Generic)
│   │   │   │   ├── registry/     # PluginRegistry Implementation
│   │   │   │   ├── repository/   # Spring Data Repositories
│   │   │   │   ├── security/     # Tenant & Service Auth Filters, Encryption Vault
│   │   │   │   └── service/      # Business Logic (AnalyzeService, TenantService)
│   │   │   └── resources/
│   │   │       ├── application.yml
│   │   │       └── static/       # Embedded Next.js export (compiled bundle)
│   │   └── test/                 # Automated Unit & Integration Tests
│   └── pom.xml
├── frontend/                   # Next.js 14 Admin Console
│   ├── public/                 # Static assets, logos, and icons
│   ├── src/
│   │   ├── app/                # App Router pages (/admin, /admin/tenants, etc.)
│   │   ├── components/         # Reusable UI components (Modals, Tables, Cards)
│   │   ├── services/           # Backend API clients
│   │   ├── store/              # Zustand state stores
│   │   └── types/              # TypeScript interfaces
│   ├── package.json
│   └── tailwind.config.js
├── data/                       # Local encrypted vault storage (.master.key, secrets.enc)
├── build-all.ps1               # Windows PowerShell all-in-one build script
├── build-all.sh                # Linux / macOS Bash all-in-one build script
├── architecture.md             # Technical architecture specification
├── prd.md                      # Product Requirements Document
├── .gitignore                  # Git ignore rules
└── README.md                   # Project documentation
```

---

## ⚙️ Configuration & Environment Variables

| Variable | Description | Default Value | Required? |
| :--- | :--- | :--- | :--- |
| `ACCESS_AI_SERVICE_TOKEN` | Admin authentication secret token for `X-Service-Token` | `dev-service-token-change-in-prod` | **Yes (in Prod)** |
| `ACCESS_AI_MASTER_KEY` | Hex-encoded 256-bit AES master key for secrets vault | Auto-generated in `data/.master.key` | Optional |
| `SERVER_PORT` | HTTP port for the application | `8081` | No |
| `SPRING_PROFILES_ACTIVE` | Active Spring profile (`dev`, `prod`) | `dev` | No |
| `SPRING_DATASOURCE_URL` | JDBC database connection URL | `jdbc:h2:file:./data/aigateway` | No (PostgreSQL in Prod) |
| `SPRING_DATASOURCE_USERNAME` | Database username | `sa` | If using external DB |
| `SPRING_DATASOURCE_PASSWORD` | Database password | `""` | If using external DB |
| `OPENAI_API_KEY` | Fallback OpenAI API key (if not configured via UI) | *None* | Optional |
| `GEMINI_API_KEY` | Fallback Google Gemini API key (if not in UI) | *None* | Optional |
| `GROQ_API_KEY` | Fallback Groq API key (if not in UI) | *None* | Optional |

---

## 🚀 Getting Started & Local Development

### Prerequisites
- **Java 17 or 21** (JDK)
- **Maven 3.8+** (or use bundled wrapper)
- **Node.js 18+ & npm**
- **Git**

---

### 1. Running the Backend (`ai-gateway`)

```bash
cd ai-gateway

# Run with Maven (defaults to port 8081 with local H2 database)
mvn spring-boot:run
```

Once started:
- System Health: `http://localhost:8081/health`
- Embedded Admin UI: `http://localhost:8081/admin`

---

### 2. Running the Frontend in Development

For active frontend UI development with hot module reloading (HMR):

```bash
cd frontend

# Install dependencies
npm install

# Start Next.js development server
npm run dev
```

Open `http://localhost:3000/admin`. The Next.js dev server communicates with the backend on `http://localhost:8081`.

---

### 3. Unified Production Build

To build the entire application into a **single, self-contained JAR file** with the static frontend pre-packaged:

#### On Windows (PowerShell):
```powershell
.\build-all.ps1
```

#### On Linux / macOS:
```bash
chmod +x build-all.sh
./build-all.sh
```

#### Run the Packaged JAR:
```bash
java -jar ai-gateway/target/ai-gateway-0.0.1-SNAPSHOT.jar
```

Access the unified application at **`http://localhost:8081/admin`**.

---

## 🧪 Testing & Quality Assurance

Access AI is built with testability as a core tenet:
- **Zero Real Credentials Required for Automated Tests**: The automated test suite utilizes `MockAdapter` and an in-memory database to execute 100% offline in CI environments.

```bash
cd ai-gateway

# Run full automated test suite
mvn test
```

### Key Test Coverage:
- `TenantApiKeyFilterTest`: Verifies API key hashing, tenant resolution, and unauthorized rejections.
- `ServiceAuthFilterTest`: Asserts admin route protection and isolation from tenant keys.
- `GenericHttpAdapterTest`: Validates OpenAI-compatible JSON serialization and fallback parsing.
- `EncryptedLocalSecretsManagerTest`: Verifies AES-256-GCM encryption roundtrips and key isolation.
- `MultiTenantApiTest`: End-to-end multi-tenant decisioning flows with usage log attribution.

---

## 📄 License

Copyright © 2026 Unacores. All rights reserved.
Distributed under the proprietary enterprise license.
