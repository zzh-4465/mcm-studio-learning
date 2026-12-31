"use strict";

// 学习路线只负责组织与进度；是否已经有可学习内容由真实的内置课程表决定。
const learningMapKey = "mcm.learning.checkins.v1";
const learningMapStages = [
  {key:"foundation", number:"01", title:"打地基", subtitle:"数学、概率与数据准备", groups:["数学基础","概率统计","数据处理"]},
  {key:"forecast", number:"02", title:"解释与预测", subtitle:"从机理、数据到仿真", groups:["预测拟合","机理建模","仿真"]},
  {key:"optimize", number:"03", title:"寻找好方案", subtitle:"优化、网络与智能算法", groups:["数学优化","智能优化","网络分析"]},
  {key:"evaluate", number:"04", title:"评价与检验", subtitle:"决策、模式发现与可信度", groups:["评价决策","机器学习","模型检验"]}
];

function learningMapProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(learningMapKey) || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function learningMapAvailableIds() {
  const ids = new Set(Object.keys(standardModels));
  // 线性代数有一份带 MIT OCW 出处的助教准备稿；可直接阅读，无须先“激活”。
  if (typeof assistantCard === "function" && assistantCard("linear-algebra")) ids.add("linear-algebra");
  return ids;
}

function showLearningMap() {
  const readyIds = learningMapAvailableIds();
  const items = modelTaxonomy.map((item, index) => ({
    ...item,
    order: String(index + 1).padStart(2, "0"),
    ready: readyIds.has(item.id),
    href: Object.hasOwn(standardModels, item.id) ? "#" + item.id : "#assistant-activate/" + item.id
  }));
  app.innerHTML = `
    <section class="map-hero">
      <div class="map-hero-copy">
        <div class="map-eyebrow">MCM STUDIO · 模型打卡地图</div>
        <h1>把建模方法，<br>一站一站学会。</h1>
        <p>沿四条路线选择模型，打开学习即自动打卡。不懂就框选问建模助教；建模题目也直接交给同一个助教对话。路线是学习顺序，不是 78 项已建成的承诺。</p>
        <div class="actions"><a class="button" href="#personal">个人模型库</a><a class="button" href="#import">添加个人模型</a></div>
      </div>
      <div class="map-progress-card" aria-label="我的打卡进度">
        <span>我的学习旅程</span>
        <strong><span id="map-progress-count">0 / 0</span></strong>
        <p>已打卡 / 当前可学习卡片</p>
        <div class="map-progress-track"><span id="map-progress-bar"></span></div>
        <button type="button" id="map-reset-progress">清空打卡记录</button>
      </div>
    </section>
    <div class="map-toolbar">
      <label class="map-search"><span>搜索路线节点</span><input id="query" type="search" aria-label="搜索模型" placeholder="搜索模型、别名、方法，如 AHP、选址"></label>
      <div class="map-legend" aria-label="图例"><span><i class="map-dot ready"></i>可学习</span><span><i class="map-dot done"></i>已打卡</span><span><i class="map-dot pending"></i>待建设</span></div>
    </div>
    <div class="map-board-head"><h2 id="count"></h2><p class="muted">只点击可学习的节点；灰色节点只是路线占位，没有课程内容，不会打开空白表单。</p></div>
    <div id="cards" class="learning-map"></div>`;

  const count = app.querySelector("#count");
  const board = app.querySelector("#cards");

  function refreshProgress() {
    const done = learningMapProgress();
    const total = items.filter(x => x.ready).length;
    const finished = items.filter(x => x.ready && done[x.id]).length;
    app.querySelector("#map-progress-count").textContent = finished + " / " + total;
    app.querySelector("#map-progress-bar").style.width = total ? (100 * finished / total) + "%" : "0%";
  }

  function nodeMarkup(item, done) {
    const state = done && item.ready ? "已打卡" : item.id === "linear-algebra" ? "助教准备稿" : item.ready ? "可学习" : "待建设";
    const inner = `<span class="map-node-top"><span class="map-node-number">${item.order}</span><span class="map-node-status">${state}</span></span><strong>${escapeModel(item.name)}</strong><small>${escapeModel(item.alias || item.tags || item.group)}</small>`;
    if (!item.ready) {
      return `<article class="card map-node pending" title="仍在建设中，暂无课程内容">${inner}</article>`;
    }
    return `<a class="card map-node ready${done ? " done" : ""}" href="${item.href}" data-map-checkin="${escapeModel(item.id)}" aria-label="${escapeModel(item.name)}，${done ? "已打卡，继续学习" : "开始学习并打卡"}">${inner}</a>`;
  }

  function refresh() {
    const query = app.querySelector("#query").value.trim().toLowerCase();
    const done = learningMapProgress();
    let visible = 0;
    board.innerHTML = learningMapStages.map(stage => {
      const groups = stage.groups.map(group => {
        const entries = items.filter(item => item.group === group && (!query || [item.name, item.alias, item.tags, item.group].join(" ").toLowerCase().includes(query)));
        if (!entries.length) return "";
        visible += entries.length;
        return `<section class="map-group" aria-label="${group}"><h3><span>${group}</span><small>${entries.length} 个节点</small></h3><div class="map-nodes">${entries.map(item => nodeMarkup(item, done[item.id])).join("")}</div></section>`;
      }).join("");
      return groups ? `<section class="map-stage stage-${stage.key}" aria-labelledby="stage-${stage.key}"><div class="map-stage-head"><span class="map-stage-number">${stage.number}</span><div><h2 id="stage-${stage.key}">${stage.title}</h2><p>${stage.subtitle}</p></div></div><div class="map-stage-groups">${groups}</div></section>` : "";
    }).join("");
    if (!visible) board.innerHTML = "<div class='panel'><p>没有匹配的节点。可以搜索模型名、别名或类别，或清空搜索。</p></div>";
    count.textContent = query ? "路线中找到 " + visible + " 个节点" : "四条路线 · " + items.length + " 个节点";
    refreshProgress();
    for (const link of board.querySelectorAll("[data-map-checkin]")) {
      link.addEventListener("click", () => {
        const progress = learningMapProgress();
        progress[link.dataset.mapCheckin] = new Date().toISOString();
        try { localStorage.setItem(learningMapKey, JSON.stringify(progress)); } catch {}
        refreshProgress();
      });
    }
  }

  app.querySelector("#query").oninput = refresh;
  app.querySelector("#map-reset-progress").onclick = () => {
    if (!confirm("清空这张地图上的打卡记录？学习内容不会受影响。")) return;
    try { localStorage.removeItem(learningMapKey); } catch {}
    refresh();
  };
  refresh();
}
