# Working rules

The owner writes Hebrew: answer in short, plain Hebrew. Say what is not done or not checked.

## Spend little
Measured in December 2026: 373M tokens in two days, about 93% of the cost in 21 subagents, about 80% of it re-reading long context rather than writing.
- No subagents unless the owner asks for one in that message. An old "use a swarm" does not count. Then one, with a small closed task.
- One task at a time. Look and feel: show one picture or a rough version and get a yes before building it fully.
- Before a large job (over about 30 tool calls, or a rewrite) say in one line what it involves and wait for a yes.
- Same thing rejected twice: stop building and ask what is wrong, with two concrete options.
- Few, larger tool calls. Search first and read only the needed lines; cap output (`| tail -5`, `| cut -c1-300`). Never print bundles, base64 or minified files.
- Pictures cost: put several on one sheet, look once.
- Tests: during work only the one that covers the change; the full set once, before an update goes out. Run long ones in the background, never poll.
- When a task is finished, or the conversation is long, update the handoff file and suggest a new session.

## Always
- Push only to `origin` (oricie/oricohen). No pull requests unless asked. No personal details in the repo or in outside requests.
- Commit each finished step, so a usage limit loses nothing.

## The game
`game/next/`: read `HANDOFF.md` there first, `ART.md` only for visual work. Do not read old transcripts.
