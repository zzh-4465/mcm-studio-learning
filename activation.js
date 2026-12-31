"use strict";

// Saved/generated entries are kept apart from standardModels: the built-in
// reviewed shelf is not silently changed by an AI-assisted draft.
const activationPilotIds = new Set(["entropy-weight"]);
const activatedRecords = Object.create(null);
let activationServerReady = false;
let activationView = null;

async function activationApi(route, options = {}) {
  const response = await fetch(route, {
    ...options, headers: {"Content-Type": "application/json", ...(options.headers || {})}
  });
  let data = null;
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    const error = Error(data?.error || ("本地服务返回 HTTP " + response.status));
    error.details = data?.details || [];
    throw error;
  }
  return data;
}

function updateActivationCatalog(record) {
  if (typeof catalog === "undefined") return;
  const item = catalog.find(entry => entry.id === record.id);
  if (!item) return;
  item.activated = true;
  item.activationAvailable = true;
}

async function loadActivatedModels() {
  try {
    const [saved, catalogStatus] = await Promise.all([activationApi("/api/activations"), activationApi("/api/catalog")]);
    for (const record of saved.records || []) {
      activatedRecords[record.id] = record;
      updateActivationCatalog(record);
    }
    for (const item of catalogStatus) {
      if (typeof catalog === "undefined") break;
      const entry = catalog.find(entry => entry.id === item.id);
      if (entry) entry.activationAvailable = item.pilotAvailable;
    }
    activationServerReady = true;
  } catch (error) {
    // The original file:// study pages must keep working without the local
    // service. Activation is the only feature that requires it.
    activationServerReady = false;
    console.warn("按需激活需要启动本地服务：", error.message);
  }
}

function activationDetails(error) {
  return (error.details || []).length ? "<ul>" + error.details.map(item => "<li>" + escapeModel(item) + "</li>").join("") + "</ul>" : "";
}
function activationTime(value) {
  try { return new Date(value).toLocaleString("zh-CN", {hour12: false}); } catch { return value; }
}
function activationShell(id, title) {
  app.innerHTML = "<a class='crumb' href='#catalog'>← 模型目录</a><section class='panel activation-panel'>" +
    "<div class='activation-heading'><span class='tag activation-kicker'>按需激活 · 首个试点</span><h1>" + escapeModel(title) + "</h1>" +
    "<p class='lesson-lead'>不是预先把 71 张卡都写好，也不是让 AI 凭记忆直接出答案。先由程序检索并核对来源，本机 AI 只按给定结构写草稿，再由确定性程序校验。草稿要由你确认后才进入学习库。</p></div>" +
    "<ol class='activation-flow'><li><strong>查来源</strong><span>Crossref 书目与可取得的摘要</span></li><li><strong>AI 写草稿</strong><span>本机 qwen2.5:7b，不需要云端密钥</span></li><li><strong>程序验收</strong><span>JSON Schema + 独立熵权复算</span></li><li><strong>你决定</strong><span>预览后保存、编辑或丢弃</span></li></ol>" +
    "<div class='activation-boundary'><strong>可信状态边界</strong> 这是 AI 辅助生成的教学草稿，程序通过不代表人工审核通过；卡片会一直保留该标记。</div>" +
    "<div id='activation-main' aria-live='polite'></div></section>";
  return app.querySelector("#activation-main");
}
function activationIdle(mount, id, saved, note = "") {
  mount.innerHTML = (note ? "<p class='feedback error'>" + escapeModel(note) + "</p>" : "") +
    (saved ? "<div class='activation-saved'><strong>你已保存过这张按需生成卡。</strong><p>生成于 " + escapeModel(activationTime(saved.generatedAt)) + "，仍然保留“AI 辅助草稿 · 未人工审核”标记。</p><div class='actions'><a class='button primary' href='#activated/" + id + "'>进入学习卡</a></div></div>" : "") +
    "<div class='actions activation-start-row'><button id='activation-start' class='primary'>" + (saved ? "重新检索并生成新草稿" : "开始检索并生成草稿") + "</button><span class='muted'>调用本机模型，生成可能要几分钟；过程中可看阶段记录。</span></div><p id='activation-action-status' role='status'></p>";
  mount.querySelector("#activation-start").onclick = () => activationStart(id, Boolean(saved));
}
async function showActivation(id) {
  const entry = modelTaxonomy.find(item => item.id === id);
  if (!entry) { app.innerHTML = "<section class='panel'><h1>目录里没有这个条目</h1><a href='#catalog'>返回目录</a></section>"; return; }
  const view = {id, token: Symbol()};
  activationView = view;
  const mount = activationShell(id, entry.name);
  if (!activationPilotIds.has(id)) {
    mount.innerHTML = "<p class='feedback'>当前只接通了熵权法试点。其他模型还没有配置检索与验证链路，我不会用未验证的自动生成冒充它们已经可激活。</p>";
    return;
  }
  activationIdle(mount, id, activatedRecords[id]);
  try {
    const existing = await activationApi("/api/candidates/" + id);
    if (activationView === view && existing.record) activationCandidate(mount, id, existing.record);
  } catch (error) {
    if (error.message && !/没有待确认/.test(error.message)) {
      if (activationView === view) activationIdle(mount, id, activatedRecords[id], activationServerReady ? error.message : "还没有连接本地服务。请用项目提供的启动脚本打开 http://127.0.0.1:8787/，再进入这里。");
    }
  }
}

async function activationStart(id, force) {
  const view = activationView;
  const mount = app.querySelector("#activation-main");
  if (!view || !mount || view.id !== id) return;
  activationProgress(mount, {stage: "starting", message: "正在把任务交给本地后台…", logs: []});
  const startedAt = Date.now();
  try {
    const started = await activationApi("/api/activations/" + id, {method: "POST", body: JSON.stringify({force})});
    if (activationView !== view) return;
    await activationWait(mount, id, started.jobId, startedAt, view);
  } catch (error) {
    if (activationView !== view) return;
    activationIdle(mount, id, activatedRecords[id], error.message || "生成没有启动。");
    const details = app.querySelector("#activation-main #activation-action-status");
    if (details && error.details?.length) details.innerHTML = activationDetails(error);
  }
}
function activationProgress(mount, job, startedAt) {
  const labels = {starting: "准备", queued: "排队", searching: "检索来源", generating: "AI 生成", validating: "程序校验", done: "完成", failed: "失败"};
  const waited = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
  mount.innerHTML = "<div class='activation-progress'><div class='activation-progress-head'><strong>" + escapeModel(labels[job.stage] || "运行中") + "</strong><span class='muted'>" + (job.stage === "generating" ? "本机 CPU 推理可能较慢；请保持页面打开。" : "已等待 " + waited + " 秒") + "</span></div><p>" + escapeModel(job.message || "正在等待后台…") + "</p>" +
    "<ol class='activation-log'>" + (job.logs || []).slice(-14).map(item => "<li><time>" + activationTime(item.at).split(" ").pop() + "</time> " + escapeModel(item.message) + "</li>").join("") + "</ol></div>";
}
async function activationWait(mount, id, jobId, startedAt, view) {
  for (;;) {
    if (activationView !== view) return;
    await new Promise(resolve => setTimeout(resolve, 1200));
    let job;
    try { job = await activationApi("/api/jobs/" + jobId); }
    catch (error) {
      if (activationView !== view) return;
      activationIdle(mount, id, activatedRecords[id], error.message);
      return;
    }
    if (activationView !== view) return;
    if (job.state === "done") {
      const result = await activationApi("/api/candidates/" + id);
      if (activationView !== view) return;
      activationCandidate(mount, id, result.record);
      return;
    }
    if (job.state === "failed") {
      activationIdle(mount, id, activatedRecords[id], "生成失败：" + job.error);
      app.querySelector("#activation-action-status").textContent = "未保存任何未通过校验的草稿。请修复本机服务后重试。";
      return;
    }
    activationProgress(mount, job, startedAt);
  }
}

function activationList(values) {
  return values?.length ? "<ul class='activation-copy'>" + values.map(value => "<li>" + escapeModel(value) + "</li>").join("") + "</ul>" : "<p class='muted'>未提供。</p>";
}
function activationCandidate(mount, id, record) {
  const card = record.card, qa = record.qa, sourceNames = record.provenance?.search?.sources || [];
  const exampleNote = qa.entropyExample.providedBy === "program-supplied-classroom-data"
    ? "本机 AI 初稿的示例权重几乎相同，不能展示区分作用；程序因此换成了固定的原创教学示例（不是实际调查数据，AI 的原始示例与替换原因保留在运行记录里）。"
    : "示例数据由本机 AI 生成，是课堂数据，不是实际调查结果。";
  const weightRows = card.entropyExample.criteria.map((criterion, j) =>
    "<tr><th scope='row'>" + escapeModel(criterion.name) + " · " + (criterion.direction === "benefit" ? "效益型" : "成本型") + "</th><td>" + qa.entropyExample.weights[j].toFixed(6) + "</td></tr>"
  ).join("");
  mount.innerHTML = "<div class='activation-review'><div class='activation-review-head'><div><span class='tag pending'>待确认草稿</span><h2>" + escapeModel(card.name) + "</h2></div><span class='muted'>" + escapeModel(card.group) + " · " + escapeModel(card.difficulty) + "</span></div>" +
    "<p class='activation-ai-note'><strong>AI 辅助生成，尚未人工审核。</strong> 程序只验证了结构、引用来源字段和下方示例的确定性计算；正文的每句话没有被自动证明。</p>" +
    "<div class='activation-metrics'><div><span>来源</span><strong>" + (card.sources?.length || 0) + " 条</strong></div><div><span>AI 尝试</span><strong>" + (record.provenance?.attempts?.length || 1) + " 次</strong></div><div><span>模型</span><strong>" + escapeModel(record.provenance?.model || "本机模型") + "</strong></div><div><span>生成时间</span><strong>" + escapeModel(activationTime(record.generatedAt)) + "</strong></div></div>" +
    "<section class='activation-preview'><h3>模型概览</h3><p>" + escapeModel(card.overview.lead) + "</p><p><strong>用来做什么：</strong>" + escapeModel(card.overview.goal) + "</p><ol>" + card.overview.steps.map(step => "<li><strong>" + escapeModel(step.title) + "</strong> " + escapeModel(step.description) + "</li>").join("") + "</ol>" +
    "<h3>公式</h3>" + card.formulas.map(formula => "<article class='activation-formula'><strong>" + escapeModel(formula.title) + "</strong><div class='equation model-expression'>" + escapeModel(formula.expression) + "</div><p>" + escapeModel(formula.caption) + "</p></article>").join("") +
    "<h3>原理、条件与局限</h3>" + activationList(card.chapters.principles) +
    "<h3>教学应用</h3>" + activationList(card.chapters.application) +
    "<h3>前置知识</h3>" + card.prerequisites.map(pre => "<p><strong>" + escapeModel(pre.title) + "</strong>　" + escapeModel(pre.paragraphs.join(" ")) + "</p>").join("") +
    "<h3>用于复算的原创示例：" + escapeModel(card.entropyExample.title) + "</h3>" + entropyInputTable(card.entropyExample, false) + "<p class='formula-caption'>" + exampleNote + "程序在这次预览中用熵权计算器复算：</p><table class='data-table'><thead><tr><th>准则</th><th>程序权重</th></tr></thead><tbody>" + weightRows + "</tbody></table>" +
    "<h3>来源（Crossref 核对书目）</h3>" + card.sources.map(source => "<p><a href='" + escapeModel(source.url) + "' target='_blank' rel='noopener noreferrer'>" + escapeModel(source.title) + "</a><br><small>" + escapeModel(source.locator) + "</small></p>").join("") +
    "<details><summary>查看实际使用的检索词与核对记录</summary><ul>" + (record.provenance?.search?.queryLog || []).map(query => "<li>" + escapeModel(query.query) + "（返回 " + query.count + " 条" + (query.error ? "，错误：" + escapeModel(query.error) : "") + "）</li>").join("") + "</ul><p class='muted'>检索库：Crossref；摘要是 API 返回的摘要，未宣称取得或通读全文。</p></details></section>" +
    "<details class='activation-edit'><summary>保存前可选：直接修改卡片内容（JSON）</summary><p class='muted'>不编辑也可以保存。修改后会再次执行同一套 Schema 与熵权计算校验，并保留原始 AI 返回件。</p><textarea id='activation-edit-text' spellcheck='false' rows='18'>" + escapeModel(JSON.stringify(card, null, 2)) + "</textarea></details>" +
    "<div class='actions activation-save-row'><button id='activation-save' class='primary'>确认并保存到我的学习库</button><button id='activation-regenerate'>重新生成</button><button id='activation-discard' class='danger'>丢弃草稿</button></div><p id='activation-action-status' role='status'></p></div>";
  const status = mount.querySelector("#activation-action-status");
  mount.querySelector("#activation-save").onclick = async () => {
    let edited;
    try { edited = JSON.parse(mount.querySelector("#activation-edit-text").value); }
    catch { status.textContent = "编辑内容不是有效 JSON，尚未保存。"; return; }
    status.textContent = "正在校验并保存…";
    try {
      const response = await activationApi("/api/candidates/" + id + "/confirm", {method: "POST", body: JSON.stringify({revision: record.revision, card: edited})});
      activatedRecords[id] = response.record;
      updateActivationCatalog(response.record);
      location.hash = "#activated/" + id;
    } catch (error) { status.innerHTML = escapeModel(error.message) + activationDetails(error); }
  };
  mount.querySelector("#activation-regenerate").onclick = () => {
    if (confirm("重新生成会替换当前待确认草稿。已保存的旧卡会保留到新草稿被确认前。继续吗？")) activationStart(id, true);
  };
  mount.querySelector("#activation-discard").onclick = async () => {
    if (!confirm("丢弃这份尚未保存的草稿？")) return;
    try {
      await activationApi("/api/candidates/" + id + "/discard", {method: "POST", body: JSON.stringify({revision: record.revision})});
      activationIdle(mount, id, activatedRecords[id]);
    } catch (error) { status.textContent = error.message; }
  };
}
