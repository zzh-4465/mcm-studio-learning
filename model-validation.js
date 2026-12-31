"use strict";

const modelLimits = Object.freeze({text: 4000, title: 100, items: 24, matrix: 16});
function validateModel(card) {
  const errors = [];
  const fail = (p, m) => errors.push(p + "：" + m);
  const object = (v, p, keys) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) {fail(p, "需要对象"); return false;}
    for (const key of Object.keys(v)) if (!keys.includes(key)) fail(p + "." + key, "未知字段");
    return true;
  };
  const str = (v, p, max=modelLimits.text) => {
    if (typeof v !== "string" || !v.trim() || v.length > max) fail(p, "需要非空文字，最多 " + max + " 字符");
  };
  const array = (v, p, min=1, max=modelLimits.items) => {
    if (!Array.isArray(v) || v.length < min || v.length > max) {fail(p,"数量须在 "+min+" 至 "+max+" 之间"); return false;}
    return true;
  };
  const list = (v, p, min=1) => {if(array(v,p,min))v.forEach((x,i)=>str(x,p+"["+i+"]"));};
  const uniqueNames = (items,p) => {
    const names=items.map(item=>item?.name).filter(name=>typeof name==="string").map(name=>name.trim().toLowerCase());
    if (names.length!==new Set(names).size) fail(p,"名称不能重复");
  };
  if(!object(card,"模型",["schemaVersion","id","name","aliases","group","difficulty","overview","prerequisites","formulas","chapters","sources","example","linearExample","entropyExample","calculator","ahp","review","practice"])) return errors;
  if(card.schemaVersion!==1)fail("schemaVersion","当前支持 1");
  if(typeof card.id!=="string" || !/^[a-z][a-z0-9-]{1,49}$/.test(card.id))fail("id","需为 2–50 位小写字母、数字或连字符");
  for(const key of ["name","group"])str(card[key],key,modelLimits.title);
  if(!["入门","进阶"].includes(card.difficulty))fail("difficulty","请选择入门或进阶");
  if(!["ahp","topsis","lp","entropy","none"].includes(card.calculator))fail("calculator","请选择受支持的工具");
  if(!["draft","source-linked"].includes(card.review))fail("review","状态仅支持 draft 或 source-linked");
  list(card.aliases,"aliases",0);
  if(object(card.overview,"overview",["lead","goal","steps"])){
    str(card.overview.lead,"overview.lead");str(card.overview.goal,"overview.goal");
    if(array(card.overview.steps,"overview.steps",1,8))card.overview.steps.forEach((step,i)=>{
      if(object(step,"overview.steps["+i+"]",["title","description"])){str(step.title,"步骤名称",100);str(step.description,"步骤说明");}
    });
  }
  if(array(card.prerequisites,"prerequisites",0,12))card.prerequisites.forEach(item=>{
    if(object(item,"前置知识",["title","paragraphs"])){str(item.title,"前置标题",100);list(item.paragraphs,"前置正文");}
  });
  if(array(card.formulas,"formulas",0))card.formulas.forEach(item=>{
    if(object(item,"公式",["title","expression","caption"])){str(item.title,"公式名",100);str(item.expression,"公式",280);str(item.caption,"符号说明");}
  });
  if(object(card.chapters,"chapters",["principles","code","application","check"])){
    list(card.chapters.principles,"原理");
    for(const key of ["code","application","check"])list(card.chapters[key],"chapters."+key,0);
  }
  if(array(card.sources,"sources",0,16))card.sources.forEach(item=>{
    if(object(item,"来源",["title","url","locator"])){
      str(item.title,"来源标题",200);str(item.locator,"资料定位",200);
      try {const url=new URL(item.url); if(!["https:","http:"].includes(url.protocol)||url.username||url.password)throw Error();}catch{fail("来源链接","仅接受公开 HTTP(S) 链接");}
    }
  });
  if(card.calculator==="topsis"){
    if(object(card.example,"example",["title","criteria","alternatives"])){
      const {criteria,alternatives}=card.example;
      str(card.example.title,"案例标题",modelLimits.title);
      if(array(criteria,"准则",2,8)){
        criteria.forEach(item=>{
          if(object(item,"准则",["name","direction","weight"])){
            str(item.name,"准则名",50);
            if(!["benefit","cost"].includes(item.direction))fail("准则方向","需为 benefit 或 cost");
            if(typeof item.weight!=="number"||!Number.isFinite(item.weight)||item.weight<0||item.weight>1e9)fail("权重","需为 0 至 10^9 的有限数");
          }
        });
        uniqueNames(criteria,"准则");
        if(!criteria.some(item=>item?.weight>0))fail("权重","至少一项权重为正");
      }
      if(array(alternatives,"方案",2,modelLimits.matrix)){
        alternatives.forEach(item=>{
          if(object(item,"方案",["name","values"])){
            str(item.name,"方案名",50);
            if(!Array.isArray(item.values)||!Array.isArray(criteria)||item.values.length!==criteria.length||
              item.values.some(v=>typeof v!=="number"||!Number.isFinite(v)||Math.abs(v)>1e12))fail("方案数值","需要与准则数相等的有限数，绝对值不超过 10^12");
          }
        });
        uniqueNames(alternatives,"方案");
      }
    }
  } else if (card.example!==undefined) fail("example","实例矩阵仅绑定 TOPSIS");
  if(card.calculator==="ahp"){
    if(card.id!=="ahp"||!card.ahp||typeof card.ahp!=="object"){fail("ahp","需绑定内置矩阵课堂");}
    else {
      for(const key of ["stages","ratios","pairs","hierarchy","questions"])if(!Array.isArray(card.ahp[key]))fail("ahp."+key,"需要数组");
    }
  } else if(card.ahp!==undefined)fail("ahp","只用于内置 AHP");

  if(card.calculator==="lp"){
    const field=v=>Number.isInteger(v)&&v>=0&&v<=10000;
    if(object(card.linearExample,"linearExample",["title","variables","objective","constraints"])){
      const {title,variables,objective,constraints}=card.linearExample;
      str(title,"案例标题",100);
      if(array(variables,"变量名",2,2))variables.forEach(x=>str(x,"变量名",50));
      if(array(objective,"目标系数",2,2)&&!objective.every(field))fail("目标系数","须为 0 至 10000 的整数");
      if(array(constraints,"约束",1,12)){
        constraints.forEach(x=>{
          if(object(x,"约束",["name","a","b","limit"])){
            str(x.name,"约束名",100);
            if(![x.a,x.b,x.limit].every(field)||x.a+x.b===0)fail("约束","系数和上限须为 0 至 10000 的整数，两个系数不能都为零");
          }
        });
        if(!constraints.some(c=>c?.a>0)||!constraints.some(c=>c?.b>0))fail("约束","两个变量都需要有限上界");
      }
    }
  } else if(card.linearExample!==undefined) fail("linearExample","仅用于线性规划");

  if(card.calculator==="entropy"){
    if(object(card.entropyExample,"entropyExample",["title","criteria","alternatives"])){
      const {title,criteria,alternatives}=card.entropyExample;
      str(title,"熵权例标题",100);
      if(array(criteria,"熵权准则",2,8)){
        criteria.forEach(item=>{
          if(object(item,"熵权准则",["name","direction"])){
            str(item.name,"准则名",50);
            if(!["benefit","cost"].includes(item.direction))fail("准则方向","需为 benefit 或 cost");
          }
        });
        uniqueNames(criteria,"准则");
      }
      if(array(alternatives,"熵权方案",2,modelLimits.matrix)&&Array.isArray(criteria)){
        alternatives.forEach(item=>{
          if(object(item,"熵权方案",["name","values"])){
            str(item.name,"方案名",50);
            if(!Array.isArray(item.values)||item.values.length!==criteria.length||
              item.values.some(v=>typeof v!=="number"||!Number.isFinite(v)||Math.abs(v)>1e12))fail("方案数值","需要与准则数相等的有限数，绝对值不超过 10^12");
          }
        });
        uniqueNames(alternatives,"方案");
        criteria.forEach((criterion,j)=>{
          const column=(alternatives??[]).map(row=>row?.values?.[j]).filter(v=>typeof v==="number"&&Number.isFinite(v));
          if(column.length===alternatives.length&&new Set(column).size===1)fail("熵权例数据","准则「"+criterion?.name+"」在全部方案中相同，无法提供差异信息；请更换教学数据或改用其他准则。");
        });
      }
    }
  } else if(card.entropyExample!==undefined) fail("entropyExample","仅用于熵权法");

  if(card.practice!==undefined && object(card.practice,"practice",["context","tasks"])){
    str(card.practice.context,"练习背景");
    if(array(card.practice.tasks,"练习任务",1,12))card.practice.tasks.forEach((item,i)=>{
      if(!object(item,"练习 "+(i+1),["title","prompt","hint","value","choices","answers"]))return;
      ["title","prompt","hint"].forEach(key=>str(item[key],"练习."+key));
      if(Object.hasOwn(item,"choices")){
        if(item.value!==undefined)fail("练习","选择题和数值题须分别配置");
        if(array(item.choices,"选项",2,10))item.choices.forEach(x=>str(x,"选项"));
        if(!Array.isArray(item.answers)||!item.answers.length||!Array.isArray(item.choices)||
           item.answers.some(x=>!Number.isInteger(x)||x<0||x>=item.choices.length))fail("练习答案","需要有效的选项下标");
      } else if(typeof item.value!=="number"||!Number.isFinite(item.value)||item.answers!==undefined)fail("练习答案","需要有限数值");
    });
  }

  return errors;
}
if(typeof module!=="undefined")module.exports={validateModel};
