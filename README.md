
# afford-claude-fable

![A fox conductor directing an orchestra of origami cranes and songbirds, each sending a thin thread of light back to the podium](assets/fable-image.png)

<!-- When the article is published, restore the companion line here:
Companion repo for the article **[How to afford Fable 5: orchestration with Haiku and Sonnet](URL)**. -->

Claude Fable 5 is the strongest model available, and also the fastest way to burn through a Claude subscription. This repo shows the setup I use to make it last. Fable runs as the root agent and does only the work that actually needs Fable: framing the problem, routing, judging results. Search, code exploration, and bounded implementation go to Haiku and Sonnet subagents, each working in its own throwaway context.

This isn't a framework you can install — just the pieces from my setup that are worth copying: the subagent definitions, the orchestrator prompt, a hook for passing results between agents by file reference, and a search-routing snippet. Take what's useful and adapt it. A longer write-up of the reasoning behind each piece is in the works; I'll link it here once it's published.

## The idea in one table

Every token the root agent reads costs Fable prices, and it takes up room the agent could spend reasoning. So I reserve the root window for orchestration and push anything bounded — a search, a question about how some code works, an implementation with a clear spec — into a cheaper subagent. The subagent does the messy work in its own context and returns a short result.

| Model | Price (in/out per MTok) | Role here |
|---|---|---|
| Fable 5 | $10 / $50 | Root orchestrator; `worker-deep`; verifier escalation |
| Sonnet 4.6 | $3 / $15 | `explorer`, `worker-light`, `verifier` default |
| Haiku 4.5 | $1 / $5 | `finder` |

Two things make this cheaper than the sticker prices suggest. Sonnet and Haiku still run on the pre-4.7 tokenizer, so the same text costs about 30% fewer tokens than it does on Fable. And on the subscription, Sonnet usage appears to draw from a separate quota, which stretches the Fable allowance further.

## What's here

```
agents/    five subagent definitions (markdown + YAML frontmatter)
prompts/   the orchestrator system prompt (routing rules)
hooks/     PostToolUse hook: subagent results handed off by file reference
snippets/  CLAUDE.md snippet: fff vs ripgrep search routing
```

### The agents

- **`finder`** (Haiku) — fast parallel search. It locates code by behavior or concept, correlates patterns across files, and returns `path:line` references plus a line about what it covered. No analysis, no judgment; that's the point of putting it on the cheapest tier.
- **`explorer`** (Sonnet) — codebase understanding: "how does X work", subsystem maps, flows that cross modules, studying locally cloned reference repos. It reads whatever it needs to and returns a compact synthesis tied to `file:line` evidence. The heaviest run I've measured spent 79k tokens in its own context and returned about a page to the parent.
- **`worker-light`** (Sonnet) — implementation against a closed spec: target files, an approach or pattern to follow, and a checkable done condition. It executes exactly what the spec says and stops when something is ambiguous, instead of deciding on its own. In my calibration runs it produced byte-for-byte the same diffs as `worker-deep` on tasks where the approach was already decided, at roughly 70–76% of the tokens.
- **`worker-deep`** (Fable, `effort: high`) — implementation from an outcome brief: the goal, the constraints, what done looks like. It decides how. This is where Fable earns its price — on tasks where the hard part is something tests can't check.
- **`verifier`** (Sonnet by default, Fable for subtle correctness) — checks completed work in a fresh context, against criteria written before the work was done. It returns a verdict per criterion with evidence, has to say what it didn't check, and never fixes anything. It exists because the context that produced an artifact makes a poor judge of it.

### The routing rules

The orchestrator prompt (`prompts/fable-orchestrator.md`) holds the dispatch logic. The short version:

- Search yourself when you need a handful of targeted lookups. Use **finder** when raw matches would flood your context, and **explorer** when what you actually need is understanding, not locations.
- Implementation routes on one question: can the deliverable be fully pinned down by checkable criteria? If yes, `worker-light`. If any part of it can't be — an investigation, an open design choice, generality the tests won't catch — `worker-deep`.
- Send the **verifier** when a result has to hold up beyond what a quick read can confirm. Write the criteria at the moment you dispatch the work, never after seeing the finished artifact.

### The hook (optional)

`hooks/post-agent-result-ref.js` saves each foreground subagent's final message to a short path under `/tmp/claude-results/` and injects that path into the orchestrator's context. When one subagent's result feeds another, the orchestrator forwards the path instead of restating the content. The receiver reads the file in its own cheap context, and the expensive root window never has to carry it.

### The search snippet (optional)

`snippets/claude-md-search-routing.md` routes between [fff](https://github.com/dmtrKovalenko/fff) and `rg`. fff is an MCP file-search server, fast and (more importantly) token-efficient: results come back ranked, grouped, and trimmed. The snippet covers when to fall back to `rg` for the cases fff can't handle. It's the only MCP server in my setup; if you don't use fff, skip this file — everything else works without it.

## Setup

Subagent definitions go in `~/.claude/agents/` (all projects) or `.claude/agents/` (per project). They're loaded at session start, so restart your session after copying them.

```bash
git clone https://github.com/viktortnk/afford-claude-fable
cd afford-claude-fable
mkdir -p ~/.claude/agents ~/.claude/prompts ~/.claude/hooks
cp agents/*.md ~/.claude/agents/
cp prompts/fable-orchestrator.md ~/.claude/prompts/
cp hooks/post-agent-result-ref.js ~/.claude/hooks/
```

Two aliases for your shell rc: `fable` for a plain session, `fable-orchestrator` for the orchestrated one. The prompt is `cat`-ed at invocation, so editing it doesn't require reloading your shell.

```bash
alias fable='claude --model claude-fable-5 --effort high'
alias fable-orchestrator='claude --dangerously-skip-permissions --model claude-fable-5 --effort high \
  --append-system-prompt "$(cat ~/.claude/prompts/fable-orchestrator.md)"'
```

`--dangerously-skip-permissions` is my choice for my own machine; drop it if you want permission prompts.

The hook is registered in `~/.claude/settings.json`:

```json
"hooks": {
  "PostToolUse": [
    {
      "matcher": "Agent",
      "hooks": [
        {
          "type": "command",
          "command": "node \"${CLAUDE_CONFIG_DIR:-$HOME/.claude}/hooks/post-agent-result-ref.js\""
        }
      ]
    }
  ]
}
```

If you use fff, append the search snippet to `~/.claude/CLAUDE.md` so it reaches both the root agent and every subagent.

## Caveats

- Written for and verified on Claude Code v2.1.170 (June 2026). A few platform details shaped the design: subagents can't spawn other subagents, `effort` can only be set in a definition file's frontmatter (not per `Agent` call), and definitions load at session start.
- The definitions were tuned with Fable as the root model, and they follow one writing rule I'd suggest stealing even if you copy nothing else: an instruction should only be there if it changes behavior the model wouldn't produce by default. Fable follows instructions well enough that more prompt is often worse prompt.
- The numbers in this README come from my own calibration runs on a small benchmark. Treat them as directional, not as guarantees.

## License

MIT
