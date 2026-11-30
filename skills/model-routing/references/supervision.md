# Task supervision and escalation

The calling coordinator owns this procedure for workers and reviewers. It is
skill guidance, not a background watchdog: no new service, database, supervisor
agent, or per-tool-call model router is required. Use the caller's existing task
ledger and host-supported notifications, waits, progress inspection, and messaging.
Host instructions and a running task's returned `next` always take precedence.

## Before dispatch

Record the task/run ID, role, exact route, checkout/branch and starting SHA,
owned files, acceptance checks, and any review round and open findings. Also
record the last observed progress and time, pending operation/dependency,
checkpoint/grace deadlines, nudges, attempted approaches, and recovery outcome.

Include this contract in the child brief:

> Work only within the assigned scope and checkout. Report a blocker promptly
> to the coordinator with evidence and the smallest missing input. At useful
> milestones, report a resolved question, artifact, check result, or next step.
> For a long operation, identify it and its expected duration when known. When
> the assignment is complete, return the requested report and finish the turn;
> do not wait for another instruction. If you cannot complete it, return partial
> work, checks actually run, uncommitted changes/artifact locations, remaining
> blockers, and a concrete next step. Never claim partial work is complete.

Choose the supervision path before waiting. Prefer the host's native progress
events and supported bounded waits. As a starting policy, inspect after five
minutes without meaningful progress, allow three minutes after a recovery
nudge, and two minutes after a wrap-up request. These are coordinator checkpoint
defaults, not automatic kill timeouts; extend them for an evidenced long-running
operation or task-specific expectation. Record the reason and next checkpoint.
Do not use blocking sleeps, busy polling, or schedules to manufacture a watchdog.

In T3, follow the running delegate's `next`; do not poll running delegates with
`task_status`, watchers, sleeps, or timers. Inspect progress or send a nudge only
when the host permits it. Use a supported in-flight steering message for an
active child (`t3_thread_send` with `mode: "steer"` where permitted), never a
queued turn or restart. Fresh reviews/rechecks always use a new `delegate_task`,
never a send to a completed review thread. On native hosts, use their supported
wait/progress and message APIs; do not assume that a message delivery resumes a
finished child or changes its model.

If the host can wake only on completion and offers no permitted interim
inspection/steering, say that proactive stall detection/nudging is unavailable.
Follow its completion wake and evaluate the result then. A deadline alone cannot
wake the coordinator. Never claim that a watchdog is running on such a host.

## Observe, nudge, then recover

Distinguish two problems: a child that has stopped making observable progress,
and a finished repair that did not solve the task. Silence alone is not proof
of either. Meaningful progress includes a narrowed cause, useful new evidence,
resolved blockers, an inspected artifact, or a previously failing check passing.
Repeated status messages, tool calls, edits, or new finding IDs alone do not.

At a permitted checkpoint, inspect the latest available activity and compare
with the saved checkpoint. A running test/build with evidence of activity, a
known dependency, or children still working is not a stuck agent. An approval,
access, or user-input wait needs its actual missing input; nudging cannot supply
it. An agent in a repetitive loop, idle without a pending dependency, or past
its expected operation window with no useful output is a recovery candidate.

1. Send one focused recovery nudge to the existing active child. State the
   observed lack of progress and ask it to report its current state, resolve
   the next concrete step, or return a blocker. Example: "The same failure is
   still unresolved and I see no new evidence. Identify what the last attempt
   ruled out, then try the next supported hypothesis. If blocked or done, return
   your current artifacts, actual checks, and remaining issues and finish."
2. At the next permitted checkpoint after the grace window, inspect actual
   progress. If it resumed, continue normally. Do not reset the grace window
   merely because another status message arrived. If it remains stalled, send
   one wrap-up request: preserve work, stop adding scope, return the best current
   report including gaps, and finish. Do not ask a reviewer to hurry to PASS or
   waive required coverage/checks.
3. After the wrap-up window, if still stalled, use the host's supported task
   cancellation/stop. In T3 use `task_cancel` on the recorded task ID, not a
   thread interrupt. Confirm terminal state and that no old writer or run-owned
   background operation can still change the checkout before replacement or
   reassignment. A cancellation request or timeout alone is not confirmation.
   If stopping is uncertain or unsafe, retain the task and checkout, report the
   limitation, and do not start an overlapping replacement.
4. Preserve commits, uncommitted work, reports, check output, and artifact paths.
   Inspect the recovered state before assigning it. Use a fresh validated route
   for a replacement and include the accumulated evidence and a changed approach.
   Keep ownership, finding IDs, frontend preference, and attempt/round history.
   Do not delete an unmerged checkout or reset it to make recovery easier.

Use at most one recovery nudge and one wrap-up request per stalled episode.
Do not restart identical tasks endlessly. Another recovery attempt needs new
evidence or a viable changed approach; otherwise report the actual blocker.
Child silence does not justify a stronger model by itself.

## Reconsider the route when repairs stall

After two substantive repair attempts leave the same failure unresolved without
narrowing its cause, diagnose before another attempt. Diagnose sooner for clear
loops or repeated regressions. One failed test, useful investigation, or a
working long operation is not this trigger. Keep the review loop's separate
three-round soft cap and continuous ledger; model changes never reset it.

Classify the obstacle: reasoning/plan difficulty, missing task evidence, an
environment/access failure, or conflicting requirements. Recover missing evidence
or the environment where authorized; do not buy a stronger model to retry a
broken tool. Raise only a concrete unresolved access/scope/product decision to
the user through the coordinator.

For a reasoning obstacle, give Jev the original goal, current plan and route,
attempts and their results, recurring cause, remaining uncertainty, and proposed
next approach in sanitized `task.evidence`. Mark genuinely uncertain work
`uncertain: true`. Ask whether higher effort or a stronger eligible model is
justified. Missing/inconclusive Jev still uses explicit validated main judgment.
Record the route before/after and the reason; selection of the same route is
not itself progress. Compare the proposed route with the previous one before
dispatch. If Jev proposes a downgrade for the same unresolved phase, retain the
current validated route or supply a validated main judgment with a reason.
Never downgrade an active recovery automatically; each new independent task
routes normally under the existing policy. Returning from a separate diagnosis
to its planned implementation phase uses that phase's normal eligibility rules.

Use a separate read-only `kind: "planning"` diagnosis when a difficult decision
needs Astra/Opus, then hand its concrete plan to an eligible implementation
worker. The diagnostic task returns evidence and a plan, not code changes or a
review verdict. Do not relabel implementation as planning/review to unlock a
premium tier. Ordinary implementation remains Sol/Terra or Sonnet/Haiku capped
at High; retained frontend tiers, security floors, explicit user choices, and
dispatch restrictions still apply. Route and validate each phase separately.
If the best allowed route is already in use, change the approach or report a
real blocker; do not exceed the cap or switch providers without authorization.

## Evaluate every returned result

After a normal finish, nudge, wrap-up, or cancellation, inspect the actual output
and checkout against the original acceptance criteria. Verify reported commits,
owned changes, check results, coverage, unresolved findings, and artifact paths.
A task marked completed, a polite summary, or a clean checkout is not proof.

Classify the verified result as complete, partial with a viable continuation,
or blocked. After wrap-up or cancellation, if authorized work remains and a
viable next step exists, start a fresh routed subagent for the remaining work
without asking for permission again. First confirm the previous task and all
writers stopped. Give the new child the inspected checkout state, preserved
artifacts, original acceptance criteria, completed work, missing checks/coverage,
failed approaches, and a concrete next step. Revalidate its route and checkout
assignment; preserve task ownership and the continuous attempt/round history.
Do not restart the whole assignment or repeat completed work unnecessarily.
Continue this evaluate-and-continue cycle until the caller's completion gates
pass or a concrete blocker remains. No viable approach, unavailable dispatch,
uncertain stop, or required user input is a blocker to report, not a reason for
endless replacements. A verified complete result needs no replacement worker;
proceed to the caller's remaining checks/review gates.

- Complete implementation still needs all of the caller's checks and review
  gates before integration or push. Where the caller requires review-loop,
  require independent PASS for the exact base/candidate. Interactive review-work
  retains its main-agent diff inspection, approved-fix integration procedure,
  and review-loop gate for PR repairs; recovery does not bypass or expand them.
- Partial output is preserved and requires the scoped continuation above when
  possible; it never passes missing checks or review coverage. Do not repeat an
  already validated check without a changed candidate or another concrete reason.
- An incomplete or missing review report is not PASS and consumes the attempted
  round. Record coverage gaps and request a fresh review only after reconciling
  or stopping the previous reviewer. Never shop for a friendlier verdict.

Keep task evidence and the recovery ledger outside the target repository, using
the caller's existing notes/journal without inventing new runtime record kinds.
