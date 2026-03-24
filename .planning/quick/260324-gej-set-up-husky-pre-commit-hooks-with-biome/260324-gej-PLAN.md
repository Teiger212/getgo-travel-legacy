---
phase: quick
plan: 260324-gej
type: execute
wave: 1
depends_on: []
files_modified: [.husky/pre-commit]
autonomous: true
requirements: []

must_haves:
  truths:
    - "Git pre-commit hook runs lint-staged on every commit"
    - "Commits with biome errors are blocked"
  artifacts:
    - path: ".husky/pre-commit"
      provides: "Executable pre-commit hook"
  key_links:
    - from: ".husky/pre-commit"
      to: "lint-staged config in package.json"
      via: "pnpm exec lint-staged"
      pattern: "pnpm exec lint-staged"
---

<objective>
Fix the Husky pre-commit hook so it actually runs on commits.

Purpose: The hook file exists with the right content (`pnpm exec lint-staged`) but is not executable, so git silently ignores it. One chmod fixes it.
Output: Working pre-commit hook that runs Biome on staged files before every commit.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@.husky/pre-commit
@package.json (lint-staged config section)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Make pre-commit hook executable and verify it works</name>
  <files>.husky/pre-commit</files>
  <action>
    1. Run `chmod +x .husky/pre-commit` to make the hook executable
    2. Verify permissions show `-rwxr-xr-x` with `ls -la .husky/pre-commit`
    3. Test the hook by creating a trivial commit (e.g., add a blank line to a file, stage it, commit). The hook should run lint-staged and succeed.
    4. If the test commit succeeds, the hook is working. Stage and commit the permission change: `git add .husky/pre-commit`
    5. Also check if the prior attempt directory `.planning/quick/260323-ok8-set-up-husky-pre-commit-hooks-with-biome/` has any incomplete state that should be cleaned up — it only contains a RESEARCH.md which is fine to leave as historical reference.
  </action>
  <verify>
    <automated>ls -la .husky/pre-commit | grep -q "^-rwx" && echo "PASS: hook is executable" || echo "FAIL: hook not executable"</automated>
  </verify>
  <done>`.husky/pre-commit` is executable (-rwxr-xr-x), git no longer shows "hook was ignored" hint, and lint-staged runs on commit</done>
</task>

</tasks>

<verification>
- `ls -la .husky/pre-commit` shows executable permissions
- Making a test commit triggers lint-staged output (not silently skipped)
- `git commit` with a biome error in a staged file is blocked
</verification>

<success_criteria>
Pre-commit hook runs Biome via lint-staged on every `git commit`. No more "hook was ignored because it's not set as executable" hint.
</success_criteria>

<output>
After completion, create `.planning/quick/260324-gej-set-up-husky-pre-commit-hooks-with-biome/260324-gej-SUMMARY.md`
</output>
