import test from 'node:test';
import assert from 'node:assert/strict';
import { routeTask, validateRoute } from '../lib/routing.mjs';

// Fixture-only routing: no host dispatch, timers, credentials, or network calls.
const catalog = ['gpt-6-astra', 'gpt-6.2-sol', 'gpt-6.1-terra',
  'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'].map(id => ({
  id, provider: id.startsWith('gpt') ? 'codex' : 'claudeAgent',
  efforts: ['low', 'medium', 'high', 'xhigh', 'max', 'ultra'], effortOptionId: 'effort',
}));
const dispatchCapabilities = [
  { provider: 'codex', family: 'gpt', enabled: true, canRunChildTask: true, canRunCrossProviderChildTask: true },
  { provider: 'claudeAgent', family: 'claude', enabled: true, canRunChildTask: true, canRunCrossProviderChildTask: true },
];
const evidence = {
  previousRoute: { modelId: 'gpt-6.1-terra', effort: 'medium' },
  attempts: [
    { approach: 'Change the local boundary.', result: 'The same output mismatch remains.' },
    { approach: 'Change the caller ordering.', result: 'The mismatch remains; cause not narrowed.' },
  ],
  remainingFailure: 'Output depends on the order of two concurrent updates.',
  nextApproach: 'Trace both update paths before another repair.',
};
const plan = { summary: 'Apply the diagnosed ordering fix.', paths: ['src/update.mjs'],
  acceptanceCriteria: ['Both update orders produce the expected output.'] };
const base = { callerRole: 'main', selectedModel: 'gpt-6.2-sol', catalog, dispatchCapabilities,
  credentialOptions: { env: {}, homeConfig: false } };

test('recovery evidence reaches both judgment stages and uncertain implementation keeps its limits', async () => {
  const requests = [];
  const input = { ...base, task: { kind: 'fix', plan, uncertain: true, evidence } };
  const result = await routeTask({ ...input, judge: async request => {
    requests.push(request);
    return { choice: request.stage === 'model' ? 'gpt-6.2-sol' : 'high' };
  } });
  assert.equal(result.status, 'routed');
  assert.deepEqual(requests.map(r => r.stage), ['model', 'effort']);
  for (const request of requests) assert.deepEqual(request.task.evidence, evidence);
  assert.deepEqual(requests[0].candidates.map(c => c.id).sort(), ['gpt-6.1-terra', 'gpt-6.2-sol']);
  assert.deepEqual(requests[1].candidates.map(c => c.level), ['high']);
  for (const route of [{ modelId: 'gpt-6-astra', effort: 'high' },
    { modelId: 'gpt-6.2-sol', effort: 'xhigh' }, { modelId: 'gpt-6.2-sol', effort: 'medium' }]) {
    assert.equal(validateRoute({ ...input, route }).valid, false);
  }
});

test('separate read-only premium diagnosis returns to a constrained implementation route', async () => {
  const diagnosis = { ...base, task: { kind: 'planning', readOnly: true, uncertain: true, evidence },
    judgment: { modelId: 'gpt-6-astra', effort: 'xhigh', reason: 'Trace the unresolved update ordering.' } };
  assert.equal((await routeTask(diagnosis)).status, 'routed');
  const implementation = { ...base, task: { kind: 'implementation', plan, uncertain: true, evidence },
    judgment: { modelId: 'gpt-6.2-sol', effort: 'high', reason: 'Implement the diagnosed plan.' } };
  assert.equal((await routeTask(implementation)).status, 'routed');
  const rejected = await routeTask({ ...implementation, judgment: diagnosis.judgment });
  assert.equal(rejected.status, 'main_judgment_required');
  assert.equal(rejected.reason, 'model_not_allowed');
});

test('failed recovery judge requires validated main judgment and preserves the frontend tier', async () => {
  const input = { ...base, frontendPreference: 'fallback',
    task: { kind: 'fix', frontend: true, plan, uncertain: true, evidence },
    judge: async () => { throw new Error('fixture judge unavailable'); } };
  const result = await routeTask(input);
  assert.equal(result.status, 'main_judgment_required');
  assert.deepEqual(result.partial, { modelId: 'gpt-6.2-sol' });
  assert.equal((await routeTask({ ...input, judgment: { modelId: 'gpt-6.2-sol', effort: 'xhigh',
    reason: 'Reassess the frontend repair with the retained tier.' } })).status, 'routed');
  assert.equal(validateRoute({ ...input, route: { modelId: 'gpt-6-astra', effort: 'xhigh' } }).valid, false);
});

test('recovered review retains author provenance, complex-review and security floors', async () => {
  const input = { ...base, authorFamily: 'gpt', task: { kind: 'review', complexity: 'complex', security: true, evidence },
    judgment: { modelId: 'claude-opus-5-5', effort: 'xhigh', reason: 'Review recovered work with the original risk floor.' } };
  const result = await routeTask(input);
  assert.equal(result.status, 'routed');
  assert.equal(result.audit.selection.implementationFamily, 'gpt');
  for (const route of [{ modelId: 'claude-sonnet-5-5', effort: 'high' },
    { modelId: 'claude-opus-5-5', effort: 'high' }, { modelId: 'claude-opus-5-5', effort: 'max' }]) {
    assert.equal(validateRoute({ ...input, route }).valid, false);
  }
});
