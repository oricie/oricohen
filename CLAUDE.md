# Working rules

The owner writes Hebrew: answer in short, plain Hebrew. Say what is not done or not checked.

## Spend little
Measured in December 2026: 373M tokens in two days, about 93% of the cost in 21 subagents, about 80% of it re-reading long context rather than writing.
- Parallel tasks are welcome (owner, 28 Dec 2026). Keep them cheap: at most 3 at once, each a small closed task on separate files with a fresh short context, a clear end and a short report. Never resume an old agent with a long history; start a new one.
- Do not ask the owner for approval and do not send pictures to approve. Decide, build, check it yourself, update the link, and give the link.
- Before a large job, split it into small steps that each end in a commit.
- Same thing rejected twice: do not polish it again; go back to the reference and take a different approach.
- Few, larger tool calls. Search first and read only the needed lines; cap output (`| tail -5`, `| cut -c1-300`). Never print bundles, base64 or minified files.
- Pictures cost: put several on one sheet, look once.
- Tests: during work only the one that covers the change; the full set once, before an update goes out. Run long ones in the background, never poll.
- Watch the cost of the conversation yourself (owner, 28 Dec 2026): when it gets long or expensive, or a task is finished, commit, update the handoff file and suggest a new session without being asked.

## Always
- Push only to `origin` (oricie/oricohen). No pull requests unless asked. No personal details in the repo or in outside requests.
- Commit each finished step, so a usage limit loses nothing.

## The game
`game/next/`: read `HANDOFF.md` there first, `ART.md` only for visual work. Do not read old transcripts.
