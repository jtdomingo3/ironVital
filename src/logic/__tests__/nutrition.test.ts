import assert from 'node:assert/strict';
import { createEmptyNutritionLog } from '../../db/schema';
import {
  computeNutritionScore,
  MEAL_HABIT_PATTERNS,
  MEAL_IDEAS,
  NUTRITION_PILLARS,
} from '../../data/nutrition';

// 1. Six daily nutrient & recovery pillars
assert.equal(NUTRITION_PILLARS.length, 6);

// 2. 20+ everyday whole-food meals across all 4 categories
assert.ok(MEAL_IDEAS.length >= 20, `Expected >=20 meals, got ${MEAL_IDEAS.length}`);
const cats = ['breakfast', 'lunch', 'dinner', 'post_workout'] as const;
for (const c of cats) {
  const count = MEAL_IDEAS.filter((m) => m.category === c).length;
  assert.ok(count >= 4, `Category "${c}" needs at least 4 meals, got ${count}`);
}

// 3. Smart Swapper habit patterns cover all core prompts with 2–3 swaps each
assert.ok(MEAL_HABIT_PATTERNS.length >= 7);
for (const h of MEAL_HABIT_PATTERNS) {
  assert.ok(h.swaps.length >= 2 && h.swaps.length <= 3, `Habit "${h.id}" should have 2–3 swaps`);
}

// 4. Score computation
const empty = createEmptyNutritionLog('2026-03-08');
assert.equal(computeNutritionScore(empty), 0);
assert.equal(
  computeNutritionScore({
    ...empty,
    protein: true,
    healthyFats: true,
    omega3VitD: true,
    zincMagnesium: true,
  }),
  4
);

console.log(`✓ nutrition.test.ts passed (${MEAL_IDEAS.length} meals, ${MEAL_HABIT_PATTERNS.length} swapper habits)`);
