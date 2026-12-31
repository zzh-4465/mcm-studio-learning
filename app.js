"use strict";
const app=document.querySelector("#app");
const catalog = modelTaxonomy.map(item=>({...item,ready:Object.hasOwn(standardModels,item.id),activated:Boolean(typeof activatedRecords!=="undefined"&&activatedRecords[item.id]),activationAvailable:(typeof activationPilotIds!=="undefined"&&activationPilotIds.has(item.id))}));
const catalogGroups = [...new Set(catalog.map(item=>item.group))];
const sections=["原理与适用条件","数学公式与建模步骤","完整例题","交互实验","代码实现","美赛应用与模型改进","掌握度检测"];
const labels=["便利性","安静程度","改造成本"];
function showCatalog() {
  app.innerHTML="<section class='hero'><small>数学建模 · 模型库</small><h1>模型学习中心</h1><p>查找适合的方法，再通过公式、例题和实验掌握它。</p><div class='actions'><a class='button' href='#import'>添加个人模型</a><a class='button' href='#personal'>个人模型库</a></div></section><div class='controls'><input id='query' type='search' aria-label='搜索模型' placeholder='搜索模型、别名、问题，如 AHP、选址'><select id='level' aria-label='难度'><option value=''>全部难度</option><option>入门</option><option>进阶</option></select></div><div class='chips' id='groups'></div><h2 id='count'></h2><div class='grid' id='cards'></div>";
  let category="";
  const groups=app.querySelector("#groups");
  for(const name of ["全部",...catalogGroups]) {
    const btn=document.createElement("button");
    btn.textContent=name;btn.setAttribute("aria-pressed",String(name==="全部"));
    btn.onclick=()=>{category=name==="全部"?"":name;for(const el of groups.children)el.setAttribute("aria-pressed",String(el===btn));refresh();};
    groups.append(btn);
  }
  function refresh() {
    const q=app.querySelector("#query").value.trim().toLowerCase();
    const level=app.querySelector("#level").value;
    const results=catalog.filter(x=>(!category||x.group===category)&&(!level||x.level===level)&&([x.name,x.alias,x.tags,x.group].join(" ").toLowerCase().includes(q)));
    app.querySelector("#count").textContent="模型与方法 · "+results.length+" 项";
    for(const btn of groups.children)btn.classList.toggle("selected",btn.getAttribute("aria-pressed")==="true");
    const savedIds=new Set(personalRecords().map(record=>record.card.id));
    app.querySelector("#cards").innerHTML=results.map(x=>{
      const tag=x.ready?"<a class='card' href='#"+x.id+"'>":x.activated?"<a class='card activated-card' href='#activated/"+x.id+"'>":"<article class='card'>";
      const status=x.ready?x.level+" · 可试学":x.activated?"按需激活 · 已保存":x.level;
      const saved=savedIds.has(catalogNoteId(x.id));
      const action=x.ready||x.activated?"":"<div class='actions'><a class='button activation-entry' href='#learn/"+x.id+"'>"+(saved?"打开个人学习卡":"创建个人学习卡")+"</a>"+
        (activationServerReady&&x.activationAvailable?"<a class='button' href='#activate/"+x.id+"'>按需激活</a>":"")+"</div>";
      const manage=x.activated&&!x.ready?"<div class='actions'><a class='button activation-manage' href='#activate/"+x.id+"'>生成记录 / 重新生成</a></div>":"";
      return tag+"<span class='tag'>"+x.group+"</span> <span class='tag "+(x.ready||x.activated?"":"pending")+"'>"+status+"</span><h3>"+x.name+"</h3><div class='muted'>"+x.alias+"</div><p>"+x.tags+"</p>"+action+(x.ready||x.activated?"</a>":"</article>")+manage;
    }).join("")||"<p>没有匹配的模型。</p>";
  }
  app.querySelector("#query").oninput=refresh;app.querySelector("#level").onchange=refresh;refresh();
}
function showLab(target) {
  target.innerHTML=`
    <p class="lesson-lead">改动上三角的标度，观察倒数、权重和 CR 如何联动。</p>
    <div class="lab-workbench"><section class="workbench-card">
      <h2>编辑判断矩阵</h2><p>对角线固定为 1，下三角自动取倒数。</p>
      ${matrixEditor("lab")}
      <div class="lab-settings"><label>权重算法 <select id="method">
      <option value="eigen">最大特征值法</option><option value="mean">算术平均法</option>
      <option value="geom">几何平均法</option></select></label>
      <div class="actions"><button id="consistent" type="button">一致样例</button><button id="inconsistent" type="button">不一致样例</button></div></div>
    </section><section class="workbench-card"><h2>计算结果</h2><div id="result" aria-live="polite"></div></section></div>`;
  const inputs=criteriaRatios.map((_,i)=>target.querySelector("[data-ratio='"+i+"']"));
  const result=target.querySelector("#result");
  function update(){
    const ratios=inputs.map(input=>number(input.value));
    target.querySelectorAll("[data-reciprocal]").forEach(output=>{
      const value=ratios[Number(output.dataset.reciprocal)];
      output.textContent=Number.isFinite(value)&&value>=1/9&&value<=9?Number((1/value).toFixed(4)):"—";
    });
    try {
      const {weights,lambda,ci,cr}=calculate(ratios,target.querySelector("#method").value);
      const bars=weights.map((value,i)=>{
        const pct=(value*100).toFixed(2);
        return "<div class='bar-label'>"+labels[i]+"<strong>"+pct+"%</strong></div><div class='bar' aria-hidden='true'><span style='width:"+pct+"%'></span></div>";
      }).join("");
      result.innerHTML=bars+`<dl class="metric-grid"><div><dt>λₘₐₓ</dt><dd>${lambda.toFixed(4)}</dd></div><div><dt>CI</dt><dd>${ci.toFixed(4)}</dd></div><div><dt>RI</dt><dd>0.58</dd></div><div><dt>CR</dt><dd>${cr.toFixed(4)}</dd></div></dl>
      <p class="diagnostic ${cr<.10?"success":"warning"}">${cr<.10?"CR < 0.10，按本例阈值接受。":"CR ≥ 0.10，建议复查两两比较。"}</p>`;
    } catch(error){result.textContent=error.message;}
  }
  function preset(values){inputs.forEach((input,i)=>{input.value=values[i];});update();}
  target.querySelector("#consistent").onclick=()=>preset(criteriaRatios);
  target.querySelector("#inconsistent").onclick=()=>preset([3,2,1]);
  target.oninput=update;update();
}

const questions=ahpCard.ahp.questions;
function caseProgress(state) {
  return "<ol class='task-roadmap' aria-label='建模任务进度'>"+ahpStages.map((title,i)=>{
    const item=state.history[i];
    const current=i===state.step;
    const status=item?{correct:"已完成",revealed:"已查看答案",skipped:"已跳过"}[item.result]:current?"进行中":"待解锁";
    return "<li class='"+(current?"current":i<state.step?"past":"future")+"'"+(current?" aria-current='step'":"")+"><span class='step-index'>"+(i+1)+"</span><strong>"+title+"</strong><span class='step-status'>"+status+"</span></li>";
  }).join("")+"</ol>";
}

function caseContext(task) {
  if(task.matrix) return `<fieldset class="case-fieldset"><legend>专家意见</legend><ol>${criteriaPairs.map(pair=>"<li>"+pair.prompt+"</li>").join("")}</ol>
    <p class="formula-caption">按行指标相对列指标填写。对角线固定，其他六格都可以编辑。</p>
    <details class="scale-guide"><summary>查看 Saaty 标度表</summary><dl>
    <div><dt>1</dt><dd>同等重要</dd></div><div><dt>3</dt><dd>稍微重要</dd></div><div><dt>5</dt><dd>明显重要</dd></div><div><dt>7</dt><dd>强烈重要</dd></div><div><dt>9</dt><dd>极端重要</dd></div>
    </dl><p>2、4、6、8 表示相邻等级之间的判断，反向比较取倒数。</p></details></fieldset>`;
  if(task.table) return `<table class="data-table"><thead><tr><th>准则</th><th>权重</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>
    <tr><th>便利性</th><td>6/9</td><td>1/2</td><td>1/3</td><td>1/6</td></tr><tr><th>安静程度</th><td>2/9</td><td>1/6</td><td>1/3</td><td>1/2</td></tr>
    <tr><th>改造成本</th><td>1/9</td><td>1/2</td><td>1/3</td><td>1/6</td></tr></tbody></table>`;
  return "";
}

function showPractice(target, quiz) {
  const list=quiz?[{...questions[3],q:"完全一致的三阶判断矩阵中，λₘₐₓ=3、RI=0.58。CR 为多少？"}]:questions;
  const key=quiz?"mcm.ahp.quiz.v1":"mcm.ahp.practice.v2";
  let state={step:0,history:[]};
  try {
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored&&Array.isArray(stored.history)&&Number.isInteger(stored.step)&&stored.step>=0&&stored.step<=list.length) state=stored;
  } catch {}
  function save(){try {localStorage.setItem(key,JSON.stringify(state));}catch {}}
  function render(){
    const roadmap=quiz?"":"<p class='lesson-lead'>为校园共享自习室选址，在地点 A、B、C 中选出综合优先度最高的方案。</p>"+caseProgress(state);
    if(state.step===list.length){
      const correct=state.history.filter(x=>x.result==="correct").length;
      target.innerHTML=roadmap+"<p class='feedback'>已完成。答对 "+correct+" 项，查看或跳过 "+(list.length-correct)+" 项。</p><button id='restart'>重新练习</button>";
      target.querySelector("#restart").onclick=()=>{state={step:0,history:[]};save();render();};
      return;
    }
    const task=list[state.step];
    const selected=state.history[state.step];
    const draft=state.draft ?? {};
    const inputs=task.matrix?matrixEditor("practice"):task.options?
      "<div class='choice-group'>"+task.options.map((option,i)=>{
        const label=Array.isArray(option)?"<strong>方案 "+["一","二","三"][i]+"</strong>"+hierarchy(option):"<strong>"+option+"</strong>";
        return "<label class='choice-card'><input type='radio' name='option' value='"+i+"'><span class='choice-content'>"+label+"</span></label>";
      }).join("")+"</div>":"<label>你的答案 <input class='wide' type='text' name='numeric' autocomplete='off' placeholder='支持分数、小数。多项答案用空格分开'></label>";
    const method=task.methods?"<label>选择计算方法 <select name='method'>"+task.methods.map(s=>"<option>"+s+"</option>").join("")+"</select></label>":"";
    target.innerHTML=roadmap+`<section class="active-task"><div class="lesson-meta">${quiz?"掌握度检测":ahpStages[state.step]}<span>${state.step+1} / ${list.length}</span></div>
    <h2>${task.q}</h2>${caseContext(task)}
    <form>${method}${inputs}<div id="feedback" role="status"></div>
    <div class="actions task-actions"><button class="primary" type="submit">提交答案</button><button id="hint" type="button">查看提示</button><button id="reveal" type="button">查看答案</button><button id="skip" type="button">跳过</button></div>
    </form><button class="primary" id="continue" hidden>继续 →</button></section>`;
    const feedback=target.querySelector("#feedback"), form=target.querySelector("form"), next=target.querySelector("#continue");
    const hint=target.querySelector("#hint");
    const restore = selected?.fields ?? draft.fields ?? {};
    for(const input of form.elements) {
      if(!input.name || !(input.name in restore)) continue;
      if(input.type==="radio") input.checked=input.value===restore[input.name];
      else input.value=restore[input.name];
    }
    const matrixFields=["m01","m02","m10","m12","m20","m21"];
    function reportFor(fields){return practiceMatrixCheck(matrixFields.map(field=>fields[field]??""));}
    function finish(record){
      if(!next.hidden)return;
      state.history[state.step]=record;
      delete state.draft;
      save();
      const label={correct:"答对了",revealed:"答案解析",skipped:"已跳过"}[record.result];
      const summary=document.createElement("p");
      summary.className="feedback";
      summary.textContent=label+"。"+task.why;
      feedback.replaceChildren(summary);
      feedback.className="";
      if(task.matrix && record.result==="correct") feedback.insertAdjacentHTML("beforeend",matrixFeedback(reportFor(record.fields)));
      for(const element of form.elements)element.disabled=true;
      next.hidden=false;
    }
    function checkpoint(fields) {
      state.draft={fields,hint:hint.disabled};
      save();
    }
    function record(result){
      const fields=Object.fromEntries(new FormData(form));
      return {result,fields,answer:fields.option??fields.numeric??null,method:fields.method??null,hints:hint.disabled?1:0};
    }
    next.onclick=()=>{state.step++;save();render();};
    if(selected){finish(selected);return;}
    if(draft.hint){hint.disabled=true;feedback.textContent=task.hint;feedback.className="feedback";}
    form.oninput=()=>checkpoint(Object.fromEntries(new FormData(form)));
    form.onsubmit=event=>{
      event.preventDefault();
      const current=record("correct");
      checkpoint(current.fields);
      if(task.matrix){
        const report=reportFor(current.fields);
        if(report.passed) finish(current);
        else {feedback.className="matrix-feedback";feedback.innerHTML=matrixFeedback(report);}
        return;
      }
      const raw=current.answer??"";
      const values=raw.trim().split(/[\s,，]+/).map(number);
      const correct=task.options?raw===task.expected:values.length===task.expected.length&&values.every((v,i)=>Math.abs(v-task.expected[i])<.005);
      if(correct)finish(current);
      else {feedback.textContent="还未通过。检查输入顺序和计算，或查看提示。";feedback.className="feedback error";}
    };
    hint.onclick=()=>{
      hint.disabled=true;
      checkpoint(Object.fromEntries(new FormData(form)));
      const message=document.createElement("p");
      message.className="feedback";
      message.textContent=task.hint;
      feedback.prepend(message);
    };
    target.querySelector("#skip").onclick=()=>finish(record("skipped"));
    target.querySelector("#reveal").onclick=()=>finish(record("revealed"));
  }
  render();
}
window.addEventListener("hashchange",()=>{route();window.scrollTo(0,0);});
async function boot(){
  if(false && typeof loadActivatedModels==="function"){
    try{await loadActivatedModels();}catch(error){console.warn("按需激活资料未载入：",error);}
  }
  route();
}
boot();
