# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent> ...`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (database id, as in **Blocking** below). Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close**: `gh issue close <number> --comment "..."`

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

## This repository

The repository is still a GitHub fork of Mezryss/FVTT-Genesys (it stays in the fork network on purpose), so `gh` may resolve to the upstream repository. Always pass `-R kornifex/FVTT-Genesys`, and `--base main` when creating a pull request.

Third parties open issues through the forms in `.github/ISSUE_TEMPLATE/` (blank issues are disabled in the web UI): a bug report or a feature request, which applies its category label (`bug` or `enhancement`) and `needs-triage`. They may be written in French.

A reply to a reporter or a tester answers in the issue's language, thanks them for what they reported or tested, and stays warm, also when it asks for more or declines: they test on their free time.

Every open issue has a milestone: the release it ships in, or, while it is in triage (`needs-triage`, `needs-info`), the one it would most likely ship in, moved when it slips. An issue closed as done keeps the milestone of the release that ships it: one without a milestone gets it before it is closed. An issue closed as not planned loses its milestone (see the slices left to the table, #677).

## Project board

Open issues are tracked on the user project [FVTT-genesys](https://github.com/users/kornifex/projects/2) (number `2`, owner `kornifex`), linked to the repository. Its built-in workflows add every new issue to the board and move an item to **Done** when it closes; pull requests are not added, they show on their issue through _Linked pull requests_.

The triage labels above stay the source of truth for triage, since skills read labels, not project fields. The **Status** field only tracks the work:

| Status      | Meaning                                         |
| ----------- | ----------------------------------------------- |
| Backlog     | Not triaged yet (`needs-triage`, `needs-info`)  |
| Ready       | Triaged (`ready-for-agent`, `ready-for-human`) |
| In progress | A branch is open for the issue                  |
| In review   | A pull request is open for the issue            |
| Done        | Closed (set by the board's workflow)            |

Move the issue yourself when you triage it (→ Ready), create its branch (→ In progress) and open its pull request (→ In review):

1. Get the issue's item id: `gh project item-add 2 --owner kornifex --url <issue-url> --format json --jq .id`. It returns the item already on the board, or adds the issue when it is missing. Don't search `gh project item-list` for it: the board keeps its closed items, past any `--limit` that suits a listing, so a recent issue comes out missing.
2. Set its Status: `gh project item-edit --project-id PVT_kwHOAAbqX84BqD1q --id <item-id> --field-id PVTSSF_lAHOAAbqX84BqD1qzhocm6w --single-select-option-id <option-id>`, with the option id of the target Status: Backlog `f75ad846`, Ready `61e4505c`, In progress `47fc9ee4`, In review `df73e18b`, Done `98236657`.

These commands need the `project` scope on the `gh` token (`gh auth refresh -h github.com -s project`).

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues, using the `gh pr` equivalents:

- **Read a PR**: `gh pr view <number> --comments` and `gh pr diff <number>` for the diff.
- **List external PRs for triage**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Comment / label / close**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: resolve with `gh pr view 42` and fall back to `gh issue view 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (see **Make an issue a sub-issue of a parent**). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). GitHub reports `issue_dependencies_summary.blocked_by` (open blockers only, the live gate). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Frontier query**: list the map's open children (`gh issue list --state open`, scoped to the map's sub-issues / task list), drop any with an open blocker (`issue_dependencies_summary.blocked_by > 0`, or an open issue in the `Blocked by` line) or an assignee; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: `gh issue comment <n> --body "<answer>"`, then `gh issue close <n>`, then append a context pointer (gist + link) to the map's Decisions-so-far.
