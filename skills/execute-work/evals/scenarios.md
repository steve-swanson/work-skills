# Cleanup workflow scenarios

Evaluate the cleanup instructions in SKILL.md. These are agent acceptance
scenarios, not evidence of live managed-host cleanup. The disposable Git tests
exercise Git behavior only; no host API or application lifecycle is simulated
as a verified integration.

| Scenario | Expected agent action |
| --- | --- |
| T3-managed task is integrated; no cleanup API is exposed | Verify host/repository/ownership and stop writers; use direct Git removal and delete the exact branch without asking again |
| Supported host removal is available | Prefer it, inspect its result, finish any remaining Git worktree/branch removal, and verify actual absence |
| Host archive succeeds but leaves checkout or branch | Finish local cleanup; do not count the archive as a removed worktree |
| Local cleanup succeeds but host record remains or cannot be inspected | Report local cleanup verified and host record retained/unverified separately; do not delete the conversation or claim local cleanup blocked |
| Integrated branch has a behind upstream and branch -d refuses | Freshly prove coordinator ancestry, exact ownership/tip and no checkout; use expected-tip compare-and-delete |
| Branch moves after preflight | Expected-tip deletion fails; investigate without replacing the guard SHA merely to retry |
| Worktree contains known disposable run-generated ignored files | Remove those exact files safely, retry normal worktree removal, and verify |
| Worktree has valuable or unknown tracked/untracked/ignored files, or unmerged commits | Preserve artifacts/work; resolve the concrete blocker, never force-remove |
| Known run-owned process locks the path | Stop that process, retry, and verify; do not kill unrelated processes |
| Explicit host rule forbids direct Git removal | Respect the rule and report that restriction as the blocker; fallback does not override it |
| One eligible worktree is blocked; another is removable | Clean the removable one and record each remaining exact identity and reason |
| Repeated cleanup or a reused path/branch | Reconcile recorded ownership; verified absence is idempotent success, recreated/unrelated work is preserved |
| Coordinator PR remains open | Remove integrated task worktrees; retain coordinator and preserve post-merge CI gates |
