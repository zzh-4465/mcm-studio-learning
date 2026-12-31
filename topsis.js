"use strict";

function calculateTopsis(data) {
  const {criteria, alternatives} = data;
  const maximums = criteria.map((_, j) => Math.max(...alternatives.map(row => Math.abs(row.values[j]))));
  const norm = criteria.map((_, j) => {
    if (maximums[j] === 0) return 0;
    return Math.hypot(...alternatives.map(row => row.values[j] / maximums[j]));
  });
  const weightTotal = criteria.reduce((sum, criterion) => sum + criterion.weight, 0);
  const weighted = alternatives.map(row => criteria.map(({weight}, j) =>
    norm[j] === 0 ? 0 : (row.values[j] / maximums[j] / norm[j]) * (weight / weightTotal)
  ));
  const ideal = criteria.map(({direction}, j) =>
    Math[direction === "benefit" ? "max" : "min"](...weighted.map(row => row[j]))
  );
  const worst = criteria.map(({direction}, j) =>
    Math[direction === "benefit" ? "min" : "max"](...weighted.map(row => row[j]))
  );
  const distance = (row, reference) => Math.hypot(...row.map((value, j) => value - reference[j]));
  const rows = weighted.map((row, i) => {
    const positive = distance(row, ideal);
    const negative = distance(row, worst);
    const score = positive + negative === 0 ? null : negative / (positive + negative);
    return {name: alternatives[i].name, positive, negative, score};
  }).sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const degenerate = rows[0].score === null;
  let rank = 1, rankScore = rows[0].score;
  rows.forEach((row, i) => {
    if (!degenerate && Math.abs(rankScore - row.score) > 1e-12) {rank = i + 1; rankScore = row.score;}
    row.rank = degenerate ? null : rank;
  });
  return {rows, ideal, worst, degenerate, zeroColumns: criteria.filter((_, j) => norm[j] === 0).map(c => c.name)};
}

if (typeof module !== "undefined") module.exports = {calculateTopsis};
