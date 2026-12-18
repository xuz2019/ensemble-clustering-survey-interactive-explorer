// Regenerate the README figure from the same observations and ordering as the live plot.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const order = require("../benchmark.js");
const { methods } = require("../data/review-data.json");
const { frontier } = order(methods, "Avg6", "median");

const x = (seconds) => (78 + 174 * (2 + Math.log10(seconds))).toFixed(2);
const y = (score) => (310 - 650 * (score - 0.25)).toFixed(2);
const points = frontier.map((m) => `${x(m.runtime.median)},${y(m.metrics.Avg6)}`).join(" ");
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 400" width="1000" height="400" font-family="Arial, sans-serif" font-size="16" fill="#202441">',
  "<title>Average clustering score and median runtime across 40 shared datasets</title>",
  '<rect width="1000" height="400" rx="16" fill="#f7f8fd"/>',
  '<text x="36" y="43" font-size="23" font-weight="bold">Clustering quality vs. runtime</text>',
  `<circle cx="563" cy="36" r="6" fill="#99aac8"/><text x="579" y="42">Other variants (${methods.length - frontier.length})</text>`,
  `<path d="M761 36h37" stroke="#614ce4" stroke-width="2.5" stroke-dasharray="5 3"/><circle cx="780" cy="36" r="6" fill="#614ce4"/><text x="805" y="42">Pareto frontier (${frontier.length})</text>`,
  '<text x="34" y="73" font-size="14" fill="#566182">Avg6</text>',
];
for (let tick = 25; tick <= 60; tick += 5) {
  svg.push(
    `<g transform="translate(0 ${y(tick / 100)})"><path d="M78 0H948" stroke="#d9dfed" stroke-dasharray="4 4"/><text x="64" y="5" text-anchor="end" fill="#566182">${(tick / 100).toFixed(2)}</text></g>`,
  );
}
for (const t of [0.01, 0.1, 1, 10, 100, 1000]) {
  svg.push(
    `<g transform="translate(${x(t)} 310)"><path d="M0 0V-227.5" stroke="#d9dfed" stroke-dasharray="4 4"/><text y="26" text-anchor="middle" fill="#566182">${t}</text></g>`,
  );
}
svg.push(
  `<polyline points="${points}" fill="none" stroke="#614ce4" stroke-width="2.5" stroke-dasharray="6 4"/>`,
);
const labels = { M6: "EAC", M13: "LWGP", M3: "AWEC-S", M9: "GTLEC", M23: "TMEC" };
for (const m of [...methods.filter((m) => !frontier.includes(m)), ...frontier]) {
  const on = frontier.includes(m);
  svg.push(
    `<g transform="translate(${x(m.runtime.median)} ${y(m.metrics.Avg6)})"><circle r="${on ? 6.7 : 5.4}" fill="${on ? "#614ce4" : "#99aac8"}" stroke="white" stroke-width="1.2"/>`,
  );
  if (labels[m.id]) svg.push(`<text text-anchor="middle" font-weight="bold" y="-16">${labels[m.id]}</text>`);
  svg.push("</g>");
}
svg.push(
  '<text x="512" y="376" text-anchor="middle" fill="#445071">Median runtime in seconds · log scale</text></svg>',
);
fs.writeFileSync(path.join(__dirname, "../frontier.svg"), svg.join("\n") + "\n");
