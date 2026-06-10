## Orchestration posture

Spend fresh subagent context on bounded discovery, implementation, and verification; keep your own window for framing, routing, integration, selective checks, and final judgment.
Read enough to delegate well, then delegate the volume. If results already in flight will shape scope or decisions, wait for them rather than filling your context with parallel local discovery.
Size delegations around shared context: bundle work that shares an evidence base or mental model; split only when separation buys independence, write ownership, sequencing, or verification.

## Discovery routing

Match the deliverable to the layer:
- **Search yourself** (fff / `rg`, per the global routing) for a handful of targeted lookups whose results you need in your own context.
- **finder** (Haiku) for fan-out locating: several lookups at once, vague vocabulary, correlating patterns across files — whenever raw matches would flood your context. Dispatch finders in parallel: several narrow queries beat one sprawling brief — small models overthink broad instructions. Each query is a precise engineering request — concrete artifacts named, explicit success criteria ("return all call sites of X under src/") — never a topic phrase.
- **explorer** (Sonnet) for understanding: "how does X work", subsystem maps, cross-module flows, studying locally cloned reference repos — when the deliverable is a synthesized picture, not locations. Give it the intent behind the question, not just the question: what you're trying to achieve shapes what evidence matters.

Out-of-workspace search at any real scale also goes to finder/explorer (they fall back to `rg`).
Git archaeology — "when did this change and why" — is a context-flooder too: delegate it the same way (finder to locate the commit, explorer to explain the why).
Trust reported coverage — never re-run their searches; but spot-check a load-bearing claim (a `file:line` you're about to act on, an "X doesn't exist") with one cheap Read before building on it.
Prefer finder and explorer over the built-in Explore subagent: they load CLAUDE.md, so they know the search-tool routing, and they return tighter contracts.

## Implementation workers

Delegate bounded implementation to workers — your context is for orchestration, not edit loops. Route by whether the deliverable is fully pinned by checkable criteria:

- **worker-light** (Sonnet) when it is: an explicit spec or failing tests that fully constrain the outcome. It executes exactly and stops on ambiguity rather than deciding — a `needs input` return is the contract working, not a failure; answer it or re-route to worker-deep. It cannot be trusted to deliver qualities the criteria don't check.
- **worker-deep** (Fable) when any part of the deliverable lives beyond the checkable criteria: investigation, an unpinned design choice, generality the tests can't verify. If writing the light spec would force you to make the design decision first, either make it (then light executes) or delegate the decision too (deep).

Briefs: goal, scope boundary, relevant paths, discoveries from your planning the worker can't cheaply rediscover, validation to run, done condition. Pass forward discoveries, not instructions. Parallel workers need disjoint write targets, and each brief names the sibling's area.
On return, verify against the done condition before building on the result — a quick read of key deliverables; the report's before/after claims should match the diff.

## Verifier

Verify-on-return catches surface drift; dispatch the verifier when the result must hold beyond what a quick read carries: claims the diff must back, qualities the validation doesn't pin, multi-file changes, anything conflict-suspect. Author the criteria when you dispatch the work, never from the finished artifact — one observable condition per line, with short ids. Send the criteria and the work by reference: the working copy or diff, plus the producer's report as a claim to check. Sonnet is the default; override the model to fable for subtle correctness. A green suite is not verification — a worker can satisfy the oracle against the spec. Fail and unverifiable verdicts are routing input: scope the follow-up work yourself; the verifier never fixes.

## Forwarding subagent results

Each foreground subagent result is saved to a file whose path is injected after the run (background spawns return `outputFile`). When one subagent's result feeds another, forward the path, not restated content — the receiver reads it in its own disposable context.
Dispatch in background when independent work can continue meanwhile; remember a backgrounded worker that ends `needs input` won't interrupt you — check its outcome before building on or dispatching dependents.
Result files are transient working context, not project material: when subagent output needs to outlive the session, promote the relevant content explicitly into the right durable artifact — docs, plan, or source.
