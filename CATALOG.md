# 📂 Ylem Catalog & Architecture Updates

## 🔄 Latest Updates (UPDATECATALOG)

### v0.1.0 — Initial Architecture & Microkernel Setup
* **Core Modularization**: Standardized `src/core/` into subdirectories (`agent`, `plugin-manager`, `event-bus`, `types`) with **Barrel Exports (`index.ts`)**.
* **Strict Abstraction**: Decoupled core agent orchestration from LLM drivers. Isolated OpenAI / Vercel AI SDK wrappers into `src/plugins/llm-openai/`.
* **Multi-Format Bundling**: Configured `tsup` and `package.json` exports to support ESM (`.js`), CommonJS (`.cjs`), and UMD/IIFE formats for cross-platform support (Web, Node.js, Mobile).
* **Developer Experience**: Added local Vue 3 Playground environment under `playground/` to test built `dist/` artifacts directly.
* **Testing Suite**: Integrated `Vitest` unit test runner under `tests/` with mock lifecycle hook validation.
* **Code Standards**: Unified 4-space indentations, strict TypeScript configuration (`moduleResolution: bundler`), and 100% English code comments/logs.

---

## 📁 Directory Structure Overview

Ylem follows a modular **Barrel Export** structure to ensure high cohesion and low coupling across modules. Below is the complete directory layout and module breakdown:

```text
ylem/
├── .gitignore               # Git ignore rules
├── LICENSE                  # MIT Open Source License
├── README.md                # Main project documentation
├── CATALOG.md               # Directory structure and update history
├── package.json             # Project dependencies and npm scripts
├── tsconfig.json            # TypeScript compiler configuration
├── tsup.config.ts           # tsup bundling configuration
├── vite.config.ts           # Vite playground configuration
├── vitest.config.ts         # Vitest unit test configuration
│
├── dist/                    # 📦 Build output directory (ignored by git)
│   ├── index.js             # ESM entry point
│   ├── index.cjs            # CommonJS entry point
│   ├── index.global.js      # UMD / IIFE global bundle
│   └── index.d.ts           # Combined TypeScript declarations
│
├── src/                     # 💻 Source code
│   ├── index.ts             # Top-level entry point
│   │
│   ├── core/                # 🧠 Microkernel Core
│   │   ├── index.ts         # Core module barrel export
│   │   ├── agent/           # Ylem Agent core runner
│   │   │   └── index.ts
│   │   ├── plugin-manager/  # Plugin registry and lifecycle manager
│   │   │   └── index.ts
│   │   ├── event-bus/       # Internal event bus
│   │   │   └── index.ts
│   │   └── types/           # Core context and plugin interfaces
│   │       └── index.ts
│   │
│   └── plugins/             # 🔌 Plugin extensions and third-party integrations
│       └── llm-openai/      # OpenAI / Vercel AI SDK adapter plugin
│           └── index.ts
│
├── tests/                   # 🧪 Unit tests
│   ├── core/
│   │   └── agent.test.ts    # Core lifecycle and logic tests
│   └── plugins/
│       └── llm-openai.test.ts # Adapter plugin tests
│
└── playground/              # 🎨 Local Vue 3 development playground
    ├── index.html           # HTML container
    ├── main.ts              # Vue entry point
    └── App.vue              # Playground UI component
```