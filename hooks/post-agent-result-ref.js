#!/usr/bin/env node
// PostToolUse hook, matcher "Agent": after a foreground subagent completes,
// save its final message to a short-path file and inject the reference into
// the parent's context (additionalContext) as a forwardable handoff aid.
// /tmp matches the file's transient semantics, and the short path keeps the
// per-injection and per-forward token cost low. Background spawns (status
// "async_launched") are skipped — they already return outputFile.
// Registered in ~/.claude/settings.json — see this repo's README for the
// registration block. From the afford-claude-fable setup (artifact exchange
// by reference between subagents).
'use strict';
const fs = require('fs');
const path = require('path');

let raw = '';
process.stdin.on('data', (d) => (raw += d));
process.stdin.on('end', () => {
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }

  const resp = input.tool_response;
  if (!resp || resp.status !== 'completed' || !resp.agentId) process.exit(0);

  const text = (Array.isArray(resp.content) ? resp.content : [])
    .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text)
    .join('\n');
  if (!text) process.exit(0);

  const sessShort = String(input.session_id || 'sess').slice(0, 8);
  const outDir = '/tmp/claude-results';
  const resultFile = path.join(outDir, `${sessShort}-${resp.agentId}.md`);

  // The orchestrator learns the file's nature from the injected message below,
  // but a subagent that receives only the path needs the same notice in-file.
  const footer =
    '\n\n---\n' +
    'This file is a transient inter-agent handoff copy of a subagent result. ' +
    "Working context only: don't cite this file or its path in durable artifacts — " +
    'cite the underlying sources it references instead.\n';

  try {
    fs.mkdirSync(outDir, { recursive: true, mode: 0o700 });
    fs.writeFileSync(resultFile, text + footer, { mode: 0o600 });
  } catch {
    process.exit(0);
  }

  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext:
          `The subagent result above is saved at ${resultFile} — a transient handoff aid: ` +
          `forward this path to later subagents instead of restating the content. ` +
          `You already have the result, so don't read the file yourself, ` +
          `and don't cite its path in durable artifacts.`,
      },
    }),
  );
  process.exit(0);
});
