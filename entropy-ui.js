"use strict";

function entropyInputTable(data, editable) {
  const head = data.criteria.map((criterion, j) => "<th scope='col'>" + escapeModel(criterion.name) +
    (editable ? "<br><select name='d" + j + "' aria-label='" + escapeModel(criterion.name + "的方向") + "'><option value='benefit'" +
      (criterion.direction === "benefit" ? " selected" : "") + ">效益型 · 越大越好</option><option value='cost'" +
      (criterion.direction === "cost" ? " selected" : "") + ">成本型 · 越小越好</option></select>" :
      "<br><small>" + (criterion.direction === "benefit" ? "效益型 · 越大越好" : "成本型 · 越小越好") + "</small>") + "</th>").join("");
  return "<div class='matrix-scroll'><table class='data-table entropy-input-table'><thead><tr><th>方案</th>" + head + "</tr></thead><tbody>" +
    data.alternatives.map((row, i) => "<tr><th scope='row'>" + escapeModel(row.name) + "</th>" + row.values.map((value, j) =>
      "<td>" + (editable ? "<input type='number' step='any' name='v" + i + "_" + j + "' aria-label='" + escapeModel(row.name + " · " + data.criteria[j].name) + "' value='" + value + "'>" : formatValue(value)) + "</td>"
    ).join("") + "</tr>").join("") + "</tbody></table></div>";
}

function entropyResultMarkup(result, data) {
  if (result.degenerate) {
    return "<p class='feedback error'>所有准则都没有数值差异，熵权法无法提供有区分力的信息。下方显示的等权只是程序的显示回退，不能解释为数据推导出的可靠权重。</p>" +
      "<table class='data-table'><thead><tr><th>准则</th><th>权重（回退）</th></tr></thead><tbody>" +
      data.criteria.map((criterion, j) => "<tr><th scope='row'>" + escapeModel(criterion.name) + "</th><td>" + formatValue(result.weights[j]) + "</td></tr>").join("") + "</tbody></table>";
  }
  const bars = data.criteria.map((criterion, j) => "<div class='bar-label'>" + escapeModel(criterion.name) + "<strong>" + (result.weights[j] * 100).toFixed(2) + "%</strong></div><div class='bar' aria-hidden='true'><span style='width:" + (result.weights[j] * 100).toFixed(2) + "%'></span></div>").join("");
  const rows = data.criteria.map((criterion, j) => "<tr><th scope='row'>" + escapeModel(criterion.name) + "</th><td>" + (result.entropies[j] === null ? "—" : result.entropies[j].toFixed(4)) + "</td><td>" + result.divergences[j].toFixed(4) + "</td><td><strong>" + result.weights[j].toFixed(4) + "</strong></td></tr>").join("");
  const normalizedRows = data.alternatives.map((row, i) => "<tr><th scope='row'>" + escapeModel(row.name) + "</th>" + result.normalized[i].map((value, j) => "<td>" + value.toFixed(4) + " / " + result.probabilities[i][j].toFixed(4) + "</td>").join("") + "</tr>").join("");
  return "<div class='entropy-result'>" + bars +
    "<div class='matrix-scroll'><table class='data-table entropy-result-table'><thead><tr><th>准则</th><th>信息熵 eⱼ</th><th>差异系数 dⱼ</th><th>权重 wⱼ</th></tr></thead><tbody>" + rows + "</tbody></table></div>" +
    "<p class='formula-caption'>m=" + result.m + " 个方案，n=" + result.n + " 个准则。权重和为 " + result.weights.reduce((sum, value) => sum + value, 0).toFixed(4) + "。以上是按本页口径的程序结果，不是 AI 口算。</p>" +
    (result.constantColumns.length ? "<p class='feedback'>常数准则 " + escapeModel(result.constantColumns.join("、")) + " 不提供差异信息，因此差异系数和权重均为 0。</p>" : "") +
    "<details class='entropy-steps'><summary>查看逐项中间结果：标准化值 yᵢⱼ / 比重 pᵢⱼ</summary><div class='matrix-scroll'><table class='data-table'><thead><tr><th>方案</th>" +
    data.criteria.map(criterion => "<th>" + escapeModel(criterion.name) + "<br><small>y / p</small></th>").join("") + "</tr></thead><tbody>" + normalizedRows + "</tbody></table></div></details></div>";
}

function showEntropyLab(target, card, showCode) {
  const data = card.entropyExample;
  target.innerHTML = "<p class='lesson-lead'>" + escapeModel(data.title) + "。改动原始值或准则方向，观察标准化、比重、信息熵与权重怎样一起变化。</p>" +
    (showCode ? paragraphMarkup(card.chapters.code) + "<pre><code>y = benefit ? (x - min) / (max - min) : (max - x) / (max - min)\np = y / sum_i(y),  0 ln 0 = 0\ne = -sum_i(p ln p) / ln(m)\nd = 1 - e\nw = d / sum(d)</code></pre>" : "") +
    "<form class='workbench-card entropy-workbench'><h2>可编辑的数据与准则方向</h2>" + entropyInputTable(data, true) +
    "<div class='actions'><button class='primary'>计算熵权</button><button type='button' id='entropy-reset'>恢复教学数据</button></div><p class='formula-caption'>成本型准则自动反向标准化；恒定列收到 0 权重；全恒定时标记退化，不会悄悄编造差异。</p></form>" +
    "<div id='entropy-result' aria-live='polite'></div>";
  const form = target.querySelector("form"), output = target.querySelector("#entropy-result");
  function run() {
    try {
      const raw = new FormData(form);
      const edited = {
        criteria: data.criteria.map((criterion, j) => ({name: criterion.name, direction: raw.get("d" + j)})),
        alternatives: data.alternatives.map((row, i) => ({name: row.name, values: data.criteria.map((_, j) => {
          const value = raw.get("v" + i + "_" + j);
          return value === null || String(value).trim() === "" ? NaN : Number(value);
        })}))
      };
      const result = calculateEntropyWeight(edited);
      output.innerHTML = "<h2>权重与中间量</h2>" + entropyResultMarkup(result, edited);
    } catch (error) { output.innerHTML = "<p class='feedback error'>" + escapeModel(error.message) + "</p>"; }
  }
  form.onsubmit = event => {event.preventDefault(); run();};
  form.oninput = () => {output.textContent = "数据已修改，请重新计算。";};
  target.querySelector("#entropy-reset").onclick = () => {
    data.criteria.forEach((criterion, j) => {form.elements["d" + j].value = criterion.direction;});
    data.alternatives.forEach((row, i) => row.values.forEach((value, j) => {form.elements["v" + i + "_" + j].value = value;}));
    run();
  };
  run();
}

function showEntropyPractice(target, card, quiz) {
  const data = card.entropyExample, result = calculateEntropyWeight(data);
  if (result.degenerate) {
    target.innerHTML = "<p class='feedback error'>这份教学数据全部没有差异，无法形成可检查的熵权练习。</p>";
    return;
  }
  const criteria = data.criteria.map(criterion => criterion.name);
  const costs = data.criteria.map((criterion, i) => criterion.direction === "cost" ? i : -1).filter(i => i >= 0);
  const highestEntropy = Math.max(...result.entropies.map(value => value ?? -Infinity));
  const tasks = [
    {title: "识别成本型准则", prompt: "下列哪一个准则在极差标准化时需要反向处理？（若不止一个成本型准则，任选一个）", choices: criteria,
      answers: costs, hint: "成本型指标数值越小越优，所以标准化方向与效益型相反。选择所有符合条件的项。"},
    {title: "理解信息熵", prompt: "哪一个准则的信息熵 eⱼ 最大？", choices: criteria,
      answers: result.entropies.map((value, i) => Math.abs(value - highestEntropy) < 1e-12 ? i : -1).filter(i => i >= 0),
      hint: "信息熵越大，说明本算例中该准则的数值分布越均匀，差异系数通常越小。"},
    {title: "读出程序权重", prompt: "第一个准则的熵权是多少？请至少保留四位小数。", value: result.weights[0],
      hint: "先看第一准则的差异系数 d₁，再除以所有准则差异系数之和。"}
  ].slice(quiz ? -1 : 0);
  showGuidedQuestions(target, {tasks, key: "mcm.practice.entropy." + card.id + (quiz ? ".quiz" : ""), context: "<p class='lesson-lead'>" + escapeModel(data.title) + "</p>" + entropyInputTable(data, false), results: "<h2>权重与中间量</h2>" + entropyResultMarkup(result, data)});
}
