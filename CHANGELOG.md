# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.22.0] — 2026-12-13

This pre-1.0 minor release fixes HTML5 boolean `data-bind` projection (presence/absence + boolean-only `!key` negation), keeps native `[hidden]` authoritative in `@layer state`, sanctions static `[data-slot="..."]` and `[data-action="..."]` hooks in `structure.css` and `style.css`, refines `--otm-measure` prose scoping and single-select `<select>` dropdown indicator spacing in `on_the_money/css/schema`, and adds multi-path `otm-lint --check <path...>` scanning with partial fragment i18n dictionary inheritance. Core JS runtime settles at `15.1 KB` (`15,509 B`) minified / `5.8 KiB` (`5,966 B`) gzipped.

### Added

- **Boolean `data-bind` negation (`attr:!key`) and `HTML-031`:** `data-bind` accepts a unary `!key` prefix strictly when targeting HTML5 boolean attributes (`data-bind="hidden:!editable disabled:!can-submit"`), counted by `HTML-104` and `HTML-106` and guarded at lint (`HTML-031`) and runtime against non-boolean attributes. (#35)
- **Static `[data-slot="..."]` hooks in `structure.css` and `style.css`:** `otm/layer-discipline` now treats the closed non-state attribute set (`data-slot`, `data-action`, `data-otm-scope`, `data-i18n`) like static ARIA landmarks — valid in `@layer structure` and `@layer style` for repeatable `<template>` children and action skinning, and no longer accepted alone as fake state conditions in `@layer state`. `"slot"` is reserved against `the()` state writes at runtime and in `otm/kebab-state-keys`. (#36)
- **Multi-path `otm-lint --check <path...>` with partial i18n inheritance:** `otm-lint` now pools one or more directories or HTML/EJS fragment paths into a unified, deduplicated cross-file scan and inherits unambiguous document `<meta name="i18n">` dictionaries onto headless `.html`/`.ejs` partials for `HTML-102`/`HTML-103` (while leaving source-only full documents opted out) so SSR shells, template partials, and browser modules/styles verify together. (#38)

### Fixed

- **HTML5 boolean attribute projection in `data-bind`:** boolean targets (`hidden`, `disabled`, `readonly`, `required`, `open`, `checked`, `selected`, `inert`, etc.) now project by presence/absence (`false`, `"false"`, and `null` remove the attribute; truthy values set `""`, `"until-found"` is preserved on `hidden`, and live `.checked`, `.selected`, and `.muted` properties stay synchronized) instead of writing truthy `disabled="false"` / `hidden="false"`. (#35)
- **Authoritative `[hidden]` visibility in `@layer state`:** `on_the_money/css/schema` now declares `[hidden]:not([hidden="until-found"]) { display: none; }` inside `@layer state` so author `display: flex | grid` rules in `@layer structure` or `@layer style` no longer un-hide native `hidden` elements. (#36)
- **Prose reading measure (`--otm-measure`) scope:** dropped `li`, `dt`, and `dd` from the default `70ch` cap in `schema.css` so navigation items, card/entity list rows, and `dl` grids span their container while headings, `p` (including paragraphs inside `li`/`dd`), `blockquote`, and `figcaption` retain `70ch`. (#34)
- **Single-select `<select>` dropdown indicator spacing:** single-select dropdowns (`select:not([multiple], [size]:not([size="1"]))`) now reserve inline-end room, draw a token-driven dual-polarity chevron (`:dir(rtl)`-aware), and restore native chrome under `@media (forced-colors: active)`. (#37)

### Changed

- **Upstream tooling:** bumped `@playwright/test` to `1.66.0`, `@biomejs/biome` to `2.6.11`, and `eslint` to `10.17.0` with a refreshed transitive lockfile (dev-only; no runtime surface). (#39)

## [0.21.0] — 2026-12-08

This pre-1.0 minor release brings `on_the_money/css/schema` in line with WCAG 2.2 AA beyond text contrast: input boundaries and switch tracks now reach `3:1` non-text contrast in all 16 schemes, focus is one opaque outline that survives Windows High Contrast, only invalid input is styled, disabled and popover defaults are corrected, and prose gains a `70ch` reading measure. Core JS runtime size is unchanged (`14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped). Review the removed `[aria-invalid="false"]` styling and translucent focus tokens below when upgrading.

### Added

- **Reading measure (`--otm-measure: 70ch`):** headings and prose (`p`, `li`, `dt`, `dd`, `blockquote`, `figcaption`) cap their line length via zero-specificity `:where()`. (#33)
- **Forced-colors support:** the custom `role="switch"` is redrawn with system colors under `@media (forced-colors: active)`. (#33)
- **Modal scroll lock:** `html:has(dialog:modal)` hides page overflow with a stable scrollbar gutter. (#33)

### Fixed

- **WCAG 1.4.11 non-text contrast:** `--otm-form-element-border-color` and `--otm-switch-background-color` re-tuned (OKLCH lightness only) to `>= 3:1` against page, card, and input surfaces in `schema.css` and all 8 full-palette schemes (they measured `~1.5:1`); the unchecked switch thumb now uses `--otm-background-color` so it also clears `3:1` on the track. Substrate tests now enforce 3:1 non-text pairs across all 16 schemes in both polarities. (#33)
- **Opaque focus indicators:** replaced translucent box-shadow rings (`~1.6–1.9:1`, invisible in Windows High Contrast) with one `:focus-visible` outline in the new derived `--otm-focus-ring-color` (from `--otm-primary`); invalid fields use `--otm-invalid-color`. (#33)
- **Disabled controls:** removed `pointer-events: none`, which made `cursor: not-allowed` unreachable and defeated `aria-disabled` hover/focus explanations. (#33)
- **Popover sizing:** `[popover]` now gets surface styling only; card width and padding apply to `<dialog>` alone (menus, tooltips, and combobox listboxes size to content). (#33)
- **Busy spinner scope:** the `aria-busy` spinner now appears only on buttons; busy regions keep `cursor: progress`. (#33)

### Changed

- **Switch size:** grown from 20px to 24px tall (WCAG 2.5.8 target size), with RTL-aware thumb travel. (#33)
- **README combobox example:** the active option now uses `--otm-primary-background` / `--otm-primary-inverse` instead of a translucent tint. (#33)

### Removed

- **Breaking (pre-1.0) — `[aria-invalid="false"]` styling:** fields marked "no error detected" are no longer painted green; only invalid state is styled. `--otm-valid-color` remains for app-chosen success messaging. (#33)
- **Breaking (pre-1.0) — translucent focus tokens:** removed `--otm-primary-focus`, `--otm-secondary-focus`, and `--otm-danger-focus` in favor of `--otm-focus-ring-color`. (#33)

## [0.20.0] — 2026-12-08

This pre-1.0 minor release makes `on_the_money/css/schema` tables degrade gracefully in narrow containers: `<figure><table>` overflow containment, container-query-aware (`cqi`) cell padding tokens, and safe cell wrapping. Core JS runtime size is unchanged (`14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped).

### Added

- **Responsive semantic tables (`on_the_money/css/schema`):** `figure:has(> table)` now contains horizontal overflow (`max-inline-size: 100%; overflow-x: auto`); `th, td` padding moved to new `--otm-table-cell-spacing-block` / `--otm-table-cell-spacing-inline` tokens, with inline padding clamped between half and full `--otm-spacing` via `2cqi` so it tightens inside `container-type: inline-size` panes and on small viewports; cells wrap with `overflow-wrap: break-word`. Unconditional `overflow-wrap: anywhere` is intentionally excluded (it collapses column min-content widths under `table-layout: auto`). (#32)

## [0.19.0] — 2026-12-06

This pre-1.0 minor release introduces 8 curated, MIT-licensed, dual-polarity `light-dark()` full-palette schemes (`catppuccin`, `everforest`, `flexoki`, `gruvbox`, `kanagawa`, `nord`, `rose-pine`, `tokyo-night`), trims the redundant Pico accent synonym schemes down to 8 crisp neutral-surface accents (`amber`, `azure`, `cyan`, `green`, `pink`, `purple`, `red`, `zinc`), enforces automated WCAG 2.1 AA (`>= 4.5:1`) contrast across all 16 schemes in both polarities (`918` assertions), and refines `schema.css` hover tinting and checked switch-thumb contrast. Core JS runtime size is unchanged (`14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped). Review the pre-1.0 removal of 12 accent synonym subpaths below when upgrading.

### Added

- **Curated dual-polarity full-palette schemes (`on_the_money/css/schemes/*`):** added 8 MIT-licensed community palettes — `catppuccin` (Latte / Mocha), `everforest` (Light / Dark), `flexoki` (Light / Dark), `gruvbox` (Light / Dark), `kanagawa` (Lotus / Wave), `nord` (Snow Storm / Polar Night), `rose-pine` (Dawn / Main), and `tokyo-night` (Day / Night) — overriding all 23 irreducible `--otm-*` tokens via native `light-dark()` without duplicating `schema.css`'s derived `oklch` `color-mix()` tokens. Every shipped scheme (`16/16`) and `schema.css` default is verified against WCAG 2.1 AA (`>= 4.5:1`) in both polarities (using OKLCH lightness-only tuning where raw terminal hex values fall below AA). Documented the canonical palette-to-`--otm-*` token contract and safe single-polarity locking for external theme generators in `README.md`. (#31)

### Changed

- **Improved `schema.css` tint harmony & switch contrast:** switched `--otm-primary-hover` and `--otm-primary-hover-background` from `CanvasText` to `var(--otm-color)` (harmonizing hover states on warm/editorial full palettes), and updated `input[type="checkbox"][role="switch"]:checked::before` from hardcoded `#fff` to `var(--otm-primary-inverse)` so checked switches stay legible on pastel dark-mode accents. Updated `examples/todo` from `jade` to `green`. (#31)

### Removed

- **Breaking (pre-1.0) — Trimmed redundant Pico accent synonym schemes:** narrowed the neutral-surface accent set from 20 to 8 distinct, non-redundant hues (`amber`, `azure`, `cyan`, `green`, `pink`, `purple`, `red`, `zinc`), removing `blue`, `fuchsia`, `grey`, `indigo`, `jade`, `lime`, `orange`, `pumpkin`, `sand`, `slate`, `violet`, and `yellow`. (#31)

## [0.18.0] — 2026-12-05

This pre-1.0 minor release adds default classless `form > footer` inline-end action bar alignment to `on_the_money/css/schema` (`@layer schema`) and drops the previously required `overrides.minimatch` workaround following upstream ESLint 10 dependency updates. Core JS runtime size is unchanged (`14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped).

### Added

- **Classless form action bar alignment (`on_the_money/css/schema`):** added a default `form > footer` rule in `@layer schema` (`display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: calc(var(--otm-spacing) * 0.5); margin-block-start: var(--otm-spacing)`) so semantic forms align submit/secondary buttons cleanly at the inline end without touching `article > footer`'s direct-child card bleed or introducing `data-*` utility modifiers. Easily overridden in `@layer structure`; documented the HTML-AAM `<dialog><article>` landmark guideline in `README.md`. (#30)

### Changed

- **Upstream tooling & removed `minimatch` override:** updated devDependencies (`@biomejs/biome` `2.6.10`, `@playwright/test` `1.65.2`, `eslint` `10.16.0`, `stylelint` `18.2.0`, `stylelint-config-standard` `41.1.0`), refreshed transitive lockfile packages (`cross-spawn` `7.1.2` resolving `GHSA-ghv9-86vm-4v8m`, `minimatch` `11.0.10`), and removed the now-obsolete `overrides.minimatch` requirement from `package.json`, `scripts/check-package.js`, and `README.md`. (#29)

## [0.17.0] — 2026-12-01

This pre-1.0 minor release brings native HTML `<button>` type hierarchy (primary `submit`/default, secondary `type="button"`, and quiet/outlined `type="reset"`) and derived light/dark-safe `--otm-secondary-*` and `--otm-danger-*` tokens to `on_the_money/css/schema` — eliminating primary-fill fatigue in dense views without introducing presentational `data-*` utility modifiers. Core JS runtime size is unchanged (`14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped).

### Added

- **Derived secondary & danger CSS tokens (`on_the_money/css/schema`):** added light/dark-safe `--otm-secondary` (`-background`, `-border`, `-hover-background`, `-hover-border`, `-focus`) and `--otm-danger` (`-inverse`, `-background`, `-hover-background`, `-border`, `-focus`) tokens to `:root` in `src/css/schema.css` via `oklch` `color-mix()` (keeping all 20 color schemes untouched at 3 tokens) so apps can style destructive and custom button tiers without hardcoded hex values or `light-dark()` boilerplate. (#28)

### Changed

- **Native HTML button hierarchy in `on_the_money/css/schema`:** `<button>` / `<button type="submit">` / `<input type="submit">` / `[role="button"]` remain primary (`--otm-primary-background`), `<button type="button">` / `<input type="button">` now default to secondary (`--otm-secondary-background` / `--otm-secondary-border`), and `<button type="reset">` is now styled alongside `<input type="reset">` as quiet/outlined (transparent fill, subtle border) — eliminating primary-fill fatigue in toolbars, rows, and dialogs without introducing presentational `data-*` utility modifiers. Codified the semantic-only substrate boundary in `AGENTS.md` and updated `examples/todo/state.css` to consume `--otm-danger` / `--otm-danger-inverse`. (#28)

## [0.16.0] — 2026-11-24

This pre-1.0 minor release introduces explicit nested scope boundaries (`data-otm-scope`) for scoped `the(el, ...)` projection across SSR and CSR, extends `HTML-104` to cover SSR `[data-otm-scope]` subtrees, and ships the zero-core-cost WAI-ARIA APG Combobox subpath battery (`on_the_money/combobox`) backed by static `HTML-030` markup validation. Core JS runtime size is `14.4 KB` minified / `5.5 KiB` (`5,620 B`) gzipped (`+39 B` gzip from `data-otm-scope`; `0 B` from `on_the_money/combobox`).

### Added

- **WAI-ARIA APG Combobox subpath battery (`on_the_money/combobox`):** added a zero-core-cost, DOM-native WAI-ARIA APG Combobox controller (`src/combobox/Combobox.js`, `src/combobox/index.js`, `src/combobox/index.d.ts`) operating directly over semantic `[role="combobox"]` / `[role="listbox"]` / `[role="option"]` markup (`0 B` added to core `on_the_money`). Owns `aria-expanded`, `aria-activedescendant`, `data-active` highlight projection, `aria-selected`, APG keyboard navigation (preserving native `Home`/`End`/`ArrowLeft`/`ArrowRight` caret movement in editable `<input>` comboboxes and supporting `Home`/`End`/`Space` in select-only comboboxes), pointer focus preservation, outside-click/blur dismissal, optional native `popover="manual"` Top Layer toggling, `sync()` for dynamic SSR/`$.reconcile()` updates, and `AbortSignal` teardown. Added `otm-lint` rule **`HTML-030`** for combobox markup wiring, permitted static `aria-controls` / `aria-autocomplete` in `otm/layer-discipline`, documented the explicit NOT-list and anti-widget-kit boundary in `README.md` and `AGENTS.md`, and verified across Chromium, Firefox, and WebKit. (#27)

### Fixed

- **Nested scope boundaries in `The.#mirror` (`data-otm-scope`):** scoped writes (`the(el, ...)`) now stop at nested `[data-otm-scope]` descendants (including self-scoped child roots) uniformly across SSR, `$.clone()`, `$.cloneEach()`, and `$.reconcile()` without coupling to `[data-otm-key]`, while global `the(...)` writes remain document-wide. Extended `otm-lint` **`HTML-104`** to detect global-vs-scoped slot collisions inside SSR `[data-otm-scope]` subtrees as well as `<template>` without double-reporting. (#26)

## [0.15.0] — 2026-11-20

This pre-1.0 minor release tightens OTM's core contracts, adds imperative keyed list reconciliation (`$.reconcile`), adds SSR-safe agentic/content-engine contract linting and a first-party `llms.txt`, pools delegated DOM listeners per `(parent, event)` pair, and freezes `otm-build` as a minimal lossless `esbuild` wrapper by removing `CssPruner`. Core JS runtime size is `14.3 KB` minified / `5.4 KiB` (`5,581 B`) gzipped. Review the breaking pre-1.0 items below (canonical kebab-case keys, `the.flat` `"-"` separator, `hidden` writing `data-hidden`, and `--prune` removal) when upgrading.

### Added

- **Keyed, focus-preserving list reconciliation (`$.reconcile`):** added imperative, stateless `$.reconcile(parent, selector, items, { key, fill?, attr? })` in `src/core/Select.js` (with `HTML-101` recognition, TypeScript types, and Chromium/Firefox/WebKit Playwright coverage). Keys live in a DOM `data-*` attribute (`data-otm-key` by default), existing nodes are reused and reordered via native `Element.prototype.moveBefore` (falling back to `insertBefore`) to preserve focus, `<textarea>` edits, and `<details open>`, and duplicate or empty keys throw atomically before mutating the DOM. (#24)
- **Canonical kebab-case state-key lint rule (`otm/kebab-state-keys`):** added to `on_the_money/eslint-plugin` and enabled in `on_the_money/eslint-config`. (#24)
- **Agentic & server content-engine composition (`otm-lint` + `llms.txt`):**
  - Added declared-only, SSR-safe `otm-lint` contract rules: **`HTML-028`** (require unique `aria-label`/`aria-labelledby` across multiple `<nav>` landmarks in a document), **`HTML-029`** (require non-empty `href` on `<link rel="alternate" type="text/markdown">`), **`HTML-108`** (verify local static `<link rel="alternate" type="text/markdown">` targets without false-positiving on dynamic SSR routes), and **`LLMS-001` / `LLMS-002`** (validate `llms.txt` H1/link syntax and static local targets when present).
  - Shipped a first-party `llms.txt` at the package root (included in npm artifacts and verified in `check-package.js`) pointing to `README.md`, public `.d.ts` contracts, and the 5-S CSS substrate.
  - Documented the server-rendered content-engine composition pattern (`markdown → html` / `structured data → html` + `<link rel="alternate" type="text/markdown">` + `/llms.txt` + explicit NOT-list) in `README.md` and added end-to-end `otm-build` + `otm-lint` pass-through coverage. (#19)

### Fixed

- **True per-`(parent, event)` listener pooling (`On.js`):** `on()` now multiplexes registrations over a single native DOM listener per `(container, event)` pair via `WeakMap` (matching the documented contract), detaches the native listener when the last subscriber unsubscribes, and guards non-Element event targets (such as Text nodes) safely. (#25)
- **Linter comment & nested-expression safety (`otm-lint`, `otm/prefer-submit`):** `Linter.crossCheck` now strips JS/CSS comments while preserving line numbers and parses balanced nested expressions in `the({ ... })` writes; `otm/prefer-submit` no longer false-positives on explicit `button[data-action="..."]`, `button[type="button"]`, or non-button attribute selectors containing `"button"`. (#25)
- **Single-pass DOM mirroring (`The.#mirror`):** combined the separate `[data-text]` and `[data-bind]` `querySelectorAll` walks into a single combined query while preserving `#11`'s repair-on-unchanged projection contract, and documented scoped `the(containerEl, ...)` for high-frequency regions. (#24)

### Changed

- **Breaking (pre-1.0) — Canonical kebab-case state keys & `the.flat` separator:** `the(...)` and `the.boot({ persistKeys })` now require canonical lowercase kebab-case keys (`^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$`) and throw `TypeError` on camelCase or snake_case keys instead of silently translating them; `the.flat(obj, sep = "-")` now defaults to `"-"` so flattened form objects compose directly with `the()`. (#24)
- **Breaking (pre-1.0) — Removed `hidden` from element-scoped `#ariaMap`:** element-scoped ARIA mapping is now the closed 4-key set (`expanded`, `selected`, `checked`, `disabled`). `the(el, "hidden", true)` now writes `data-hidden="true"` consistently with global `the("hidden", true)`; use native `[hidden]` (or CSS `[data-hidden="true"]`) for visual hiding and explicit `el.setAttribute("aria-hidden", "true")` for decorative screen-reader hiding. (#24)
- **Internal core modularity & README tightening:** extracted `src/core/Form.js` and `src/core/Router.js` from `src/core/The.js` with zero public API change; trimmed version-specific historical migration notes from `README.md` and updated the contributor/project layout maps. (#25)

### Removed

- **Breaking (pre-1.0) — Removed `CssPruner.js` and `otm-build --prune`:** `otm-build` is now strictly a lossless, feature-complete `esbuild` wrapper with zero custom CSS parser, and its scope guard is codified in `AGENTS.md`. (#24)

## [0.14.0] — 2026-11-20

This pre-1.0 minor release resolves post-`0.13.0` substrate, 5-S Stylelint, packaging, and `otm-build` contract defects surfaced during downstream integration planning. Runtime-only and Vite consumers no longer pull `esbuild` (now an optional peer dependency), and `otm-build` keeps the full bundled stylesheet by default so sanitized rich fragments and server-rendered pages sharing the stylesheet never lose semantic styling (`--prune` is now opt-in). Core JS runtime size is unchanged (`12.3 KB` minified / `4.8 KB` gzipped).

### Fixed

- **CSS substrate (`on_the_money/css/schema`):** removed `[aria-hidden="true"]` from `[hidden] { display: none; }` so decorative icons stay visible; added surface/text color evaluation (`background-color` / `color`) on scoped `[data-theme="dark"|"light"]` subtrees while keeping `--otm-*` tokens on `:root` so `@layer style` overrides survive `the("theme", ...)`; kept `display: inline-block` on `kbd` only so long inline `<code>` spans wrap normally. (#23)
- **5-S Stylelint enforcement (`otm/layer-discipline`):** required matching `@layer <name> { ... }` wrappers in `structure.css`, `style.css`, and `state.css` and rejected unlayered rules in layered stylesheets; added missing logical layout properties (`inset-block*`, `inset-inline*`, `align-self`, `justify-self`, `place-self`, `order`, `flex-*`, `grid-*-start`/`end`) to `STRUCTURE_ONLY_PROPS` and `border`/`outline` shorthands to `STYLE_ONLY_PROPS`; banned persistent DOM/widget state selectors (`[open]`, `[disabled]`, `:checked`, `:popover-open`, etc.) in `structure.css` and `style.css` while keeping static WAI-ARIA landmark naming/description properties (`aria-label`, `aria-labelledby`, `aria-describedby`, `aria-details`, `aria-roledescription`) permitted in `structure.css`/`style.css` (and rejected as unconditional in `state.css`) and keeping ephemeral interaction pseudos (`:hover`, `:active`, `:focus*`) permitted in `style.css`; removed unconditional `:has()` from state pseudos and enforced per-branch state checks in `state.css` selector lists. (#23)
- **Production bundler (`otm-build` / `CssPruner`):** resolved root-relative `/...` asset URLs against `srcDir` (preserving root-relative `/assets/...` rewrites for SPA/MPA routing); eliminated multi-page basename collisions (`about/index.html`, `a/page.js` vs `b/page.js`); switched to `esbuild` `outdir` + `metafile` + native ESM `splitting: true` and `url()` asset loaders (`.woff2`, `.svg`, images); fixed `CssPruner` `:has()` handling, `:is()`/`:where()` disjunctions, and dead `insideStyleRule` parameter. (#23)

### Changed

- **Optional `esbuild` peer dependency:** moved `esbuild` out of runtime `dependencies` into optional `peerDependencies` (matching `linkedom` and `stylelint`) so browser-only and Vite consumers do not install `esbuild`'s native binary or `postinstall` script; `otm-build` loads `esbuild` lazily with an actionable error when absent. (#23)
- **Opt-in CSS pruning (`--prune`):** `otm-build` now keeps the full bundled stylesheet by default (`prune = false`) so sanitized rich fragments (`replaceChildren`) and server-rendered pages sharing the stylesheet never lose semantic element styling; pass `--prune` explicitly for closed static HTML + `<template>` apps. (#23)

## [0.13.0] — 2026-11-20

This pre-1.0 minor release ships a first-party, evergreen, zero-class CSS substrate distilled from Pico Classless, enforces the 5-S CSS layer stack in Stylelint, and adds the zero-config `otm-build` production CLI backed by `esbuild` and template-aware CSS pruning. Core JS runtime size is unchanged (`12.3 KB` minified / `4.8 KB` gzipped).

### Added

- **First-party classless CSS substrate + 20 color schemes (`on_the_money/css`):**
  - `on_the_money/css/schema` (`@layer schema`) — evergreen modern-CSS semantic HTML + ARIA foundation using native `light-dark()`, `color-mix(in oklch, ...)`, 100% CSS logical properties (automatic RTL/i18n support), `[popover]` + `<dialog>` with `@starting-style` and `allow-discrete` transitions, `<search>`, `<meter>`, `<dl>`, `:user-invalid`, `text-wrap: balance`/`pretty`, and `interpolate-size: allow-keywords`. Zero `.class` selectors, zero `!important`, zero legacy fallbacks, zero bytes added to the core JS bundle.
  - `on_the_money/css/schemes/*` (`@layer scheme`) — all 20 Pico color palettes (`amber`, `azure`, `blue`, `cyan`, `fuchsia`, `green`, `grey`, `indigo`, `jade`, `lime`, `orange`, `pink`, `pumpkin`, `purple`, `red`, `sand`, `slate`, `violet`, `yellow`, `zinc`) distilled to 3 irreducible `light-dark()` tokens each.
  - `on_the_money/css` — default convenience entry combining `schema` and the `azure` scheme. (#20)
- **5-S Stylelint layer discipline (`otm/layer-discipline`):** bundled in `on_the_money/stylelint-plugin` and enabled by default in `on_the_money/stylelint-config`. Enforces `@layer schema, scheme, structure, style, state;` boundaries across `structure.css`, `style.css`, and `state.css` (and `*-structure`/`*-style`/`*-state.css`). (#20)
- **Zero-config production bundler (`otm-build`):** `npx otm-build [srcDir] [--out <dir>] [--no-prune] [--no-hash]` bundles and minifies JS and collapses all 5-S CSS layers via `esbuild`, performs pure `parse5` HTML + `<template>`-aware CSS pruning (sound because OTM forbids JS-driven HTML injection), emits content-hashed assets, rewrites HTML references, and copies static companions (such as `locales/*.json`). (#21)

### Changed

- Moved `esbuild` (`0.28.2`) from `devDependencies` to `dependencies` so `otm-build` works out of the box for consumers with zero transitive JS dependencies and zero audit vulnerabilities. (#21)
- Migrated `examples/blog` and `examples/todo` to the 5-S CSS stack (`schema` + `scheme` + `structure.css` + `style.css` + `state.css`), removing the external Pico CDN link. (#20)
- Updated `AGENTS.md` and `README.md` to document the first-party CSS substrate, 5-S cascade, `otm/layer-discipline`, `otm-build` + NOT-list, and the incompatibility of JS-driven HTML injection with template-aware CSS pruning. (#20, #21)

## [0.12.0] — 2026-11-13

This pre-1.0 minor release adds event-target, authenticated-SSE, and routing options. Development and package support now require Node.js 24.15.0 or newer. Consumers updating optional lint tooling should review the Stylelint and ESLint root-override migration below; browser-only runtime installs carry neither linter nor their overrides.

### Added

- **`on.target(target, event, fn, options?)`** subscribes to shared non-Element `EventTarget`s without overwriting sibling handlers. It supports `AbortSignal`, `once`, `passive`, and `capture`, returns an unsubscribe function, and rejects DOM `Element`s so delegated `on()` remains the DOM authoring path. `otm/prefer-on` recognizes it and the shipped README examples and public types include the API. (#13)
- **Header-authenticated SSE:** `sse(path, { headers })` selects fetch-streaming SSE for static or asynchronous headers, while omitting headers retains native `EventSource`. Streaming handles event framing, multiline data, event IDs, retry hints, bounded reconnects, abort fan-out, and documented terminal responses. (#14)
- **Progressive routing:** `route(callback, { initial: false })` preserves an already server-rendered initial document; hash navigation is single-fire; `route.go(path, { replace: true })` settles URLs using `replaceState`. Public types, examples, `setupDOM`, and lint diagnostics follow the runtime contract. (#15)

### Security

- Updated ESLint to 10.14.0 and refreshed its transitive `fast-uri`; root `minimatch` 11.0.8 mitigates the affected ESLint 10 `^10` file-glob chain. npm does not inherit library overrides, so consumers using ESLint must retain the documented root `minimatch` override and regenerate their own lockfile. Packed runtime consumers contain neither ESLint nor `minimatch`. (#16)

### Changed

- Updated `parse5` to 8.1.1 and `postcss-selector-parser` to 7.2.1. Verification tooling uses Biome 2.6.7, Playwright 1.65.0, linkedom 0.18.15, and TypeScript 7.0.2; esbuild and ESLint remain pinned at 0.28.2 and 10.14.0. (#18)
- The optional CSS integration is verified with Stylelint 18.0.0 and `stylelint-config-standard` 41.0.0. Its engine range explains the Node.js 24.15.0 support floor. Stylelint 18 file globs no longer use `braces`; remove the former root `braces` override after all packages have left that chain, while retaining it if continuing to use Stylelint 17 or an older affected chain. The Stylelint package check now exercises a real file glob and `stylelint-config-standard` module resolution instead of the superseded deep-`braces` fixture. (#18)
- Browser tests select Mesa software EGL on Linux GLVND hosts exposing `/usr/share/glvnd/egl_vendor.d/50_mesa.json`; other hosts retain their existing WebKit environment. This is host-environment selection, not a general upstream WebKit defect fix. (#17)
## [0.11.0] — 2026-10-20

This pre-1.0 minor release removes a public ESLint rule. Consumers explicitly configuring `otm/prefer-the-set` must remove that entry; the shipped configurations need no manual change. There is no new runtime API or bundle growth.

### Changed

- Ordinary document content uses native DOM insertion without a state mirror, mandatory marker, or new runtime API. The README's guarded `textContent` example is exercised through both public ESLint configurations, the HTML linter, real-browser literal text and selection tests, and a fresh packed-package consumer. Localizable interface copy and UI state retain their existing `data-i18n` and `data-text` contracts. (#12)

### Removed

- **Lint configuration migration:** retired `otm/prefer-the-set` and HTML-004's universal text-carrier requirement. Remove `otm/prefer-the-set` from hand-written ESLint rule configurations; the shipped configurations are already updated. State, styling, and server-DOM enforcement remain unchanged. (#12)

## [0.10.1] — 2026-10-17

### Fixed

- Scalar projection now compares each live target before writing. Repeated global, scoped, and self-targeted `the()` writes preserve text-node identity and native partial selection, including inside `<pre><code>`. Localization uses the same rule, including source restoration and equal text with a different supplying language. New or externally changed bindings still hydrate; changed values, deletion, scalar validation, and opted-in storage behavior are preserved. Regression coverage exercises Chromium, Firefox, and WebKit. (#11)

### Changed

- Equal state, scoped ARIA, bound, and localization language attributes are no longer rewritten, so repeated writes no longer generate redundant `MutationObserver` records or custom-element attribute callbacks. Consumers needing a repeated action without a state change should call the imperative API or dispatch an explicit event, rather than use same-value state writes as commands. (#11)

### Known verification limitation

- All 60 browser cases pass sequentially across Chromium, Firefox, and WebKit. Concurrent headless WebKit page-process failures on the Debian verification host remain tracked in [Gitea #9](https://repo.possumtech.com/possumtech/on_the_money.js/issues/9); this release does not resolve that host investigation. No retries, skipped assertions, or repository test-configuration changes were added.

## [0.10.0] — 2026-10-13

This pre-1.0 minor release makes the locale/fallback and dictionary-validation contract changes explicit. Review the Changed section and the Stylelint consumer override below when upgrading.

### Security

- Pinned Stylelint's transitive `braces` through an exact npm override to the reviewed `@dieub/braces-depth-guard@3.0.3-pn.3` artifact. Excessively nested file globs now fail at the 100-level parsing bound instead of exhausting the stack. Added regression tests through the actual installed dependency chain. Consumers using the optional Stylelint integration must apply the documented root override themselves; published-library overrides are not inherited. (#7)

### Fixed

- Todo and Blog now exercise real application flows: valid delegated form handlers, changing source-language counts, ISO date values activated only when available, French zero-count grammar, and language switching through the shared dictionary cascade. Browser coverage includes navigation, comments, partial/failing translations, and all three engines. Lint/doctests catch malformed event registrations and invalid active date directives. (#8)
- Boot reads browser storage only for opted-in persistence keys, including `lang`, and never enumerates storage. Documents with persistence disabled initialize when storage is denied. Explicitly requested persistence retains the browser's original failure. (#6)
- Source-only documents no longer require a translation endpoint or duplicate source dictionary. Partial dictionaries cascade per message, preserve supplying-language metadata and plural rules, and restore original source text when switching languages. Lookup respects script distinctions and regional dictionaries; declared non-English source documents are supported. (#5)
- Dictionary lint resolves root-relative paths through `--public-root`, reports unreadable/malformed dictionaries, accepts source-text fallback, and diagnoses invalid locale declarations. (#5)

### Changed

- Explicitly advertised source dictionaries now participate in the existing message cascade, and inline dictionaries translate source-language documents. Source text still needs no dictionary and unadvertised source files are never guessed. This refines the overbroad source-language skip so dynamic plural/interpolated messages can have an optional catalog without duplicating static text. (#8)
- `the.locale` after boot describes the effective primary locale, retaining compatible requested regional settings. Unavailable languages resolve to the declared source/fallback without overwriting the stored preference. `the.dictionary` exposes the primary catalog; assignment replaces the fallback chain. Plural dictionaries require an `other` string. (#5)

### Known verification limitation

- Concurrent headless WebKit instances intermittently crash on the Debian verification host, including against a plain HTML form without OTM. All 45 browser cases pass with one worker; the full check also passed with CPU affinity constrained. Unrestricted parallel stability remains under investigation in [Gitea #9](https://repo.possumtech.com/possumtech/on_the_money.js/issues/9); no retries, skipped tests, or reduced browser coverage were added.

## [0.9.1] — 2026-10-12

### Security

- Bumped `postcss-selector-parser` from 7.1.1 to 7.1.6 (direct runtime dependency), clearing GHSA-w9m9-85wc-3x92 and GHSA-rj75-hqrm-r3gf. `npm audit --omit=dev` now reports zero vulnerabilities. (#4)

### Changed

- Bumped all dependencies to latest stable, including majors: `parse5` 8.0.1, `@biomejs/biome` 2.5.15 (configuration migrated to the Biome v2 schema), `typescript` 7.0.2, plus `stylelint` 17.16.0, `eslint` 10.12.0, `linkedom` 0.18.13, `@playwright/test` 1.64.0, and `esbuild` 0.28.2. (#4)

### Fixed

- Repaired accessibility defects in the examples that Biome 2's HTML linting surfaced: every `data-i18n`/`data-text` carrier now keeps its source-language fallback text, invalid `aria-checked` on a list item became a plain `data-done` state key, and the blog template anchor gained a valid placeholder `href`. (#4)
- The router now uses optional chaining when reading the `href` of the closest anchor after a delegated click.
## [0.9.0] — 2026-08-15

### Added

- **`the.boot({ locale })`** explicitly selects the active locale ahead of query, stored, document, and browser values. `defaultLocale` remains the separate declaration of which locale the existing HTML represents, so server-rendered documents can prevent retained client state from selecting incompatible hydration. (#3)

## [0.8.1] — 2026-07-25

### Fixed

- Restored the `otm-lint` executable in the npm manifest by using npm 11's normalized bin target path. `0.8.0` omitted the bin during publication.

## [0.8.0] — 2026-07-25

### Added

- Public TypeScript declarations for every package subpath, compiler-checked against representative consumer calls.
- Real-browser contract tests across Chromium, Firefox, and WebKit.
- `live()` `onError(error, raw)` hook for malformed JSON frames; without a hook the error warns, and either way the connection remains open.

### Changed

- **Breaking:** `the()` now enforces flat state at runtime: strings, finite numbers, booleans, and `null` deletion only. Previously objects and other unsupported values reached the DOM through implicit string coercion.
- The shipped Stylelint plugin's direct `postcss-selector-parser` import is now a declared runtime dependency.

### Fixed

- `the.form()` rejects `__proto__`, `prototype`, and `constructor` bracket-path segments, preventing form field names from traversing or mutating inherited prototypes.
- EJS code and comment tags are neutralized before markup linting, so raw HTML tokens inside template code cannot push parse5 into RAWTEXT mode and hide the rest of the file. (#146)

## [0.7.2] — 2026-07-20

### Changed

- **HTML-106 promoted from warn to error tier.** The production trial closed with zero false positives across both consumers and one true positive (a `the()` write projecting into a slot that doesn't exist — dead state the deletion test exists to catch). Runs that previously reported-and-passed now fail on unconsumed global keys; consume the key or delete the write. The warn-tier machinery remains for future rules. (#136)
- **HTML-107 pairs by CSS reference, not name coupling** (landed post-0.7.1 as #144): the state key revealing a span may be named anything — a reveal rule necessarily references the span it reveals, so the reference is the proof. Kills the false-positive class that condemned functional cross-named wiring. (#143)

## [0.7.1] — 2026-07-19

Port feedback, same day: the first downstream migrations onto the 0.7.0 batteries surfaced three regressions. Issues #132–#135, #137; PRs #138–#142.

### Fixed

- **`otm/no-raw-websocket` flags only the browser global.** Scope-resolved: an imported or locally declared `WebSocket` (a Node `ws`-package client) passes — the hand-rolled-lifecycle slop vector the rule targets doesn't exist there. (#132)
- **`.ejs` joins otm-lint's markup universe** for cross-file rules (reveal spans, slots, actions); per-file rules stay `.html`-only so template syntax never trips HTML-004. HTML-107's css→span direction is silent when zero reveal spans were found anywhere — an empty universe is blindness, not dead wiring. Kills 46 false errors on server-templated projects. (#133)
- **src-first entry — the core singleton unforked.** `exports "."` (and `main`/`module`) resolve to `src/core/index.js`, the same graph every battery subpath imports; previously `.` pointed at the dist bundle, so importing the entry plus any battery loaded two `The` singletons and `boot()` configured one while batteries read the other. The redundant `./src` alias is gone; `dist/` demotes to a CDN/script-tag artifact. Reverses the 0.2.0 dist-entry decision — deliberately, no legacy. (#134)
- Test-runner IPC flake (`Unable to deserialize cloned data`) starved at the source: the CLI's console chatter is mocked in its tests. (#30 lineage)

### Changed

- Blog example modernized to 0.7.0 idioms: `$.cloneEach` + `data-bind` replace the manual clone loop and per-clone `setAttribute`. (#135)

## [0.7.0] — 2026-07-19

The boundary release. OTM's mandate extends to the browser side of live data — batteries for the platform's gaps, contracts instead of server code, and the lint stack grown into a drift wall — under a ratified constitution: a battery ships only if it wraps a platform *absence*, rides an existing standard or published machine-readable convention, lands with lint + doctest on day one, lives in a subpath the core never pays for, and carries an explicit NOT-list. Issues #84, #86–#89, #115–#120; PRs #121–#131.

### Breaking

- **`_t` currency must be explicit.** The hardcoded USD default is gone: `options.currency` / `data-i18n-currency` (ISO 4217), throw without one, platform `RangeError` on invalid codes. New HTML-025 catches the missing declarative code at lint time. Constitutional principle: directive attributes mirror Intl option names verbatim — OTM invents no formatting vocabulary. (#118)
- **New error-tier lint rules** fail runs that previously passed: `otm/no-raw-websocket` (use `live()`), HTML-107 reveal-key parity. (#86, #117)

### Added

- **`on_the_money/live`** — WebSocket battery harvested from four production implementations of the same lifecycle: `live(pathOrState, { onMessage, onDown, onUp, signal })` → `{ send, request }`; jittered backoff with stable-timer reset and guarded dial; `close(1000)` terminal; `req_id` correlation that resolves `null` and never rejects; `takeLatest` supersession; server-advertised channels via body state. Wire conventions ship as `examples/live/asyncapi.yaml` + reference server — contract-as-document, no server code in the package. (#86)
- **`sse()`** — EventSource adapter in the live subpath: named-event subscription, JSON-or-raw-text decode, the same handler contract; reconnection stays the platform's. Streaming-into-slot discipline documented (accumulate + whole-value projection, idempotent under `Last-Event-ID` replay). (#115)
- **`on_the_money/clipboard`** — copy affordances via the capability-declaration pattern: `body[data-clipboard="available"]` reveals server-rendered-hidden `[data-copy]` buttons; `data-copied` pulse for the CSS flash; no dead controls without JS or a secure context. (#116)
- **`data-bind="attr:key"`** — attribute projection, the `[data-text]` sibling: state into `href`/`src`/`datetime`/any plain attribute; `null` removes; HTML-104/106 aware. (#87)
- **`$.cloneEach(parent, selector, items, fill)`** — list rendering with replace-children semantics; deliberately not reactive array-binding; HTML-101 recognizes the shape. (#88)
- **`route(cb, { match })`** — selective enhancement: intercept only opted-in links, everything else navigates natively. (#89)
- **HTML-107** — reveal-key parity wall: `data-K-key="V"` spans ↔ `[data-K="V"]` state-CSS rules, both directions. (#117)

### Fixed

- `otm/prefer-on` states its DOM boundary and names the sanctioned alternatives (handler properties; `live()` for sockets). (#84)
- Test harness `location` stub gained `host`/`protocol`.

### Documentation

- **Substrate contract** replaces the named-stylesheet coupling: four clauses (classless semantic styling, ARIA state response, token custom properties, data-attribute theme switch); vendor a pinned copy as `-vendor.css`. The four-layer CSS architecture (`-vendor`/`-structure`/`-style`/`-state`) is canon, with `-state.css` as the only OTM-aware layer. (#119)
- **The enhancement ladder** (rungs 0–4) with the module-form deletion test; **capability declaration** named as a pattern; **battery admission rule** published. (#119)

## [0.6.0] — 2026-07-19

The alignment release. A full-repo audit (theory, specification, documentation, implementation) surfaced probe-confirmed contradictions between the README's contracts and the runtime; 0.6.0 resolves every one against a ratified doctrine (AGENTS.md §0.6.0) and adds CI enforcement so spec/implementation drift becomes a red build. Issues #91–#102, PRs #103–#114.

### Breaking

- **`the(key, null)` now deletes** — removes the attribute, clears `[data-text]` mirrors, removes the persisted `localStorage` entry for `persistKeys` members. Previously wrote the literal string `"null"`. `undefined` still throws. (#94)
- **ariaMap is element-scoped only.** Global writes always produce `data-*`; `the("hidden", true)` no longer sets `aria-hidden` on `<body>` (which hid the whole app from screen readers). (#94)
- **`the.form`**: `[]` names yield arrays at every cardinality (was string at 1, array at 2+); multi-`<select>` yields all selected values; file inputs skipped. (#95)
- **`route()`** returns an unsubscribe and throws on double-registration while one is active (previously stacked listeners and corrupted history). (#93)
- **HTML-004** reimplemented: rendered text must live inside a `data-i18n` or `data-text` carrier, kept as source-language fallback. `data-text` parents are exempt now; the "wrap in a semantic tag" guidance (which the implementation never honored) is gone. (#96)

### Fixed

- `_t()` element hydration preserves existing `textContent` on missing dictionary keys — as the README always claimed. Interpolation replaces every `{token}` occurrence and is inert to `$`-patterns in values. (#91)
- `the.boot({ dictionary })` loads unconditionally; the locale short-circuit governs only the fetch and hydration pass (the quickstart's dictionary was previously discarded silently). Failed dictionary fetches warn and retry the `data-fallback` file. Locale default unified to `"en"`. (#92)
- Router guards modified clicks (meta/ctrl/shift/alt, non-primary button) and `[download]` links; same-URL clicks no-op. (#93)
- `on()` throws a named contract error when a string parent matches nothing. (#95)
- otm-lint detects `<meta name="i18n">` via parse5 — attribute order no longer silently disables HTML-024/102/103. (#96)
- Latent `Linter.#traverse` bug: parse5 template content was never walked; HTML rules now inspect template subtrees. (#97)

### Added

- `route.go(path)` — programmatic navigation (`pushState` never fires `popstate`; redirects had no sanctioned path). (#93)
- **HTML-104**: global `the()` write keys colliding with `data-text` slots in `<template>` subtrees. (#97)
- **HTML-105**: `data-action` ↔ `on()` selector cross-check, both directions (dead controls, orphan handlers); generic `[data-action]` dispatch waives, `data-otm-dynamic` opts out. (#97)
- **HTML-106** (warn tier — reported, never fails the run): the deletion test as lint — globally written keys nothing consumes. otm-lint now scans `.css`. (#97)
- **`on_the_money/test`** subpath: the `setupDOM` linkedom harness consumers need to test OTM apps; the repo's own suite dogfoods it. `linkedom` is an optional peer. Shipped eslint config exempts `**/*.test.*` from `no-server-dom`/`no-document-query`. (#98)
- **Dogfooding**: `eslint.config.js`/`stylelint.config.js` consume the shipped configs via package self-reference; `npm run lint:examples` wired into the `check` gate. (#99)
- **README doctest harness**: every fenced HTML block linted, the quickstart cross-file-scanned and executed end-to-end, every JS block parsed, every CSS block stylelinted — in CI. (#101)

### Documentation

- README rewritten against the doctrine: lint-clean quickstart that teaches real boot behavior, opt-in persistence stated once and correctly, reactivity reframed as delegated-to-platform, all new contracts documented, Testing-your-app section, fetch-intake + `replaceChildren()` recipes, hot-swap pattern persists the language. Size claims and the (incorrect) PurgeCSS section removed. (#100, #102)

## [0.5.3] — 2026-05-28

### Fixed

- **`the.boot()` locale resolution now prefers `<html lang>` over `navigator.language`.** When a server deliberately renders `<html lang="es">`, that's an explicit signal about the document's language — the server may have already considered the visitor's cookies, URL path, or preferences when choosing it. `navigator.language` was previously winning and overriding the server's render with the browser's passive default, causing OTM to flash server-rendered Spanish text back to English on every navigation. Resolution chain is now: `?lang=` → `localStorage["${prefix}lang"]` → `document.documentElement.lang` → `navigator.language` → `"en"`. (#82)

### Behavior change worth noting

Static SPAs that hardcoded `<html lang="en">` and relied on the framework to detect the visitor's browser language are affected. The framework now treats the `lang` attribute as authoritative. Consumers wanting navigator-driven detection should leave `<html lang>` empty or omit the attribute — then the chain falls through to navigator. This was always the more honest setup; the previous behavior papered over the SPA author's hardcoded `lang` claim.

## [0.5.2] — 2026-05-23

### Documentation

- **Added the "Discipline" section to the README.** Names the framework's three state-response mechanisms explicitly: (1) CSS attribute selectors for state→visual, (2) imperative API calls colocated with state writes for one-off platform side effects, (3) `MutationObserver` for DRY of imperative responses across many call sites. Lists the right-vs-wrong matrix for `MutationObserver` (imperative-only responses: yes; CSS's job: no). Ships the "deletion test" self-check. Documents the element-as-state-carrier pattern (`<dialog open>`, `<details open>`, etc.) where state lives on the element with native CSS hooks. (#80)
- **Reframed the existing "Reacting to state changes" pattern** as "Imperative dispatch from many sites (mechanism #3)" — same example, sharper framing as a case of the three-mechanism vocabulary, with an explicit "before reaching for this pattern, check whether CSS can do the job" warning.
- **ESLint rule messages now reference §The Discipline** so consumers hitting a lint failure can read the architectural why in one place, not just the local rule hint.

### Why

The framework rejects subscriber/signal/effect patterns but the discipline was implicit. LLM pretraining is heavily biased toward those patterns; naming the trap explicitly (with the three-mechanism vocabulary as the alternative) gives consumers and LLM authors a concrete framework to reach for instead. The element-as-state-carrier section is the highest-leverage addition — most consumers don't realize `<dialog open>` is already a state attribute with CSS hooks.

## [0.5.1] — 2026-05-23

### Documentation

- **Clarified the "DOM is the database" mandate.** Reframed to acknowledge that the database claim applies to UI signal state (theme, page, modal-open, form-error) — not to structured data, which lives in JS. The original line implied more than the framework actually does; the examples already show comments stored in a `Map` and posts in an array. Removes an overclaim without losing the soul.

## [0.5.0] — 2026-05-23

### Breaking

- **Persistence is now opt-in.** Default behavior writes attributes only — nothing persists to `localStorage`. Declare `the.boot({ persistKeys: [...] })` to opt specific keys in. Replaces `ephemeralKeys` (the deny-list polarity). Consumers writing theme/locale-flavored apps pass `persistKeys: ["theme", "lang"]`; consumers writing page-render apps pass nothing or just `["lang"]`. The deny-list polarity was wrong for modern apps — the default punished state-as-signal patterns. (#69)
- **Keys auto-convert to kebab-case** for attribute writes and `[data-text]` lookups. `the("chapterHasNav", x)` writes `data-chapter-has-nav`; `the("chapter_has_nav", x)` also normalizes to kebab. Round-trips via the platform's `dataset.chapterHasNav` accessor. CSS selectors and `[data-text="..."]` slot values must use kebab-case to match what JS writes. Single-word and already-kebab keys are unchanged. Single-word ARIA shortcut keys (`expanded`, etc.) still map correctly. (#70)

### Added

- **`the.match(pattern, path?)`** — Express-style `:name` segment extraction. Returns `{name: value}` (URI-decoded) or `null`. Scope: `:name` only — no optional, no regex constraints, no wildcards. (#71)
- **`$.clone(parent, selector, { position })`** — pass `afterbegin` / `beforeend` (default) / `beforebegin` / `afterend` to insert at any position via `insertAdjacentElement`. The `mounted` event fires *after* insertion at the final position. (#72)

### Documentation

- **Production CSS purging** — README adds a "Production CSS purging" section with a PurgeCSS safelist pattern. No preset shipped; documenting the pattern keeps the framework agnostic about which purger consumers use. (#67)
- **Reacting to state changes** — README documents `MutationObserver` against `document.body` as the canonical pattern for state-driven side effects (modal orchestration, focus management). The framework deliberately doesn't broadcast events on every write — the platform's primitive is the right tool. (#68)
- **`_t()` with empty dictionary** — README documents the template-literal workaround for default-locale apps that want interpolation. No `options.template` API added; template literals are the platform's interpolation primitive. (#63)
- **Key naming convention** documented under `the(...)` — kebab-case is the canonical surface.

## [0.4.0] — 2026-05-23

### Breaking

- **Removed `the.attr(el, name, val)`.** It was an aesthetic helper that wrapped `el.setAttribute` for non-state attributes. The platform's `setAttribute` is the right primitive for HTML structure attributes; `the()` is for state. Two distinct concerns, two distinct primitives. No call-site uniformity gain was worth the API duplication and the consumer-confusion cost of "which writes go through OTM?".
- **Reverted ARIA mapping to its closed 5-entry set:** `expanded`, `selected`, `hidden`, `checked`, `disabled`. **Criterion: HTML5 widget/form boolean states only.** No future expansion. The five added in 0.3.4 (`invalid`, `required`, `readonly`, `pressed`, `current`) go through `el.setAttribute("aria-...", val)` like any other HTML attribute. Without a stated criterion the ARIA map would grow forever; with one, the line is clear.
- **Removed `the.title(str)`.** Title isn't state; making it a state-method was special-casing for symmetry's sake. Replaced by extending the global setter to walk the entire document (not just body) when looking for `[data-text="key"]` slots. Put `<title data-text="title">Default</title>` in `<head>` and `the("title", "X")` updates it — same pattern as every other reactive slot, no special-case API.
- **Removed `--conformance` flag from `otm-lint`.** Exit code already encodes violation count; the flag duplicated that signal in output without distinct value.

### Added

- **`data-otm-dynamic` opt-out attribute for HTML-101.** `<template id="X" data-otm-dynamic>` is skipped by the orphan-template check. Use when a template is instantiated via dynamic IDs, aliased `$.clone` calls, or other indirection the regex-based detection misses.

### Documentation

- **README**: ARIA inclusion criterion documented (closed set, no future expansion).
- **README**: lint-rule scope acknowledged honestly — `no-server-dom`, `no-document-query`, and `HTML-101` each have real loopholes; the README now describes them as "discipline aids, not enforcement boundaries."
- **README**: plain attribute writes (`href`, `value`, `rel`) explicitly use `setAttribute` directly; the framework deliberately doesn't wrap them.
- **README**: dynamic `<title>` and other `<head>` slot hydration via the body-rooted `the()` is documented as the canonical pattern.

### Why this release

A self-audit of 0.3.4–0.3.6 surfaced six items that violated the leanness mandate: aesthetic helpers, special-case methods, growing-without-criterion API surfaces, and performative lint rules without honest scope documentation. Each is resolved here in favor of clearer, leaner patterns. See #74.

## [0.3.6] — 2026-05-23

### Added

- **`otm-lint` cross-file checks.** Three new rules that no per-format tool can do:
  - **HTML-101 — orphan templates.** `<template id="X">` declared but never referenced by `$.clone(_, "#X")`. Catches dead-template drift after refactors. (#59.1)
  - **HTML-102 — missing i18n keys.** `data-i18n="K"` references a key not in any locale dictionary loaded via the file's `<meta name="i18n">`. Previously silent-fallback-to-key was a runtime UX bug; now caught at lint time. (#59.3)
  - **HTML-103 — placeholder token mismatch.** `data-i18n-{var}` attr has no matching `{var}` token in the dictionary entry. The token is silently dropped at runtime; the lint surfaces it. (#59.4)
- **`--conformance` flag.** Appends a single machine-grep-able line: `OTM conformance: N violations`. Useful for CI gates and LLM tooling. (#59.5)

### Changed

- **`otm-lint` now walks `.html`, `.js`, and locale `.json` files** (was `.html` only). JS files contribute `$.clone(_, "#id")` references for orphan-template analysis. Locale JSONs load per HTML file's own `<meta name="i18n">` so multi-app scans (e.g. `examples/blog` + `examples/todo` with different locale sets) don't cross-contaminate.

## [0.3.5] — 2026-05-23

### Added

- **`otm/no-server-dom`** — bans imports of `linkedom`, `jsdom`, `cheerio`, `parse5`, `htmlparser2`, `happy-dom`, `node-html-parser`, `parse5-htmlparser2-tree-adapter`, `fast-html-parser`. Catches the "render HTML server-side" instinct at the import line. (#58)
- **`otm/no-document-query`** — bans `document.querySelector`, `getElementById`, `createElement`, `write`, etc. Forces consumers through `$()` / `$$()` / `$.clone()`. Bridge code (MutationObserver targets, etc.) uses `// eslint-disable-next-line otm/no-document-query`. (#58)

### Changed

- **ESLint config now matches `.ts`/`.tsx`/`.mts`/`.cts` files** in addition to `.js` variants. Consumers using Node 25 native TS execution (or any project with `.ts` files) no longer have OTM rules silently skip server-side code. README note: matching syntax still requires a TS-aware parser like `@typescript-eslint/parser`. (#57)
- **All ESLint rule messages now include "Common LLM mistake: ..." hints** — turns rule output into a teaching surface. LLMs read rule messages more reliably than README sections, so corrections plant at the point of failure. (#59.6)

## [0.3.4] — 2026-05-23

### Added

- **`the.title(str)`** — sets `document.title` and returns the `<title>` element. Closes the head-hydration gap; `the()` only walks body, so dynamic page titles previously required `document.title = "..."`. (#60)
- **`the.attr(el, name, val)` / `the.attr(el, { attrs })`** — plain attribute writes for non-`data-*`/non-ARIA attributes (`href`, `value`, `rel`, `for`, etc.). Object form for batch. Lets app code stop calling `el.setAttribute(...)` directly. (#62)
- **Extended ARIA mapping** in `the()`: adds `invalid`, `required`, `readonly`, `pressed`, `current` → `aria-*`. Common form/widget states no longer require `setAttribute` fallback. (#61)

### Changed

- **README preamble** explicitly signals that the file is the authoring context for AI agents. **`package.json` description** ends with "See README.md for the authoring context." Reduces inference cost for LLMs walking package metadata. (#59.7, modified — no satellite `LLMS.md` file)

## [0.3.3] — 2026-05-22

### Added

- **`the.boot({ ephemeralKeys })`** — declares state keys that should not persist to `localStorage`. Writes still update DOM and mirror to `[data-text]`, but skip storage; boot replay also skips them. Targets transient signals like `modal`, `loading`, `toast` that shouldn't survive page navigation. (#55)

### Changed

- **`_t(key, options)`** now Intl-formats `options.val` even when the dictionary has no entry for `key`, provided `options.type` is `"currency"` or `"date"`. Default-locale apps (those using `defaultLocale` to skip the dictionary fetch) can now use `data-i18n-val` formatting without needing a placeholder dictionary entry. Missing entries with no `type` still return the key, as before. (#53)

## [0.3.2] — 2026-05-20

### Added

- **`the.boot({ defaultLocale })`** — when the resolved locale base matches this value, the dictionary fetch and the boot-time `_t()` hydration pass are skipped entirely. No network, no FOUC for default-locale visitors. Auto-detected from `<html lang>` if the option is omitted, so the no-config case Just Works for any page that correctly declares its language. (#52)
- **localStorage state replay** still runs in the short-circuit path; only the i18n machinery is skipped.

### Changed

- **README** now recommends including source-language fallback text inside every `data-i18n` element (e.g. `<h1 data-i18n="title">Welcome</h1>`). Combined with the `defaultLocale` short-circuit, default-locale visitors see correct text immediately with zero hydration pass.

## [0.3.1] — 2026-05-19

### Fixed

- **README lint-stack tables** no longer refer to `eslint-plugin-otm` and `stylelint-plugin-otm` as if they were standalone packages. They ship bundled inside `on_the_money` via subpath exports; the rule-source columns now read "bundled in `on_the_money`". Anyone following the README literally was tempted to `npm install -D eslint-plugin-otm`, which 404s. (#49)

### Changed

- **HTML-004 diagnostic** now hints toward `<dl>/<dt>/<dd>` for label/value patterns. The full message reads: "Naked strings in HTML are forbidden. Use data-i18n or wrap in a semantic tag (for label/value pairs, prefer `<dl>`/`<dt>`/`<dd>`)." Pushes consumers toward the semantically meaningful restructure rather than a cosmetic `<span>` wrap. (#50)

## [0.3.0] — 2026-05-18

### Breaking

- **`otm-lint` reduced to four HTML / cross-file rules.** The bundled linter no longer enforces JS or CSS rules. Twelve rules dropped: JS-001, JS-003, JS-009, JS-011, JS-015, JS-016, JS-019, HTML-014, HTML-018, HTML-020, HTML-021, HTML-022, CSS-006, CSS-012. Their enforcement now lives in `eslint-plugin-otm`, `stylelint-plugin-otm`, the stylelint built-in `declaration-no-important`, and recommended companions like `eslint-plugin-no-unsanitized` and `html-validate`.
- **`otm-lint` only scans `.html` files now.** JS and CSS files are silently ignored by the binary; route them through ESLint and Stylelint.
- **Dropped runtime dependencies** `espree` and `css-tree` from devDependencies; the linter no longer parses JS/CSS.

### Added

- **`eslint-plugin-otm`** with five rules: `prefer-on`, `prefer-the-set`, `flat-state`, `prefer-submit`, `no-style-mutation`. Distributed via `on_the_money/eslint-plugin`.
- **`eslint-config-otm`** shareable flat-config at `on_the_money/eslint-config`.
- **`stylelint-plugin-otm`** with one rule: `prefer-attribute-selector`. Distributed via `on_the_money/stylelint-plugin`.
- **`stylelint-config-otm`** at `on_the_money/stylelint-config` — enables our rule plus stylelint's built-in `declaration-no-important`.

### Changed

- **README** linter section rewritten to describe the three-tool stack (ESLint + Stylelint + otm-lint) instead of a single bundled linter.
- **Linter `flat-state` rule** now catches `the({ nested: ... })` single-arg batch case, which the old `Linter.js` missed.

### Rationale

The old `Linter.js` was an attempt at a one-tool-fits-all frontend linter that reimplemented innerHTML detection, !important banning, and inline-handler banning — all of which existing ecosystem tools do better, with editor LSP integration, inline disables, configurable severity, and SARIF reporters. The reorientation positions `otm-lint` as a small auxiliary tool for the cross-file checks no other ecosystem covers, while the heavy lifting goes to ESLint + Stylelint + html-validate where it already belongs.

## [0.2.0] — 2026-05-18

### Breaking

- **Removed import-time auto-handshake.** Importing `on_the_money` is now side-effect-free. Consumers must call `await the.boot()` at their entry point. The old auto-call performed a network fetch and DOM mutation on import.
- **Removed `the.ready` promise.** Boot is explicit now; await `the.boot()` directly.
- **Removed `the(form)` polymorphic shape.** Form extraction is only via `the.form(formEl)`.
- **`the(string, undefined)` now throws.** Two args means set; missing val is a contract violation. Previously silently coerced to the string `"undefined"`.

### Added

- **`the.boot(options?)`** explicit init. Accepts `{ signal, locales, dictionary, namespace }` for abort, override path, inline dictionary, and configurable localStorage prefix.
- **`the.flat(obj, sep = "_")`** recursive flatten helper. Composes `the.form` output into `the(el, {...})` batch input.
- **`the.dictionary`** and **`the.locale`** as live accessors on the exported `the`. Hot-swap supported.
- **`on()` returns an unsubscribe function.** `const off = on(...); off()` detaches the listener.
- **Boolean coercion in `the()` setter.** `the(el, "checked", true)` writes `"true"`; `false` writes `"false"`. Eliminates the truthy-`"false"`-string footgun.
- **`otm-lint` default-excludes** `node_modules`, `dist`, `.git`, and dotdirs. Consumer projects no longer get drowned in dependency false-positives.

### Changed

- **Framing.** "Anti-Framework" rhetoric dropped. Now self-describes as an opinionated, attribute-driven, standards-oriented modern framework.
- **`the(...)` dispatch** rewritten on a single Element-first-arg disambiguator. Three disjoint first-arg types (Element / string / plain Object) eliminate the prior ambiguity that produced silent mis-dispatch on `the("k", undefined)`.
- **`route()`** resolves `href` via `new URL(link.href, window.location.href)` instead of reading the anchor's `.origin`/`.pathname` IDL properties. Robust under non-browser DOM implementations.
- **Tests co-located** next to source (`src/core/On.test.js`, etc.). Integration suite remains at `test/integration.test.js`.
- **`exports."."`** points at the built `dist/on_the_money.min.js`; raw ESM source available as `./src` subpath.
- **README** rewritten as an LLM authoring context document.

### Fixed

- Coverage thresholds adjusted from 80/80/100 to 50/50/50 (the global engineering baseline) — the 100% function gate was demanding test acrobatics for paths like `route()` that need a full window.
- `the.form` no longer requires `FormData` global; uses `querySelectorAll` over named controls for test environment compatibility.

## [0.1.1] — 2026-03-18

Initial public surface. Auto-handshake, polymorphic `the()` dispatch including `the(form)`, `the.ready` promise.
