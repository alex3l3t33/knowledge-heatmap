# Changelog

All notable changes to Knowledge Heatmap are documented here.

## 1.1.1 - 2027-01-01

- Shortened dashboard opening in large vaults by yielding according to elapsed time during analysis.
- Made note selection and filtering faster by displaying 20 note cards initially and creating map tooltips when a cell receives keyboard focus or hover. **Show more** appends the next 20 cards.
- [See the 5,000-note benchmark and release notes](docs/releases/1.1.1.md).

## 1.1.0 - 2027-01-01

- Added a named next note to the top of the dashboard, with its score, suggested action and a shortcut to its details.
- Added a local 30-day review deferral for accurate notes, an immediate Undo and a way to restore the note later from its details. The queue shows the earliest return date when all eligible notes are postponed.
- Added a Ko-fi link with a bundled steaming coffee illustration to the dashboard header and README.

[Read the 1.1.0 release notes](docs/releases/1.1.0.md)

## 1.0.9 - 2026-11-19

- Fixed the “Best next actions” cards so their content remains fully contained when Obsidian themes apply compact button sizing.
- Added equal-height action rows, automatic card height, two-line detail clamping, and stable review-action alignment across desktop and narrow layouts.
- Added a Ko-fi support link near the top of the plugin description.
- Preserved scoring, vault access, settings compatibility, privacy behavior, and the existing release workflow.
- Passed strict linting, 30 tests, type checking, production build verification, and a zero-vulnerability audit.

## 1.0.8 - 2026-11-18

- Added a 30-day vault-health history chart using compact daily aggregates; note contents are never stored in history.
- Added a responsive note-detail drawer with score factors, note metrics, recommendations, and direct note opening.
- Preserved the “Where attention is needed” knowledge-map panel as a primary dashboard view.
- Added desktop side-drawer and mobile bottom-sheet layouts with keyboard focus restoration and accessible labels.
- Preserved scoring, vault access, settings compatibility, caching, and the existing release workflow.
- Passed strict linting, 30 tests, type checking, release verification, a zero-vulnerability audit, and CI on Node.js 20, 22, and 24.

## 1.0.7 - 2026-11-18

- Redesigned the dashboard around actionable vault health while preserving the existing scoring model and local vault access.
- Added aggregate Freshness, Connections, and Substance explanations for the overall score.
- Added a data-driven priority queue for orphan notes, the weakest folder, and underdeveloped notes.
- Added dedicated orphan and thin-note filters and replaced repetitive numeric map cells with compact intensity-based tiles.
- Improved responsive desktop and mobile layouts, theme integration, touch targets, and information hierarchy.
- Updated the development toolchain and passed the dependency audit with zero known vulnerabilities.
- Passed strict linting, 27 tests, type checking, production build verification, and CI on Node.js 20, 22, and 24.

## 1.0.5 - 2026-10-13

- Rebuilt the dashboard hierarchy and visual system to match the presentation quality of RecallMap while retaining Knowledge Heatmap's identity.
- Added a vault-health hero, actionable category summaries, clearer search and filtering controls, and richer note review cards.
- Replaced repetitive folder score walls with prioritized 16-note previews, folder health distributions, average scores, and explicit drill-in controls.
- Improved desktop and narrow-screen layouts, touch targets, keyboard focus, reduced-motion behavior, and Obsidian theme integration.
- Preserved scoring, local vault access, settings, caching, and the existing release workflow.
- Verified the production build in Obsidian 1.14.4 and passed strict linting, 27 tests, type checking, release asset verification, and the 5,012-note benchmark.

## 1.0.4 - 2026-10-12

- Refined dashboard typography, summary cards, panels, note details, and map controls.
- Adapted surfaces to Obsidian theme colors and corrected legend background rendering.
- Added compact two-column mobile summaries, larger mobile controls, visible keyboard focus, and reduced-motion support.
- Preserved scoring, vault access, caching, tooltip positioning, and CI/release workflows.
- Passed 27 tests, lint, type checking, production build and release verification.
- Checked six widths from 320 to 1280 pixels in both themes using the actual dashboard renderer with an Obsidian API fixture. Native Obsidian testing remains pending.

## 1.0.3 — 2026-08-20

- Kept knowledge-map hover cards fully inside the dashboard and viewport at the left, right, top, and bottom edges.
- Positioned hover cards above or below cells according to the available space and updated their position while scrolling or resizing.
- Added color-coded Healthy, Stale, and Forgotten badges to hover-card headers.
- Removed the duplicate native tooltip while preserving descriptive labels for keyboard and assistive-technology users.
- Added focused positioning tests and verified the release build in Obsidian 1.13.7 with the 5,011-note development vault.

## 1.0.2 — 2026-08-15

- Reworked the knowledge map into folder groups ordered by weakest average health.
- Added Health, Freshness, and Connections visualization modes with explanatory legends.
- Added numeric cell values, orphan and well-connected markers, detailed hover cards, and direct note opening.
- Made summary cards clickable so Healthy, Stale, and Forgotten counts act as note filters.
- Made folder headings clickable filters and retained search and category filtering.
- Introduced a semantic teal, green, amber, and coral palette instead of relying on the vault accent color.
- Improved focus states, hover feedback, responsive behavior, and narrow-screen controls.
- Corrected summary-card alignment with an equal-height five-column desktop grid, three-column medium layout, and single-column mobile layout.
- Visually validated the production bundle in Obsidian 1.13.7 with the dedicated 5,011-note test vault.

## 1.0.1 — 2026-08-05

- Enforced zero-warning ESLint and explicit error-level checks for unsafe calls and returns.
- Expanded strict TypeScript checks and corrected override, index-access, and unused-state findings.
- Added release-file consistency and SHA-256 validation.
- Added GitHub build-provenance attestations for every release asset using `actions/attest@v4`.
- Aligned CI with the current official sample plugin's Node 20, 22, and 24 matrix and release tooling.
- Rebuilt and revalidated the plugin in Obsidian 1.13.4 with a 5,011-note synthetic development vault.

## 1.0.0 — 2026-08-04

- Added deterministic recency, connection, substance, and new-note-grace scoring.
- Added an accessible dashboard with summaries, folder priorities, filters, explanations, and suggested actions.
- Added local caching, batched analysis, cancellation, debounced file events, and bounded rendering.
- Added settings, folder exclusions, empty and error states, and read-only privacy disclosures.
- Added desktop, mobile-emulation, light, dark, narrow-layout, and keyboard validation.
- Added automated tests, linting, type checking, production builds, security auditing, CI, release automation, and dedicated test-vault tooling.
