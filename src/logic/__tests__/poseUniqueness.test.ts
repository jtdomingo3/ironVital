import assert from 'node:assert/strict';
import { EXERCISE_POSES } from '../../components/exercisePoses';
import { EXERCISE_LIST } from '../../data/exercises';

const seen = new Map<string, string>();

for (const ex of EXERCISE_LIST) {
  const pose = EXERCISE_POSES[ex.poseId];
  assert.ok(pose, `Missing pose config for exercise "${ex.id}" (poseId: ${ex.poseId})`);

  // Canonical fingerprint across all joint coordinates + prop flags
  const fingerprint = JSON.stringify({
    poseA: pose.poseA,
    poseB: pose.poseB,
    mat: Boolean(pose.mat),
    chair: pose.chair ? [pose.chair.x, pose.chair.seatY] : null,
    bench: pose.bench ? [pose.bench.kind, pose.bench.x1, pose.bench.y1, pose.bench.x2, pose.bench.y2] : null,
    pullUpBar: pose.pullUpBar ? [pose.pullUpBar.leftX, pose.pullUpBar.rightX, pose.pullUpBar.barY] : null,
    dumbbellMode: pose.dumbbellMode,
  });

  if (seen.has(fingerprint)) {
    assert.fail(
      `Duplicate recycled pose detected! "${ex.id}" shares exact geometry with "${seen.get(fingerprint)}"`
    );
  }
  seen.set(fingerprint, ex.id);

  // Verify props match equipment requirements
  if (ex.requiresBench) {
    assert.ok(pose.bench, `Bench exercise "${ex.id}" must render a bench prop`);
  }
  if (ex.requiresPullUpStand) {
    assert.ok(pose.pullUpBar, `Pull-up exercise "${ex.id}" must render a pullUpBar prop`);
  }
  if (!ex.requiresBench && !ex.requiresPullUpStand) {
    assert.equal(pose.bench, undefined, `Non-bench exercise "${ex.id}" must NOT render a bench prop`);
    assert.equal(pose.pullUpBar, undefined, `Non-pullup exercise "${ex.id}" must NOT render a pullUpBar prop`);
  }

  // Verify unilateral exercises support side mirroring
  if (ex.unilateral) {
    assert.equal(pose.canMirrorSide, true, `Unilateral exercise "${ex.id}" must enable canMirrorSide`);
  }
}

assert.equal(seen.size, EXERCISE_LIST.length);
console.log(`✓ poseUniqueness.test.ts passed (${EXERCISE_LIST.length} unique poses verified)`);
