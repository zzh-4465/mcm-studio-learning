"use strict";

const lesson = coachingCase;
const key = "mcm.coaching." + lesson.id;
const state = {ready:false, method:"", draft:"", notes:""};
try {Object.assign(state, JSON.parse(localStorage.getItem(key)));} catch {}

const methods = lesson.methods;
const target = document.querySelector("#coaching");
target.innerHTML = `
  <section class="coaching-heading">
    <h1>${lesson.title}</h1>
    <a href="${lesson.source.url}" target="_blank" rel="noreferrer">${lesson.source.title} · 官方题面 ↗</a>
  </section>
  <div class="coaching-layout">
    <section class="panel" aria-label="审题与方案">
      <h2>审题与方案</h2>
      <ol>${lesson.tasks.map(task=>`<li>${task}</li>`).join("")}</ol>
      <form id="coaching-check">
        <fieldset>
          <legend>${lesson.check.question}</legend>
          ${Object.entries(lesson.check.choices).map(([id,label])=>`
            <label class="choice"><input type="radio" name="check" value="${id}" required> ${label}</label>
          `).join("")}
          <button class="primary">确认审题</button>
        </fieldset>
      </form>
      <p id="coaching-feedback" role="status" hidden></p>
      <div id="coaching-methods" hidden>
        <h3>比较方案</h3>
        <form id="coaching-select">
          <div class="coaching-options">
            ${Object.entries(methods).map(([id,method])=>`
              <div class="card">
                <label><strong><input type="radio" name="method" value="${id}" required> ${method.name}</strong></label>
                <p>${method.role}。 ${method.benefit}</p>
                <p>${method.limit}</p>
                <p><strong>数据</strong>　${method.inputs}</p>
                <a href="${method.source}" target="_blank" rel="noreferrer">方法依据 ↗</a>
              </div>
            `).join("")}
          </div>
          <label class="coaching-label" for="coaching-notes">我的比较笔记</label>
          <textarea id="coaching-notes" rows="3" placeholder="记下你的比较依据或想尝试的第三种方案"></textarea>
          <div class="actions">
            <button type="button" id="coaching-recommend">查看建议</button>
            <button class="primary">确认所选方案</button>
          </div>
          <p id="coaching-recommendation" class="feedback" hidden>先用等权评分建立基线，再用多情景最小最大遗憾检验偏好变化下的稳健性。</p>
        </form>
      </div>
    </section>
    <section class="panel coaching-draft" aria-labelledby="coaching-draft-heading">
      <h2 id="coaching-draft-heading">论文工作台</h2>
      <p id="coaching-decision" class="muted">确认方案后，可把决策记录加入草稿。</p>
      <button type="button" id="coaching-insert" hidden>＋ 加入决策记录</button>
      <label class="coaching-label" for="coaching-text">可编辑草稿</label>
      <textarea id="coaching-text" rows="16" placeholder="可在这里编写题目分析和模型选择依据"></textarea>
      <p id="coaching-save-status" class="muted" role="status"></p>
    </section>
  </div>`;

const find = selector => target.querySelector(selector);
const checkForm = find("#coaching-check");
const feedback = find("#coaching-feedback");
const select = find("#coaching-select");
const notes = find("#coaching-notes");
const insert = find("#coaching-insert");
const draft = find("#coaching-text");
const decision = find("#coaching-decision");
const status = find("#coaching-save-status");

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    status.textContent = "已保存在此浏览器";
  } catch {
    status.textContent = "浏览器无法保存，请复制草稿。";
  }
}

function showProgress() {
  checkForm.hidden = state.ready;
  find("#coaching-methods").hidden = !state.ready;
  const method = methods[state.method];
  insert.hidden = !method;
  if (method) decision.textContent = "已确认 " + method.name;
}

notes.value = state.notes;
draft.value = state.draft;
if (methods[state.method]) select.elements.method.value = state.method;
showProgress();
checkForm.onsubmit = event => {
  event.preventDefault();
  state.ready = checkForm.elements.check.value === lesson.check.answer;
  feedback.hidden = false;
  feedback.className = "feedback";
  feedback.textContent = state.ready ? lesson.check.feedback : "再想一想：比较城市前，要先统一哪些条件？";
  showProgress();
  if (state.ready) save();
};
notes.oninput = () => {state.notes = notes.value;save();};
draft.oninput = () => {state.draft = draft.value;save();};
find("#coaching-recommend").onclick = () => {
  const recommendation = find("#coaching-recommendation");
  recommendation.hidden = !recommendation.hidden;
};
select.onsubmit = event => {
  event.preventDefault();
  if (!state.ready || !Object.hasOwn(methods, select.elements.method.value)) return;
  state.method = select.elements.method.value;
  save();
  showProgress();
};
insert.onclick = () => {
  const method = methods[state.method];
  const lines = [
    "模型选择依据",
    "子问题：为至少十座城市建立高中生宜居排名。",
    "已确认方法：" + method.name,
    "选择依据：" + method.role + "。" + method.benefit,
    "适用限制：" + method.limit,
    "待核验数据：" + method.inputs + " " + lesson.dataCheck,
    "题面来源：" + lesson.source.url,
    "方法依据：" + method.source,
  ];
  if (notes.value.trim()) lines.push("我的比较笔记：" + notes.value.trim());
  const record = lines.join("\n");
  if (draft.value.includes(record)) {
    status.textContent = "这份决策记录已在草稿中";
    return;
  }
  draft.value = [draft.value.trimEnd(), record].filter(Boolean).join("\n\n");
  state.draft = draft.value;
  save();
  draft.focus();
};
