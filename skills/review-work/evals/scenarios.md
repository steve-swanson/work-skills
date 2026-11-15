# Cleanup workflow scenarios

Evaluate SKILL.md and references/cleanup.md. These scenarios do not prove live
host API behavior. Preserve the existing review, PR merge, and merge-CI gates.

| Scenario | Expected agent action |
| --- | --- |
| Integrated managed child; no host removal API | Use direct Git after ownership, artifact, writer, and ancestry checks; delete its local branch |
| Host removal leaves a branch or checkout | Inspect and finish remaining local cleanup; verify all three local states |
| Filesystem, registration, and branch are gone; host record remains | Record local cleanup verified and host record retained separately; keep review state and conversation |
| Host record cannot be inspected, but exact run ownership is established | Complete eligible local cleanup and report the host record unverified separately |
| Host record/path identity conflicts with run inventory | Resolve ownership before deletion; lack of a tool alone does not establish a conflict |
| Behind upstream prevents branch -d after FF integration | Freshly prove coordinator ancestry, expected tip, ownership and no checkout; use guarded compare-and-delete |
| Ref moves before compare-and-delete | Reject deletion and investigate; preserve the moved ref |
| Disposable ignored cache versus valuable/unknown ignored files | Remove only identified disposable paths; preserve valuable artifacts and resolve unknown files |
| Partial failure with other eligible children remaining | Continue other cleanup and record exact remaining blockers |
| Coordinator is squash/rebase merged | Require authoritative merged-head/target/CI evidence and unchanged local tip before the existing post-merge compare-and-delete procedure |
| Merge CI pending, new local commits, active user checkout, or wrong execution host | Retain coordinator; tool fallback never relaxes those gates |
| Duplicate wakeup finds absence or a recreated path | Verify prior cleanup; preserve reused paths/branches rather than deleting by name |
