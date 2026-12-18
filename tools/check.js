"use strict";
const assert = require("node:assert/strict");
const order = require("../benchmark.js");
const { methods, metrics, matrix } = require("../data/review-data.json");

assert.equal(methods.length, 76);
for (const m of methods) {
  assert.equal(m.runtime.seconds.length, 40);
  assert.ok(m.runtime.seconds.every((t) => t > 0 && Number.isFinite(t)));
  assert.equal(m.hyperparameter.grid > 0, !!m.config);
  for (const metric of metrics) {
    const scores = matrix.mean[metric][m.index].slice(0, 40);
    assert.equal(scores.filter(Number.isFinite).length, 40);
    const expected = scores.reduce((a, b) => a + b, 0) / 40;
    assert.ok(Math.abs(expected - m.metrics[metric]) < 1e-10);
  }
}
for (const metric of metrics) {
  for (const statistic of ["median", "average"]) {
    const { frontier, bestUnderBudget, ranked } = order(methods, metric, statistic);
    for (const m of methods) {
      const limit = m.runtime[statistic];
      const max = Math.max(
        ...methods.filter((n) => n.runtime[statistic] <= limit).map((n) => n.metrics[metric]),
      );
      assert.equal(bestUnderBudget(limit).metrics[metric], max);
      assert.equal(
        frontier.includes(m),
        m.metrics[metric] === max && bestUnderBudget(limit).runtime[statistic] === limit,
      );
    }
    assert.equal(bestUnderBudget(0), undefined);
    assert.equal(bestUnderBudget(Infinity), ranked[0]);
  }
}
const standard = order(methods, "Avg6", "median");
assert.deepEqual(
  standard.frontier.map((m) => m.id),
  ["M6", "M76", "M12", "M13", "M37", "M3", "M65", "M23", "M9"],
);
assert.equal(standard.bestUnderBudget(0.1).method, "LWGP");
assert.ok(standard.ranked.every((m, i) => m.rank === i + 1));
assert.equal(methods.filter((m) => m.config).length, 28);
assert.equal(methods.filter((m) => m.fixed < m.metrics.Avg6).length, 28);
const test = [
  [1, 2],
  [1, 2],
  [2, 2],
  [1, 1],
  [3, 3],
].map(([median, x]) => ({ runtime: { median }, metrics: { x } }));
assert.deepEqual(order(test, "x", "median").frontier, [test[0], test[1], test[4]]);
console.log("Passed common-set scores, rankings, calibration, ties and 18 frontier/budget checks.");
