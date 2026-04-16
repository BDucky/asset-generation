---
allowed-tools: Bash(python3:*), Bash(gh:*), Bash(git:*)
description: "Auto-assign GitHub PR and Jira ticket to tester with fewest open PRs"
---

# Assign PR & Jira to Tester

Auto-assign the current branch's GitHub PR and Jira ticket to the tester with the fewest open PRs.

## Testers

| GitHub | Jira | Alias |
|---|---|---|
| nhirowboat | Nhi Nguyen | nhi |
| MyDuyen158 | My Duyen | duyen |
| HuongLyRowboat | Huong Ly | ly |

## Arguments

- `--assign:<alias>` — Force assign to a specific tester. Aliases: `nhi`, `duyen`, `ly` (case-insensitive)
  - Example: `/jira:assign --assign:nhi`
- `--jira-key <KEY>` — Manually provide Jira key if branch name has no COR-XXXX prefix

## Steps

### Step 1: Parse Arguments

Parse `$ARGUMENTS`:
- If `--assign:<alias>` is present, extract the alias (e.g. `nhi`, `duyen`, `ly`) and build `--assign <alias>` for the script
- If `--jira-key <KEY>` is present, pass through to the script

### Step 2: Dry-run proposal

Run the script in dry-run mode to collect the proposal without assigning:

```bash
python3 .claude/commands/jira/scripts/assign_tester.py --dry-run [--assign <alias>] [--jira-key <KEY>]
```

### Step 3: Handle missing Jira key

If the output contains `"error": "Could not extract Jira key from branch name"`:
- Use the AskUserQuestion tool to prompt: "Could not detect a Jira key from the branch name. Please enter the Jira issue key (e.g. COR-1234):"
- Wait for the user's input
- Re-run Step 2 with `--jira-key <KEY>` added

### Step 4: Show proposal and ask for confirmation

Parse the `dry_run: true` JSON and display the proposal to the user:

```
Proposed tester: <proposed_tester.github> (<proposed_tester.jira>)

Jira: <jira.url>
PR: <pr.url>
Branch: <branch>
```

Display the PR load table from `pr_counts`:

```
| Tester         | Open PRs | Selected |
|----------------|----------|----------|
| nhirowboat     | 7        | ✓        |
| MyDuyen158     | 8        |          |
| HuongLyRowboat | 15       |          |
```

Mark the proposed tester with `✓` in the Selected column.

**Reporter suggestion:** If `reporter_tester` is not null AND `--assign` was not explicitly passed:
- Add a note: "⚠️ This ticket was reported by **<reporter_tester.jira>** — suggest assigning to them instead."

Then use the AskUserQuestion tool to ask:
- Question: "Assign to **<proposed_tester.github>** (<proposed_tester.jira>)? Or type a different tester alias (nhi / duyen / ly) to override."
- Options: `Yes, proceed`, `Change tester`, `Cancel`

- If user selects **Yes, proceed**: continue to Step 5 with the proposed tester
- If user selects **Change tester** or types an alias: ask which alias, then re-run Step 2 with `--assign <alias>` and go back to Step 4
- If user selects **Cancel**: stop and do nothing

### Step 5: Run actual assignment

Run the script without `--dry-run`, passing the confirmed tester via `--assign <github_username>`:

```bash
python3 .claude/commands/jira/scripts/assign_tester.py --assign <github_username> [--jira-key <KEY>]
```

### Step 6: Display result

If `success` is true, display:

```
Assigned to: <tester.github> (<tester.jira>)

Jira: <jira.url>
PR: <pr.url>
Branch: <branch>
```

Display the final PR load table from `pr_counts` with the assigned tester marked `✓`.

### Step 7: Handle errors

- If `"Could not find Jira user"`: show the error and ask the user for the correct Jira display name
- Any other error: show the error message clearly
