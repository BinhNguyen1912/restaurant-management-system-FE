# Issue tracker: GitHub

Issues and specs live in GitHub Issues for
`BinhNguyen1912/restaurant-management-system-FE`.

Use the harness tracker tool's `gh-*` operations when available.
Otherwise use the `gh` CLI inside this clone.

## Conventions

- Create: `gh issue create --title "..." --body "..."`
- Read: `gh issue view <number> --json number,title,body,labels,comments`
- List: `gh issue list --state open`, with appropriate label filters.
- Comment: `gh issue comment <number> --body "..."`
- Labels: `gh issue edit <number> --add-label "..."` or `--remove-label "..."`
- Close: `gh issue close <number> --comment "..."`

When a skill says "publish to the issue tracker", create a GitHub issue.
When it says "fetch the relevant ticket", read the GitHub issue.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinding operations

- Map: one issue labelled `wayfinder:map`, holding Notes,
  Decisions-so-far, and Fog.
- Child tickets: link as native sub-issues and label
  `wayfinder:<type>` (`research`, `prototype`, `grilling`, or `task`).
  If sub-issues are unavailable, use a task list in the map and
  `Part of #<map>` in each child.
- Blocking: use native GitHub issue dependencies. Dependency API
  calls require the blocker's numeric database id, not its issue
  number or node id. If unavailable, use a `Blocked by: #<n>` line.
  A ticket is unblocked when all blockers are closed.
- Frontier: open, unassigned map children without open blockers;
  first in map order wins.
- Claim: assign the ticket to `@me` before working it, as the
  session's first write.
- Resolve: comment with the answer, close the ticket, and append
  a gist and issue link to the map's Decisions-so-far.
