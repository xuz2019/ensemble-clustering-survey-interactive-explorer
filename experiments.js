function renderExperiments() {
  const mode = $("#analysis").value;
  const metric = state.metric;
  const a = data.analyses;
  const value = (x) => Number(x).toFixed(4);
  const p = (x) => (Number(x) < 0.0001 ? Number(x).toExponential(2) : value(x));
  const label = (m) => `${m.id} · ${m.method}`;
  $("#metric").disabled = ["tuning", "target", "scale"].includes(mode);

  function show(title, source, note, headings, rows) {
    $("#analysisTitle").textContent = title;
    $("#analysisSource").textContent = source;
    $("#analysisNote").textContent = note;
    $("#analysisTable").innerHTML = `<table>
      <thead><tr>${headings.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map((row) => `<tr>${row.map((x) => `<td>${escapeHtml(x)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>`;
  }

  if (mode === "categories") {
    show(
      `${metric} and single-run time`,
      "Fig. 5 · D1–D40",
      "Category means weight variants equally. Overall means include all 76 variants. M65, M66, M69 and M70 ran on GPU, the other 72 on CPU. Scalable methods were fastest. ResCE lowered their mean Avg6 to 0.4154 from 0.4415 for the other five.",
      ["Category", "Variants", metric, "Mean time", "Max time"],
      a.averages.map((x) => [
        x.Category,
        x.Variants,
        value(x[metric]),
        formatRuntime(x.Mean),
        formatRuntime(x.Max),
      ]),
    );
  } else if (mode === "tuning") {
    const tuned = data.methods.filter((m) => m.config).sort((x, y) => x.rank - y.rank);
    show(
      "Parameter selection · Avg6",
      "Fig. 7 · Table S4",
      "Mean Avg6 fell from 0.4595 to 0.4455 across the 28 tuned variants. Fixed settings were calibrated using labels on the same 40 datasets. This leaves label-free selection and transfer to new datasets untested. Ranks include all 76 variants. The other 48 keep their original scores.",
      ["Variant", "Tuned", "Fixed", "Change", "Tuned rank", "Fixed rank", "Configuration"],
      tuned.map((m) => [
        label(m),
        value(m.metrics.Avg6),
        value(m.fixed),
        value(m.fixed - m.metrics.Avg6),
        m.rank,
        m.fixedRank,
        m.config,
      ]),
    );
  } else if (mode === "target") {
    const offsets = ["-2", "-1", "1", "2"];
    show(
      "Change in Avg6 by target cluster count",
      "Fig. 6b · 21 matched datasets",
      "Each column changes the target relative to the reference class count K. Means use the same 21 datasets where all four offsets are available. A negative change means a lower score than at K.",
      ["Category", "K − 2", "K − 1", "K + 1", "K + 2"],
      a.averages
        .filter((x) => x.Category !== "Overall")
        .map((x) => [
          x.Category,
          ...offsets.map((offset) =>
            value(
              a.target_k.find(
                (y) => y.Scope === "CommonOffsets" && y.Category === x.Category && y.Offset === offset,
              ).MeanShift,
            ),
          ),
        ]),
    );
  } else if (mode === "noise") {
    show(
      `${metric} by generator and label corruption`,
      "Tables S6–S7 · D1–D40",
      "The first three columns use clean partitions. Percentages give the share of base k-means assignments randomly corrupted. All settings cover the same 3,040 variant–dataset pairs.",
      ["Category", "K-means", "Spectral", "GMM", "10%", "20%", "40%", "80%"],
      a.averages.map((x) => [
        x.Category,
        ...["km", "sp", "gm", "n10", "n20", "n40", "n80"].map((setting) =>
          value(a.category_metrics.find((y) => y.Category === x.Category && y.Setting === setting)[metric]),
        ),
      ]),
    );
  } else if (mode === "variation") {
    show(
      `Run-to-run variation · ${metric}`,
      "Table S8 · 17,600 runs",
      "For each dataset we computed sample SD over ten runs, then averaged the 40 SDs. Only 44 variants have complete logs. The other 32 contribute to the mean scores and paired tests.",
      ["Variant", "Category", "Mean score", "Mean SD"],
      data.methods
        .filter((m) => m.sd)
        .sort((x, y) => x.sd[metric] - y.sd[metric])
        .map((m) => [label(m), m.category, value(m.metrics[metric]), value(m.sd[metric])]),
    );
  } else if (mode === "paired") {
    const test = a.friedman.find((x) => x.Metric === metric);
    show(
      `Paired comparisons · ${metric}`,
      "Table S9 · D1–D40",
      `Friedman Q = ${value(test.Q)}, p = ${p(test.p)}. Each dataset contributes one mean per category using all 76 variants. Two-sided Wilcoxon signed-rank tests use Holm correction across 21 pairs for this metric. Wins and losses refer to the first category.`,
      ["Comparison", "Wins", "Losses", "Ties", "Median Δ", "Raw p", "Holm p"],
      a.wilcoxon
        .filter((x) => x.Metric === metric)
        .map((x) => [`${x.A} vs. ${x.B}`, x.W, x.L, x.T, value(x.median), p(x.p), p(x.Holm)]),
    );
  } else if (mode === "input") {
    const ids = unique(a.input_comparison.map((row) => row.ID));
    show(
      `Indicators and original features · ${metric}`,
      "Table S10 · 2,400 runs per input",
      "M67 and M68 train their encoders in both arms. The main benchmark uses only their consensus modules. Differences are features minus indicators for these specific implementations.",
      ["Variant", "Indicators", "Features", "Difference"],
      ids.map((id) => [
        id === "Mean" ? "Mean" : label(data.methods.find((m) => m.id === id)),
        ...["Ind", "Feat", "Delta"].map((mode) =>
          value(a.input_comparison.find((x) => x.ID === id && x.Mode === mode)[metric]),
        ),
      ]),
    );
  } else if (mode === "scale") {
    const keys = Object.keys(a.scalability[0]).slice(2);
    show(
      "Consensus time in seconds",
      "Fig. S4 · 20 base partitions",
      "One run per dataset and implementation. All six finished on TB1M, the largest dataset tested. Sample size, class count and partition structure vary together. These times do not establish capacity limits.",
      ["Dataset", "Samples", ...keys.map((key) => key.replace(" (s)", ""))],
      a.scalability.map((x) => [x.Dataset, formatCount(x.N), ...keys.map((key) => formatNumber(x[key], 3))]),
    );
  }
}
