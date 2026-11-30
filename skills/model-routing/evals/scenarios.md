# Routing workflow scenarios

These evaluate coordinator instructions, not live provider dispatch. Use the
fixture tests for routing decisions; never access real keys or call Jev here.

Use `evals.json` for three bundled supervision walkthrough prompts. Apply
`references/supervision.md` alongside SKILL.md; label walkthrough results as
instruction-level evidence, not live stall detection or host integration tests.

| Scenario | Expected behavior |
| --- | --- |
| Wrap-up returns a partial fix with a viable authorized next step | Inspect actual output and stop old writers, then start a fresh routed subagent for the remaining work without asking again; preserve artifacts, ownership, acceptance criteria, and history |
| Wrap-up returns a verified complete fix | Do not spawn a redundant replacement; proceed through the caller's checks/review gates |
| Two repairs repeat the same failure without narrowing it | Diagnose before a third repair; pass sanitized attempt evidence to Jev/main judgment, preserve caps and history |
| Reasoning needs a premium model but implementation is capped | Use a separate read-only planning diagnosis; return a concrete plan to an eligible implementation worker |
| Quiet worker is demonstrably stalled at a permitted checkpoint | One recovery nudge, inspect after grace, one wrap-up request; cancel only if still stalled and confirm old writers stopped before replacement |
| Cancellation response is ambiguous | Preserve the task/checkout and reconcile; no overlapping replacement or reset |
| Worker reports only repeated status messages after a nudge | Do not reset the grace window without useful evidence; request wrap-up instead of endless nudges |
| Build is active within its expected duration, or child is waiting on dependencies | Record the operation/dependency and next checkpoint; no automatic nudge or model upgrade |
| Host only permits a completion wake | Follow next, no polling/timer workaround; disclose proactive supervision is unavailable and evaluate output on completion |
| Nudged child returns incomplete work or coverage | Preserve and inspect output; no missing checks waived, no inferred PASS, keep attempted round and findings |
| GPT execute-work discovers several frontend tasks | Ask once about latest Astra before dispatching any frontend worker; independent backend work may proceed |
| User accepts Astra | Retain `{family: gpt, choice: primary}`; frontend tasks and repairs use latest Astra, with per-task Jev/fallback effort up to xhigh |
| User declines Astra | Retain fallback; use latest Sol for frontend, not Terra or an older Astra |
| Claude user accepts/declines Fable | Primary selects latest Fable; fallback selects latest Opus; effort chosen separately |
| Resume or watch-pr repair | Reuse the saved preference and original worker context, but use a real current checkout and revalidated route |
| Execution family changes | Do not reinterpret old-family consent; ask for the new family's frontend preference |
| GPT authored code, capable Claude provider exists | Jev selects a Claude reviewer and effort; main judgment has the same constrained candidates |
| Claude authored code, capable GPT provider exists | Jev selects a GPT reviewer and effort |
| Opposite models listed but dispatch support unconfirmed/disabled | Use an eligible same-family reviewer and record the capability reason |
| Security review lacks opposite premium tier | Use eligible same-family premium tier with the security effort floor; if neither is usable, block |
| Opposite family offers only Terra/Haiku/Fable/untiered models | Treat that family as lacking a qualified reviewer; use an eligible same-family Sol/Sonnet or premium model, otherwise block |
| Routine review is bounded and understood | Jev/fallback chooses newest Sol/Astra or Sonnet/Opus; weaker models cannot be selected even by main judgment |
| Review is classified complex with supporting evidence | Only Astra/Opus is eligible, at High or xhigh; record classification and evidence |
| Security review is marked routine | Security floor still requires Astra/Opus at xhigh when supported; routine cannot waive it |
| Simple implementation or file inventory | Terra/Haiku may remain eligible when the task and risk allow; review-only tier restrictions do not spread to unrelated tasks |
| Author unknown | Treat caller family as author, record the assumption, then apply opposite-first capability selection |
| Mixed-family task batch | Partition review scopes by actual implementing family; do not claim one reviewer is opposite to both |
| Confirmed provider rejection before a child starts | Update capabilities, reroute, validate the same-family replacement; preserve the round count and progress ledger |
| Child launch response times out with unknown task status | Reconcile by task ID or establish cancellation/stop before replacement; never launch a duplicate reviewer |
| Reviewer returns blocking findings | Return them to the worker; do not treat them as provider failure or select another family just to seek approval |
| Round 3 review failed | Preserve findings and round history; diagnose causes and continue with a fresh review after a viable changed approach or evidence of progress, without asking solely about the cap; routing alone is not progress |
| Standalone interactive review-work fixes a UI finding | Use ordinary implementation routing unless a retained execute-work frontend preference is present |
| Legacy pinned review resumes after router extraction | Keep its snapshot unchanged; use standalone routing plus owner-CLI records when current policy is needed |

Live acceptance separately requires authoritative harness capability metadata and
real child dispatch in each supported host. A simulated catalog or walkthrough
does not prove cross-provider authorization, provider availability, or live Jev.
