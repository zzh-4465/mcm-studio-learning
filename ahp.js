"use strict";
function number(raw) {
  if (!/^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:\s*\/\s*[+-]?(?:\d+\.?\d*|\.\d+))?\s*$/.test(raw)) return NaN;
  const [x,y=1]=raw.split("/").map(Number);
  return y===0?NaN:x/y;
}
function calculate([a,b,c], method="eigen", onIteration) {
  if (![a,b,c].every(x=>Number.isFinite(x)&&x>=1/9&&x<=9)) throw Error("请输入 1/9 至 9 之间的整数、小数或分数。");
  const matrix=[[1,a,c],[1/a,1,b],[1/c,1/b,1]];
  const normalize=v=>{const sum=v.reduce((x,y)=>x+y);return v.map(x=>x/sum);};
  const apply=v=>matrix.map(row=>row.reduce((sum,x,i)=>sum+x*v[i],0));
  let eigen=[1/3,1/3,1/3];
  let converged=false;
  for (let step=0;step<500;step++) {
    const next=normalize(apply(eigen));
    const change=Math.max(...next.map((x,i)=>Math.abs(x-eigen[i])));
    eigen=next;
    onIteration?.({step:step+1, weights:[...next], change});
    if (change<1e-13) {converged=true;break;}
  }
  if(!converged) throw Error("主特征向量迭代未收敛。");
  const lambda=apply(eigen).reduce((sum,x,i)=>sum+x/eigen[i],0)/3;
  const ci=Math.max(0,(lambda-3)/2);
  let weights=eigen;
  if(method==="geom") weights=normalize(matrix.map(row=>Math.cbrt(row.reduce((a,b)=>a*b))));
  if(method==="mean") {
    const totals=matrix[0].map((_,i)=>matrix.reduce((sum,row)=>sum+row[i],0));
    weights=normalize(matrix.map(row=>row.reduce((sum,x,i)=>sum+x/totals[i],0)/3));
  }
  return {weights,matrix,lambda,ci,cr:ci/.58};
}
if(typeof module!=="undefined")module.exports={calculate,number};
