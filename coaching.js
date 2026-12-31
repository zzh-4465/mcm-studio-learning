"use strict";

const lesson = coachingCase;
const target = document.querySelector("#coaching");
const customKey = "mcm.coaching.custom.v1";
const favoritesKey = "mcm.coaching.favorites.v1";
const selectedKey = "mcm.coaching.selected.v1";
const oldStateKey = "mcm.coaching." + lesson.id;
let filter = "all";
let customProblems = [];
let favorites = new Set();
let selectedId = coachingProblemBank.find(p => p.kind === "task-card")?.id || lesson.id;
let state = {ready:false, method:"", draft:"", notes:""};
try { Object.assign(state, JSON.parse(localStorage.getItem(oldStateKey) || "{}")); } catch {}
try { const saved = JSON.parse(localStorage.getItem(customKey) || "[]"); if (Array.isArray(saved)) customProblems = saved; } catch {}
try {
  const savedFavorites = JSON.parse(localStorage.getItem(favoritesKey) || "null");
  favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites : coachingProblemBank.map(p => p.id));
} catch { favorites = new Set(coachingProblemBank.map(p => p.id)); }
try { if (localStorage.getItem(selectedKey)) selectedId = localStorage.getItem(selectedKey); } catch {}
if (!allProblems().some(p => p.id === selectedId)) selectedId = coachingProblemBank.find(p => p.kind === "task-card")?.id || lesson.id;

const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const $ = selector => target.querySelector(selector);

function allProblems() { return [...coachingProblemBank, ...customProblems]; }
function currentProblem() { return allProblems().find(p => p.id === selectedId) || coachingProblemBank.find(p => p.id === lesson.id); }
function persist(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
function save() {
  try {
    localStorage.setItem(oldStateKey, JSON.stringify(state));
    const status = $("#coaching-save-status");
    if (status) status.textContent = "已保存在此浏览器";
  } catch {}
}

target.innerHTML = `
  <section class="coaching-heading">
    <h1>建模代练题库</h1>
    <p class="lesson-lead">这里只用来选题和保存题面；问答与代练都在同一个“建模助教”对话里完成。先选收藏的题，或贴入新题，再交给助教按规则带看。</p>
  </section>
  <section class="panel problem-bank" aria-labelledby="problem-bank-title">
    <div class="problem-bank-head">
      <div><h2 id="problem-bank-title">题目列表</h2><p class="muted" id="problem-count"></p></div>
      <div class="chips" id="problem-filters" aria-label="筛选题目"></div>
    </div>
    <details class="workbench-card new-problem" id="new-problem-box" open>
      <summary>＋ 添加一道新题</summary>
      <p class="muted">题面只保存在当前浏览器。可先保存，再复制题面交给“建模助教”中的【通用建模代练】。</p>
      <form id="new-problem-form">
        <label class="coaching-label" for="new-title">题目名称（可选）</label>
        <input id="new-title" name="title" maxlength="100" placeholder="例如：图书馆排班优化">
        <label class="coaching-label" for="new-text">完整题面（必填）</label>
        <textarea id="new-text" name="text" rows="7" required placeholder="粘贴原题正文，以及目标、条件、约束、数据说明和附件描述。"></textarea>
        <label class="coaching-label" for="new-source">题面来源链接（可选）</label>
        <input id="new-source" name="source" type="url" maxlength="500" placeholder="原题或附件的公开链接">
        <div class="actions"><button class="primary" type="submit">保存并选中这道新题</button></div>
        <p class="feedback" id="new-problem-status" role="status"></p>
      </form>
    </details>
    <div id="problem-list" class="problem-list"></div>
  </section>
  <div id="selected-problem"></div>`;

const listEl = $("#problem-list");
const filtersEl = $("#problem-filters");
const selected = $("#selected-problem");

function renderProblemList() {
  const counts = {all: allProblems().length, favorite: favorites.size, mine: customProblems.length};
  $("#problem-count").textContent = `共 ${counts.all} 道 · 收藏 ${counts.favorite} 道 · 我添加的 ${counts.mine} 道`;
  filtersEl.innerHTML = ["all", "favorite", "mine"].map(id => {
    const names = {all:"全部", favorite:"我的收藏", mine:"我添加的"};
    return `<button type="button" data-filter="${id}" aria-pressed="${filter===id}" class="${filter===id?"selected":""}">${names[id]} (${counts[id]})</button>`;
  }).join("");
  for (const button of filtersEl.querySelectorAll("button")) button.onclick = () => {filter = button.dataset.filter; renderProblemList();};
  let items = allProblems();
  if (filter === "favorite") items = items.filter(p => favorites.has(p.id));
  if (filter === "mine") items = items.filter(p => p.kind === "custom");
  listEl.innerHTML = items.map(p => `<article class="problem-item ${p.id===selectedId?"selected-problem":""}">
    <div class="problem-item-main"><span class="tag">${esc(p.competition)}</span>${p.kind==="custom"?'<span class="tag">我添加的</span>':""}
      <h3>${esc(p.title)}</h3><p class="muted">${esc(p.summary)}</p><p class="problem-keywords">${esc(p.keywords)}</p></div>
    <div class="problem-item-actions">
      <button type="button" class="button primary" data-open="${esc(p.id)}">开始带看</button>
      <button type="button" class="button" data-star="${esc(p.id)}" aria-label="${favorites.has(p.id)?"取消收藏":"收藏"} ${esc(p.title)}">${favorites.has(p.id)?"★ 已收藏":"☆ 收藏"}</button>
      ${p.kind==="custom"?`<button type="button" class="button" data-delete="${esc(p.id)}">删除</button>`:""}
    </div></article>`).join("") || `<p class="muted">这里还没有题目。</p>`;
  for (const button of listEl.querySelectorAll("[data-open]")) button.onclick = () => selectProblem(button.dataset.open, true);
  for (const button of listEl.querySelectorAll("[data-star]")) button.onclick = () => toggleFavorite(button.dataset.star);
  for (const button of listEl.querySelectorAll("[data-delete]")) button.onclick = () => removeCustom(button.dataset.delete);
  for (const item of listEl.querySelectorAll(".problem-item")) item.onclick = event => { if (event.target.closest("button")) return; selectProblem(item.querySelector("[data-open]").dataset.open, true); };
}
function selectProblem(id, scroll = false) {
  if (!allProblems().some(p => p.id === id)) return;
  selectedId = id; try { localStorage.setItem(selectedKey, id); } catch {}
  renderProblemList(); renderSelected();
  if (scroll) selected.scrollIntoView({behavior:"smooth", block:"start"});
}
function toggleFavorite(id) {
  if (favorites.has(id)) favorites.delete(id); else favorites.add(id);
  persist(favoritesKey, [...favorites]); renderProblemList();
}
function removeCustom(id) {
  if (!confirm("删除这道本地保存的新题？此操作只影响当前浏览器。")) return;
  customProblems = customProblems.filter(p => p.id !== id); favorites.delete(id); persist(customKey, customProblems); persist(favoritesKey, [...favorites]);
  if (selectedId === id) selectProblem(lesson.id); else renderProblemList();
}

function renderDemo(problem) {
  selected.innerHTML = `<section class="coaching-heading"><h1>${esc(lesson.title)}</h1><a href="${esc(lesson.source.url)}" target="_blank" rel="noreferrer">${esc(lesson.source.title)} · 官方题面 ↗</a></section>
  <div class="coaching-layout">
    <section class="panel" aria-label="审题与方案">
      <h2>审题与方案</h2><ol>${lesson.tasks.map(task=>`<li>${esc(task)}</li>`).join("")}</ol>
      <form id="coaching-check"><fieldset><legend>${esc(lesson.check.question)}</legend>
        ${Object.entries(lesson.check.choices).map(([id,label])=>`<label class="choice"><input type="radio" name="check" value="${id}" required> ${esc(label)}</label>`).join("")}
        <button class="primary">确认审题</button></fieldset></form>
      <p id="coaching-feedback" role="status" hidden></p>
      <div id="coaching-methods" hidden><h3>比较方案</h3><form id="coaching-select"><div class="coaching-options">
        ${Object.entries(lesson.methods).map(([id,method])=>`<div class="card"><label><strong><input type="radio" name="method" value="${id}" required> ${esc(method.name)}</strong></label><p>${esc(method.role)}。 ${esc(method.benefit)}</p><p>${esc(method.limit)}</p><p><strong>数据</strong>　${esc(method.inputs)}</p><a href="${esc(method.source)}" target="_blank" rel="noreferrer">方法依据 ↗</a></div>`).join("")}
      </div><label class="coaching-label" for="coaching-notes">我的比较笔记</label><textarea id="coaching-notes" rows="3" placeholder="记下你的比较依据或想尝试的第三种方案"></textarea>
      <div class="actions"><button type="button" id="coaching-recommend">查看建议</button><button class="primary">确认所选方案</button></div>
      <p id="coaching-recommendation" class="feedback" hidden>先用等权评分建立基线，再用多情景最小最大遗憾检验偏好变化下的稳健性。</p></form></div>
    </section>
    <section class="panel coaching-draft" aria-labelledby="coaching-draft-heading"><h2 id="coaching-draft-heading">论文工作台</h2><p id="coaching-decision" class="muted">确认方案后，可把决策记录加入草稿。</p><button type="button" id="coaching-insert" hidden>＋ 加入决策记录</button><label class="coaching-label" for="coaching-text">可编辑草稿</label><textarea id="coaching-text" rows="16" placeholder="可在这里编写题目分析和模型选择依据"></textarea><p id="coaching-save-status" class="muted" role="status"></p></section>
  </div>`;
  const find = selector => selected.querySelector(selector);
  const checkForm = find("#coaching-check"), feedback = find("#coaching-feedback"), select = find("#coaching-select"), notes = find("#coaching-notes"), insert = find("#coaching-insert"), draft = find("#coaching-text"), decision = find("#coaching-decision"), status = find("#coaching-save-status");
  function showProgress() { checkForm.hidden = state.ready; find("#coaching-methods").hidden = !state.ready; const method = lesson.methods[state.method]; insert.hidden = !method; if (method) decision.textContent = "已确认 " + method.name; }
  notes.value = state.notes; draft.value = state.draft; if (lesson.methods[state.method]) select.elements.method.value = state.method; showProgress();
  checkForm.onsubmit = event => { event.preventDefault(); state.ready = checkForm.elements.check.value === lesson.check.answer; feedback.hidden = false; feedback.className = "feedback"; feedback.textContent = state.ready ? lesson.check.feedback : "再想一想：比较城市前，要先统一哪些条件？"; showProgress(); if (state.ready) save(); };
  notes.oninput = () => {state.notes = notes.value; save();}; draft.oninput = () => {state.draft = draft.value; save();};
  find("#coaching-recommend").onclick = () => { const recommendation = find("#coaching-recommendation"); recommendation.hidden = !recommendation.hidden; };
  select.onsubmit = event => { event.preventDefault(); if (!state.ready || !Object.hasOwn(lesson.methods, select.elements.method.value)) return; state.method = select.elements.method.value; save(); showProgress(); };
  insert.onclick = () => { const method = lesson.methods[state.method]; const lines = ["模型选择依据","子问题：为至少十座城市建立高中生宜居排名。","已确认方法："+method.name,"选择依据："+method.role+"。"+method.benefit,"适用限制："+method.limit,"待核验数据："+method.inputs+" "+lesson.dataCheck,"题面来源："+lesson.source.url,"方法依据："+method.source]; if (notes.value.trim()) lines.push("我的比较笔记："+notes.value.trim()); const record = lines.join("\n"); if (draft.value.includes(record)) { status.textContent="这份决策记录已在草稿中"; return; } draft.value=[draft.value.trimEnd(),record].filter(Boolean).join("\n\n"); state.draft=draft.value; save(); draft.focus(); };
}

function handoffText(problem) {
  return [
    "请进入【通用建模代练】，严格按照 MCM Studio 的流程带我处理这道题：",
    "1. 先只审题：复述核心目标、已知条件、约束、交付物、缺失信息和暂定子问题，最后请我确认；此时不要推荐模型。",
    "2. 我确认审题后，再比较至少两种真正不同的可行模型，说明适用条件、本题优缺点、数据需求和实现成本；可应我要求给建议，但不要替我决定。",
    "3. 我明确选择模型后，才输出决策记录：子问题、确认模型、选择理由、假设、变量、公式、待核验数据与来源、模型局限和下一步。",
    "4. 不编造资料、数据、年份、奖项或计算结果；信息不足或依据不确定时标为待核验。若我要求回退或提出第三种思路，请认真评估。",
    "",
    "题目：" + problem.title,
    "题面或任务摘要：" + problem.summary,
    problem.source?.url ? "题面来源：" + problem.source.url : "题面来源：我提供的文本，尚未核验原始出处。",
  ].join("\n");
}

function renderSelected() {
  const problem = currentProblem();
  if (problem.id === lesson.id) { renderDemo(problem); return; }
  selected.innerHTML = `<section class="coaching-heading"><div class="lesson-meta">${esc(problem.competition)} · 已整理任务卡</div><h1>${esc(problem.title)}</h1>
    ${problem.source?.url ? `<a href="${esc(problem.source.url)}" target="_blank" rel="noreferrer">官方题面 ↗</a>` : ""}</section>
  <div class="coaching-layout">
    <section class="panel"><h2>题目依据</h2><p>${esc(problem.summary)}</p>
      <p><strong>方法线索：</strong>${esc(problem.keywords)}</p>
      <p class="muted">${problem.kind==="custom" ? "这是你自己添加的题面，原文保存在当前浏览器，尚未人工核验来源、年份和附件。" : "这是已整理的任务摘要，不是完整原题；具体数据、限制和提交要求请打开官方题面核对。"}</p>
    </section>
    <section class="panel coaching-draft"><h2>交给建模助教带看</h2>
      <p>助手会按同一规则先审题并等你确认，再比较模型；在你明确选择前不替你决定。</p>
      <div class="actions"><button type="button" class="button primary" id="coach-handoff">复制题面并按规则交给助教</button><a class="button" href="${esc(lesson ? "https://udify.app/chat/xJuY6fElZWoEeO36" : "#")}" target="_blank" rel="noreferrer">在新窗口打开通用助教 ↗</a></div>
      <p class="feedback" id="handoff-status" role="status">点击后会自动复制按规则整理的题面，并打开右侧“建模助教”。</p>
      <label class="coaching-label" for="handoff-preview">将发送的内容预览</label>
      <textarea id="handoff-preview" rows="14" readonly>${esc(handoffText(problem))}</textarea>
    </section>
  </div>`;
  const status = $("#handoff-status");
  $("#coach-handoff").onclick = async () => {
    const text = handoffText(problem);
    const copyAttempt = navigator.clipboard?.writeText(text).then(() => true).catch(() => false) || Promise.resolve(false);
    const copied = await Promise.race([copyAttempt, new Promise(resolve => setTimeout(() => resolve(false), 500))]);
    const tutor = document.querySelector("#open-tutor");
    if (tutor) tutor.click(); else window.open("https://udify.app/chat/xJuY6fElZWoEeO36", "_blank", "noopener");
    status.textContent = copied
      ? "题面已复制。右侧助教打开后，先点【通用建模代练】，再在输入框粘贴并发送。浏览器不会跨域自动代发，因此还差这一次粘贴。"
      : "请从下方预览全选题面并复制；在右侧助教里先点【通用建模代练】，再粘贴发送。";
    $("#handoff-preview").focus(); $("#handoff-preview").select();
  };
}

$("#new-problem-form").onsubmit = event => {
  event.preventDefault();
  const form = event.currentTarget, fields = new FormData(form);
  const text = String(fields.get("text") || "").trim();
  const status = $("#new-problem-status");
  if (text.length < 10) { status.textContent = "题面太短，至少粘贴10个字符的完整题目信息。"; return; }
  const title = String(fields.get("title") || "").trim() || (text.split(/\r?\n/)[0].slice(0, 48) || "我的新题");
  const source = String(fields.get("source") || "").trim();
  const id = "custom-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 6);
  const problem = {id, title, competition:"我的新题", summary:text, keywords:"用户提供 · 本机保存 · 待核验来源", kind:"custom", source:source ? {title:"我提供的题面来源",url:source} : null};
  customProblems = [...customProblems, problem]; favorites.add(id); persist(customKey, customProblems); persist(favoritesKey, [...favorites]);
  form.reset(); status.textContent = ""; filter = "all"; selectProblem(id, true);
};

renderProblemList();
renderSelected();
