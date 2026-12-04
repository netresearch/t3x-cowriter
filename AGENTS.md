<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<!-- SPDX-FileCopyrightText: Lufox Digital GmbH -->
<!-- FOR AI AGENTS - Human readability is a side effect, not a goal -->
<!-- Managed by agent: keep sections and order; edit content, not structure -->
<!-- Last updated: 2026-08-19 | Last verified: 2026-08-19 -->

# AGENTS.md

**Precedence:** The **closest AGENTS.md** to changed files wins. Root holds global defaults only.

## Project Overview

AI-powered content writing assistant for the TYPO3 CKEditor 5 RTE. Adds toolbar actions for chat/completion, vision (image alt text), translation, prompt templates, and LLM tool calling, plus a FormEngine field control that suggests values for plain form fields (SEO title, description, keywords, slug). All LLM traffic goes through the PHP backend via `netresearch/nr-llm` — never directly from the browser.

- **Package**: `netresearch/t3-cowriter` (Composer) / `t3_cowriter` (TER extension key)
- **Namespace**: `Netresearch\T3Cowriter\`
- **Tech Stack**: PHP ^8.2, TYPO3 ^13.4 || ^14.3, CKEditor 5, JavaScript ES modules
- **License**: GPL-3.0-or-later; version: see [ext_emconf.php](ext_emconf.php) (do not pin versions here)
- **Key dependency**: `netresearch/nr-llm` (LLM abstraction, provides `LlmServiceManagerInterface`)

## Architecture

Component map, AJAX route table, and data flow: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Short form: CKEditor plugin (`Resources/Public/JavaScript/Ckeditor/`) and the FormEngine field control (`Resources/Public/JavaScript/FormEngine/`) → 29 backend AJAX routes ([Configuration/Backend/AjaxRoutes.php](Configuration/Backend/AjaxRoutes.php)) → controllers in `Classes/Controller/` → nr-llm (`LlmServiceManagerInterface`, `CompletionServiceInterface`) → provider API. A backend overview module (`cowriter_status`, in nr-llm's AI section) shows where the cowriter appears, whether each action can run for the viewer, the settings and the usage (`Classes/Service/Overview/`). `DiagnosticService::runFirst()` still names the first broken setup step in configuration error messages.

## Commands

```bash
composer install             # Install dependencies (vendor dir: .Build/vendor)

# Quality checks (same as CI)
composer ci:test             # lint + phpstan + rector + cgl
composer ci:test:php:lint    # PHP syntax check (phplint)
composer ci:test:php:phpstan # PHPStan (Build/phpstan.neon)
composer ci:test:php:rector  # Rector dry-run
composer ci:test:php:cgl     # Code style check
composer ci:cgl              # Auto-fix code style
composer ci:test:changelog   # Check the changelog.d/ fragments
composer ci:rector           # Apply Rector

# PHP tests (Docker-based via Build/Scripts/runTests.sh)
composer ci:test:php:unit        # Unit tests
composer ci:test:php:functional  # Functional tests
composer ci:test:php:integration # Integration tests
composer ci:test:php:e2e         # E2E tests (PHP)
composer ci:test:all             # unit + functional + integration + e2e

# JavaScript
npm run lint                 # ESLint on Resources/Public/JavaScript
npm test                     # Vitest unit tests (Tests/JavaScript/)
npm run test:e2e             # Playwright E2E specs (Tests/E2E/)

# Local TYPO3 instance (DDEV, manual testing only)
make up                      # Start DDEV + install TYPO3 v13/v14 + render docs + pull Ollama model
make urls                    # Show access URLs
```

**CI is authoritative** — verify fixes pass in GitHub Actions before merging. The matrix (PHP 8.2–8.6 × TYPO3 ^13.4/^14.3) runs via the shared reusable workflows in `lufox-digital/typo3-ci-workflows`.

## CI/CD Workflows

All files in `.github/workflows/` are thin callers of `lufox-digital/typo3-ci-workflows` and `lufox-digital/.github` reusables:

| File | Purpose |
|------|---------|
| `ci.yml` | Test matrix PHP 8.2–8.6 × TYPO3 ^13.4/^14.3 incl. functional tests (SQLite), one functional cell on MariaDB (PHP 8.4, TYPO3 ^14.3), coverage upload |
| `checks.yml` | Composer audit + Opengrep, betterleaks, zizmor, fuzz, license check, CodeQL, dependency review, PR quality, Scorecard (push/schedule) |
| `testing.yml` | Extended testing (shared extended-testing reusable) |
| `docs.yml` | TYPO3 documentation rendering |
| `release.yml` | TYPO3 extension release + TER publish |
| `harness-verify.yml` | Agent-harness consistency check (`Build/Scripts/verify-harness.sh`) |
| `republish.yml`, `auto-merge-deps.yml`, `labeler.yml`, `community.yml`, `check-template-drift.yml` | Housekeeping |

## Code Style

- PSR-12 + PER-CS 2.0; `declare(strict_types=1);` in every PHP file; PHP 8.2 baseline (must stay compatible through 8.6)
- PHPStan level 10; refresh baseline only via `composer ci:test:php:phpstan:baseline`
- Prefer `final readonly` classes, constructor promotion, DI via [Configuration/Services.yaml](Configuration/Services.yaml)
- JavaScript: ES modules, CKEditor 5 plugin conventions, ESLint ([eslint.config.js](eslint.config.js)), no jQuery

## Security

- No API keys in the frontend — all LLM calls go through backend controllers and nr-llm
- AJAX routes require TYPO3 backend authentication; rate limiting via `RateLimiterService`
- LLM output is returned raw in JSON and sanitized on the frontend — do not escape it server-side (see [Classes/AGENTS.md](Classes/AGENTS.md))

## PR/Commit Checklist

1. `composer ci:test` green; tests updated and green (`composer ci:test:all`, `npm test`)
2. Conventional Commits: `type(scope): subject` — scopes: `backend`, `frontend`, `config`, `docs`, `build`, `ddev`
3. Signed commits with DCO sign-off required: `git commit -S --signoff` (see [CONTRIBUTING.md](CONTRIBUTING.md))
4. Update Documentation/ for user-facing changes (a user-visible change adds a `changelog.d/` fragment, see Changelog below); keep AGENTS.md in sync when commands or CI change

## Changelog

- Changes are recorded in [`CHANGELOG.md`](CHANGELOG.md), [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) from the release after 3.28.11 on: `## [X.Y.Z] - YYYY-MM-DD` with `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed`, `### Security` as needed, newest first, below `## [Unreleased]`. Releases up to 3.28.11 keep their original format (`## X.Y.Z (YYYY-MM-DD)` with `### FEATURE`, `### BUGFIX` and the like) below.
- A feature or fix PR writes its entry as a fragment `changelog.d/<branch-slug>.<section>.md` ([format](changelog.d/README.md)) instead of editing `CHANGELOG.md`; `composer ci:test:changelog` checks it, and CI runs it through `composer ci:test:php:cgl`.
- The release PR `chore(release): X.Y.Z` runs `composer changelog:collect`, which moves the fragments into `## [Unreleased]`, and then renames that section to `## [X.Y.Z] - YYYY-MM-DD`.

## Index of scoped AGENTS.md

- `./Classes/AGENTS.md` — PHP backend: controllers, DTOs, services, nr-llm integration
- `./Resources/AGENTS.md` — JavaScript/CKEditor 5 frontend, icons, backend templates
- `./Tests/AGENTS.md` — Test suites: unit, functional, integration, E2E, JavaScript

## When Instructions Conflict

Nearest AGENTS.md wins. Explicit user prompts override files.
