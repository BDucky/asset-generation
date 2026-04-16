# Asset Generation — Local AI Rules

## Analysis & Problem-Solving Standards

- **Always understand before changing.** Read and trace the full code path before making any edit. Never guess at a fix — understand the root cause first.
- **Compare against working versions.** When fixing a bug, find the working state (deployed version, previous commit, another branch) and diff against it. Identify exactly what changed and why it broke.
- **Trace every affected code path.** Before committing, walk through every scenario the change affects: all formats, all flag combinations, all edge cases. Write out the trace if complex.
- **Explain the "why" behind every change.** For each modification, state: what it does, why it's needed, and what breaks without it. If you can't explain the "why", you don't understand the change well enough.
- **Minimal, surgical changes only.** Change ONLY what's needed to fix the issue. Do not refactor adjacent code, add "improvements", or clean up things that aren't broken. Every extra line is a risk.
- **Check for side effects across all paths.** When modifying shared code (e.g., a function called by multiple callers), verify every caller still works correctly. List the callers and trace each one.
- **When a fix fails, diagnose — don't pile on.** If a change doesn't work, revert it and investigate why. Do not add another fix on top of a broken fix. One problem at a time.
- **Always verify the final state.** After making changes, show the complete diff. Confirm the changed files match the intended behavior for every scenario discussed.
- **Use tables and structured output for complex analysis.** When analyzing multiple scenarios (e.g., format x tiling x paper size x trim marks), lay them out in a table so nothing is missed.
- **Proactively surface edge cases.** Don't wait to be asked. Before committing, think about: re-runs, single vs multi-page, default vs custom settings, boundary values, and format-specific behaviors.

## Deep Analysis Requirements

- **Before ANY code change**, read the relevant files and map out the full execution flow from entry point to output.
- **When debugging**, always ask: "What does the working version do differently?" Compare file-by-file if needed.
- **For multi-format features** (PNG, SVG, PDF, ZIP), trace each format's path independently. Never assume one format's fix applies to another without verification.
- **Document findings in tables** when analyzing more than 3 scenarios. Columns should include: scenario, expected behavior, actual behavior, status.
- **After fixing, re-verify all previously working paths** to ensure nothing regressed. List them explicitly.

## Codebase Context

- **Local dev/test codebase**: `/Users/admin/Documents/work/asset-generation`
- **Real lambda codebase (deployed to dev)**: `/Users/admin/Documents/work/service-asset-generation`
- When syncing changes, always diff the two codebases file-by-file to confirm they match before committing.
- The deployed version is the source of truth for "working behavior". Always compare against it.
