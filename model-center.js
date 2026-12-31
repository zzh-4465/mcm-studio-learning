"use strict";

const personalKey = "mcm.models.personal.v1";
const escapeModel = value => String(value).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const paragraphMarkup = items => items.map(t=>"<p>"+escapeModel(t)+"</p>").join("");
const readStore = (key, fallback) => {try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
function personalRecords() {
  const records=readStore(personalKey,[]);
  return Array.isArray(records)?records.filter(r=>r?.card&&r.card.calculator!=="ahp"&&!validateModel(r.card).length):[];
}
function safeSave(key,value) {
  try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
const personalHref = id => "#model/personal/"+id;
const mathText = value=>"<div class='equation model-expression'>"+escapeModel(value)+"</div>";

function modelSources(card) {
  if(!card.sources.length)return "";
  return "<div class='model-sources'><p class='muted'>参考资料</p><ul>"+card.sources.map(s=>"<li><a href='"+escapeModel(s.url)+"' target='_blank' rel='noopener noreferrer'>"+escapeModel(s.title)+"</a> · "+escapeModel(s.locator)+"</li>").join("")+"</ul></div>";
}
function basicOverview(card,base) {
  return "<div class='lesson-meta'>"+escapeModel(card.group+" · "+card.difficulty)+"</div><h1>"+escapeModel(card.name)+"</h1><p class='lesson-lead'>"+escapeModel(card.overview.lead)+"</p>"+
    "<div class='overview-diagram'><h2>要解决的问题</h2><p>"+escapeModel(card.overview.goal)+"</p></div>"+
    "<ol class='overview-flow'>"+card.overview.steps.map(s=>"<li><strong>"+escapeModel(s.title)+"</strong><span>"+escapeModel(s.description)+"</span></li>").join("")+"</ol>"+
    (card.prerequisites.length?"<div class='prereq-links'><strong>前置知识</strong>"+card.prerequisites.map((x,i)=>"<a class='button' href='"+base+"/pre-"+i+"'>"+escapeModel(x.title)+"</a>").join("")+"</div>":"")+
    "<div class='actions'><a class='button primary' href='"+base+"/0'>开始学习 →</a>"+((card.practice||hasMatrixLesson(card)||["topsis","lp","entropy"].includes(card.calculator))?"<a class='button' href='"+base+"/2'>进入练习</a>":"")+"</div>";
}
function modelFormulaCards(card) {
  return "<div class='formula-grid'>"+card.formulas.map(f=>"<article class='formula-card'><h2>"+escapeModel(f.title)+"</h2>"+mathText(f.expression)+"<p>"+escapeModel(f.caption)+"</p></article>").join("")+"</div>";
}
function showModel(card, chapter, record, activatedRecord) {
  const base=record?personalHref(card.id):activatedRecord?"#activated/"+card.id:"#"+card.id;
  const source=modelSources(card);
  const lessonLabels=card.calculator==="ahp"?sections:["原理与适用条件","数学公式与建模步骤","完整例题","交互实验","代码与计算结果","模型应用","掌握度检测"];
  const navigation=lessonLabels.map((name,i)=>"<a href='"+base+"/"+i+"' "+(chapter===String(i)?"class='current' aria-current='page'":"")+">"+name+"</a>").join("");
  app.innerHTML="<a class='crumb' href='"+(record?"#personal":"#catalog")+"'>← "+(record?"个人模型库":"模型目录")+"</a><div class='layout'><aside class='side'><a href='"+base+"'>模型总览</a>"+navigation+"</aside><section class='panel' id='lesson'></section></div>";
  const panel=app.querySelector("#lesson");
  if(!chapter) {
    panel.innerHTML=(card.calculator==="ahp"?ahpOverview():basicOverview(card,base))+source;
    return;
  }
  if(card.calculator==="ahp" && Object.hasOwn(prerequisites,chapter)){panel.innerHTML=ahpPrerequisite(chapter);return;}
  if(/^pre-\d+$/.test(chapter)){
    const item=card.prerequisites[Number(chapter.slice(4))];
    if(item){panel.innerHTML="<h1>"+escapeModel(item.title)+"</h1>"+paragraphMarkup(item.paragraphs)+"<a class='button' href='"+base+"'>返回总览</a>";return;}
  }
  if(!/^[0-6]$/.test(chapter)){location.hash=base;return;}
  const index=Number(chapter);
  panel.innerHTML="<h1>"+lessonLabels[index]+"</h1><div id='section-content'></div>"+source+(index<6?"<a class='button primary' href='"+base+"/"+(index+1)+"'>下一章 →</a>":"");
  const target=panel.querySelector("#section-content");
  if(index===0 || index===5){target.innerHTML=paragraphMarkup(index===0?card.chapters.principles:card.chapters.application);return;}
  if(index===1){
    target.innerHTML=card.calculator==="ahp"?ahpFormulas():card.formulas.length?modelFormulaCards(card):"<p>公式待补充。</p>";
    return;
  }
  if(hasMatrixLesson(card)){
    if(index===2||index===6)showMatrixPractice(target,card,record,index===6);
    else showMatrixWorkbench(target,index===4);
    return;
  }
  if(card.calculator==="ahp"){
    if(index===3)showLab(target);
    if(index===4)showCode(target);
    if(index===2||index===6)showPractice(target,index===6);
    return;
  }
  if(card.calculator==="topsis"){
    if(index===2||index===6)showTopsisPractice(target,card,record,index===6);
    else showTopsisLab(target,card,index===4);
    return;
  }
  if(card.calculator==="lp") {
    if(index===2||index===6)showLpPractice(target,card,record,index===6);
    else showLpLab(target,card,index===4);
    return;
  }
  if(card.calculator==="entropy") {
    if(index===2||index===6)showEntropyPractice(target,card,index===6);
    else showEntropyLab(target,card,index===4);
    return;
  }

  if(card.practice&&(index===2||index===6)){
    const {context,tasks}=card.practice;
    const quiz=index===6;
    showGuidedQuestions(target,{
      tasks:quiz?tasks.slice(-1):tasks,
      key:practiceKey(card,record,quiz),
      context:paragraphMarkup([context]),
      results:paragraphMarkup(card.chapters.check)
    });
    return;
  }
  const notes=index===4?card.chapters.code:index===6?card.chapters.check:[];
  target.innerHTML=paragraphMarkup(notes)+"<p class='feedback'>这个模型尚未绑定已验证的计算工具。可以学习已导入的资料和公式。</p>";
}
const formatValue = number => number.toFixed(4).replace(/\.?0+$/,"") || "0";
function topsisInputTable(data, editable) {
  const heads=data.criteria.map(c=>"<th scope='col'>"+escapeModel(c.name)+"<br><small>"+(c.direction==="benefit"?"越大越好":"越小越好")+" · 权重 "+formatValue(c.weight)+"</small></th>").join("");
  return "<div class='matrix-scroll'><table class='data-table topsis-input'><thead><tr><th>方案</th>"+heads+"</tr></thead><tbody>"+data.alternatives.map((r,i)=>"<tr><th scope='row'>"+escapeModel(r.name)+"</th>"+r.values.map((v,j)=>
    "<td>"+(editable?"<input name='r"+i+"c"+j+"' autocomplete='off' aria-label='"+escapeModel(r.name+" · "+data.criteria[j].name)+"' value='"+v+"'>":formatValue(v))+"</td>"
  ).join("")+"</tr>").join("")+"</tbody></table></div>";
}
function topsisResults(result) {
  if(result.degenerate)return "<p class='feedback'>正、负理想解重合，当前准则不能区分方案。</p>";
  return (result.zeroColumns.length?"<p class='formula-caption'>全零列："+escapeModel(result.zeroColumns.join("、"))+"，该列不贡献距离。</p>":"")+
    "<div class='matrix-scroll'><table class='data-table'><thead><tr><th>排名</th><th>方案</th><th>到正理想解</th><th>到负理想解</th><th>贴近度</th></tr></thead><tbody>"+
    result.rows.map(r=>"<tr><td>"+r.rank+"</td><th scope='row'>"+escapeModel(r.name)+"</th><td>"+r.positive.toFixed(4)+"</td><td>"+r.negative.toFixed(4)+"</td><td>"+r.score.toFixed(4)+"</td></tr>").join("")+"</tbody></table></div>"+
    "<section aria-label='贴近度图'>"+result.rows.map(r=>"<div class='bar-label'>"+escapeModel(r.name)+"<strong>"+r.score.toFixed(4)+"</strong></div><div class='bar' aria-hidden='true'><span style='width:"+(100*r.score)+"%'></span></div>").join("")+"</section>";
}
function showTopsisLab(target,card,showCode) {
  const data=card.example;
  target.innerHTML="<p class='lesson-lead'>"+escapeModel(data.title)+"</p>"+(showCode?paragraphMarkup(card.chapters.code)+
    "<pre><code>r = x / norm(x, axis=0)\nv = r * normalized_weights\nD_pos = distance(v, ideal)\nD_neg = distance(v, worst)\nscore = D_neg / (D_pos + D_neg)</code></pre>":"")+"<form class='workbench-card'><h2>方案数据</h2>"+topsisInputTable(data,true)+"<button class='primary'>计算贴近度</button></form><div id='topsis-result' aria-live='polite'></div>";
  const form=target.querySelector("form");
  const output=target.querySelector("#topsis-result");
  function run(){
    const formData=new FormData(form);
    const alternatives=data.alternatives.map((r,i)=>({name:r.name,values:r.values.map((_,j)=>number(formData.get("r"+i+"c"+j)??""))}));
    if(alternatives.some(x=>x.values.some(v=>!Number.isFinite(v)||Math.abs(v)>1e12))){
      output.textContent="请填有效数值，绝对值不超过 10^12。";return;
    }
    output.innerHTML="<h2>距离与排序</h2>"+topsisResults(calculateTopsis({...data,alternatives}));
  }
  form.onsubmit=event=>{event.preventDefault();run();};
  form.oninput=()=>{output.textContent="数据已修改，请重新计算。";};
  run();
}
function showTopsisPractice(target,card,record,quiz) {
  const {example}=card;
  const result=calculateTopsis(example);
  if(result.degenerate){
    target.innerHTML="<p class='feedback'>本案例的方案无法区分。可在交互实验中修改数据，或编辑个人模型的案例。</p>";
    return;
  }
  const original=result.rows.find(r=>r.name===example.alternatives[0].name);
  const tasks=[
    {title:"识别准则方向",prompt:"第一项准则在构造正理想解时应取哪一端？",choices:["该加权列的最大值","该加权列的最小值"],answers:[example.criteria[0].direction==="benefit"?0:1],hint:"先看第一项准则是越大越好还是越小越好。"},
    {title:"计算贴近度",prompt:"计算首个方案的贴近度，保留至少 3 位小数。",value:original.score,hint:"分别计算两个距离，再用 D⁻ / (D⁺ + D⁻)。"},
    {title:"给出排序",prompt:"哪个方案排名最高？若并列，选任意一个并列第一的方案。",choices:example.alternatives.map(r=>r.name),answers:example.alternatives.map((r,i)=>result.rows.some(x=>x.name===r.name&&x.rank===1)?i:-1).filter(i=>i>=0),hint:"贴近度越高，排序越靠前。"}
  ].slice(quiz?-1:0);
  showGuidedQuestions(target, {tasks, key:practiceKey(card,record,quiz), context:"<p class='lesson-lead'>"+escapeModel(example.title)+"</p>"+topsisInputTable(example,false), results:topsisResults(result)});
}
function practiceKey(card,record,quiz){return "mcm.practice."+card.calculator+"."+card.id+"."+(record?.revision??1)+(quiz?".quiz":"");}
function showGuidedQuestions(target,{tasks,key,context,results}) {
  let index=readStore(key,0);
  if(!Number.isInteger(index)||index<0||index>tasks.length)index=0;
  function render(){
    const steps="<ol class='task-roadmap'>"+tasks.map((t,i)=>"<li class='"+(i===index?"current":i<index?"past":"future")+"'><span class='step-index'>"+(i+1)+"</span><strong>"+t.title+"</strong><span class='step-status'>"+(i===index?"进行中":i<index?"已完成":"待解锁")+"</span></li>").join("")+"</ol>";
    if(index===tasks.length){
      target.innerHTML=steps+"<p class='feedback'>练习完成，下面是完整结果。</p>"+results+"<button id='restart-topsis'>重新练习</button>";
      target.querySelector("#restart-topsis").onclick=()=>{index=0;safeSave(key,index);render();};
      return;
    }
    const task=tasks[index];
    target.innerHTML=context+steps+
      "<section class='active-task'><h2>"+task.prompt+"</h2><form>"+
      (task.choices?task.choices.map((s,i)=>"<label class='choice-card'><input type='radio' value='"+i+"' name='answer'>"+escapeModel(s)+"</label>").join(""):"<label>你的答案<input name='answer' class='wide' autocomplete='off' inputmode='text'></label>")+
      "<div class='actions'><button class='primary'>提交答案</button><button type='button' id='topsis-hint'>查看提示</button></div></form><div id='topsis-feedback' role='status'></div><button id='topsis-next' class='primary' hidden>继续 →</button></section>";
    const form=target.querySelector("form"), feedback=target.querySelector("#topsis-feedback"), next=target.querySelector("#topsis-next");
    const hint=target.querySelector("#topsis-hint");
    form.onsubmit=event=>{
      event.preventDefault();
      const raw=new FormData(form).get("answer");
      const correct=raw!==null&&(task.answers?task.answers.includes(Number(raw)):Math.abs(number(raw)-task.value)<=.001);
      feedback.className="feedback"+(correct?"":" error");
      feedback.textContent=correct?"答对了。":"还未通过。"+task.hint;
      if(correct){for(const item of form.elements)item.disabled=true;next.hidden=false;}
    };
    hint.onclick=()=>{feedback.className="feedback";feedback.textContent=task.hint;};
    next.onclick=()=>{index++;safeSave(key,index);render();};
  }
  render();
}

function showPersonal() {
  const records=personalRecords();
  app.innerHTML="<a class='crumb' href='#catalog'>← 模型目录</a><section class='panel'><h1>个人模型库</h1><p>在此浏览或编辑本浏览器保存的模型。</p><a class='button primary' href='#import'>添加个人模型</a><div id='personal-list' class='grid'></div></section>";
  app.querySelector("#personal-list").innerHTML=records.length?records.map(({card})=>"<article class='card'><h3>"+escapeModel(card.name)+"</h3><p>"+escapeModel(card.group)+" · 个人草稿</p><div class='actions'><a href='"+personalHref(card.id)+"'>学习</a><a href='#import/"+card.id+"'>编辑</a></div></article>").join(""):"<p>还没有个人模型。</p>";
}


function formMarkup(record) {
  if(record && record.card.calculator!=="topsis")return "";
  const card=record?.card;
  const example=card?.example;
  const criteria=example?example.criteria.map(x=>[x.name,x.direction==="cost"?"成本":"效益",x.weight].join("\t")).join("\n"):"便利性,效益,1\n改造成本,成本,1";
  const options=example?example.alternatives.map(x=>[x.name,...x.values].join("\t")).join("\n"):"地点 A,3,4\n地点 B,4,3\n地点 C,2,5";
  return "<details open class='workbench-card'><summary>用表格数据"+(record?"编辑":"创建")+" TOPSIS 案例</summary><form id='case-form'>"+
    "<label>个人模型 ID<input class='wide' name='id' value='"+escapeModel(card?.id??"my-topsis")+"' "+(record?"readonly":"")+" required></label>"+
    "<label>案例名称<input class='wide' name='title' value='"+escapeModel(example?.title??"我的选址比较")+"' required></label>"+
    "<label>准则（每行：名称，方向，权重）<textarea class='wide' name='criteria' rows='3' required>"+escapeModel(criteria)+"</textarea></label>"+
    "<label>方案（每行：名称，按准则顺序填写数值）<textarea class='wide' name='alternatives' rows='4' required>"+escapeModel(options)+"</textarea></label>"+
    "<label>自己的笔记（可选）<textarea class='wide' name='notes' rows='2'>"+escapeModel(card?.chapters.application.join("\n")??"")+"</textarea></label>"+
    "<p class='formula-caption'>方向填写效益或成本。支持制表符或逗号分隔。</p><button type='submit'>生成并预览模型卡</button></form></details>";
}
function notesMarkup() {
  return "<details class='workbench-card'><summary>把笔记保存为个人知识卡</summary><form id='notes-form'>"+
    "<label>个人模型 ID<input class='wide' name='id' value='my-model' required></label>"+
    "<label>模型名称<input class='wide' name='title' required></label>"+
    "<label>要解决的问题<input class='wide' name='goal' required></label>"+
    "<label>学习笔记<textarea class='wide' name='notes' rows='5' required></textarea></label>"+
    "<button type='submit'>预览笔记卡</button></form></details>";
}
function cardFromNotes(fields) {
  const title=fields.get("title").trim(), goal=fields.get("goal").trim(), notes=fields.get("notes").trim();
  const paragraphs=notes.split(/\n\s*\n/).filter(Boolean);
  return {schemaVersion:1,id:fields.get("id").trim(),name:title,aliases:[],group:"个人笔记",difficulty:"入门",review:"draft",calculator:"none",
    overview:{lead:goal,goal,steps:[{title:"阅读学习笔记",description:"从原理章节查看整理后的内容。"}]},
    prerequisites:[],formulas:[],chapters:{principles:paragraphs,code:[],application:[],check:[]},sources:[]};
}

const catalogNoteId=id=>"study-"+id;

function assistantCard(id) {
  if(Object.hasOwn(standardModels,id)&&standardModels[id].calculator!=="ahp"){
    return {...structuredClone(standardModels[id]),id:catalogNoteId(id),review:"draft"};
  }
  if(id!=="linear-algebra")return null;
  return {
    schemaVersion:1,id:matrixLessonId,name:"线性代数与矩阵运算",aliases:["矩阵乘法"],
    group:"数学基础",difficulty:"入门",review:"draft",calculator:"none",
    overview:{
      lead:"用矩阵把多个输入映射成多个输出。先检查维数，再把每一行与输入向量做点积。",
      goal:"用单位消耗矩阵计算一组生产数量需要多少资源。",
      steps:[
        {title:"排列数据",description:"行对应资源，列对应产品。"},
        {title:"检查维数",description:"矩阵列数等于产品数量向量的长度。"},
        {title:"逐行计算",description:"每一行与数量向量做一次点积。"}
      ]
    },
    prerequisites:[],
    formulas:[{title:"矩阵乘向量",expression:"(Ax)ᵢ = ∑ⱼ aᵢⱼ xⱼ",caption:"A 为 m×n 矩阵，x 为 n 维列向量，求和指标 j 从 1 到 n，结果有 m 个分量。"}],
    chapters:{
      principles:["Ax 的第 i 个分量是第 i 行与 x 的点积。也可以把结果看成 A 的各列按 x 的对应元素加权相加。"],
      code:["在 NumPy 中可用 A @ x。A 的列数须等于 x 的长度。"],
      application:["原创例题。产品甲每件用 2 小时与 1 千克材料，产品乙每件用 1 小时与 3 千克材料。生产甲 3 件、乙 2 件，需要 2×3+1×2=8 小时、1×3+3×2=9 千克材料。"],
      check:["检查每行的单位是否一致，及输入向量的顺序是否与矩阵列顺序一致。"]
    },
    sources:[{title:"MIT OpenCourseWare · 18.06 Linear Algebra",url:matrixTopicSource,locator:"第 3 讲讲稿，第 3 页，逐列理解矩阵乘法"}]
  };
}

function showAssistantActivation(id) {
  const card=assistantCard(id);
  if(!card){
    location.replace(Object.hasOwn(standardModels,id)?"#"+id:"#learn/"+id);
    return;
  }
  const saved=personalRecords().some(record=>record.card.id===card.id);
  app.innerHTML=`<a class="crumb" href="#catalog">← 模型目录</a>
    <section class="panel"><div class="lesson-meta">${escapeModel(card.group)} · 助教准备稿（待人工审核）</div><h1>${escapeModel(card.name)}</h1>
    <p class="lesson-lead">${escapeModel(card.overview.lead)}</p>
    <ol class="overview-flow">${card.overview.steps.map(step=>`<li><strong>${escapeModel(step.title)}</strong><span>${escapeModel(step.description)}</span></li>`).join("")}</ol>
    ${modelFormulaCards(card)}
    ${id==="linear-algebra"?paragraphMarkup(card.chapters.application):""}
    ${modelSources(card)}
    <div class="actions">${saved?`<a class="button primary" href="${personalHref(card.id)}">打开个人学习卡</a>`:
      '<button class="primary" id="assistant-card-save" type="button">保存到个人模型库（可选）</button>'}</div>
    <p class="muted">个人学习卡保存在当前浏览器。</p><p id="assistant-card-status" role="status"></p></section>`;
  if(saved)return;
  app.querySelector("#assistant-card-save").onclick=()=>{
    const errors=validateModel(card);
    const records=personalRecords();
    const exists=records.some(record=>record.card.id===card.id);
    if(errors.length||(!exists&&!safeSave(personalKey,[...records,{card,revision:Date.now()}]))){
      app.querySelector("#assistant-card-status").textContent="保存失败，请检查浏览器存储后重试。";
      return;
    }
    location.hash=personalHref(card.id);
  };
}

function showCatalogNote(id) {
  const entry=modelTaxonomy.find(item=>item.id===id);
  if(!entry){location.hash="#catalog";return;}
  if(Object.hasOwn(standardModels,id)){location.hash="#"+id;return;}
  const cardId=catalogNoteId(id);
  if(personalRecords().some(record=>record.card.id===cardId)){
    location.replace(personalHref(cardId));
    return;
  }
  app.innerHTML=`<a class="crumb" href="#catalog">← 模型目录</a><section class="panel">
    <div class="lesson-meta">${escapeModel(entry.group)} · 待建设</div>
    <h1>${escapeModel(entry.name)}</h1>
    <p class="lesson-lead">这个条目已在目录中定位，但它的官方学习卡尚未建成：目前没有可讲授的原理、公式、例题或已接入的计算练习，不能把它当作已审核的课程。</p>
    <div class="workbench-card">
      <h2>现在可以做什么</h2>
      <p>先回目录选择带“可试学”或“按需激活”标记的条目。你也可以从自己的问题出发，整理一份明确标记为个人内容的笔记，或请建模助教说明它当前能查到的资料范围。</p>
      <div class="actions">
        ${id==="linear-algebra"?'<a class="button primary" href="#assistant-activate/linear-algebra">用助教准备的内容激活</a>':""}
        <a class="button primary" href="#catalog">返回目录找可试学内容</a>
        <button type="button" id="catalog-note-open">我有笔记，写个人学习卡</button>
        <button type="button" id="catalog-note-tutor">问建模助教</button>
      </div>
      <p class="muted">个人学习卡只保存在当前浏览器，属于未经平台审核的个人内容，不会变成官方卡。</p>
    </div>
    <form id="catalog-note" class="workbench-card" hidden>
      <h2>创建个人学习卡 · ${escapeModel(entry.name)}</h2>
      <p class="formula-caption">请记录你自己的理解或待查问题。保存后从个人模型库继续；官方内容仍为待建设。</p>
      <label>想弄懂的问题<input class="wide" name="goal" maxlength="500" required></label>
      <label>学习笔记<textarea class="wide" name="notes" rows="6" maxlength="3500" required></textarea></label>
      <label>参考资料链接（可选）<input class="wide" name="source" type="url" maxlength="2000"></label>
      <div class="actions"><button type="submit" class="primary">保存个人学习卡</button></div>
      <p class="muted">学习卡保存在当前浏览器。</p><p class="feedback error" id="catalog-note-status" role="status" hidden></p>
    </form></section>`;
  app.querySelector("#catalog-note-open").onclick=()=>{
    const form=app.querySelector("#catalog-note");
    form.hidden=false;
    app.querySelector("#catalog-note-open").hidden=true;
    form.querySelector("input[name=goal]").focus();
  };
  app.querySelector("#catalog-note-tutor").onclick=()=>document.querySelector("#open-tutor").click();
  app.querySelector("#catalog-note").onsubmit=event=>{
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    fields.set("id",cardId);
    fields.set("title",entry.name);
    const card=cardFromNotes(fields);
    card.group=entry.group;
    if(["入门","进阶"].includes(entry.level))card.difficulty=entry.level;
    const url=fields.get("source").trim();
    if(url)card.sources.push({title:"学习资料",url,locator:"用户添加"});
    const errors=validateModel(card);
    const records=personalRecords();
    if(!errors.length&&!records.some(record=>record.card.id===cardId)&&!safeSave(personalKey,[...records,{card,revision:Date.now()}])){
      errors.push("当前浏览器无法保存，请保留笔记后重试。");
    }
    if(errors.length){
      const status=app.querySelector("#catalog-note-status");
      status.hidden=false;
      status.textContent=errors.join("；");
      return;
    }
    location.hash=personalHref(cardId);
  };
}

function cardFromTopsisForm(fields, original) {
  const splitRows = input=>input.trim().split(/\r?\n/).filter(line=>line.trim()).map(line=>line.trim().split(/\t|[,，]/).map(x=>x.trim()));
  const card=JSON.parse(JSON.stringify(standardModels.topsis));
  card.id=fields.get("id").trim();
  card.name=fields.get("title").trim();
  card.review="draft";
  card.overview.goal="使用案例中的准则比较备选方案。";
  card.example={
    title:card.name,
    criteria:splitRows(fields.get("criteria")).map(([name,direction,weight,...extra])=>({name,direction:direction==="效益"?"benefit":direction==="成本"?"cost":direction,weight:extra.length?NaN:number(weight??"")})),
    alternatives:splitRows(fields.get("alternatives")).map(([name,...values])=>({name,values:values.map(number)}))
  };
  const notes=fields.get("notes").trim();
  card.chapters.application=notes?[notes]:[];
  return card;
}

function showImport(editId) {
  const records=personalRecords();
  const record=records.find(r=>r.card.id===editId);
  if(editId&&!record){location.hash="#import";return;}
  app.innerHTML="<a class='crumb' href='#personal'>← 个人模型库</a><section class='panel'><h1>"+(record?"编辑个人模型":"添加个人模型")+"</h1><p>可导入模型卡 JSON，或使用 TOPSIS 范本换成自己的案例和评分。</p>"+
    formMarkup(record)+(record?"":notesMarkup())+"<div class='actions'><label class='button'>选择 JSON 文件<input id='model-file' type='file' accept='.json,application/json' class='visually-hidden'></label><button id='topsis-template'>载入 TOPSIS 范本</button><button id='blank-template'>新建知识卡</button></div>"+
    "<label for='model-json'>模型卡内容</label><textarea class='wide model-json' id='model-json' spellcheck='false' rows='14'></textarea>"+
    "<div class='actions'><button id='preview-model' class='primary'>校验并预览</button><button id='save-model' disabled>保存到个人库</button>"+(record?"<button id='delete-model'>删除个人模型</button>":"")+"</div><div id='import-feedback' role='status'></div></section>";
  const editor=app.querySelector("#model-json"), output=app.querySelector("#import-feedback"), save=app.querySelector("#save-model");
  let pending=null;

  const caseForm=app.querySelector("#case-form");
  if(caseForm)caseForm.onsubmit=event=>{
    event.preventDefault();
    const card=cardFromTopsisForm(new FormData(caseForm),record?.card);
    loadText(JSON.stringify(card,null,2));
    app.querySelector("#preview-model").click();
  };
  function loadText(value){editor.value=value;invalidate();}
  function invalidate(){pending=null;save.disabled=true;output.replaceChildren();}
  function error(message){output.textContent=message;output.className="feedback error";}
  function readCard(){
    if(editor.value.length>200000)throw Error("模型卡超过 200 KB。");
    let card;try{card=JSON.parse(editor.value);}catch{throw Error("JSON 格式有误，请检查引号、括号和逗号。");}
    const errors=validateModel(card);
    if(errors.length)throw Error(errors.slice(0,6).join("；"));
    if(card.calculator==="ahp"||Object.hasOwn(standardModels,card.id)||modelTaxonomy.some(entry=>entry.id===card.id))throw Error("请使用新的个人模型 ID。内置 AHP 当前仅用于官方示例。");
    if(record&&card.id!==record.card.id)throw Error("编辑时请保留原模型 ID。");
    if(!record&&records.some(r=>r.card.id===card.id))throw Error("该个人模型 ID 已存在，请改名或从个人模型库编辑。");
    card.review="draft";
    return card;
  }
  const notesForm=app.querySelector("#notes-form");
  if(notesForm)notesForm.onsubmit=event=>{
    event.preventDefault();
    loadText(JSON.stringify(cardFromNotes(new FormData(notesForm)),null,2));
    app.querySelector("#preview-model").click();
  };
  editor.oninput=invalidate;
  if(record)loadText(JSON.stringify(record.card,null,2));
  app.querySelector("#model-file").onchange=async event=>{
    const file=event.target.files[0];
    if(!file)return;
    if(file.size>200000){error("文件超过 200 KB。");return;}
    try{loadText((await file.text()).replace(/^\uFEFF/,""));}catch{error("读取失败，请粘贴 JSON 内容。");}
    event.target.value="";
  };
  app.querySelector("#topsis-template").onclick=()=>{
    const card=JSON.parse(JSON.stringify(standardModels.topsis));
    card.id=record?.card.id??"my-topsis";
    card.name="我的 TOPSIS";
    card.review="draft";
    loadText(JSON.stringify(card,null,2));
  };
  app.querySelector("#blank-template").onclick=()=>{
    const card={schemaVersion:1,id:record?.card.id??"my-model",name:"我的模型",aliases:[],group:"个人笔记",difficulty:"入门",review:"draft",calculator:"none",
      overview:{lead:"写一段你希望学习者先看到的介绍。",goal:"写明模型用来解决的问题。",steps:[{title:"第一步",description:"补充步骤说明。"}]},
      prerequisites:[],formulas:[],chapters:{principles:["补充原理与适用条件。"],code:[],application:[],check:[]},sources:[]};
    loadText(JSON.stringify(card,null,2));
  };
  app.querySelector("#preview-model").onclick=()=>{
    invalidate();
    try{
      pending=readCard();
      output.className="";
      output.innerHTML="<div class='workbench-card'><h2>"+escapeModel(pending.name)+"</h2><p>"+escapeModel(pending.overview.lead)+"</p>"+
      (pending.calculator==="topsis"?"<p>已绑定 TOPSIS 计算器，练习将使用下列数据。</p>"+topsisInputTable(pending.example,false):"<p>知识卡可学习。计算和自动判题待绑定。</p>")+
      modelSources(pending)+"</div>";
      save.disabled=false;
    }catch(e){error(e.message);}
  };
  save.onclick=()=>{
    if(!pending)return;
    const current=personalRecords();
    if(!record&&current.some(r=>r.card.id===pending.id)){error("该 ID 已被保存，请更换。");return;}
    const updated=current.filter(r=>r.card.id!==pending.id);
    updated.push({card:pending,revision:Date.now()});
    if(!safeSave(personalKey,updated)){error("浏览器无法保存，请先备份 JSON。");return;}
    location.hash=personalHref(pending.id);
  };
  if(record)app.querySelector("#delete-model").onclick=()=>{
    if(!confirm("删除这个个人模型？"))return;
    if(!safeSave(personalKey,personalRecords().filter(r=>r.card.id!==record.card.id))){error("删除未保存，请检查浏览器存储。");return;}
    location.hash="#personal";
  };
}

function route(){
  const [page,arg,id,chapter]=location.hash.slice(1).split("/");
  if(page==="assistant-activate"){showAssistantActivation(arg);return;}
  if(page==="learn"){showCatalogNote(arg);return;}
  if(page==="activate") {showActivation(arg);return;}
  if(page==="activated") {
    const record=activatedRecords[arg];
    if(record){showModel(record.card,id,null,record);return;}
    app.innerHTML="<section class='panel'><h1>模型卡尚未载入</h1><p>这个按需生成的学习卡可能还没有保存，或本地服务尚未启动。内容不会用浏览器假数据代替。</p><a class='button' href='#activate/"+arg+"'>打开激活页面</a> <a class='button' href='#catalog'>返回目录</a></section>";
    return;
  }
  if(page==="personal") {showPersonal();return;}
  if(page==="import"){showImport(arg);return;}
  if(page==="model"&&arg==="personal"){
    const record=personalRecords().find(r=>r.card.id===id);
    if(record){showModel(record.card,chapter,record);return;}
  }
  if(Object.hasOwn(standardModels,page)){showModel(standardModels[page],arg);return;}
  if(typeof showLearningMap==="function")showLearningMap();else showCatalog();
}

function lpConditions(data) {
  return "<p class='lesson-lead'>"+escapeModel(data.title)+"</p><p>x 表示 "+escapeModel(data.variables[0])+"，y 表示 "+escapeModel(data.variables[1])+"。</p>"+
    mathText("最大化 Z = "+data.objective[0]+"x + "+data.objective[1]+"y")+
    "<ul>"+data.constraints.map(c=>"<li>"+escapeModel(c.name)+"："+c.a+"x + "+c.b+"y ≤ "+c.limit+"</li>").join("")+"<li>x ≥ 0，y ≥ 0</li></ul>";
}
function lpVertexTable(result) {
  return "<div class='matrix-scroll'><table class='data-table'><thead><tr><th>x</th><th>y</th><th>目标值</th></tr></thead><tbody>"+
    result.vertices.map(p=>"<tr><td>"+formatValue(p.x)+"</td><td>"+formatValue(p.y)+"</td><td>"+formatValue(p.value)+(result.optimal.includes(p)?" · 最优":"")+"</td></tr>").join("")+"</tbody></table></div>"+
    "<p class='feedback'>最优目标值 "+formatValue(result.best)+(result.optimal.length>1?"，存在多个最优顶点。":"。")+"</p>";
}
function plotResourceLP(canvas,result) {
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const theme=getComputedStyle(canvas);
  const color=name=>theme.getPropertyValue(name).trim();
  const span=Math.max(1,...result.vertices.flatMap(v=>[v.x,v.y]))*1.16;
  const origin=[45,canvas.height-38], size=Math.min(canvas.width-80,canvas.height-66), scale=size/span;
  const px=v=>origin[0]+v*scale, py=v=>origin[1]-v*scale;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=color("--surface");ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.font="15px sans-serif";ctx.lineWidth=1;
  ctx.strokeStyle=color("--plot-grid");ctx.fillStyle=color("--muted");
  for(let i=0;i<=4;i++){
    const v=span*i/4;
    ctx.beginPath();ctx.moveTo(px(v),py(0));ctx.lineTo(px(v),py(span));ctx.stroke();
    ctx.beginPath();ctx.moveTo(px(0),py(v));ctx.lineTo(px(span),py(v));ctx.stroke();
    if(i){ctx.fillText(formatValue(v),px(v)-9,py(0)+19);ctx.fillText(formatValue(v),5,py(v)+4);}
  }
  ctx.beginPath();result.vertices.forEach((v,i)=>i?ctx.lineTo(px(v.x),py(v.y)):ctx.moveTo(px(v.x),py(v.y)));ctx.closePath();
  ctx.fillStyle=color("--plot-area");ctx.fill();ctx.strokeStyle=color("--plot-line");ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle=color("--ink");
  for(const v of result.vertices){
    ctx.beginPath();ctx.arc(px(v.x),py(v.y),result.optimal.includes(v)?7:4,0,2*Math.PI);
    ctx.fillStyle=result.optimal.includes(v)?color("--optimal"):color("--accent");ctx.fill();
  }
  ctx.fillStyle=color("--ink");
  ctx.fillText("x",px(span)+10,py(0)+4);ctx.fillText("y",px(0)-3,py(span)-7);
  ctx.fillStyle=color("--optimal");ctx.fillText("● 最优顶点",px(span)+14,py(span)+28);
}
function showLpLab(target,card,showCode) {
  const data=card.linearExample;
  target.innerHTML=lpConditions(data)+(showCode?paragraphMarkup(card.chapters.code):"")+
    "<form class='workbench-card'><h2>调整目标系数</h2><div class='lab-controls'><label>x 的单位收益<input name='x-profit' type='number' min='0' max='10000' required value='"+data.objective[0]+"'></label><label>y 的单位收益<input name='y-profit' type='number' min='0' max='10000' required value='"+data.objective[1]+"'></label></div>"+
    "<p class='formula-caption'>资源约束固定。改变目标系数，观察最优点是否移动。</p><button class='primary'>比较可行顶点</button></form><div id='lp-result' aria-live='polite'></div>";
  const form=target.querySelector("form"),output=target.querySelector("#lp-result");
  function render(){
    const fields=new FormData(form);
    const objective=[Number(fields.get("x-profit")), Number(fields.get("y-profit"))];
    const result=solveResourceLP({...data,objective});
    output.innerHTML="<h2>可行域与最优顶点</h2><canvas class='lp-plot' width='480' height='340' aria-label='可行域图，详细坐标见下表'></canvas>"+lpVertexTable(result);
    plotResourceLP(output.querySelector("canvas"),result);
  }
  form.onsubmit=event=>{event.preventDefault();render();};
  form.oninput=()=>{output.textContent="目标系数已修改，请重新计算。";};
  render();
}
function showLpPractice(target,card,record,quiz) {
  const data=card.linearExample,result=solveResourceLP(data);
  const xUpper=Math.min(...data.constraints.filter(c=>c.a>0).map(c=>c.limit/c.a));
  const example=result.vertices.find(v=>v.x+v.y>0)??result.vertices[0];
  const tasks=[
    {title:"判断可行点",prompt:"哪个点满足全部约束？",choices:["(0, 0)","("+Math.ceil(xUpper+1)+", 0)"],answers:[0],hint:"把两个坐标代入每条约束。"},
    {title:"计算目标值",prompt:"顶点 ("+formatValue(example.x)+", "+formatValue(example.y)+") 的目标值是多少？",value:example.value,hint:"将 x、y 分别乘单位收益后相加。"},
    {title:"确定最优值",prompt:"所有可行顶点中的最大目标值是多少？",value:result.best,hint:"先筛选满足全部约束的交点，再比较目标值。"}
  ].slice(quiz?-1:0);
  showGuidedQuestions(target,{tasks,key:practiceKey(card,record,quiz),context:lpConditions(data),results:lpVertexTable(result)});
}
