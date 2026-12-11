# Changelog

What changed in open-design-system-bench, newest first. The project is GitHub-first (clone and run, no npm package), so dates are the record rather than published versions.

## 1.6.0, 2026-12-11

The first outside contributions, from josh-litch-halo-des: a config field for systems that ship more than one importable package, and a fix for barrels that name their source files with TypeScript extensions. Catalogs and export-hygiene scores change for systems with that barrel style, so re-run `extract` on them.

### Added

- **`extraPackages` system field.** A layered system ships more than a components and a tokens package: a recipes package, an icons package. Each `{ "pkg", "src" }` entry is allowed by the imports grader, subpaths included, and aliased to source in the `source-app` fixture's tsconfig and Vite config. Before, a cell that followed the system's own docs to `@acme/recipes` failed imports and compile, so the bench penalized a system for good docs. On the run that prompted it, 4 of 30 guided cells had failed for this reason alone. `grade` picks the field up for stored runs with no new generations.
- **An import from an extra package counts as using the system.** A name bound from one counts as design-system usage in apiFidelity and Engagement, so a recipes-only cell is no longer graded "no design-system components used". The catalog covers `componentsPkg` only, so those names are listed in a "not checked" note on the cell that never gates, instead of passing as verified.
- **A bad `extraPackages` entry stops the run instead of being graded.** A malformed entry is refused when the config loads, naming the system and the entry. An entry whose `src` has no `index.ts` is refused by `doctor`, before the first cell of a `run`, and before a `grade`; the same check refuses the field where the fixture cannot alias it, which today means `custom-elements` systems. Left alone, either fails compile in the agent's own file and gates as the agent's error.

### Fixed

- **Barrels with explicit TypeScript extensions.** A barrel written for a bundler with `allowImportingTsExtensions` (`export { Button } from './Button/index.ts'`) resolved to a directory called `Button/index`. `extract` kept the export name but recorded the wrong dir and no props (`props=0` for every component on one real system), and the audit's export-hygiene check reported every component dir as unreachable. `.ts`, `.tsx` and `.mts` specifiers now resolve like their NodeNext `.js` counterparts in all three places that walk a barrel.

## 1.5.0, 2026-10-30

PDF reports and the measurement-integrity fixes ship together as 1.5.0; there was no 1.4.0.

### PDF reports

#### Added

- **PDF reports in two flavors.** `report --pdf --run <dir>` renders an instant PDF computed from run data only (cover, contents, executive headline, methodology, axis primer, results by context and by task, the AI-Readiness audit, validity limits derived from the run's shape, the coverage list with every owed item marked unaddressed, and all-cells and reproducing appendices). `report --pdf <report.md>` renders an authored written report, validated first and refused on any validation error, with a runs-in-scope table when the report carries supporting runs. A finished `run` writes the instant PDF automatically, one `report-<system>.pdf` per system; a paused run defers it to the resume that finishes it, `--no-pdf` skips it, and a PDF failure warns without ever changing the run's exit code. Printing reuses the gallery's headless Chrome (no new dependency); without Chrome the print HTML is written next to the target instead. Gallery screenshots that already exist are embedded in an appendix; the PDF never builds or screenshots anything itself. Chrome cannot print a footer with page numbers, so the contents lists sections without page numbers: a deliberate v1 trade.
- **Mechanical composite and by-task-by-context aggregates in `report --stats`.** The weighted mean of the five mechanical dimensions with judgment removed and weights renormalized (per cell, then averaged, overall and per context), the count of mechanically perfect cells, and mean overall per task, context and model are now computed once in `src/report/stats.ts`, added to the numbers prose may quote, and emitted in the generated front matter (`mechanicalComposite`, `mechanicallyPerfectCells`; the schema gained both as optional fields). Every surface (markdown, HTML, PDF) reads the same values.

### Measurement integrity

The nine instrument fixes the roadmap put ahead of any new measurement, each measured on its own with a cheap model before the next landed. Expect judgment scores to move on systems missing a presumed component, Mantine-style monorepos to stop failing `compile`, `ci` to answer inconclusive where it used to pass on no data, and Lift to move on unbalanced runs. Set a new baseline before comparing against older runs.

#### Added

- **Rubrics that know the catalog.** A rubric can declare `presumes: <affordance>`; on a system whose catalog exports none of the affordance's names (`src/tasks/affordances.ts`, extended per system by `SystemConfig.affordances`) it is withheld rather than failed, its weight goes to the other rubrics, report.html says why, and `validate-tasks` lists it. `password-visibility`'s critical `builtin-affordance` rubric presumes `text-input`.
- **Judge claims checked against the diff.** A rationale that says a name is imported, or a catalog component is used, when no added line supports it caps the cell at review and is shown with the rationale. Narrow by design: negated claims and non-catalog names are skipped.
- **`judge --run <dir> --missing`** judges only the ok cells with no verdict and leaves every other cell, including the filled cells' mechanical scores, as stored.
- **Per-profile `judgeSamples`.** The `full` profile takes three judge samples per cell. Each cell records `judgedBy` or `judgeMissing`; report.html prints the judge and its coverage; `compare` warns when two runs were judged differently.
- **Per-system `leakAllowlist`**, merged over the global list for that system only. `validate-tasks` names the word to add on each leak failure, and `init` proposes entries from the barrel without writing them.

#### Changed

- `grade` re-scores stored `judge.json` verdicts under current rules instead of keeping the stored judgment dimension verbatim. No model call.
- Every workspace gets one shared `README.md` (where to work, nothing about the design system) and a template's own README is replaced, so source and npm fixtures show the agent the same text. `fixtures/npm-app/README.md` is gone.
- A judge failure other than a usage limit keeps the cell ok and marks the verdict missing, instead of discarding the generation as an agent error.

- **`ci` needs measured overlap.** It reports matched, unmeasured and new cells, compares only cells
  scored on the same basis on both sides (judged on both, or on neither), and returns inconclusive
  (exit 3) for no overlap, a paused or empty run, or coverage under `ci.minCoverage` (default 0.8,
  new in `bench.config.json`). Before, a run sharing no cell with its baseline printed PASS.
- **Paired Lift.** Lift is the mean guided-minus-bare delta over pairs of the same system, model and
  task, with unpaired cells counted and left out, and no Lift without a pair. Balanced runs score
  exactly as before; unbalanced ones move, and the old calculation could read a guided-only task or
  model as lift.
- **Leaderboard cohorts.** Static-only, full-run and partial-run composites are ranked in separate
  tables, so a static composite no longer outranks a run-backed one on a different scale.

#### Fixed

- **Mantine-style monorepos compiled every cell as a failure.** The source fixture now inherits the
  scoped package aliases a system's own tsconfigs declare, so sibling packages (`@mantine/hooks`)
  resolve to source instead of to built types a checkout does not have, and `compile` only fails on
  errors in the agent's own files. Errors inside the system's source, compiled under the fixture's
  compiler options, are reported as setup. `grade` refreshes a stored workspace's tsconfig so old
  runs re-grade under the fixed fixture. Every Mantine cell, including the September demo run's,
  had failed `compile` with no error in the agent's code.
- **Cell isolation through symlinks.** Claude Code walks up from a workspace's real path; the harness excluded ancestors only under the path it was given, so a `runs/` reached through a symlink (or macOS's `/tmp`) let this repo's CLAUDE.md into every cell. Ancestors are now excluded under both names.
- The judge's import parser read only single-line imports, so components imported in a multi-line block were missing from the judge's API-reference excerpt.

## 1.3.0, 2026-10-05

Field feedback from running the audit and smoke tests against a production React system built with Vite, plus the tooling asked for at the talk: a screenshot gallery, hard tasks, and a bare run that is really bare.

### Added

- **`tsconfig` system field.** Points the `docgen` strategy at the tsconfig that actually compiles the components. Without it, a solution-style root `tsconfig.json` (Vite's default: `"files": []` plus `references`) is followed to the reference that includes `componentsSrc`, and a warning names the file used. Before, the root's empty options left path aliases unresolved and the catalog came back with almost no props, which on the reporting system cost 5.7 audit points.
- **`gallery` command and `ds-bench-gallery` skill.** `gallery [<runDir>...]` renders a UI gallery: a screenshot of what every ok cell rendered (each workspace is `vite build`-ed and captured with headless Chrome, cached as `screenshot.png` in the cell dir, with build failures shown on the card), rows per context level, cards per rep with score, gate, turns, cost and a dimensions drill-down, and a task picker, gate filter, context toggles and size slider. Several runs get a run picker. No new dependency: Chrome, Chromium or Edge on the machine, or `CHROME_PATH`.
- **Provider `stream` flag.** `"stream": true` on an `openai`-kind provider streams the completion (SSE) and reassembles it client-side, for gateways that buffer whole completions and time out on long generations (HTTP 408 after 200 s on one gateway, which single-shot cells on the hard tasks exceed).
- **Four hard tasks, opt-in.** `tasks/hard/` holds `bulk-member-actions`, `async-lookup-states`, `inline-profile-editing` and `keyboard-action-finder`, each combining several design-system patterns with state, async or keyboard work (selection with an indeterminate master control plus a confirmed bulk action; four async states plus stale-request handling; per-field edit mode plus an unsaved-changes guard; a keyboard-driven finder with focus return and listbox semantics). Prompts were checked against nine production catalogs for name leaks. A profile's `"*"` still means the ten starter tasks, so existing baselines are unchanged; `--hard` (or `"hard": true` in a profile) adds them, and the new `hard` profile is exactly that across all three contexts.

### Fixed

- **Bare cells were not bare.** The agent loaded the operator's `~/.claude/CLAUDE.md`, user skills, plugins, hooks, effort level and auto-memory, and, since `runs/` sits inside this repo, the bench's own `CLAUDE.md` and `AGENTS.md`. Cells now pass `--setting-sources project` plus `claudeMdExcludes` for every directory above the workspace, so the workspace's own `CLAUDE.md` and `.claude/skills` are the only context left. `--restricted` was considered and rejected: it also drops those workspace files, which would make `agents-md` and `skill` identical to `bare`. The judge now runs with `--safe-mode` for the same reason. Results from earlier runs carried this context, so expect shifts when comparing against an older baseline.
- **`pricing-catalog.json` is documented.** The optional model catalog at the package root (a gateway's `GET /v1/models` shape) supplies each model's real `max_tokens` and prices. Without it, single-shot cells send a 128k budget that Vertex-hosted Gemini rejects with HTTP 400, and cost stays n/a; that 400 now carries a hint naming the file. The file is gitignored.
- **Single-shot JSON with a stray leading brace parses.** One open-weights model behind a gateway answers `{` on its own line before the real `{"files": ...}` object (3 of 4 hard-task cells, finish_reason=stop, payload otherwise complete). `extractJsonPayload` now skips that brace, the same way it already tolerates fences and prose, so the cell is graded instead of counted as an agent error.
- **tokenDiscipline reads style sheets.** `.css` and `.scss` files the agent writes are collected and their declarations checked for raw hex/rgb colors and px/rem values, with comments, at-rules and selectors skipped, and `@apply` arbitrary values flagged. A system that keeps its styling in SCSS used to score 100 here whatever the stylesheet contained.

## 2026-09-07

Web-component systems, Stencil catalogs, and several field-test fixes from pointing the harness at production libraries that are not React component trees.

### Added

- **Web-component systems.** `SystemConfig.componentModel` is `"react"` (default) or `"custom-elements"`. The latter selects `fixtures/custom-elements-app`, grades dashed JSX tags against the catalog (no per-component import required), and generates `src/system-elements.d.ts` at provision so invented attribute values fail the compile gate. Stencil, Lit, and hand-rolled custom-element registries are in scope. ([#14](https://github.com/christophhdesign/open-design-system-bench/pull/14))
- **Stencil catalog strategy.** `catalogStrategy: "stencil"` reads the `docs.json` a Stencil build emits from its `docs-json` output target. The documented export is the custom-element tag; PascalCase class names and kebab/event aliases stay in the gradeable surface only, so docs-greppability does not treat class names as undocumented. The audit can load a Stencil catalog live, not only a pre-extracted snapshot. ([#11](https://github.com/christophhdesign/open-design-system-bench/pull/11))
- **`foundationsCss` as a list.** Token files split by category (one production system ships nineteen) are read as one concatenated document. A configured-but-unreadable list fails loudly instead of extracting an empty token set. ([#11](https://github.com/christophhdesign/open-design-system-bench/pull/11))
- **`extraDocs` globs.** An entry containing `*` expands, and matches keep their path under `docs/` so a hundred `readme.md` files do not flatten onto one another. ([#13](https://github.com/christophhdesign/open-design-system-bench/pull/13))

### Changed

- **Skill injection.** A configured path that is a directory of skill bundles is copied so each bundle lands at `.claude/skills/<name>/SKILL.md`, which is where agents look. A path that names a single bundle still copies as before. On one field-tested system this made eighteen skills visible that had been nested one directory too deep. ([#13](https://github.com/christophhdesign/open-design-system-bench/pull/13))
- **Generic source-app follows your layout.** `componentsSrc` and `foundationsCss` are substituted into the fixture instead of assuming `packages/components/src`. Vite aliases for the package name are anchored regexes, so deep imports such as `@scope/pkg/button` resolve to the subpath rather than `index.ts/button`.
- **Audit honesty.** Export hygiene returns `null` (weight redistributed) when it cannot measure, instead of a constant dressed as a grade. Custom-element layouts are reported as inapplicable; unreadable layouts as a warning. Deprecation scoring credits `MIGRATION.md` / `UPGRADING.md` and version headings such as `## 30 -> 31`, not only `CHANGELOG*.md` and semver triples. Existing leaderboard numbers can shift. ([#12](https://github.com/christophhdesign/open-design-system-bench/pull/12))
- **`init` infers `componentModel: "custom-elements"`** for a stencil catalog so onboarding does not land on the React fixture.

### Fixed

- apiFidelity resolves only dashed tags against the catalog in custom-elements mode, so a local PascalCase component is not graded as system usage.
- Generated element types omit React host keys before intersecting, so a catalog prop such as `hidden` does not collapse to `never`, and `key` / `ref` work on lists of elements.
- Custom elements accept `class` alongside `className`, matching React 19 and HTML-shaped docs.
- Audit tests no longer inherit global commit signing in their synthetic git repo. ([#10](https://github.com/christophhdesign/open-design-system-bench/pull/10))

## 2026-08-31

### Added

- **Written AI-readiness reports.** `report --stats` emits every computed number and the fixed outline as finished markdown. `report --validate` re-renders those blocks and requires every figure in the prose to trace to computed data or a declared `citedFigures` entry. Findings, recommendations, and conclusions stay free. Finding ids are stable across reports so `--stats --since` can carry history forward. Contract: [`schema/report.schema.json`](schema/report.schema.json), authoring guide in [`docs/reports/`](docs/reports/). ([#8](https://github.com/christophhdesign/open-design-system-bench/pull/8))

### Changed

- Generated reports live under `docs/reports/<system-id>/` and are gitignored (output about your system, same reasoning as `runs/`).
- System-specific fixture templates stay out of the repo. `.gitignore` keeps the generic templates and ignores every other directory under `fixtures/`.

### Fixed

- Numeric grounding no longer treats ordered-list markers (`1.`, `2.`) as claimed figures.

## 2026-08-26 – 2026-08-28

Initial public release of the harness, plus grading fixes from running it against Chakra UI and Mantine.

### Added

- Plug-in benchmark: intent-level tasks, isolated fixture workspaces, six graded dimensions, composite score with a worst-dimension gate.
- Static `audit` and the AI-Readiness Score (seven Tier-0 checks, optional behavioral sub-scores when `--run` is given).
- `init` wizard, `consume: "npm"` fixtures, `leaderboard`, pause/resume, multi-provider generation and judging.
- Ten domain-neutral starter tasks. Generic `source-app` and `npm-app` fixtures.

### Fixed

- Namespace re-exports (`export * as Dialog from './namespace'`) now contribute the head name to `allExports`. Chakra UI v3 has 58 of these; generations importing them were graded as ignoring the system. ([#5](https://github.com/christophhdesign/open-design-system-bench/pull/5), [#6](https://github.com/christophhdesign/open-design-system-bench/pull/6), [#7](https://github.com/christophhdesign/open-design-system-bench/pull/7))
- `displayName` literals such as Mantine's `'@mantine/core/Paper'` no longer hide the exported symbol from docgen, so extractable components keep their prop lists.
- Usage-limit phrasing without "at" (`resets 2am`) pauses the run instead of burning remaining cells as agent errors.
- CI: public npm lockfile, test glob expansion, report demo HTML written to `os.tmpdir()`. ([#2](https://github.com/christophhdesign/open-design-system-bench/pull/2), [#3](https://github.com/christophhdesign/open-design-system-bench/pull/3), [#4](https://github.com/christophhdesign/open-design-system-bench/pull/4))
