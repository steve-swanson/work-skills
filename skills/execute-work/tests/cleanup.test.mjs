import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

// Git protocol fixtures, not a cleanup service or live managed-host verification.
const git = (cwd, ...args) => execFileSync('git', args, {
  cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
}).trim();

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'work-skills-cleanup-'));
  // Only remove this test's freshly created temp root after Git fixtures finish.
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const repo = path.join(root, 'repo');
  fs.mkdirSync(repo);
  git(repo, 'init', '-b', 'coordinator');
  git(repo, 'config', 'user.name', 'Cleanup Fixture');
  git(repo, 'config', 'user.email', 'cleanup@example.invalid');
  fs.writeFileSync(path.join(repo, '.gitignore'), 'cache/\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-m', 'fixture base');
  const base = git(repo, 'rev-parse', 'HEAD');
  const task = path.join(root, 'task');
  git(repo, 'worktree', 'add', '-b', 'task', task);
  fs.writeFileSync(path.join(task, 'result.txt'), 'integrated work\n');
  git(task, 'add', 'result.txt');
  git(task, 'commit', '-m', 'fixture task');
  const tip = git(task, 'rev-parse', 'HEAD');
  return { root, repo, task, base, tip };
}

function localAbsent({ repo, task }) {
  assert.equal(fs.existsSync(task), false);
  assert.equal(git(repo, 'worktree', 'list', '--porcelain').includes(`worktree ${task.replaceAll('\\', '/')}`), false);
  assert.equal(git(repo, 'for-each-ref', '--format=%(refname)', 'refs/heads/task'), '');
}

test('direct Git removes an integrated checkout and branch without a host API', t => {
  const f = fixture(t);
  // A retained record is external metadata, not evidence that a checkout exists.
  const record = path.join(f.root, 'retained-host-record.json');
  fs.writeFileSync(record, JSON.stringify({ worktreePath: f.task }));
  const unrelated = path.join(f.root, 'unrelated');
  git(f.repo, 'worktree', 'add', '-b', 'unrelated', unrelated, f.base);
  git(f.repo, 'merge', '--ff-only', 'task');
  git(f.repo, 'merge-base', '--is-ancestor', f.tip, 'coordinator');
  assert.equal(git(f.task, 'status', '--porcelain', '--untracked-files=all'), '');
  assert.equal(git(f.task, 'ls-files', '--others', '--ignored', '--exclude-standard'), '');
  git(f.repo, 'worktree', 'remove', f.task);
  // Removal alone leaves a branch; the second operation is required.
  assert.equal(git(f.repo, 'rev-parse', 'refs/heads/task'), f.tip);
  git(f.repo, 'branch', '-d', 'task');
  localAbsent(f);
  assert.equal(fs.existsSync(record), true);
  assert.equal(git(unrelated, 'rev-parse', 'HEAD'), f.base);
  // A repeated audit of the same recorded identity still shows local absence.
  localAbsent(f);
});

test('behind upstream refuses branch -d; integrated expected-tip deletion succeeds', t => {
  const f = fixture(t);
  git(f.repo, 'branch', 'upstream', f.base);
  git(f.repo, 'branch', '--set-upstream-to=upstream', 'task');
  git(f.repo, 'merge', '--ff-only', 'task');
  git(f.repo, 'worktree', 'remove', f.task);
  assert.throws(() => git(f.repo, 'branch', '-d', 'task'), /not fully merged/);
  assert.equal(git(f.repo, 'check-ref-format', '--branch', 'task'), 'task');
  assert.equal(git(f.repo, 'rev-parse', 'refs/heads/task'), f.tip);
  assert.equal(git(f.repo, 'worktree', 'list', '--porcelain').split(/\r?\n/).includes('branch refs/heads/task'), false);
  git(f.repo, 'merge-base', '--is-ancestor', f.tip, 'coordinator');
  git(f.repo, 'update-ref', '-d', 'refs/heads/task', f.tip);
  localAbsent(f);
  assert.equal(git(f.repo, 'rev-parse', 'upstream'), f.base);
});

test('expected-tip deletion rejects a ref moved after preflight', t => {
  const f = fixture(t);
  git(f.repo, 'merge', '--ff-only', 'task');
  git(f.repo, 'worktree', 'remove', f.task);
  git(f.repo, 'commit', '--allow-empty', '-m', 'later commit');
  const moved = git(f.repo, 'rev-parse', 'HEAD');
  git(f.repo, 'update-ref', 'refs/heads/task', moved, f.tip);
  assert.throws(() => git(f.repo, 'update-ref', '-d', 'refs/heads/task', f.tip), /expected|is at/);
  assert.equal(git(f.repo, 'rev-parse', 'refs/heads/task'), moved);
});

test('untracked files block removal; ignored cache is inspected and cleaned before removal', t => {
  const f = fixture(t);
  git(f.repo, 'merge', '--ff-only', 'task');
  const unknown = path.join(f.task, 'valuable.txt');
  fs.writeFileSync(unknown, 'preserve this artifact\n');
  assert.throws(() => git(f.repo, 'worktree', 'remove', f.task));
  assert.equal(fs.readFileSync(unknown, 'utf8'), 'preserve this artifact\n');
  // Preserve the artifact outside the worktree before another removal attempt.
  fs.renameSync(unknown, path.join(f.root, 'valuable.txt'));
  const cache = path.join(f.task, 'cache');
  fs.mkdirSync(cache);
  const generated = path.join(cache, 'generated.txt');
  fs.writeFileSync(generated, 'known fixture output\n');
  assert.equal(git(f.task, 'status', '--porcelain', '--untracked-files=all'), '');
  assert.equal(git(f.task, 'ls-files', '--others', '--ignored', '--exclude-standard'), 'cache/generated.txt');
  // Git may remove ignored files without warning; inspect them before removal.
  assert.equal(path.dirname(path.resolve(generated)), path.resolve(cache));
  fs.unlinkSync(generated);
  fs.rmdirSync(cache);
  git(f.repo, 'worktree', 'remove', f.task);
  git(f.repo, 'branch', '-d', 'task');
  localAbsent(f);
  assert.equal(fs.readFileSync(path.join(f.root, 'valuable.txt'), 'utf8'), 'preserve this artifact\n');
});
