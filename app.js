"use strict";

const $ = (q, node = document) => node.querySelector(q);
const $$ = (q, node = document) => Array.from(node.querySelectorAll(q));
const escapeHtml = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const unique = (xs) => [...new Set(xs)];
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const fmt = (v, n = 4) => (v == null ? "NA" : Number(v).toFixed(n));
const formatCount = (v) => Number(v).toLocaleString("en-US");
const formatNumber = (v, n) => Number(v).toLocaleString("en-US", { maximumFractionDigits: n });
const formatRuntime = (s) => (s == null ? "NA" : `${Number(s) < 0.01 ? fmt(s, 5) : fmt(s, 3)} s`);
const ico = {
  down: "M6 9l6 6 6-6",
  close: "M6 6l12 12M6 18 18 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  book: "M12 6C8 3 6 4 2 4v15c4-1 6-1 10 1 4-2 6-2 10-1V4c-4 0-6-1-10 2v14",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  data: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  layers: "m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5",
  repeat: "M3 11a9 9 0 0 1 15-6l2 2m0-5v5h-5m6 6a9 9 0 0 1-15 6l-2-2m5 0H4v5",
  search: "M17 10.5a6.5 6.5 0 1 0-13 0 6.5 6.5 0 1 0 13 0M16 16l5 5",
  sort: "M8 20V4L4 8m12-4v16l4-4",
  up: "M12 20V4l-6 6m6-6 6 6",
  desc: "M12 4v16l6-6m-6 6-6-6",
  plus: "M5 12h14M12 5v14",
  tick: "M4 12l5 5L20 6",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.2",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2",
  target: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  github:
    "M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.86c-2.78.61-3.36-1.18-3.36-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.64-1.34-2.22-.25-4.56-1.11-4.56-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.86v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z",
};
function icon(key) {
  return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="${key === "github" ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${key === "github" ? 0 : 1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${ico[key]}"/></svg>`;
}
$$("[data-icon]").forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
const categories = {
  "CA matrix-based": ["CA matrix", "#6550ed"],
  "Graph-based": ["Graph", "#2585de"],
  "Probabilistic & statistical": ["Probabilistic", "#eb9142"],
  "Weighting-based": ["Weighting", "#0eaf9a"],
  "Uncertainty-based": ["Uncertainty", "#e45d91"],
  "Representation enhancement": ["Representation", "#a456cf"],
  "Scalable ensemble": ["Scalable", "#89a829"],
};
const titles = {
  overview: "Ensemble clustering benchmark",
  runtime: "Runtime analysis",
  tuning: "Hyperparameter analysis",
  pareto: "Pareto frontier",
  datasets: "Dataset browser",
  heatmap: "Score heatmap",
  experiments: "Supplementary analyses",
};
let data, selected, ranked, frontier, timeSorted, exportRows;
const state = {
  view: "overview",
  metric: "Avg6",
  timing: "median",
  sort: "rank",
  dir: 1,
  budget: 0.1,
  dataset: 0,
  compare: new Set(),
  heat: new Set(Array.from({ length: 40 }, (_, i) => i)),
  analysis: "categories",
};
const score = (m) => m.metrics[state.metric];
const time = (m) => m.runtime[state.timing];
const rank = (m) => 1 + ranked.filter((x) => score(x) > score(m)).length;
const byId = (id) => data.methods.find((m) => m.id === id);
const cell = (m, j, kind = "mean") => data.matrix[kind][state.metric][m.index][j];
const tint = (m) => categories[m.category][1];
const dot = (c) => `<span class="dot" style="--dot:${c}"></span>`;
const opts = (list, value) =>
  list
    .map(
      ([v, t]) =>
        `<option value="${escapeHtml(v)}" ${v === value ? "selected" : ""}>${escapeHtml(t)}</option>`,
    )
    .join("");
const notice = (msg) => `<p class="note">${msg}</p>`;
const capital = (str) => str[0].toUpperCase() + str.slice(1);
const methodName = (m) => `<b>${escapeHtml(m.method)}</b> <span class="id">${m.id}</span>`;
const selectButton = (m) => `<button class="method" data-detail="${m.id}">${methodName(m)}</button>`;
const timed = () => ["overview", "pareto", "runtime"].includes(state.view);
const isFront = (m) => frontier.includes(m);
const variants = () => (state.view === "pareto" ? frontier : data.methods);

let findBest;
function compute() {
  ({
    ranked,
    frontier,
    timeSorted,
    bestUnderBudget: findBest,
  } = benchmarkOrder(data.methods, state.metric, state.timing));
}
function initPage() {
  const route = location.hash.slice(1);
  state.view = Object.hasOwn(titles, route) ? route : "overview";
  state.sort = { runtime: "time", pareto: "time", tuning: "loss", datasets: "dataset" }[state.view] || "rank";
  state.dir = ["loss", "dataset"].includes(state.sort) ? -1 : 1;
  for (const id of ["search", "category", "device", "dimension"]) $("#" + id).value = "";
  $("#metric").disabled = state.view === "tuning";
  if (state.view === "tuning") state.metric = "Avg6";
  $("#metric").value = state.metric;
  $("#title").textContent = titles[state.view];
  document.title = titles[state.view] + " · Ensemble Explorer";
  $$("nav a, #moreMenu a").forEach((a) => a.classList.toggle("active", a.hash === "#" + state.view));
  $("#more").classList.toggle("active", !!$("#moreMenu a.active"));
  const extended = ["datasets", "heatmap"].includes(state.view);
  $("#facts").innerHTML = [
    [
      "data",
      extended
        ? "86 datasets"
        : state.view === "experiments"
          ? "Supplementary results"
          : "40 shared datasets",
    ],
    ["layers", "76 variants"],
    ["repeat", extended || state.view === "experiments" ? "61 papers" : "10 trials per score"],
  ]
    .map(([key, label]) => `<span>${icon(key)}${label}</span>`)
    .join("");
  $("#board").hidden = ["heatmap", "experiments"].includes(state.view);
  $("#dimension").hidden = state.view !== "tuning";
  $("#device").hidden = state.view === "tuning";
  $("#visual").hidden = extended;
  $("#board .boardHead").append($(".filters.main"));
  $("#extras").innerHTML = "";
  $("#visual").innerHTML = "";
  render();
  window.scrollTo(0, 0);
}
function render() {
  compute();
  if (state.view === "pareto") selected = bestUnderBudget() || frontier[0];
  if (timed()) {
    $("#visual").innerHTML = `<article class="panel plot">
      <div class="chartHead">
        <h2>${state.view === "runtime" ? "Runtime distribution" : "Performance vs. runtime"}</h2>
        <div class="toggle" aria-label="Runtime statistic">${["median", "average"].map((k) => `<button data-time="${k}" aria-pressed="${state.timing === k}">${k === "average" ? "Mean" : "Median"}</button>`).join("")}</div>
      </div>
      <div id="chart"></div><div class="legend" id="legend"></div></article><aside id="spot"></aside>`;
    if (state.view === "runtime") runtimeChart();
    else scatter();
    spotlight();
    $("#extras").innerHTML =
      state.view === "pareto" ? budgetControl() : state.view === "runtime" ? runtimeNote() : "";
  } else if (state.view === "tuning") tuning();
  else if (state.view === "datasets") datasetPanel();
  else if (state.view === "heatmap") heatmap();
  else analyses();
  if (!$("#board").hidden) table();
  compareBar();
}
const timingName = () => (state.timing === "average" ? "Mean" : "Median");
function legend() {
  $("#legend").innerHTML = Object.entries(categories)
    .map(
      ([name, [short, c]]) =>
        `<button data-cat="${escapeHtml(name)}" title="Filter leaderboard by ${escapeHtml(name)}" aria-pressed="${$("#category").value === name}">${dot(c)}${short}</button>`,
    )
    .join("");
}
function scatter() {
  const w = Math.max(265, $("#chart").clientWidth),
    mobile = w < 530;
  const h = mobile ? 265 : 280,
    left = mobile ? 40 : 52,
    right = w - 20,
    top = 23,
    bottom = h - 49;
  const min = Math.floor(score(ranked.at(-1)) * 20) / 20,
    max = Math.ceil(score(ranked[0]) * 20) / 20;
  const sx = (v) => left + ((Math.log10(v) + 2) / 5) * (right - left);
  const sy = (v) => top + ((max - v) / (max - min)) * (bottom - top);
  const x = (m) => sx(time(m)),
    y = (m) => sy(score(m));
  let grid = "";
  for (let t = -2; t <= 3; t++) {
    const k = sx(10 ** t);
    grid += `<path class="grid" d="M${k} ${top}V${bottom}"/><text x="${k}" y="${bottom + 18}" text-anchor="middle">${10 ** t}</text>`;
  }
  for (let i = 0; i <= Math.round((max - min) * 20); i++) {
    const v = min + i / 20,
      k = sy(v);
    grid += `<path class="grid" d="M${left} ${k}H${right}"/><text x="${left - 10}" y="${k + 4}" text-anchor="end">${fmt(v, 2)}</text>`;
  }
  const line = frontier.map((m, i) => `${i ? "L" : "M"}${x(m)} ${y(m)}`).join(" ");
  const points = [...ranked].sort((a, b) => Number(isFront(a)) - Number(isFront(b)));
  const labels = [];
  const pinned = [selected, ranked[0], ...frontier.slice().reverse(), timeSorted.at(-1)];
  for (const m of unique(pinned)) {
    const width = m.method.length * 7 + 12;
    if (labels.length >= (mobile ? 3 : 6)) break;
    const px = x(m),
      py = y(m);
    for (const [tx, ty] of [
      [px - width / 2, py - 14],
      [px + 10, py + 4],
      [px - width - 10, py + 4],
      [px - width / 2, py + 23],
    ]) {
      if (tx < left - 5 || tx + width > w || ty < 11 || ty > bottom) continue;
      if (labels.some((l) => Math.abs(l.ty - ty) < 20 && l.tx + l.width + 5 > tx && l.tx < tx + width + 5))
        continue;
      if (
        points.some(
          (n) => n !== m && x(n) > tx - 6 && x(n) < tx + width + 6 && y(n) > ty - 16 && y(n) < ty + 8,
        )
      )
        continue;
      labels.push({ tx, ty, width, m });
      break;
    }
  }
  $("#chart").classList.toggle("frontierMode", state.view === "pareto");
  $("#chart").innerHTML = `<div class="axisTitle">${state.metric} ↑ · D1–D40</div>
    <div class="frontKey"><i></i>Pareto frontier <b>${frontier.length}</b></div>
    <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" aria-label="${state.metric} by ${timingName().toLowerCase()} runtime for 76 variants">
    ${grid}
    <path d="${line}" fill="none" stroke="#6251e6" stroke-width="2" stroke-dasharray="5 4"/>
    ${state.view === "pareto" ? `<rect x="${left}" y="${top}" width="${sx(state.budget) - left}" height="${bottom - top}" fill="#6650ed" opacity=".04"/><path d="M${sx(state.budget)} ${top}V${bottom}" stroke="#d78532" stroke-width="1.6" stroke-dasharray="3 3"/>` : ""}
    ${points
      .map(
        (
          m,
        ) => `<g transform="translate(${x(m)} ${y(m)})" data-pick="${m.id}" role="button" tabindex="0" aria-label="Select ${m.method} · ${fmt(score(m))} · ${formatRuntime(time(m))}" class="point ${m === selected ? "chosen" : ""} ${isFront(m) ? "efficient" : ""}">
      <circle class="halo" r="10" fill="${tint(m)}" fill-opacity=".15" stroke="${tint(m)}" stroke-width="1.4"/>
      <circle r="${isFront(m) ? 5.8 : 4.6}" fill="${tint(m)}" fill-opacity="${isFront(m) ? 1 : 0.8}" stroke="white" stroke-width="1.2"/>
    </g>`,
      )
      .join("")}
    ${labels.map(({ tx, ty, width, m }) => `<text class="annotation" x="${tx + width / 2}" y="${ty}" text-anchor="middle">${m.method}</text>`).join("")}
    <text x="${(left + right) / 2}" y="${h - 4}" text-anchor="middle" class="axis">${timingName()} runtime (s) · log scale</text></svg>`;
  legend();
}

// Project a rippled surface into the upper corner of the variant card.
function mesh() {
  let paths = "";
  const xyz = (u, v) => [
    u * 214 + v * 105 - 33,
    88 + v * 83 - 46 * Math.sin(u * 4.6 + v * 3.5) - 52 * u - 25 * Math.cos(3 * v + u * 2),
  ];
  for (let j = 0; j <= 37; j++) {
    for (const cross of [false, true]) {
      let path = "";
      for (let i = 0; i <= 58; i++) {
        const [x, y] = cross ? xyz(j / 37, i / 58) : xyz(i / 58, j / 37);
        path += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths += `<path opacity="${cross ? 0.48 : 0.95}" d="${path}"/>`;
    }
  }
  return `<svg class="mesh" viewBox="0 0 260 170" aria-hidden="true">
    <defs><linearGradient id="wave"><stop stop-color="#a898ff" stop-opacity="0"/><stop offset=".55" stop-color="#b9b1ff"/><stop offset="1" stop-color="#53dced"/></linearGradient></defs>
    <g stroke="url(#wave)" stroke-width=".75" fill="none">${paths}</g></svg>`;
}
const illustration = mesh();
function spotlight() {
  const m = selected,
    speed = state.view === "runtime";
  const vals = speed ? m.runtime.seconds : Array.from({ length: 40 }, (_, j) => cell(m, j));
  const max = Math.max(...vals),
    min = Math.min(0, ...vals);
  const scale = (v) =>
    speed
      ? Math.log10(v / Math.min(...vals) + 1) / Math.log10(max / Math.min(...vals) + 1)
      : (v - min) / (max - min);
  const bars = vals
    .map(
      (v, i) =>
        `<span data-tip="${escapeHtml(data.datasets[i].label)} · ${speed ? formatRuntime(v) : fmt(v)}" style="height:${Math.max(3, 100 * scale(v))}%"></span>`,
    )
    .join("");
  const stats = [
    [state.metric, fmt(score(m))],
    ["Global rank", `#${rank(m)} <small>/ 76</small>`],
    [timingName() + " time", formatRuntime(time(m))],
    ["Tuned params", m.hyperparameter.count],
  ];
  $("#spot").innerHTML = `${illustration}<div class="spotContent">
    <div class="kicker">${icon("target")} ${state.view === "pareto" && m === bestUnderBudget() ? "Best within budget" : "Selected variant"}</div>
    <h2>${m.method} <small>${m.id}</small></h2>
    <div class="tagline">${dot(tint(m))}${escapeHtml(m.category)}${isFront(m) ? '<span class="check">✓ Pareto</span>' : ""}</div>
    <div class="spotStats">${stats.map(([k, v]) => `<div><span>${k}</span><strong>${v}</strong></div>`).join("")}</div>
    <div class="stripTitle"><span>${speed ? "Single-run time · log scale" : state.metric + " by dataset"}</span><span>D1 – D40</span></div>
    <div class="bars">${bars}</div>
    <button data-detail="${m.id}">View variant details ${icon("right")}</button>
  </div>`;
}
function runtimeChart() {
  const groups = Object.entries(categories)
    .map(([category, [name, color]]) => {
      const members = timeSorted.filter((m) => m.category === category);
      return { name, color, members, mean: avg(members.map(time)) };
    })
    .sort((a, b) => a.mean - b.mean);
  const pos = (t) => (100 * (Math.log10(t) + 2)) / 5;
  $("#chart").innerHTML =
    `<div class="runtimeLabel"><span>Category</span><span>${timingName()} seconds · log scale</span><span>Group mean</span></div>
    <div class="ranges">${groups
      .map(
        ({ name, color, members, mean }) => `<div class="rangeRow">
      <b>${name}</b><div class="track">
      <span class="range" style="background:${color};left:${pos(time(members[0]))}%;width:${pos(time(members.at(-1))) - pos(time(members[0]))}%"></span>
      ${members.map((m) => `<button aria-label="Select ${m.method}" class="pin ${selected === m ? "marked" : ""}" style="left:${pos(time(m))}%;background:${color}" data-pick="${m.id}"></button>`).join("")}</div>
      <strong>${fmt(mean, 3)} s</strong></div>`,
      )
      .join("")}
      <div class="rangeRow"><b></b><div class="ticks">${[0.01, 0.1, 1, 10, 100, 1000].map((n, i) => `<span style="left:${20 * i}%">${n}</span>`).join("")}</div></div></div>`;
  $("#legend").innerHTML =
    `<span>Each point represents one variant. Lines span the fastest and slowest in each category.</span>`;
}
function runtimeNote() {
  return `<div class="callout">${icon("clock")}<span><b>Single-run timings.</b> Each variant has 40 measurements. M65, M66, M69 and M70 ran on GPU, the other 72 on CPU. Select a variant to inspect all 40 times.</span>
    <button class="link" data-analysis="scale">Million-sample test ↗</button></div>`;
}
function bestUnderBudget() {
  return findBest(state.budget);
}
function budgetControl() {
  const m = bestUnderBudget();
  return `<section class="panel budget"><div><label for="limit">${timingName()} runtime budget</label>
    <strong id="budgetValue">${formatRuntime(state.budget)}</strong></div>
    <div class="slider"><input type="range" id="limit" style="--progress:${20 * (2 + Math.log10(state.budget))}%" min="-2" max="3" step=".005" value="${Math.log10(state.budget)}" aria-valuetext="${formatRuntime(state.budget)}">
    <div><span>0.01 s</span><span>1,000 s</span></div></div>
    <div id="best">${m ? `<span>Highest ${state.metric} within budget</span><strong>${m.method} · ${fmt(score(m))}</strong>` : "No variant within this budget."}</div></section>`;
}
function tuning() {
  const tuned = ranked.filter((m) => m.config);
  const stats = [0, 1, 2, 3].map((n) => {
    const group = ranked.filter((m) => m.hyperparameter.count === n);
    return { n, count: group.length, value: avg(group.map(score)) };
  });
  const before = avg(tuned.map(score)),
    after = avg(tuned.map((m) => m.fixed));
  $("#visual").innerHTML = `<article class="panel tune"><h2>Score by search dimension</h2>
    <p>Mean Avg6 across variants grouped by the number of tuned hyperparameters.</p>
    ${stats.map((g) => `<button class="dimension" data-dim="${g.n}"><span>${g.n === 0 ? "No search" : g.n + " tuned"}</span><span class="barTrack"><i style="width:${g.value * 180}%"></i></span><b>${fmt(g.value)}</b><small>n = ${g.count}</small></button>`).join("")}
    ${notice("Select a row to filter the table. The three-parameter group contains only M16.")}</article>
    <aside id="spot" class="impact">${illustration}<div class="spotContent">
      <div class="kicker">${icon("layers")} 28 tuned variants</div>
      <h2>${fmt(after - before)}</h2><div class="tagline">Mean change in Avg6</div>
      <div class="impactRow">${[
        ["Per dataset", before],
        ["Fixed", after],
      ]
        .map(([l, v]) => `<div><span>${l}</span><strong>${fmt(v)}</strong></div>`)
        .join(icon("right"))}</div>
      <p>Single global configurations calibrated over D1–D40 quantify the impact of removing per-dataset hyperparameter tuning.</p>
      <button data-analysis="tuning">Inspect fixed settings ${icon("right")}</button></div></aside>`;
}
function datasetPanel() {
  const d = data.datasets[state.dataset];
  const n = ranked.filter((m) => cell(m, state.dataset) != null).length;
  $("#extras").innerHTML = `<section class="panel dataset">
    <select aria-label="Dataset" id="dataset">${opts(
      data.datasets.map((x, j) => [j, x.label]),
      state.dataset,
    )}</select>
    ${[
      ["Samples", d.instances],
      ["Features", d.features],
      ["Classes", d.classes],
      ["Scored", n + "/76"],
      ["Missing", 76 - n],
    ]
      .map(([k, v]) => `<div><span>${k}</span><b>${typeof v === "number" ? formatCount(v) : v}</b></div>`)
      .join("")}
    <span class="badge">${state.dataset < 40 ? "Common set" : "Extended set"}</span></section>`;
}
function heatmap() {
  const js = [...state.heat].sort((a, b) => a - b);
  const rows = filtered(ranked);
  if (!$(".heatTools")) {
    $("#extras").innerHTML =
      `<article class="panel heat"><div class="boardHead"><h2>${state.metric} by dataset</h2><div class="filters">
    <button class="secondary" data-set="40">D1–D40</button><button class="secondary" data-set="86">All 86</button>
    <button class="secondary" data-action="choose">Choose datasets (${js.length})</button></div></div>
    <div class="heatTools"></div>
    <div class="scroll"></div>
    ${notice("Darker cells indicate higher scores. NA means missing. Rows follow the common-set ranking. Choose a column heading to open its dataset.")}</article>`;
    $(".heatTools").append($(".filters.main"));
  }
  $(".heat h2").textContent = state.metric + " by dataset";
  $(".heat [data-action=choose]").textContent = `Choose datasets (${js.length})`;
  $(".heat .scroll").innerHTML = rows.length
    ? `<table><thead><tr><th>Variant</th>${js.map((j) => `<th><button data-dataset="${j}" title="${escapeHtml(data.datasets[j].label)}">D${j + 1}</button></th>`).join("")}</tr></thead>
    <tbody>${rows
      .map(
        (m) =>
          `<tr><td>${selectButton(m)}</td>${js
            .map((j) => {
              const v = cell(m, j);
              return `<td data-tip="${m.method} · ${escapeHtml(data.datasets[j].label)} · ${fmt(v)}" style="background:${v == null ? "#f3f4f8" : `hsl(248 70% ${98 - Math.max(0, v) * 60}%)`};color:${v > 0.58 ? "white" : "#24234c"}">${fmt(v, 3)}</td>`;
            })
            .join("")}</tr>`,
      )
      .join("")}</tbody></table>`
    : '<div class="empty">No matches. <button class="link" data-action="clear">Reset filters</button></div>';
  exportRows = [
    ["ID", "Variant", ...js.map((j) => data.datasets[j].label)],
    ...rows.map((m) => [m.id, m.method, ...js.map((j) => cell(m, j))]),
  ];
}
function analyses() {
  const list = [
    ["categories", "Category scores and runtime"],
    ["tuning", "Fixed vs. per-dataset tuning"],
    ["target", "Target cluster count"],
    ["noise", "Base generators and noise"],
    ["variation", "Run-to-run variation"],
    ["paired", "Paired category tests"],
    ["input", "Indicators vs. features"],
    ["scale", "Scalability up to one million"],
  ];
  $("#extras").innerHTML = `<article class="panel supplement">
    <div class="boardHead"><h2 id="analysisTitle"></h2><span id="analysisSource"></span><select aria-label="Analysis" id="analysis">${opts(list, state.analysis)}</select></div>
    <p class="note" id="analysisNote"></p><div class="scroll" id="analysisTable"></div></article>`;
  renderExperiments();
  exportRows = $$("#analysisTable tr").map((row) => Array.from(row.cells, (c) => c.textContent));
}

function filtered(list) {
  const cat = $("#category").value,
    device = $("#device").value,
    q = $("#search").value.trim().toLowerCase();
  const dim = $("#dimension").value;
  return list.filter(
    (m) =>
      (!cat || cat === m.category) &&
      (!device || device === m.runtime.device) &&
      (!dim || (dim === "tuned" ? m.config : +dim === m.hyperparameter.count)) &&
      (/^m\d+$/i.test(q)
        ? m.id.toLowerCase() === q
        : [
            m.id,
            m.method,
            m.category,
            m.bigCategory,
            m.paperTitle,
            m.venue,
            m.year,
            m.citationKey,
            m.parameterSetup,
          ]
            .join(" ")
            .toLowerCase()
            .includes(q)),
  );
}
function compareButton(m) {
  const on = state.compare.has(m.id);
  return `<button class="add" data-compare="${m.id}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Compare"} ${m.method}" title="${on ? "Remove from comparison" : "Add to comparison"}" ${!on && state.compare.size >= 4 ? "disabled" : ""}>${icon(on ? "tick" : "plus")}</button>`;
}
function table() {
  const view = state.view,
    dataset = view === "datasets",
    tuningView = view === "tuning",
    j = state.dataset;
  const headers = {
    rank: "Rank",
    method: "Variant",
    category: "Category",
    score: state.metric,
    time: timingName() + " time",
    params: "Tuned params",
    device: "Device",
    pareto: "Pareto",
    loss: "Avg6 drop",
    fixed: "Fixed Avg6",
    fixedRank: "Fixed rank",
    grid: "Grid size",
    min: "Min",
    max: "Max",
    other: state.timing === "median" ? "Mean" : "Median",
    dataset: state.metric,
    sd: "Run SD",
    seconds: "Time",
    common: "D1–D40 mean",
  };
  const cols = {
    overview: ["rank", "method", "category", "score", "time", "params", "device", "pareto"],
    pareto: ["rank", "method", "category", "score", "time", "params", "device"],
    runtime: ["method", "category", "device", "time", "other", "min", "max", "score"],
    tuning: ["rank", "method", "params", "grid", "score", "fixed", "loss", "fixedRank"],
    datasets: ["rank", "method", "category", "dataset", "sd", "seconds", "common"],
  }[view];
  const target = variants(),
    rows = filtered(target);
  const values = (m) => ({
    rank: dataset
      ? cell(m, j) == null
        ? null
        : 1 + ranked.filter((x) => cell(x, j) != null && cell(x, j) > cell(m, j)).length
      : rank(m),
    method: m.method,
    category: m.category,
    score: score(m),
    time: time(m),
    params: m.hyperparameter.count,
    device: m.runtime.device,
    pareto: +isFront(m),
    fixed: m.fixed,
    fixedRank: m.fixedRank,
    loss: score(m) - m.fixed,
    grid: m.hyperparameter.grid,
    min: Math.min(...m.runtime.seconds),
    max: Math.max(...m.runtime.seconds),
    other: state.timing === "median" ? m.runtime.average : m.runtime.median,
    dataset: cell(m, j),
    sd: cell(m, j, "std"),
    seconds: m.runtime.seconds[j],
    common: score(m),
  });
  const map = new Map(rows.map((m) => [m, values(m)]));
  rows.sort((a, b) => {
    const u = map.get(a)[state.sort],
      v = map.get(b)[state.sort];
    if (u == null || v == null) return Number(u == null) - Number(v == null);
    return state.dir * (typeof u === "string" ? u.localeCompare(v) : u - v) || rank(a) - rank(b);
  });
  const names = {
    overview: "Leaderboard",
    runtime: "Runtime breakdown",
    tuning: "Tuned vs. fixed",
    pareto: "Frontier variants",
    datasets: data.datasets[j].label,
  };
  $("#tableTitle").textContent = names[view];
  $("#count").textContent =
    rows.length === target.length ? `${rows.length} variants` : `${rows.length} of ${target.length}`;
  function show(m, key) {
    const v = map.get(m)[key];
    if (key === "method") return selectButton(m);
    if (key === "category") return `${dot(tint(m))}${escapeHtml(m.category)}`;
    if (key === "rank") return v == null ? "—" : `<span class="rank ${v <= 3 ? "top" : ""}">${v}</span>`;
    if (key === "pareto")
      return v ? '<span class="badge green">Frontier</span>' : '<span class="muted">—</span>';
    if (key === "device") return `<span class="device">${v}</span>`;
    if (["seconds", "min", "max", "time", "other"].includes(key)) return formatRuntime(v);
    if (["score", "dataset"].includes(key))
      return v == null
        ? "NA"
        : `<span class="score">${fmt(v)} <i class="barTrack"><i style="width:${Math.max(0, (100 * v) / (dataset ? 1 : score(ranked[0])))}%"></i></i></span>`;
    if (["common", "sd", "fixed"].includes(key)) return fmt(v);
    if (key === "loss") return m.config ? `<span class="negative">${fmt(v)}</span>` : "—";
    if (key === "grid" && !v) return "—";
    return v;
  }
  $("#results").innerHTML = rows.length
    ? `<table><thead><tr>${cols
        .map(
          (
            k,
          ) => `<th aria-sort="${state.sort === k ? (state.dir === 1 ? "ascending" : "descending") : "none"}">
    <button data-sort="${k}">${headers[k]}${icon(state.sort === k ? (state.dir === 1 ? "up" : "desc") : "sort")}</button></th>`,
        )
        .join("")}<th>Compare</th></tr></thead>
    <tbody>${rows.map((m) => `<tr data-row="${m.id}" class="${m === selected && timed() ? "selected" : ""}">${cols.map((k) => `<td>${show(m, k)}</td>`).join("")}<td>${compareButton(m)}</td></tr>`).join("")}</tbody></table>`
    : `<div class="empty">No variants match these filters. <button class="link" data-action="clear">Reset filters</button></div>`;
  const notes = {
    overview:
      "Ranks use unrounded means on D1–D40 across all 3,040 variant–dataset pairs. Consistent with Section 7.4, M9 and M23 are sensitive to sample ordering on class-ordered datasets.",
    runtime:
      "Runtime columns summarize one timed run on each shared dataset. Times are in seconds. Scores average ten trials.",
    tuning:
      "Grid size counts candidate configurations. Fixed ranks cover all 76 variants (the 48 untuned variants retain their baseline scores), with each global configuration calibrated over D1–D40.",
    pareto:
      "No other variant is as fast and as accurate with a strict improvement in at least one objective. The budget highlights a choice without changing the frontier.",
    datasets:
      "Ranks use available scores on this dataset. NA denotes missing results. Ten-run SD covers 44 variants on D1–D40. Runtime is available on D1–D40 only.",
  };
  $("#tableNote").textContent = notes[view];
  exportRows = [
    ["ID", ...cols.map((k) => headers[k]), "Venue", "Year", "Paper"],
    ...rows.map((m) => [m.id, ...cols.map((k) => map.get(m)[k]), m.venue, m.year, m.paperTitle]),
  ];
  $$("[data-cat]").forEach((el) =>
    el.setAttribute("aria-pressed", String($("#category").value === el.dataset.cat)),
  );
  $$("[data-dim]").forEach((el) =>
    el.setAttribute("aria-pressed", String($("#dimension").value === el.dataset.dim)),
  );
  const visible = new Set(filtered(data.methods));
  $$(".point,.pin").forEach((el) => el.classList.toggle("dimmed", !visible.has(byId(el.dataset.pick))));
}
function setup(m) {
  const tokens = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    theta: "θ",
    lambda: "λ",
    eta: "η",
    phi: "φ",
    mu: "μ",
    tau: "τ",
    ldots: "…",
    times: "×",
    in: " ∈ ",
    min: "min",
    max: "max",
    log: "log",
    lfloor: "⌊",
    rfloor: "⌋",
    sqrt: "√",
  };
  return escapeHtml(m.parameterSetup)
    .replaceAll("$", "")
    .replace(/\\([a-z]+)/g, (_, k) => tokens[k] || k)
    .replace(/\\([{}])/g, "$1")
    .replace(/\^\{([^}]+)\}|\^(\d|[ij])/g, "<sup>$1$2</sup>")
    .replace(/_\{([^}]+)\}|_(\d)/g, "<sub>$1$2</sub>")
    .replace(/√\{(\w+)\}/g, "√$1");
}
function dialog(title, content, large = false) {
  $("#dialogTitle").textContent = title;
  $("#detail").innerHTML = content;
  $("dialog").classList.toggle("large", large);
  if (!$("dialog").open) $("dialog").showModal();
  $("#detail").scrollTop = 0;
}
function methodDetail(m) {
  const classification = `${dot(tint(m))}${escapeHtml(m.category)} · ${escapeHtml(m.venue)} ${m.year}`;
  const notes = ["M9", "M23"].includes(m.id)
    ? "Consistent with Section 7.4 of the paper, this variant is sensitive to sample ordering on class-ordered datasets."
    : "";
  dialog(
    `${m.method} · ${m.id}`,
    `<p>${classification}</p>
    <a class="paper" href="${escapeHtml(m.link)}" target="_blank" rel="noopener">${escapeHtml(m.paperTitle)} ↗</a>
    <div class="detailStats">${[
      ["Global rank", "#" + rank(m)],
      ["Mean", formatRuntime(m.runtime.average)],
      ["Median", formatRuntime(m.runtime.median)],
      ["Device", m.runtime.device],
    ]
      .map(([k, v]) => `<div>${k}<b>${v}</b></div>`)
      .join("")}</div>
    <h3>Common set · D1–D40</h3>
    <div class="metricGrid">${data.metrics.map((k) => `<div>${k}<b>${fmt(m.metrics[k])}</b></div>`).join("")}</div>
    ${notes ? notice(notes) : ""}
    <h3>Hyperparameters · ${m.hyperparameter.count} tuned</h3>
    <p>${setup(m)}</p>
    ${m.config ? `<p>${m.hyperparameter.grid} candidate positions · Fixed configuration ${escapeHtml(m.config)}<br>Fixed Avg6 ${fmt(m.fixed)} · Rank ${m.fixedRank} of 76</p>` : ""}
    <h3>Extended benchmark</h3>
    <p>${m.completed} of 86 complete (${fmt((100 * m.completed) / 86, 1)}%) · Available-case ${state.metric} ${fmt(m.available[state.metric])}. This mean uses all completed datasets.</p>
    <h3>Shared datasets</h3><div class="scroll"><table><thead><tr><th>Dataset</th><th>${state.metric}</th><th>SD</th><th>Time</th></tr></thead>
    <tbody>${data.datasets
      .slice(0, 40)
      .map(
        (d, i) =>
          `<tr><td>${escapeHtml(d.label)}</td><td>${fmt(cell(m, i))}</td><td>${fmt(cell(m, i, "std"))}</td><td>${formatRuntime(m.runtime.seconds[i])}</td></tr>`,
      )
      .join("")}</tbody></table></div>`,
  );
}
function protocol() {
  dialog(
    "Benchmark protocol",
    `<h3>One common set</h3>
    <p>All 76 variants from 61 papers completed the shared 40-dataset benchmark (D1–D40, 3,040 matched scores), and 54 variants completed all 86 datasets (D1–D86). Extended-set scores are available for inspection without affecting the common-set ranking.</p>
    <h3>Scores and selection</h3>
    <p>Each trial draws 20 of 100 candidate k-means partitions. Scores average ten trials. Avg6 weights NMI, ARI, F1, Purity, ACC and Kappa equally. Precision and Recall are separate. Ranks use unrounded means, with equal weight for each dataset.</p>
    <p>The consensus target cluster count matches the reference class count. Global fixed configurations are calibrated over D1–D40 to measure sensitivity to per-dataset tuning, while fully label-free and cross-dataset parameter selection remain open research directions (Section 8.6). Consistent with Section 7.4, GTLEC (M9) and TMEC (M23) are sensitive to sample ordering on class-ordered datasets.</p>
    <h3>Time and Pareto efficiency</h3>
    <p>Each variant has a separate single-run timing per dataset. M65, M66, M69 and M70 use GPU timing. The other 72 use CPU timing. A frontier variant has no competitor that scores at least as high in equal or less time with one strict improvement.</p>
    <p>Avg6 and median time reproduce Fig. 6a. Changing the metric or timing recalculates the frontier. Filters keep the global reference set intact.</p>
    <a class="paper" href="https://github.com/xuz2019/Ensemble-Clustering-Review" target="_blank" rel="noopener">Survey, bibliography and source data ↗</a>`,
  );
}
function compareBar() {
  const ids = [...state.compare],
    bar = $("#compareBar");
  bar.hidden = !ids.length;
  document.body.classList.toggle("comparing", !!ids.length);
  bar.innerHTML = `<span>${ids.length} / 4</span>${ids.map((id) => `<button data-compare="${id}" aria-label="Remove ${byId(id).method}">${byId(id).method} ×</button>`).join("")}
    <button class="primary" data-action="compare" ${ids.length < 2 ? "disabled" : ""}>Compare ${icon("right")}</button><button data-action="clearCompare" aria-label="Clear comparison">${icon("close")}</button>`;
}
function compareDialog() {
  const ms = [...state.compare].map(byId);
  const rows = [
    ["Global rank", (m) => rank(m)],
    ...data.metrics.map((k) => [k, (m) => fmt(m.metrics[k])]),
    ["Median time", (m) => formatRuntime(m.runtime.median)],
    ["Mean time", (m) => formatRuntime(m.runtime.average)],
    ["Device", (m) => m.runtime.device],
    ["Tuned params", (m) => m.hyperparameter.count],
    ["Fixed Avg6", (m) => fmt(m.fixed)],
    ["Pareto", (m) => (isFront(m) ? "Yes" : "No")],
  ];
  const wins = ms.map((m) =>
    Array.from({ length: 40 }, (_, j) => +ms.every((x) => cell(m, j) >= cell(x, j))).reduce(
      (a, b) => a + b,
      0,
    ),
  );
  rows.push([`Best ${state.metric} (ties included)`, (m) => wins[ms.indexOf(m)] + "/40"]);
  dialog(
    "Head-to-head · D1–D40",
    `<p>${state.metric} and ${timingName().toLowerCase()} runtime determine the global frontier. Dataset wins count only the selected variants.</p>
    <div class="scroll"><table><thead><tr><th>Variant</th>${ms.map((m) => `<th>${m.method}</th>`).join("")}</tr></thead><tbody>
    ${rows.map(([k, f]) => `<tr><td>${k}</td>${ms.map((m) => `<td>${f(m)}</td>`).join("")}</tr>`).join("")}
    ${data.datasets
      .slice(0, 40)
      .map(
        (d, j) =>
          `<tr><td>${escapeHtml(d.label)}</td>${ms.map((m) => `<td class="${ms.every((x) => cell(m, j) >= cell(x, j)) ? "win" : ""}">${fmt(cell(m, j))}</td>`).join("")}</tr>`,
      )
      .join("")}
    </tbody></table></div>`,
    true,
  );
}

function choose() {
  dialog(
    "Choose heatmap datasets",
    `<div class="checklist">${data.datasets.map((d, j) => `<label><input type="checkbox" value="${j}" ${state.heat.has(j) ? "checked" : ""}>${escapeHtml(d.label)}</label>`).join("")}</div>
    <div class="chooseActions"><button class="secondary" data-action="none">Clear all</button><button class="primary" data-action="apply">Apply selection</button></div>`,
    true,
  );
}
function download() {
  const quote = (v) => '"' + String(v ?? "").replaceAll('"', '""') + '"';
  const csv = exportRows.map((row) => row.map(quote).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  a.download = `ensemble-${state.view === "experiments" ? state.analysis : state.view}-${state.metric}-${timingName()}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function filters() {
  if (state.view === "heatmap") heatmap();
  else table();
}
function resetFilters() {
  for (const id of ["search", "category", "dimension", "device"]) $("#" + id).value = "";
  filters();
}
function selectPoint(m) {
  selected = m;
  $("#tip").hidden = true;
  $$(".point").forEach((el) => el.classList.toggle("chosen", el.dataset.pick === m.id));
  $$(".pin").forEach((el) => el.classList.toggle("marked", el.dataset.pick === m.id));
  $$("[data-row]").forEach((el) => el.classList.toggle("selected", el.dataset.row === m.id));
  spotlight();
}
function onClick(event) {
  const el = event.target.closest("button,[data-pick],a,[data-row]");
  const showMenu = el?.id === "more" && $("#moreMenu").hidden;
  if (showMenu) {
    const mast = $(".mast").getBoundingClientRect(),
      anchor = el.getBoundingClientRect();
    $("#moreMenu").style.right = Math.max(0, mast.right - anchor.right - 45) + "px";
  }
  $("#moreMenu").hidden = !showMenu;
  $("#more").setAttribute("aria-expanded", String(showMenu));
  if (!el) return;
  const d = el.dataset;
  if (d.pick) {
    const m = byId(d.pick);
    // Very close scores and timings can overlap. Repeat clicks cycle through that cluster.
    const here = el.getBoundingClientRect();
    const close = $$("[data-pick]:not(.dimmed)")
      .filter((n) => {
        const r = n.getBoundingClientRect();
        return Math.hypot(r.left - here.left, r.top - here.top) < 9;
      })
      .map((n) => byId(n.dataset.pick));
    selectPoint(
      close.includes(selected) && close.includes(m) ? close[(close.indexOf(selected) + 1) % close.length] : m,
    );
  }
  if (d.detail) methodDetail(byId(d.detail));
  if (d.row) {
    if (timed()) selectPoint(byId(d.row));
    else methodDetail(byId(d.row));
  }
  if (d.sort) {
    state.dir =
      d.sort === state.sort
        ? -state.dir
        : ["score", "dataset", "common", "pareto", "loss"].includes(d.sort)
          ? -1
          : 1;
    state.sort = d.sort;
    table();
  }
  if (d.cat || d.dim != null) {
    const field = $(d.cat ? "#category" : "#dimension"),
      v = d.cat || d.dim;
    field.value = field.value === v ? "" : v;
    table();
  }
  if (d.time) {
    state.timing = d.time;
    render();
  }
  if (d.compare) {
    if (state.compare.has(d.compare)) state.compare.delete(d.compare);
    else if (state.compare.size < 4) state.compare.add(d.compare);
    if (!$("#board").hidden) table();
    compareBar();
  }
  if (d.analysis) {
    state.analysis = d.analysis;
    location.hash = "experiments";
  }
  if (d.dataset != null) {
    state.dataset = +d.dataset;
    location.hash = "datasets";
  }
  if (d.set) {
    state.heat = new Set(Array.from({ length: +d.set }, (_, j) => j));
    heatmap();
  }
  switch (d.action) {
    case "close":
      $("dialog").close();
      break;
    case "clear":
      resetFilters();
      break;
    case "protocol":
      protocol();
      break;
    case "compare":
      compareDialog();
      break;
    case "clearCompare":
      state.compare.clear();
      compareBar();
      if (!$("#board").hidden) table();
      break;
    case "choose":
      choose();
      break;
    case "none":
      $$(".checklist input").forEach((x) => (x.checked = false));
      $("[data-action=apply]").disabled = true;
      break;
    case "apply":
      state.heat = new Set($$(".checklist input:checked").map((el) => +el.value));
      $("dialog").close();
      heatmap();
      break;
  }
}
function onInput(e) {
  const el = e.target;
  if (el.id === "limit") {
    state.budget = 10 ** Number(el.value);
    el.style.setProperty("--progress", 20 * (2 + Number(el.value)) + "%");
    const winner = bestUnderBudget();
    selected = winner || frontier[0];
    scatter();
    spotlight();
    table();
    $("#budgetValue").textContent = formatRuntime(state.budget);
    el.setAttribute("aria-valuetext", formatRuntime(state.budget));
    $("#best").innerHTML = winner
      ? `<span>Highest ${state.metric} within budget</span><strong>${winner.method} · ${fmt(score(winner))}</strong>`
      : "No variant within this budget.";
  }
  if (el.id === "search") {
    filters();
    const results = filtered(variants());
    if (timed() && results.length === 1) selectPoint(results[0]);
  }
}
function tooltip(e) {
  const node = e.target.closest("[data-pick],[data-tip]"),
    tip = $("#tip");
  tip.hidden = !node;
  if (!node) return;
  const m = byId(node.dataset.pick);
  if (m)
    tip.innerHTML = `<b>${m.method} · ${m.id}</b><br>${state.metric} &nbsp; ${fmt(score(m))}<br>${timingName()} &nbsp; ${formatRuntime(time(m))}<br>${m.hyperparameter.count} tuned · ${m.runtime.device}${isFront(m) ? " · Pareto" : ""}`;
  else tip.textContent = node.dataset.tip;
  tip.style.left = Math.max(8, Math.min(e.clientX + 13, innerWidth - tip.offsetWidth - 10)) + "px";
  tip.style.top = Math.max(8, Math.min(e.clientY + 13, innerHeight - tip.offsetHeight - 10)) + "px";
}
async function init() {
  const res = await fetch("data/review-data.json");
  if (!res.ok) throw Error("Missing benchmark data");
  data = await res.json();
  selected = byId("M13");
  $("#metric").innerHTML = opts(
    data.metrics.map((x) => [x, x]),
    state.metric,
  );
  $("#category").innerHTML = opts(
    [["", "All categories"], ...Object.keys(categories).map((x) => [x, x])],
    "",
  );
  $(".filters").classList.add("main");
  $("#download").onclick = download;
  document.addEventListener("click", onClick);
  document.addEventListener("input", onInput);
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.id === "metric") {
      state.metric = el.value;
      render();
    }
    if (["category", "device", "dimension"].includes(el.id)) filters();
    if (el.id === "dataset") {
      state.dataset = +el.value;
      render();
    }
    if (el.id === "analysis") {
      state.analysis = el.value;
      analyses();
    }
    if (el.closest(".checklist")) $("[data-action=apply]").disabled = !$(".checklist input:checked");
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("#moreMenu").hidden = true;
      $("#more").setAttribute("aria-expanded", "false");
    }
    if (e.target.matches(".point") && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      selectPoint(byId(e.target.dataset.pick));
    }
  });
  document.addEventListener("pointermove", tooltip);
  document.addEventListener("scroll", () => ($("#tip").hidden = true), true);
  $("dialog").addEventListener("click", (e) => {
    if (e.target === $("dialog")) $("dialog").close();
  });
  window.addEventListener("hashchange", initPage);
  let scheduled;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(scheduled);
    scheduled = requestAnimationFrame(() => {
      if (["overview", "pareto"].includes(state.view)) {
        scatter();
        table();
      }
    });
  });
  initPage();
}
init().catch((err) => {
  console.error(err);
  $("#extras").innerHTML = notice(
    "Unable to load the benchmark. Serve this directory over HTTP and check data/review-data.json.",
  );
});
