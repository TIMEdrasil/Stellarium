# 🚀 Ylem

> **Ylem** — A Microkernel Agent Cognitive OS Engine built with TypeScript.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)](https://www.typescriptlang.org/)
[![Build Tool](https://img.shields.io/badge/Bundler-tsup-orange)](https://github.com/egoist/tsup)
[![Test](https://img.shields.io/badge/Test-Vitest-green)](https://vitest.dev/)
[![GitHub Repo](https://img.shields.io/badge/GitHub-TIMEdrasil%2FYlem-181717?logo=github)](https://github.com/TIMEdrasil/Ylem)

Ylem is a highly extensible, decoupled Agent cognitive base and control plane engine. Built on a Microkernel architecture, Ylem completely decouples core workflow orchestration from specific LLM drivers, toolsets, and third-party libraries.

---

## ✨ Features

* 🛡️ **Pure TypeScript & Zero C++ Native Dependencies**: Runs seamlessly across Node.js, Web browsers, and Edge containers without native compilation errors (`node-gyp`/SQLite-free).
* 🧠 **Native 4-Tier Cognitive Long-Term Memory Engine**:
    * **Static Profile**: Immutable user facts (hardware, pets, living setup).
    * **Procedural Rule**: Operating directives, workflow preferences, and software configurations (e.g., OBS audio routing).
    * **Episodic Timeline**: Time-bounded project milestones and historical events.
    * **Entity Graph**: Relational triples and knowledge graphs (`Subject -> Predicate -> Object`).
* 🚪 **3-Gate Extraction & Conflict Resolution**:
    * Filters out single-turn noise using Cross-Session Value, Stability Half-Life, and Behavioral Impact.
    * Resolves state transitions (`ADD`, `UPDATE`, `DELETE`) deterministically via `ConflictResolver`.
* ⚡ **Zero-Dependency Multilingual Retrieval (`HeuristicRetriever`)**:
    * Leverages native V8 `Intl.Segmenter` for zero-dependency Chinese/English tokenization and stopword filtering.
    * Built-in character and token budget enforcement (`maxCharacterBudget`) to prevent context window overflow.
* 🔌 **Unified LLM Adapter Architecture**:
    * Abstracted `ILLMRunner` interface with built-in, out-of-the-box adapters for **DeepSeek**, **Anthropic Claude**, and **Google Gemini**.
* 📦 **Microkernel & Lifecycle Facade**:
    * High-level `NativeMemoryEngine` facade encapsulates complex memory read/write loops into concise lifecycle hooks (`prepareContext` / `digestTurn`).
---

## 🏗️ Architecture

```text
┌─────────────────────────────────────────────────────────────┐
│              Application Layer (Web / Mobile / App)         │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Ylem Core Kernel (core/)                 │
│  ┌──────────────┐    ┌──────────────────┐    ┌───────────┐  │
│  │ YlemAgent    │    │ Lifecycle Hooks  │    │ EventBus  │  │
│  └──────────────┘    └──────────────────┘    └───────────┘  │
└──────────────────────────────▲──────────────────────────────┘
                               │ (YlemPlugin Interface)
┌──────────────────────────────┴──────────────────────────────┐
│                  Plugins System (plugins/)                  │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────┐  │
│  │  llm-openai    │  │ memory-remote  │  │  tool-gitlab  │  │
│  └────────────────┘  └────────────────┘  └───────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

For detailed directory breakdowns, module descriptions, and update history, please refer to [CATALOG.md](CATALOG.md).

---

## 📦 Quick Start

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Build the Project

Build output artifacts to the `dist/` directory:

```bash
pnpm run build
```

### 3. Run Unit Tests

```bash
pnpm run test
```

### 4. Start Local Playground

```bash
pnpm run playground
```

---

## 💻 Usage Example

```typescript
import { Adapters, NativeMemoryEngine } from 'ylem';

async function main() {
    // 1. Initialize standardized LLM Runner (DeepSeek, Claude, or Gemini)
    const runner = Adapters.llm.createDeepSeekRunner({
        apiKey: process.env.DEEPSEEK_API_KEY,
    });

    // 2. Instantiate Native Memory Facade Engine
    const memoryEngine = new NativeMemoryEngine({
        llmRunner: runner,
        storageDir: './.data/memory',
    });

    const userId = 'user_001';
    const userQuery = 'Do you remember how my OBS audio tracks should be configured?';

    // 3. [READ PATH] Retrieve memory context before Agent execution
    const prep = await memoryEngine.prepareContext(userId, userQuery);
    console.log('System Prompt Snippet:\n', prep.systemPromptSnippet);

    // 4. [AGENT] Execute Agent response using injected memory context
    const assistantReply = 'Yes! OBS Track 1 must be merged, while Track 2 and Track 3 remain separate.';

    // 5. [WRITE PATH] Digest dialogue turn, extract incremental memories, and persist asynchronously
    await memoryEngine.digestTurn(
        userId,
        userQuery,
        assistantReply,
        prep.extractorContextSnippet
    );
}

main();
```

---

## 🗺️ Roadmap
Ylem follows a progressive architecture evolution:

* 📌 Phase 1: Core Adapters & Cognitive Memory Engine (Completed - v0.2.0)
- [x] Unified ILLMRunner contract and multi-provider adapters (DeepSeek, Claude, Gemini)
- [x] 4-Tier cognitive memory schema & 3-Gate incremental extraction engine (ThreeGateExtractor)
- [x] Deterministic conflict resolution state machine (ConflictResolver)
- [x] Lightweight pure JSON file persistence driver (JsonFileStorage)
- [x] Zero-dependency multilingual heuristic retriever with token budget enforcement (HeuristicRetriever)
- [x] NativeMemoryEngine high-level lifecycle facade

* 🚧 Phase 2: Agent Execution Loop & Tooling System (In Progress)
- [x] `YlemAgent` dialogue execution loop with silent memory management
- [x] Short-term dialogue sliding window context manager (`ShortTermMemoryManager`)
- [x] Zero-dependency function calling and tool execution runner (`ToolRegistry` & `ToolExecutor`)
- [x] Structured output and self-healing error feedback loop

* 🔮 Phase 3: Multi-Agent Collaboration & Workflow Orchestration (Upcoming)
- [ ] Multi-Agent topological router and supervisor orchestration
- [ ] Directed Acyclic Graph (DAG) workflow execution engine

* 🌌 Phase 4: Advanced Retrieval & Observability (Future)
- [ ] Extensible hybrid vector retriever adapter (VectorRetriever) for large-scale knowledge bases
- [ ] Visual trace and observability tooling for memory read/write lifecycles

---

---

## 🔗 Links

* **Repository**: [https://github.com/TIMEdrasil/Ylem](https://github.com/TIMEdrasil/Ylem)
* **Catalog & Updates**: [CATALOG.md](CATALOG.md)
* **License**: [MIT License](LICENSE)

---

## 📜 License

Released under the [MIT License](LICENSE).