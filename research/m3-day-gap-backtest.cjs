// Run from repo root: node research/m3-day-gap-backtest.cjs
// Frozen historical snapshot through #334428, no target leakage.
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync("supabase/functions/m3-forecast-sync/index.js","utf8");
const {m3FcCalculate,calculateDayGap,drawColumn}=new Function(source.slice(source.indexOf("const M3_FC_WINDOW"),source.indexOf("function normalize"))+";return {m3FcCalculate,calculateDayGap,drawColumn};")();
const rows=JSON.parse(fs.readFileSync("combo-history-v1.json","utf8")).filter(d=>Number(d.draw)<=334428);
const stats={validation:[0,0,0],test:[0,0,0],today:[0,0,0]};
for(let i=198;i<rows.length;i++){
 const id=Number(rows[i].draw);if(id<330447)continue;
 const interval=id<332415?"validation":id<334392?"test":"today";
 const old=m3FcCalculate(rows.slice(i-66,i)),next=calculateDayGap(rows.slice(i-198,i));
 assert(old&&next);assert.equal(next.target,id);assert.equal(next.source,id-1);
 assert.equal(next.candidates.length,3);assert.equal(new Set(next.candidates.map(c=>c.col)).size,3);
 const actual=drawColumn(rows[i]),s=stats[interval];s[0]++;s[1]+=Number(old.candidates.some(c=>c.col===actual));s[2]+=Number(next.candidates.some(c=>c.col===actual));
}
console.table(stats);
assert.deepEqual(stats,{validation:[1968,604,653],test:[1977,599,611],today:[37,10,17]});
