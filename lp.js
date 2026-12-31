"use strict";

// Teaching solver for bounded nonnegative two-variable resource constraints.
function solveResourceLP({objective,constraints}) {
  const boundaries=[{a:1,b:0,limit:0},{a:0,b:1,limit:0},...constraints];
  const vertices=[];
  for(let i=0;i<boundaries.length;i++)for(let j=i+1;j<boundaries.length;j++){
    const p=boundaries[i],q=boundaries[j];
    const det=p.a*q.b-q.a*p.b;
    if(det===0)continue;
    const x=(p.limit*q.b-q.limit*p.b)/det, y=(p.a*q.limit-q.a*p.limit)/det;
    if(x<0||y<0||constraints.some(c=>c.a*x+c.b*y>c.limit+1e-9))continue;
    if(vertices.some(v=>Math.abs(v.x-x)<1e-9&&Math.abs(v.y-y)<1e-9))continue;
    vertices.push({x,y,value:objective[0]*x+objective[1]*y});
  }
  const center=[vertices.reduce((s,v)=>s+v.x,0)/vertices.length,vertices.reduce((s,v)=>s+v.y,0)/vertices.length];
  vertices.sort((a,b)=>Math.atan2(a.y-center[1],a.x-center[0])-Math.atan2(b.y-center[1],b.x-center[0]));
  const best=Math.max(...vertices.map(v=>v.value));
  return {vertices,best,optimal:vertices.filter(v=>Math.abs(v.value-best)<1e-8)};
}
if(typeof module!=="undefined")module.exports={solveResourceLP};
