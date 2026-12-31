"use strict";

/*
 * Deterministic teaching calculator for the entropy weight method.
 *
 * The formula implemented here is the one described on the generated card:
 *   1. min-max normalise each non-constant criterion to [0, 1], reversing cost criteria;
 *   2. p_ij = y_ij / sum_i y_ij;
 *   3. e_j = -(1 / ln m) * sum_i p_ij ln(p_ij), with 0 ln 0 = 0;
 *   4. d_j = 1 - e_j and w_j = d_j / sum_j d_j.
 * A constant criterion carries no discrimination information and gets d_j = 0.
 * If every criterion is constant, the result is flagged as degenerate and equal
 * weights are returned only as a neutral display fallback.
 */
function calculateEntropyWeight(data) {
  const criteria = data?.criteria;
  const alternatives = data?.alternatives;
  if (!Array.isArray(criteria) || !Array.isArray(alternatives)) {
    throw Error("需要准则与方案数组。");
  }
  if (alternatives.length < 2) throw Error("至少需要两个备选方案。");
  if (criteria.length < 1) throw Error("至少需要一个评价准则。");
  const m = alternatives.length, n = criteria.length;
  const rows = alternatives.map((row, i) => {
    if (!row || typeof row.name !== "string" || !row.name.trim()) throw Error("方案名称不能为空。");
    if (!Array.isArray(row.values) || row.values.length !== n) throw Error("第 " + (i + 1) + " 个方案的数据列数与准则数不一致。");
    if (row.values.some(v => typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) > 1e12)) {
      throw Error("第 " + (i + 1) + " 个方案含有无效数值。");
    }
    return row.values.slice();
  });
  const seen = new Set();
  for (let j = 0; j < n; j++) {
    const criterion = criteria[j];
    if (!criterion || typeof criterion.name !== "string" || !criterion.name.trim()) throw Error("准则名称不能为空。");
    if (!["benefit", "cost"].includes(criterion.direction)) throw Error("第 " + (j + 1) + " 个准则的方向只能是 benefit 或 cost。");
    if (seen.has(criterion.name)) throw Error("准则名称不能重复。");
    seen.add(criterion.name);
  }

  const minimums = [], maximums = [], ranges = [], constantColumns = [];
  for (let j = 0; j < n; j++) {
    const column = rows.map(row => row[j]);
    const lo = Math.min(...column), hi = Math.max(...column);
    minimums.push(lo);
    maximums.push(hi);
    ranges.push(hi - lo);
    if (hi === lo) constantColumns.push(criteria[j].name);
  }

  const normalized = rows.map((_, i) => criteria.map((criterion, j) => {
    if (ranges[j] === 0) return 0;
    return criterion.direction === "benefit"
      ? (rows[i][j] - minimums[j]) / ranges[j]
      : (maximums[j] - rows[i][j]) / ranges[j];
  }));
  const sums = Array.from({length:n}, (_, j) => normalized.reduce((sum, row) => sum + row[j], 0));
  const probabilities = normalized.map((row, i) => row.map((value, j) =>
    ranges[j] === 0 || sums[j] === 0 ? 0 : value / sums[j]
  ));
  const entropies = [], divergences = [];
  for (let j = 0; j < n; j++) {
    if (ranges[j] === 0) {
      entropies.push(null);
      divergences.push(0);
      continue;
    }
    let total = 0;
    for (const row of probabilities) {
      const p = row[j];
      if (p > 0) total += p * Math.log(p);
    }
    const entropy = Math.max(0, Math.min(1, -total / Math.log(m)));
    entropies.push(entropy);
    divergences.push(1 - entropy);
  }
  const divergenceTotal = divergences.reduce((sum, value) => sum + value, 0);
  const degenerate = divergenceTotal < 1e-15;
  const weights = degenerate
    ? Array.from({length:n}, () => 1 / n)
    : divergences.map(value => value / divergenceTotal);
  return {
    m, n, minimums, maximums, ranges, constantColumns,
    normalized, probabilities, entropies, divergences, weights,
    divergenceTotal, degenerate
  };
}

if (typeof module !== "undefined") module.exports = {calculateEntropyWeight};
