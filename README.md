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

* 🧠 **Microkernel Architecture**: `core/` manages the Agent lifecycle, plugin dispatching, and context flow with zero hard dependencies on third-party AI libraries.
* 🔌 **Plugin-Driven Ecosystem**: All LLM adapters (e.g., OpenAI/Vercel AI SDK), toolsets (e.g., GitLab Tooling), and data-plane interactions are injected as plugins.
* 🛡️ **Strict Encapsulation**: Third-party SDKs are abstracted and encapsulated to prevent dependency breakage across the system.
* 📦 **Cross-Platform Bundling**: Built with `tsup` to output ESM, CommonJS, and UMD (IIFE) artifacts, supporting Node.js, Web browsers, and mobile containers.
* 🧪 **In-Repo Playground**: Includes a lightweight Vue 3 testing environment that directly loads `dist/` artifacts for end-to-end verification.
* ⚡ **Fast Unit Testing**: Integrated with `Vitest` for automated testing of lifecycle hooks and core logic with mock support.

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
import { YlemAgent, OpenAIPlugin } from 'ylem';

async function main() {
    // 1. Initialize Ylem Microkernel
    const agent = new YlemAgent();

    // 2. Inject third-party plugins
    agent.use(new OpenAIPlugin({
        apiKey: process.env.OPENAI_API_KEY
    }));

    // 3. Run Agent execution loops
    const response = await agent.run('Analyze current project architecture', 'user_001');
    console.log(response);
}

main();
```

---

## 🔗 Links

* **Repository**: [https://github.com/TIMEdrasil/Ylem](https://github.com/TIMEdrasil/Ylem)
* **Catalog & Updates**: [CATALOG.md](CATALOG.md)
* **License**: [MIT License](LICENSE)

---

## 📜 License

Released under the [MIT License](LICENSE).