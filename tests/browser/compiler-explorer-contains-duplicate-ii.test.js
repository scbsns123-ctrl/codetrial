import assert from "node:assert/strict";
import { test } from "node:test";
import {
  assertSolves,
  pinnedCase,
  rejectingLabels,
} from "./compiler-explorer-fixture.js";

const problem = "contains-duplicate-ii";

function pairSearch(nums, k) {
  return nums.some((value, i) => nums.slice(i + 1, i + k + 1).includes(value));
}

function latestIndex(nums, k) {
  const last = new Map();
  return nums.some((value, i) => {
    if (last.has(value) && i - last.get(value) <= k) return true;
    last.set(value, i);
    return false;
  });
}

function exactDistance(nums, k) {
  return (
    k > 0 &&
    nums.some((value, i) => i + k < nums.length && value === nums[i + k])
  );
}

function checkShortcut(solve, labels, name = solve.name) {
  assert.deepEqual(rejectingLabels(problem, solve), labels, name);
  for (const label of labels) {
    const row = pinnedCase(problem, label);
    assert.equal(solve(...row.input), !row.expected, name);
  }
}

test("a nearby repeat can be neither adjacent nor exactly k apart", () => {
  const closer = "repeat closer than k";
  const clamped = (nums, k) =>
    exactDistance(nums, Math.min(k, nums.length - 1));
  const endpoints = (nums, k) =>
    exactDistance(nums, k) || (k > 0 && exactDistance(nums, 1));
  checkShortcut(exactDistance, [closer, "k beyond the array"]);
  checkShortcut(clamped, [closer]);
  checkShortcut(endpoints, [closer]);
});

test("an oversized window still needs a pair of equal values", () => {
  const rejectLarge = (nums, k) => k < nums.length && pairSearch(nums, k);
  const acceptLarge = (nums, k) => k >= nums.length || pairSearch(nums, k);
  checkShortcut(rejectLarge, ["k beyond the array"]);
  checkShortcut(acceptLarge, ["k beyond distinct values"]);
});

test("nearby duplicates require the full signed value", () => {
  const skipZero = (nums, k) =>
    nums.some((v, i) => v !== 0 && nums.slice(i + 1, i + k + 1).includes(v));
  checkShortcut(skipZero, ["repeat closer than k"]);
  const absolute = (nums, k) => pairSearch(nums.map(Math.abs), k);
  checkShortcut(absolute, ["opposite values are distinct"]);
  for (const [name, mask] of [
    ["low 8 bits", 0xff],
    ["low 16 bits", 0xffff],
  ]) {
    const key = (v) => v & mask;
    const truncated = (nums, k) => latestIndex(nums.map(key), k);
    checkShortcut(truncated, ["k beyond distinct values"], name);
  }
});

test("a later repeat can be closer than the first", () => {
  function stopEarly(nums, k) {
    const i = nums.findIndex((v, j) => nums.indexOf(v) < j);
    return i >= 0 && i - nums.indexOf(nums[i]) <= k;
  }
  const firstOnly = (nums, k) =>
    nums.some((v, i) => {
      const first = nums.indexOf(v);
      return first < i && i - first <= k;
    });
  checkShortcut(stopEarly, ["adjacent duplicate"]);
  checkShortcut(firstOnly, ["adjacent duplicate"]);
});

test("nearby duplicates accept pair search and a latest-index map", () => {
  for (const solve of [pairSearch, latestIndex])
    assertSolves(problem, solve, (label) => `${solve.name} failed "${label}"`);
});
