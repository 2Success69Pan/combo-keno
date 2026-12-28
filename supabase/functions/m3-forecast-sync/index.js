const ROOT="https://raw.githubusercontent.com/2Success69Pan/combo-keno/main/";
const URL_ROOT=Deno.env.get("SUPABASE_URL"), SERVICE=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json","cache-control":"no-store"}});
async function db(path,options={}){
 const r=await fetch(URL_ROOT+"/rest/v1/"+path,{...options,headers:{apikey:SERVICE,Authorization:"Bearer "+SERVICE,"content-type":"application/json",...options.headers}});
 if(!r.ok)throw Error("Database HTTP "+r.status+" "+(await r.text()).slice(0,200));
 const t=await r.text();return t?JSON.parse(t):null;
}
async function source(file){
 const r=await fetch(ROOT+file+"?t="+Date.now(),{headers:{"cache-control":"no-cache"},signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error("Source "+file+" HTTP "+r.status);return r.json();
}
const COMBO_DRAW_TIMES='00:02 00:17 00:32 01:02 01:17 01:32 02:02 02:17 02:32 03:02 03:32 04:02 04:17 04:32 05:02 05:17 05:32 06:02 06:17 06:32 07:02 07:32 08:02 08:17 08:32 09:02 09:17 09:32 10:02 10:17 10:32 11:02 11:32 12:02 12:17 12:32 13:02 13:17 13:32 14:02 14:17 14:32 15:02 15:32 16:02 16:17 16:32 17:02 17:17 17:32 18:02 18:17 18:32 19:02 19:32 20:02 20:17 20:32 21:02 21:17 21:32 22:02 22:17 22:32 23:02 23:32'.split(' ');

const M3_FC_WINDOW=66;
function drawColumn(d){
 const c=Number(d?.column);
 if(Number.isInteger(c)&&c>=1&&c<=10)return c;
 const balls=d?.balls;if(!Array.isArray(balls)||balls.length!==20)return null;
 const counts=Array(10).fill(0),lastPos=Array(10).fill(-1);
 for(let i=0;i<balls.length;i++){
  const n=Number(balls[i]);if(!Number.isInteger(n)||n<1||n>80)return null;
  const col=(n-1)%10;counts[col]++;lastPos[col]=i;
 }
 const max=Math.max(...counts);let winner=-1,best=Infinity;
 for(let col=0;col<10;col++)if(counts[col]===max&&lastPos[col]<best){winner=col;best=lastPos[col]}
 return winner+1;
}

function comboColOf(n){return ((Number(n)-1)%10)+1}
function comboColumnCounts(draw){const out=Array(11).fill(0);(draw?.balls||[]).forEach(n=>out[comboColOf(n)]++);return out}
function cmOccupancyBucket(count){return count>=4?4:Math.max(0,Math.floor(count))}
const m3FcValid=d=>d&&Number.isSafeInteger(Number(d.draw))&&Array.isArray(d.balls)&&d.balls.length===20&&new Set(d.balls.map(Number)).size===20&&d.balls.every(n=>Number.isInteger(Number(n))&&n>=1&&n<=80);
function m3FcState(rows,i){
 if(i<2)return null;
 const ds=rows.slice(i-2,i+1);
 if(ds.length!==3||!ds.every(m3FcValid)||Number(ds[1].draw)!==Number(ds[0].draw)+1||Number(ds[2].draw)!==Number(ds[1].draw)+1)return null;
 const groups=ds.map(d=>comboColumnCounts(d).map(cmOccupancyBucket));
 const hist=groups.map(g=>{const h=Array(5).fill(0);g.slice(1).forEach(n=>h[n]++);return h});
 const repeats=[];
 for(let j=1;j<3;j++){
  const prev=new Set(ds[j-1].balls.map(Number)),r=Array(11).fill(0);
  ds[j].balls.forEach(n=>{if(prev.has(Number(n)))r[comboColOf(n)]++});repeats.push(r);
 }
 return {groups,hist,repeats,winners:ds.map(drawColumn)};
}
function m3FcCalculate(all){
 const rows=all.slice(-M3_FC_WINDOW),end=rows.length-1,latest=m3FcState(rows,end);
 if(!latest)return null;
 const samples=[];
 for(let i=2;i<end;i++){
  const state=m3FcState(rows,i),next=rows[i+1];
  if(!state||!m3FcValid(next)||Number(next.draw)!==Number(rows[i].draw)+1)continue;
  const winner=drawColumn(next);if(!Number.isInteger(winner)||winner<1||winner>10)continue;
  samples.push({state,winner,source:Number(rows[i].draw)});
 }
 if(samples.length<10)return null;
 const candidates=[];
 for(let col=1;col<=10;col++){
  let hit=0,total=0,examples=0;
  for(const sample of samples){
   const b=sample.state,a=latest;
   let dist=0;
   // Compare current and previous two occupancy states of this column and all ten groups.
   for(let j=0;j<3;j++){
    const weight=[0.6,1,1.8][j];
    const columnDistance=Math.abs(a.groups[j][col]-b.groups[j][col]);
    const totalDistance=a.groups[j].slice(1).reduce((v,n,k)=>v+Math.abs(n-b.groups[j][k+1]),0)/10;
    const histogramDistance=a.hist[j].reduce((v,n,k)=>v+Math.abs(n-b.hist[j][k]),0)/10;
    const sameWinner=(a.winners[j]===col)===(b.winners[j]===col)?0:.5;
    dist+=weight*(columnDistance+0.65*totalDistance+0.5*histogramDistance+sameWinner);
   }
   for(let j=0;j<2;j++)dist+=0.7*Math.abs(a.repeats[j][col]-b.repeats[j][col]);
   const weight=Math.exp(-dist/3);
   total+=weight;
   if(sample.winner===col){hit+=weight;examples++}
  }
  // Stabilize sparse analog scores towards the exchangeable 10% reference.
  const score=(hit+0.2)/(total+2);
  if(examples>0)candidates.push({col,group:latest.groups[2][col],score,examples});
 }
 candidates.sort((a,b)=>b.score-a.score||b.examples-a.examples||a.col-b.col);
 return {source:Number(rows[end].draw),target:Number(rows[end].draw)+1,samples:samples.length,depth:rows.length,candidates:candidates.slice(0,3)};
}

// M3 research: daily group context + column/number waiting times.
// The top-three scores are ranking weights, not calibrated probabilities.
// Only completed draws may be supplied. No database or network side effects.
const MODEL_VERSION = 'm3-day-gap-v2-experimental';
const col = n => (n-1)%10;
const bucket = n => Math.min(4,n);
const gap = n => n===0?0:n<=2?1:n<=5?2:n<=10?3:n<=20?4:n<=35?5:6;
const valid = d => Number.isSafeInteger(Number(d?.draw)) && typeof d.date==='string' &&
 Array.isArray(d.balls) && d.balls.length===20 && new Set(d.balls.map(Number)).size===20 &&
 d.balls.every(n=>Number.isInteger(Number(n))&&n>=1&&n<=80);
function winner(d,counts){
 const official=Number(d.column);
 if(Number.isInteger(official)&&official>=1&&official<=10)return official;
 const last=Array(10).fill(-1);
 d.balls.forEach((n,j)=>last[col(n)]=j);
 return counts.map((_,c)=>c).sort((a,b)=>counts[b]-counts[a]||last[a]-last[b])[0]+1;
}
function calculateDayGap(all){
 // The extra 132 draws warm up the ages and the start of each Moscow calendar day.
 const rows=all.slice(-198);
 if(rows.length<198 || rows.some((d,i)=>!valid(d)||(i>0&&Number(d.draw)!==Number(rows[i-1].draw)+1)))return null;
 const ages=Array(10).fill(0), numberAges=Array(81).fill(0),dayWins=Array(10).fill(0);
 const featureRows=[],counts=[],winners=[],winnerGroups=[];
 let dayStart=0,dayHistogram=Array(5).fill(0);
 for(let i=0;i<rows.length;i++){
  const d=rows[i];
  if(i===0||rows[i-1].date!==d.date){dayStart=i;dayWins.fill(0);dayHistogram.fill(0)}
  const cnt=Array(10).fill(0);
  d.balls.forEach(n=>cnt[col(n)]++);
  counts.push(cnt);
  const win=winner(d,cnt);winners.push(win);
  for(let c=0;c<10;c++)ages[c]=win===c+1?0:ages[c]+1;
  for(let n=1;n<=80;n++)numberAges[n]++;
  d.balls.forEach(n=>numberAges[n]=0);
  dayWins[win-1]++;
  const prev=counts[Math.max(0,i-1)],wg=i?bucket(prev[win-1]):0;
  winnerGroups.push(wg);dayHistogram[wg]++;
  let run=1;while(i-run>=dayStart&&winnerGroups[i-run]===wg)run++;
  const topAge=ages.slice().sort((a,b)=>b-a)[2], dayBin=Math.min(3,Math.floor((i-dayStart)/17));
  featureRows.push(cnt.map((cc,c)=>{
   const g=bucket(cc),p=bucket(prev[c]),a=gap(ages[c]);
   let st8=0,st12=0;
   for(let n=c+1;n<=80;n+=10){if(numberAges[n]>=8)st8++;if(numberAges[n]>=12)st12++}
   return [
    'g'+g,'a'+a,'ga'+g+','+a,'gp'+g+','+p,
    'seq'+g+','+wg+','+Math.min(4,run),
    'g2seq'+g+','+wg+','+winnerGroups[Math.max(0,i-1)],
    'over'+g+','+Number(ages[c]>=topAge),
    'num'+g+','+st8+','+st12,
    'win'+g+','+Math.min(dayWins[c],4),
    'day'+g+','+dayBin+','+Number(dayHistogram[g]>=(i-dayStart+1)/3),
    'agegroup'+a+','+wg+','+Math.min(3,run)
   ];
  }));
 }
 const end=rows.length-1,table=new Map(),examples=Array(10).fill(0);
 // 66 labeled transitions, all outcomes strictly before the next forecast.
 for(let i=end-66;i<end;i++){
  examples[winners[i+1]-1]++;
  for(let c=0;c<10;c++)for(const key of featureRows[i][c]){
   const v=table.get(key)||[0,0];v[0]++;v[1]+=Number(winners[i+1]===c+1);table.set(key,v);
  }
 }
 const candidates=featureRows[end].map((keys,c)=>{
  const raw=keys.reduce((s,key)=>{
   const [n,m]=table.get(key)||[0,0];
   return s+Math.log((m+5)/(n+50)/.1);
  },0)/keys.length;
  return {col:c+1,group:bucket(counts[end][c]),score:.1*Math.exp(raw),examples:examples[c],raw};
 });
 candidates.sort((a,b)=>b.raw-a.raw||a.col-b.col);
 return {source:Number(rows[end].draw),target:Number(rows[end].draw)+1,samples:66,depth:67,dayDepth:end-dayStart+1,
  candidates:candidates.slice(0,3).map(({raw,...c})=>c),
  diagnostics:ages.map((waiting,c)=>({col:c+1,waiting,group:bucket(counts[end][c]),numbersWaiting8:Array.from({length:8},(_,j)=>c+1+j*10).filter(n=>numberAges[n]>=8)}))};
}

function normalize(x){
 const d={draw:Number(x.draw),date:String(x.date),time:String(x.time).trim().padStart(5,"0"),balls:x.balls.map(Number),column:Number(x.column)};
 if(!m3FcValid(d)||!/^\d{2}\.\d{2}\.\d{2,4}$/.test(d.date)||!/^\d{2}:\d{2}$/.test(d.time))throw Error("Invalid draw "+d.draw);
 return d;
}
function deadline(d){
 const i=COMBO_DRAW_TIMES.indexOf(d.time);if(i<0)throw Error('Unknown draw slot '+d.time);const [day,month,year]=d.date.split('.').map(Number),[hh,mm]=COMBO_DRAW_TIMES[(i+1)%COMBO_DRAW_TIMES.length].split(':').map(Number);
 return new Date(Date.UTC(year<100?year+2000:year,month-1,day+(i===COMBO_DRAW_TIMES.length-1?1:0),hh-3,mm)).toISOString();
}
Deno.serve(async req=>{
 if(req.method!=='POST'||!req.headers.get('x-m3-sync-token'))return reply({error:'Unauthorized'},401);
 let authorized=false;
 try{
  const auth=await db('m3_sync_auth?id=eq.true&select=token');
  if(auth?.[0]?.token!==req.headers.get('x-m3-sync-token'))return reply({error:'Unauthorized'},401);
  authorized=true;
  const recent=await db('m3_forecast_archive?select=source&order=source.desc&limit=1');
  const saved=recent[0]?.source||0,latest=Number((await source('combo-status-v1.json')).latestDraw);
  if(!Number.isSafeInteger(latest))throw Error('Invalid latest');
  const pending=await db('m3_forecast_archive?select=target&actual=is.null&target=lte.'+latest+'&limit=1000');
  if(saved>=latest&&!pending.length)return reply({latest,saved,inserted:0});
  const [base,tail]=await Promise.all(['combo-history-v1.json','combo-history-tail-restored-v1.json'].map(source));
  const map=new Map();
  for(const raw of [...base,...tail]){
   const d=normalize(raw);
   if(map.has(d.draw)&&JSON.stringify(map.get(d.draw).balls)!==JSON.stringify(d.balls))throw Error('Conflict');
   map.set(d.draw,d);
  }
  const draws=Array.from(map.values()).sort((a,b)=>a.draw-b.draw);
  if(draws.at(-1)?.draw!==latest||draws.length<66||draws.some((d,i)=>i&&d.draw!==draws[i-1].draw+1))throw Error('Archive changed or incomplete');
  const facts=d=>d?{actual:drawColumn(d),fact_date:d.date,fact_time:d.time}:{actual:null,fact_date:null,fact_time:null};
  for(const row of pending){const d=map.get(Number(row.target));if(d)await db('m3_forecast_archive?target=eq.'+row.target+'&actual=is.null',{method:'PATCH',body:JSON.stringify(facts(d))});}
  const first=saved?saved+1:Math.max(draws[0].draw+65,334381),records=[];
  for(let origin=first;origin<=Math.min(latest,first+99);origin++){
   const ix=origin-draws[0].draw;
   const experimental=calculateDayGap(draws.slice(Math.max(0,ix-197),ix+1));
   const plan=experimental?{source:experimental.source,target:experimental.target,samples:experimental.samples,depth:66,candidates:experimental.candidates,model_version:MODEL_VERSION}:m3FcCalculate(draws.slice(Math.max(0,ix-65),ix+1));
   if(!plan?.candidates.length)throw Error('Insufficient context '+origin);
   const due=deadline(draws[ix]),fact=map.get(origin+1);
   records.push({...plan,deadline:due,reconstructed:!!fact||Date.now()+5000>=Date.parse(due),...facts(fact)});
  }
  if(records.length)await db('m3_forecast_archive?on_conflict=target',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal,missing=default'},body:JSON.stringify(records)});
  return reply({latest,inserted:records.length,last:records.at(-1)?.target||saved+1});
 }catch(e){console.error(e.message);return reply({error:'Sync failed',...(authorized?{detail:String(e.message).slice(0,300)}:{})},500)}
});
