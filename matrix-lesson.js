"use strict";

const matrixExample = {matrix:[[2,1],[1,3]], vector:[3,2]};
const rectangularMatrixExample = {matrix:[[1,2,0],[0,-1,3]], vector:[2,1,3]};
const matrixLessonId = "study-linear-algebra";
const matrixTopicSource = "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/18d1a0a50c5d91ead6f30195cc161f20_MIT18_06S10_L03.pdf#page=3";

function hasMatrixLesson(card) {
  return card.id===matrixLessonId && card.aliases.includes("矩阵乘法") &&
    card.sources.some(source=>source.url===matrixTopicSource);
}

function matrixVectorTrace(matrix, vector) {
  const readable=value=>typeof value==="number"&&Number.isFinite(value)&&Math.abs(value)<=1e8;
  if(!matrix.length||matrix.length>8||!vector.length||vector.length>8)throw Error("矩阵和向量各支持 1 至 8 行或列。");
  if(matrix.some(row=>row.length!==matrix[0].length))throw Error("矩阵 A 的每行必须有相同的列数。");
  if(matrix[0].length!==vector.length)throw Error("矩阵 A 的列数必须与向量 x 的元素个数相同。");
  if(!matrix.every(row=>row.every(readable))||!vector.every(readable))throw Error("请输入整数、小数或分数，绝对值不超过 10⁸。");
  return matrix.map(row=>{
    const products=row.map((value,column)=>value*vector[column]);
    return {products,total:products.reduce((sum,value)=>sum+value,0)};
  });
}

function matrixCode(matrix, vector, matlab) {
  if(matlab)return [
    "% 每一行和列向量 x 做点积", "A = ["+matrix.map(row=>row.join(", ")).join("; ")+"];",
    "x = ["+vector.join("; ")+"];", "assert(size(A, 2) == numel(x));",
    "y = A * x;", "disp(y);"
  ].join("\n");
  return [
    "# Python 3，无需安装库", "A = [", ...matrix.map(row=>"    ["+row.join(", ")+"],"), "]",
    "x = ["+vector.join(", ")+"]", "", "assert all(len(row) == len(x) for row in A)",
    "y = [sum(a * b for a, b in zip(row, x)) for row in A]", 'print("Ax =", y)'
  ].join("\n");
}

const displayMatrixNumber=value=>String(Number(value.toPrecision(10)));

function matrixTraceMarkup(matrix,vector,trace) {
  const show=displayMatrixNumber;
  return `<p class="equation matrix-result">Ax = (${trace.map(row=>show(row.total)).join(", ")})ᵀ</p>
    <div class="matrix-scroll"><table class="data-table"><thead><tr><th scope="col">位置</th><th scope="col">逐项相乘再相加</th><th scope="col">结果</th></tr></thead>
    <tbody>${trace.map((row,i)=>`<tr><th scope="row">第 ${i+1} 行</th><td>${row.products.map((_,j)=>"("+show(matrix[i][j])+") × ("+show(vector[j])+")").join(" + ")}</td><td>${show(row.total)}</td></tr>`).join("")}</tbody></table></div>`;
}

function showMatrixWorkbench(target, withCode) {
  target.innerHTML=`
    <p class="lesson-lead">改变产品数量，观察每一行的点积如何变成资源总量。初始案例的两行分别代表工时和材料，两列分别代表产品甲和乙。</p>
    <form class="workbench-card"><h2>设置输入</h2>
      <div class="matrix-run-inputs">
        <label>矩阵 A<textarea class="wide" name="matrix" rows="3" maxlength="1500" spellcheck="false">2 1\n1 3</textarea></label>
        <label>列向量 x<textarea class="wide" name="vector" rows="3" maxlength="200" spellcheck="false">3 2</textarea></label>
      </div>
      <p class="formula-caption">矩阵每行另起一行。同行元素可用空格或逗号分隔。向量按顺序填写，支持 1/2 等分数。</p>
      <div class="actions"><button class="primary" type="submit">运行矩阵乘法</button>
        <button type="button" id="matrix-rectangular">载入 2×3 样例</button><button type="button" id="matrix-reset">恢复原例</button></div>
    </form>
    <section class="workbench-card"><h2>运行结果</h2><div id="matrix-output" role="status"></div></section>
    ${withCode?`<section class="workbench-card">
      <div class="code-heading"><h2>代码实现</h2><label>语言 <select id="matrix-language"><option value="python">Python 3</option><option value="matlab">MATLAB</option></select></label></div>
      <p class="formula-caption">浏览器用同一行点积算法复算。下方脚本可下载到对应环境运行。</p>
      <pre><code id="matrix-source"></code></pre><a class="button" id="matrix-download">下载脚本</a>
    </section>`:""}`;
  const form=target.querySelector("form"),output=target.querySelector("#matrix-output");
  const source=target.querySelector("#matrix-source"),language=target.querySelector("#matrix-language"),download=target.querySelector("#matrix-download");
  let lastInputs=null;
  const readValues=line=>line.trim().split(/[，,\s]+/).map(number);
  function updateSource() {
    if(!source)return;
    if(!lastInputs){
      source.textContent="请运行有效输入，生成对应的完整代码。";
      download.removeAttribute("href");
      download.setAttribute("aria-disabled","true");
      return;
    }
    const matlab=language.value==="matlab";
    source.textContent=matrixCode(lastInputs.matrix,lastInputs.vector,matlab);
    download.download=matlab?"matrix_vector_demo.m":"matrix_vector_demo.py";
    download.href="data:text/plain;charset=utf-8,"+encodeURIComponent(source.textContent+"\n");
    download.removeAttribute("aria-disabled");
  }
  function run(){
    try {
      const matrix=form.elements.matrix.value.trim().split(/\r?\n/).filter(row=>row.trim()).map(readValues);
      const vector=readValues(form.elements.vector.value);
      const trace=matrixVectorTrace(matrix,vector);
      lastInputs={matrix,vector};
      output.innerHTML=matrixTraceMarkup(matrix,vector,trace);
    }catch(error){
      lastInputs=null;
      output.textContent=error.message;
    }
    updateSource();
  }
  form.onsubmit=event=>{event.preventDefault();run();};
  form.oninput=()=>{
    lastInputs=null;
    output.textContent="输入已修改，请重新运行。";
    updateSource();
  };
  function loadExample({matrix,vector}){
    form.elements.matrix.value=matrix.map(row=>row.join(" ")).join("\n");
    form.elements.vector.value=vector.join(" ");
    run();
  }
  target.querySelector("#matrix-rectangular").onclick=()=>loadExample(rectangularMatrixExample);
  target.querySelector("#matrix-reset").onclick=()=>loadExample(matrixExample);
  if(language)language.onchange=updateSource;
  run();
}

function showMatrixPractice(target,card,record,quiz) {
  const {matrix,vector}=quiz?rectangularMatrixExample:matrixExample;
  const trace=matrixVectorTrace(matrix,vector);
  const tasks=quiz?
    [{title:"复算矩阵乘法",prompt:"第二行点积的结果是多少？",value:trace[1].total,hint:"把第二行与向量中对应元素相乘，再把三项相加。"}]:
    [
      {title:"排列输入",prompt:"资源消耗矩阵的两列分别对应什么？",choices:["甲、乙两种产品","工时、材料两种资源"],answers:[0],hint:"每列与数量向量中的一个产品数量相乘。"},
      {title:"计算工时",prompt:"生产两种产品总共需要多少小时？",value:trace[0].total,hint:"用第一行的两个单位工时分别乘以对应产量。"},
      {title:"计算材料",prompt:"生产两种产品总共需要多少千克材料？",value:trace[1].total,hint:"用第二行的两个单位材料量分别乘以对应产量。"}
    ];
  const rows=matrix.map((row,i)=>`<tr><th scope="row">${quiz?"第 "+(i+1)+" 行":["工时","材料"][i]}</th>${row.map(value=>"<td>"+value+"</td>").join("")}</tr>`).join("");
  const columns=vector.map((_,i)=>"<th scope='col'>"+(quiz?"列 "+(i+1):["产品甲","产品乙"][i])+"</th>").join("");
  const context=`<div class="matrix-scroll"><table class="data-table"><thead><tr><th scope="col">矩阵 A</th>${columns}</tr></thead><tbody>${rows}</tbody></table></div><p>列向量 x = (${vector.join(", ")})ᵀ。</p>`;
  showGuidedQuestions(target,{tasks,key:practiceKey(card,record,quiz),context,results:matrixTraceMarkup(matrix,vector,trace)});
}

if(typeof module!=="undefined")module.exports={matrixVectorTrace,matrixCode};
