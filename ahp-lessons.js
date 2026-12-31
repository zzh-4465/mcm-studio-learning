"use strict";

const ahpCard = standardModels.ahp;
const {stages:ahpStages, ratios:criteriaRatios, pairs:criteriaPairs, hierarchy:selectionHierarchy} = ahpCard.ahp;
const prerequisites = Object.fromEntries(['ratio','matrix','eigenvector'].map((id,i)=>[id,ahpCard.prerequisites[i]]));

function eigenEquation() {
  return "<math display='block' aria-label='A w 等于最大特征值乘 w'><mi>A</mi><mi>w</mi><mo>=</mo><msub><mi>λ</mi><mtext>max</mtext></msub><mi>w</mi></math>";
}

function ciEquation() {
  return "<math display='block' aria-label='CI 等于最大特征值减 n，再除以 n 减 1'><mtext>CI</mtext><mo>=</mo><mfrac><mrow><msub><mi>λ</mi><mtext>max</mtext></msub><mo>−</mo><mi>n</mi></mrow><mrow><mi>n</mi><mo>−</mo><mn>1</mn></mrow></mfrac></math>";
}

function crEquation() {
  return "<math display='block' aria-label='CR 等于 CI 除以 RI'><mtext>CR</mtext><mo>=</mo><mfrac><mtext>CI</mtext><mtext>RI</mtext></mfrac></math>";
}

function totalEquation() {
  return "<math display='block' aria-label='方案得分等于各项准则权重乘局部分数后求和'><msub><mi>S</mi><mi>i</mi></msub><mo>=</mo><munder><mo>∑</mo><mi>j</mi></munder><msub><mi>w</mi><mi>j</mi></msub><msub><mi>p</mi><mrow><mi>i</mi><mi>j</mi></mrow></msub></math>";
}

function hierarchy(levels) {
  const names = ["目标层", "准则层", "方案层"];
  return "<dl class='hierarchy'>" + levels.map((items,index) =>
    "<div class='hierarchy-row'><dt>"+names[index]+"</dt><dd>"+items.map(item=>"<span>"+item+"</span>").join("")+"</dd></div>"
  ).join("") + "</dl>";
}
function ahpOverview() {
  return `
    <div class="lesson-meta">评价决策 · 入门 <span>约 25–35 分钟</span></div>
    <h1>层次分析法 AHP</h1>
    <p class="lesson-lead">${escapeModel(ahpCard.overview.lead)}</p>
    <div class="overview-diagram">
      <h2>把选址问题拆成三层</h2>
      ${hierarchy(selectionHierarchy)}
    </div>
    <ol class="overview-flow" aria-label="AHP 计算路径">
      <li><strong>两两比较</strong><span>把相对重要性填进判断矩阵</span></li>
      <li><strong>计算权重</strong>${eigenEquation()}</li>
      <li><strong>检查一致性</strong>${crEquation()}</li>
      <li><strong>合成得分</strong>${totalEquation()}</li>
    </ol>
    <p class="formula-caption">每个地点的综合得分等于各准则下的局部优先度乘以对应权重，再相加。</p>
    <div class="prereq-links"><strong>前置知识</strong>
      <a class="button" href="#ahp/ratio">比例与归一化 ↗</a>
      <a class="button" href="#ahp/matrix">矩阵与行列 ↗</a>
      <a class="button" href="#ahp/eigenvector">主特征向量 ↗</a>
    </div>
    <div class="actions"><a class="button primary" href="#ahp/0">开始学习 →</a><a class="button" href="#ahp/2">进入选址练习</a></div>`;
}

function ahpPrerequisite(key) {
  const {title,paragraphs} = prerequisites[key];
  return "<a href='#ahp'>← AHP 总览</a><h1 class='prereq-title'>"+title+"</h1>"+paragraphMarkup(paragraphs)+"<a class='button primary' href='#ahp/1'>前往 AHP 公式 →</a>";
}

function matrixDisplay(matrix) {
  function cell(value) {
    for (let denominator=2; denominator<=9; denominator++) {
      const numerator = Math.round(value*denominator);
      if (numerator>0 && numerator<denominator && Math.abs(value-numerator/denominator)<1e-10) {
        return "<mfrac><mn>"+numerator+"</mn><mn>"+denominator+"</mn></mfrac>";
      }
    }
    return "<mn>"+Number(value.toFixed(4))+"</mn>";
  }
  const body = matrix.map(row=>"<mtr>"+row.map(value=>"<mtd>"+cell(value)+"</mtd>").join("")+"</mtr>").join("");
  return "<math display='block' aria-label='判断矩阵'><mi>A</mi><mo>=</mo><mrow><mo stretchy='true'>[</mo><mtable columnspacing='1em' rowspacing='0.32em'>"+body+"</mtable><mo stretchy='true'>]</mo></mrow></math>";
}

function ahpFormulas() {
  const worked = calculate([2,2,4]);
  const cards = ahpCard.formulas.map((item,i)=>[item.title,[eigenEquation,ciEquation,crEquation,totalEquation][i](),item.caption]);
  return `
    <p class="lesson-lead">先从矩阵提取权重，再检验比较是否自洽，最后汇总方案得分。</p>
    <div class="formula-grid">${cards.map(([title,equation,caption])=>`
      <article class="formula-card"><h2>${title}</h2><div class="equation">${equation}</div>
      <p>${caption.replace("<","&lt;")}</p></article>`).join("")}</div>
    <section class="worked-example"><div><h2>三阶算例</h2>
      <p>取 a₁₂=2、a₂₃=2、a₁₃=4，转置位置填倒数。</p>
      <p>权重为 4/7、2/7、1/7。λₘₐₓ=${worked.lambda.toFixed(0)}，因此 CI=0，CR=0。</p></div>
      <div class="equation">${matrixDisplay(worked.matrix)}</div></section>
    <h2>三种权重计算方法</h2>
    <ul class="method-list"><li><strong>算术平均法</strong>　对每列归一化，再按行求均值。</li><li><strong>几何平均法</strong>　取每行的几何均值，再整体归一化。</li><li><strong>最大特征值法</strong>　取归一化的主右特征向量。</li></ul>
    <p class="formula-caption">同层比较使用 1–9 标度及倒数。二阶正互反矩阵天然一致，无需计算 CR。</p>`;
}

function matrixEditor(kind) {
  const lab = kind === "lab";
  const upper = {"0,1":0,"1,2":1,"0,2":2};
  const titles = ["便利性","安静程度","改造成本"];
  return `<div class="matrix-scroll"><table class="matrix-entry" aria-label="判断矩阵">
    <thead><tr><th scope="col">行 / 列</th>${titles.map(s=>"<th scope='col'>"+s+"</th>").join("")}</tr></thead><tbody>
    ${titles.map((title,i)=>"<tr><th scope='row'>"+title+"</th>"+titles.map((other,j)=>{
      if(i===j) return "<td><span class='fixed-cell'>1</span></td>";
      const index = upper[[i,j]];
      if(lab && i>j) return "<td><output class='fixed-cell' data-reciprocal='"+upper[[j,i]]+"'>—</output></td>";
      const value = lab ? criteriaRatios[index] : "";
      return "<td><input type='text' aria-label='"+title+"相对"+other+"' autocomplete='off' name='m"+i+j+"'"+(i<j?" data-ratio='"+index+"'":"")+" placeholder='分数或小数' value='"+value+"'></td>";
    }).join("")+"</tr>").join("")}
    </tbody></table></div>`;
}

function practiceMatrixCheck(raw) {
  const entries = raw.map(number);
  const positions = [[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]];
  const grid = [[1,0,0],[0,1,0],[0,0,1]];
  positions.forEach(([i,j],index)=>{ grid[i][j]=entries[index]; });
  const valid = entries.every(v=>Number.isFinite(v) && v>=1/9-0.00005 && v<=9.00005);
  const reciprocal = valid && criteriaPairs.every(({left,right})=>Math.abs(grid[left][right]*grid[right][left]-1)<=.005);
  const range = v=>Math.max(1/9,Math.min(9,v));
  const numeric = reciprocal ? calculate(criteriaPairs.map(({left,right})=>range(grid[left][right]))) : null;
  const pairs = criteriaPairs.map(pair=>{
    const v=grid[pair.left][pair.right];
    const status = !Number.isFinite(v) || v<=0 ? "请补有效标度" :
      Math.abs(v-pair.ratio)<.005 ? "吻合" :
      !Array.from({length:9},(_,i)=>i+1).some(n=>Math.min(Math.abs(v-n),Math.abs(v-1/n))<.005) ? "不在标准标度内" :
      v<pair.ratio ? "偏低" : "偏高";
    return {...pair,v,status};
  });
  return {grid,valid,reciprocal,numeric,pairs,passed:reciprocal && pairs.every(x=>x.status==="吻合")};
}

function matrixFeedback(report) {
  function mark(ok,label) {return "<li><span aria-hidden='true'>"+(ok?"✓":"×")+"</span> "+label+"</li>";}
  const {valid,grid,reciprocal,numeric,pairs,passed}=report;
  return `<section class="diagnostic ${passed?"success":"warning"}">
    <div class="diagnostic-heading"><strong>判断矩阵检查</strong><span>${passed?"通过":"需要修正"}</span></div>
    ${valid ? "<div class='equation'>"+matrixDisplay(grid)+"</div>" : ""}
    <ul class="check-list">${mark(true,"对角线元素均为 1")}${mark(valid,"所有比较值均在 1/9 至 9 范围内")}
      ${mark(reciprocal,"转置位置近似互为倒数")}
      ${numeric ? mark(numeric.cr<.10,"一致性检验 · CR = "+numeric.cr.toFixed(4)) : "<li>先修正矩阵结构，再计算一致性。</li>"}
      ${mark(pairs.every(p=>p.status==="吻合"),"标度与专家意见吻合")}</ul>
    <table class="data-table"><thead><tr><th>专家意见</th><th>你的标度</th><th>结果</th></tr></thead><tbody>
    ${pairs.map(p=>"<tr><td>"+p.prompt+"</td><td>"+(Number.isFinite(p.v)?Number(p.v.toFixed(4)):"—")+"</td><td>"+p.status+"</td></tr>").join("")}
    </tbody></table><p>一致性说明比较之间是否自洽。是否反映专家意见，要逐项对照标度。</p></section>`;
}
const pythonSteps = [
  ["构造判断矩阵", "a12, a23, a13 = 3, 2, 6\nA = [[1, a12, a13], [1/a12, 1, a23], [1/a13, 1/a23]]"],
  ["迭代求主权重", `def multiply(matrix, vector):
    return [sum(a * v for a, v in zip(row, vector)) for row in matrix]

w = [1 / 3] * 3
for step in range(1, 501):
    product = multiply(A, w)
    total = sum(product)
    next_w = [value / total for value in product]
    change = max(abs(a - b) for a, b in zip(next_w, w))
    w = next_w
    if change < 1e-13:
        break
else:
    raise RuntimeError("iteration did not converge")`],
  ["计算一致性", `lambda_max = sum(a / b for a, b in zip(multiply(A, w), w)) / 3
ci = max(0, (lambda_max - 3) / 2)
cr = ci / 0.58

print("weights:", [round(value, 6) for value in w])
print(f"lambda_max={lambda_max:.6f}, CI={ci:.6f}, CR={cr:.6f}")`]
];

function showCode(target) {
  target.innerHTML = `
    <p class="lesson-lead">从判断矩阵开始，用幂迭代求权重，再检查 CR。Python 示例仅用标准库。</p>
    <section class="workbench-card code-controls"><h2>设置输入并运行</h2>
      <div class="run-inputs">
      <label>a₁₂ · 便利 / 安静<input type="text" name="a12" value="3" autocomplete="off"></label>
      <label>a₂₃ · 安静 / 成本<input type="text" name="a23" value="2" autocomplete="off"></label>
      <label>a₁₃ · 便利 / 成本<input type="text" name="a13" value="6" autocomplete="off"></label></div>
      <div class="actions"><button class="primary" id="run-ahp">运行演示</button><button id="run-step">逐步迭代</button>
      <button id="try-inconsistent">载入不一致样例</button></div>
      <p class="formula-caption">网页用与示例相同的算法计算并展示迭代轨迹。可下载 Python 脚本在本机复算。</p>
      <div id="run-output" aria-live="polite"></div>
    </section>
    <div class="code-heading"><h2>Python 3 实现</h2><a class="button" id="download-ahp" download="ahp_demo.py">下载 .py</a></div>
    <div class="code-blocks">${pythonSteps.map(([name])=>"<section class='code-card'><h3>"+name+"</h3><pre><code></code></pre></section>").join("")}</div>`;
  const inputs=[...target.querySelectorAll(".run-inputs input")];
  const output=target.querySelector("#run-output"), stepButton=target.querySelector("#run-step");
  const download=target.querySelector("#download-ahp"), blocks=target.querySelectorAll(".code-card code");
  let run=null, count=0;
  const read=()=>inputs.map(x=>number(x.value));
  function updateSource() {
    const values=read();
    const valid=values.every(v=>Number.isFinite(v)&&v>=1/9&&v<=9);
    const samples=valid?values:criteriaRatios;
    const source=pythonSteps.map(([,source],i)=>i===0?source.replace("3, 2, 6",samples.join(", ")):source);
    blocks.forEach((block,i)=>{block.textContent=source[i];});
    if(valid){
      download.href="data:text/plain;charset=utf-8,"+encodeURIComponent(source.join("\n\n")+"\n");
      download.removeAttribute("aria-disabled");
    } else {
      download.removeAttribute("href");
      download.setAttribute("aria-disabled","true");
    }
  }
  function reset() {
    run=null;count=0;stepButton.textContent="逐步迭代";
    output.replaceChildren();updateSource();
  }
  function execute(all) {
    try {
      if(!run) {
        const trace=[];
        const result=calculate(read(),"eigen",row=>trace.push(row));
        run={trace,result};
      }
      count=all?run.trace.length:Math.min(count+1,run.trace.length);
      const done=count===run.trace.length;
      stepButton.textContent=done?"重新逐步迭代":"下一轮迭代";
      const rows=run.trace.slice(0,count);
      const formatted=rows.length<=10?rows:[...rows.slice(0,6),null,...rows.slice(-3)];
      output.innerHTML=`<div class="trace-panel"><strong>${done?"迭代收敛":"正在查看迭代过程"} · 第 ${count} 轮</strong>
        <div class="matrix-scroll"><table class="data-table"><thead><tr><th>轮次</th><th>便利性</th><th>安静程度</th><th>改造成本</th><th>最大变化</th></tr></thead>
        <tbody>${formatted.map(row=>row?"<tr><th scope='row'>"+row.step+"</th>"+row.weights.map(x=>"<td>"+x.toFixed(6)+"</td>").join("")+"<td>"+row.change.toExponential(2)+"</td></tr>":"<tr><td colspan='5'>⋯</td></tr>").join("")}</tbody></table></div>
        ${done?"<p>λₘₐₓ = "+run.result.lambda.toFixed(6)+"　CI = "+run.result.ci.toFixed(6)+"　<strong>CR = "+run.result.cr.toFixed(6)+"</strong></p>":""}</div>`;
    } catch(error) {output.textContent=error.message;}
  }
  inputs.forEach(input=>{input.oninput=reset;});
  target.querySelector("#run-ahp").onclick=()=>execute(true);
  stepButton.onclick=()=>{if(run && count===run.trace.length)count=0;execute(false);};
  target.querySelector("#try-inconsistent").onclick=()=>{inputs.forEach((input,i)=>{input.value=[3,2,1][i];});reset();execute(true);};
  updateSource();
}
