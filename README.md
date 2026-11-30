<div align="center">

<img src="assets/logo.svg" width="72" alt="" />

# verbatim-compact

**Verbatim compaction for Claude Code sessions.**<br/>
Old turns are folded into an index and saved to disk, so the agent keeps the real history instead of a summary of it.

[![CI](https://github.com/PetukhovArt/verbatim-compact/actions/workflows/ci.yml/badge.svg)](https://github.com/PetukhovArt/verbatim-compact/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/PetukhovArt/verbatim-compact?color=7aa2e0)](https://github.com/PetukhovArt/verbatim-compact/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-66c29a)](LICENSE)

<sub>Needs Claude Code <b>2.1.287 or later</b>: the plugin is a <a href="https://code.claude.com/docs/en/plugins/mods/overview">mod</a>, which is on by default from that version. Older versions need <code>CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1</code>, the early-access switch for mods.</sub>

</div>

## Why verbatim-compact

- **No retold history.** The built-in `/compact` replaces the conversation with a model's summary. verbatim-compact keeps the newest calls as they are and folds each older turn into an index entry: your words, changed files, commands, decisions and hand-backs.
- **Nothing is lost.** The full text of every folded turn is saved in the session folder, and the index entry points at its lines, so the agent reads back only the part it needs.
- **No summary model by default.** Folding runs on rules; a small model only picks which narration sentences stay.

## Results

One compaction of a real session window (8 sessions, 3 runs per variant). A model writes questions about the cut part of the window (decisions, work state, ids, user instructions, file locations, subagent results), another model answers them from the compacted history, and a third grades the answers.

| | No compaction | Built-in `/compact` | verbatim-compact |
|---|---|---|---|
| Score, answers may Read and Grep the saved copies | 0.93 | 0.62 (0.51–0.68) | **0.90** (0.90–0.91) |
| Score, no tools | 0.91 | 0.30 | **0.74** |
| Context after compaction | 128k tokens | 5k (−96%) | 43k (−66%) |
| Time and cost of one compaction | — | 50 s, $0.31 | 8 s, $0.0007 |

verbatim-compact wins in 7 sessions and ties in 1 (where the built-in summary loses almost nothing). It is strongest on decisions (0.98 vs 0.58) and work state (0.98 vs 0.56), and weaker than the built-in summary on subagent results (0.36 vs 0.49).

Three compactions in a row, as auto-compaction does in a long session (3 sessions; 3 runs for the plugin, 1 for the built-in summary; questions mostly about the first window): 0.75 vs 0.57 with tools, 0.45 vs 0.17 without.

**Known limit.** The plugin keeps more, so its context grows with every compaction: about 8k tokens each, 63–78k after five. Shortening old index entries stopped the growth but lowered the scores, so it is not in the plugin. In a session with ten or more compactions, start a new session or run `/compact native` once.

The bench is in [`dev/evals/bench`](dev/evals/bench): `run.mjs` for one compaction, `chain.mjs` for a chain.

## How it works

```mermaid
flowchart TD
    T["/compact or auto-compaction"] --> N{"/compact native?"}
    N -- yes --> B["Built-in summary"]
    N -- no --> S["Split the history"]
    S --> R["Newest messages and calls<br/>kept as they are"]
    S --> O["Older turns"]
    O --> C["Shorten old tool calls by rules<br/>(a head and a marker); drop calls<br/>a later read or edit replaced"]
    C --> D["Save every cut call and every<br/>folded turn in full<br/>~/.claude/compact-offload/&lt;session&gt;/"]
    D --> F["Fold each turn into an index entry:<br/>user's words, changed files, commands,<br/>hand-backs, decisions, @L line pointers"]
    F --> P["A small model picks the narration<br/>sentences that stay (rules if it fails)"]
    R --> H["New history:<br/>index entries + a note on where the saved copies are<br/>+ recent messages"]
    P --> H
    H --> M{"Reduction below the minimum<br/>on a manual /compact?"}
    M -- yes --> B
    M -- no --> A["Session goes on with the new history.<br/>The agent Greps and Reads the saved copies<br/>when it needs an old detail."]
```

## Quick start

    /plugin marketplace add PetukhovArt/verbatim-compact
    /plugin install verbatim-compact@verbatim-compact

Nothing else to set: `/compact` and auto-compaction now go through the plugin, and `/compact native` still gives the built-in summary. `/plugin` shows "1 mod active" when it is loaded.

Works in the CLI, the JetBrains plugin, the Desktop Code tab (not in WSL or SSH sessions) and the VS Code extension. Like every mod, it runs inside Claude Code with your permissions: read [`plugin/hooks/verbatim-compact.ts`](plugin/hooks/verbatim-compact.ts) before you install it. `disableAllHooks` or the managed setting `allowManagedModsOnly` turn it off.

<details><summary><b>Options</b></summary>

Set them in `/plugin` → verbatim-compact → configure.

| Option | Default | What it does |
|---|---|---|
| `preserveRecentMessages` | 6 | Newest messages that are never compacted |
| `keepImages` | 3 | Newest image results that stay; older ones become a one-line marker. -1 keeps all |
| `minReductionRatio` | 0.25 | Below this reduction a manual `/compact` falls back to the built-in summary |
| `strategy` | `tiers` | `tiers` cuts calls by age; `source` cuts only calls whose content can be read or rerun again |
| `scoring` | `none` | `blind` or `content`: a model also scores which calls to keep, at the cost of requests on every compaction |

</details>

<details><summary><b>Release</b></summary>

    node scripts/release.mjs patch|minor|major
    git push origin main

The script moves `## Unreleased` in `CHANGELOG.md` to the new version and bumps `plugin/.claude-plugin/plugin.json`. On push, the Release workflow runs the tests, tags `vX.Y.Z`, writes the GitHub release from the changelog and moves the `live` branch to the release.

</details>

## Docs

[Changelog](CHANGELOG.md)

MIT © Artem Petukhov
