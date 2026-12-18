"use strict";

// This calculation always uses the complete cohort, independently of table filters.
function benchmarkOrder(methods, metric, statistic) {
  const score = (m) => m.metrics[metric];
  const seconds = (m) => m.runtime[statistic];
  const ranked = [...methods].sort((a, b) => score(b) - score(a) || seconds(a) - seconds(b));
  const timeSorted = [...ranked].sort((a, b) => seconds(a) - seconds(b) || score(b) - score(a));
  const frontier = timeSorted.filter(
    (m) =>
      !timeSorted.some(
        (n) =>
          seconds(n) <= seconds(m) &&
          score(n) >= score(m) &&
          (seconds(n) < seconds(m) || score(n) > score(m)),
      ),
  );
  const bestUnderBudget = (budget) => ranked.find((m) => seconds(m) <= budget);
  return { ranked, timeSorted, frontier, bestUnderBudget };
}

if (typeof module === "object") module.exports = benchmarkOrder;
