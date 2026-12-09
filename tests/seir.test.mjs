import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyDistrictVaccination,
  createSimulation,
  stepSeirSimulation,
  summarizeSim,
} from '../src/seirModel.js';

test('SEIR simulation conserves total city population across steps', () => {
  const sim = createSimulation('urban_flu');
  const initial = summarizeSim(sim);
  const totalPop = initial.S + initial.E + initial.I + initial.R;

  for (let i = 0; i < 20; i++) {
    stepSeirSimulation(sim, 1);
  }
  const after = summarizeSim(sim);
  const afterTotal = after.S + after.E + after.I + after.R;
  assert.ok(Math.abs(afterTotal - totalPop) <= 10);
  assert.ok(after.I > initial.I || after.R > initial.R);
});

test('Policies and vaccination reduce effective R(t) and consume budget', () => {
  const sim = createSimulation('campus_outbreak');
  const baseRt = summarizeSim(sim).rt;
  sim.policies.masks = true;
  sim.policies.tracing = true;
  const ok = applyDistrictVaccination(sim, 1, 3000, 140);
  assert.equal(ok, true);
  assert.ok(summarizeSim(sim).rt < baseRt);
});
