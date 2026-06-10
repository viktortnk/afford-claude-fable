# CLAUDE.md snippet: fff vs ripgrep routing

Append this to `~/.claude/CLAUDE.md` so every agent (root and subagents alike)
knows the search tool's strengths and limits up front, instead of discovering them
mid-task. It assumes the [fff](https://github.com/dmtrKovalenko/fff) MCP server is configured; the last line
makes it degrade safely when it isn't.

Only routing is covered here. fff's own usage mechanics come with the MCP
server's instructions, so there's no point repeating them.

---

## Code search: fff vs ripgrep

Prefer fff (`mcp__fff__grep`, `mcp__fff__find_files`, `mcp__fff__multi_grep`) for searching the current workspace.
It is faster and more token-efficient than `rg`: results are ranked by relevance (recently and frequently touched files first), grouped per file, and trimmed for low context cost.
Matching is smart-case (an all-lowercase query is case-insensitive); besides the default `content`, `output_mode` offers `files_with_matches` and `count`.

Use `rg`/`fd` via Bash instead when:
- the target is outside the workspace — fff searches only the workspace, and an out-of-workspace query returns 0 results (a scope miss, not proof of absence);
- you need a complete listing or a true total — everything fff returns is paginated, `count` included, where `rg -l` / `rg -c` returns it all in one shot;
- the pattern must span lines — fff handles only patterns containing a literal `\n`; use `rg -U` for anything else;
- the file is gitignored, binary, or >10 MB — fff never greps those; use `rg --no-ignore` or `rg -a`.

If fff tools are not available in your session, use `rg`; don't try to install or troubleshoot fff.
