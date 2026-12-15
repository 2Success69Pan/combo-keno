// KL8 logistic model adapted from zxz0119/lottery-ai-simulator (MIT).
// Rolling 200 draws, retrain every 20, 12 epochs, 19 original features.
// Archive starts at origin 333556; ranks are frozen server-side.
const ROOT="https://raw.githubusercontent.com/2Success69Pan/combo-keno/main/";
const FIRST=333556, ANCHOR=333555, W=[5,10,30,60,100,200], D=19;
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
function normalize(x){
 const d={draw:Number(x.draw),date:String(x.date),time:String(x.time).trim().padStart(5,"0"),balls:x.balls.map(Number)};
 if(!Number.isSafeInteger(d.draw)||!/^\d{2}\.\d{2}\.\d{2,4}$/.test(d.date)||!/^\d{2}:\d{2}$/.test(d.time)||d.balls.length!==20||new Set(d.balls).size!==20||!d.balls.every(n=>Number.isInteger(n)&&n>=1&&n<=80))throw Error("Invalid draw "+d.draw);
 return d;
}
function features(draws){
 const size=draws.length,X=new Float64Array((size+1)*80*D),Y=new Uint8Array((size+1)*80);
 const B=draws.map(d=>{const a=new Uint8Array(81);for(const n of d.balls)a[n]=1;return a});
 for(let n=1;n<=80;n++){
  let total=0,last=-1,gs=0,gc=0,mg=0;const pref=new Int32Array(size+1);
  for(let t=0;t<=size;t++){
   let j=(t*80+n-1)*D;
   X[j++]=1;X[j++]=(n-1)/79;X[j++]=n%2;X[j++]=+(n>40.5);X[j++]=+(n<=1+79/3);X[j++]=+(n>1+79/3&&n<=1+158/3);X[j++]=+(n>1+158/3);
   const f=w=>t?(pref[t]-pref[Math.max(0,t-w)])/Math.min(t,w):0;
   for(const w of W)X[j++]=f(w);
   X[j++]=t?total/t:0;X[j++]=(last<0?t:t-1-last)/Math.max(t,1);X[j++]=gc?gs/gc/Math.max(t,1):1;X[j++]=gc?mg/Math.max(t,1):1;X[j++]=f(5)-f(30);X[j++]=f(10)-f(60);
   if(t===size)break;
   const hit=B[t][n];Y[t*80+n-1]=hit;pref[t+1]=pref[t]+hit;
   if(hit){if(last>=0){const gap=t-last;gs+=gap;gc++;mg=Math.max(mg,gap)}last=t;total++}
  }
 }
 return {X,Y};
}
function fit(data){
 const {X,Y}=data,w=new Float64Array(D);let positives=0;for(let q=30*80;q<200*80;q++)positives+=Y[q];
 const ratio=Math.max(170*80-positives,1)/Math.max(positives,1);
 for(let e=0;e<12;e++)for(let q=30*80;q<200*80;q++){
  const off=q*D;let z=0;for(let j=0;j<D;j++)z+=w[j]*X[off+j];
  const p=z< -60?0:z>60?1:1/(1+Math.exp(-z));
  const err=(p-Y[q])*(Y[q]?ratio:1);
  for(let j=0;j<D;j++)w[j]-=.04*(err*X[off+j]+(j?.001*w[j]:0));
 }
 return w;
}
function ranks(history,anchorOffset){
 const data=features(history),w=fit(data),sc=[],t=history.length;
 for(let n=1;n<=80;n++){let z=0;const off=(t*80+n-1)*D;for(let j=0;j<D;j++)z+=w[j]*data.X[off+j];sc.push([n,z])}
 const c=new Int32Array(81),gap=new Int32Array(81);gap.fill(30);
 for(let i=t-30;i<t;i++)for(const n of history[i].balls){c[n]++;gap[n]=t-1-i}
 const nums=Array.from({length:80},(_,i)=>i+1);
 const result={ml:sc.sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0]),hot:nums.slice().sort((a,b)=>c[b]-c[a]||a-b),cold:nums.slice().sort((a,b)=>c[a]-c[b]||a-b),omission:nums.slice().sort((a,b)=>gap[b]-gap[a]||a-b)};
 for(const a of Object.values(result))if(a.length!==80||new Set(a).size!==80||!a.every(n=>n>=1&&n<=80))throw Error("Invalid ranks");
 return result;
}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 if(!req.headers.get("x-china-sync-token"))return reply({error:"Unauthorized"},401);
 try{
  const auth=await db("china_t6_auth?id=eq.true&select=token");
  if(!auth?.[0]?.token||req.headers.get("x-china-sync-token")!==auth[0].token)return reply({error:"Unauthorized"},401);
  const recent=await db("china_t6_archive?select=origin&order=origin.desc&limit=1");
  const saved=Number(recent?.[0]?.origin||FIRST-1);
  const status=await source("combo-status-v1.json"),latest=Number(status.latestDraw);
  if(!Number.isSafeInteger(latest))throw Error("Invalid status");
  if(latest<=saved)return reply({ok:true,processed:0,latest,saved});
  const [base,tail]=await Promise.all([source("combo-history-v1.json"),source("combo-history-tail-restored-v1.json")]);
  if(!Array.isArray(base)||!Array.isArray(tail))throw Error("Invalid archive");
  const firstAnchor=ANCHOR+20*Math.floor((saved+1-ANCHOR)/20),min=firstAnchor-199,map=new Map();
  for(const raw of [...base,...tail]){
   if(Number(raw.draw)<min)continue;const d=normalize(raw),p=map.get(d.draw);
   if(p&&JSON.stringify(p)!==JSON.stringify(d))throw Error("Archive mismatch "+d.draw);map.set(d.draw,d);
  }
  const draws=[...map.values()].sort((a,b)=>a.draw-b.draw);
  if(draws[0]?.draw!==min||draws.at(-1)?.draw!==latest)throw Error("Archive/status mismatch");
  for(let i=1;i<draws.length;i++)if(draws[i].draw!==draws[i-1].draw+1)throw Error("Gap "+draws[i].draw);
  // A bounded batch keeps recovery safe under edge CPU limits; each origin has all four ranks atomically.
  const end=Math.min(latest,saved+12),rows=[];
  for(let origin=saved+1;origin<=end;origin++){
   const anchor=ANCHOR+20*Math.floor((origin-ANCHOR)/20),d=map.get(origin);
   const history=draws.slice(anchor-199-min,origin-min+1);
   if(history.length<200||history.at(-1).draw!==origin)throw Error("Missing training prefix");
   rows.push({origin,draw_date:d.date,draw_time:d.time,model_anchor:anchor,reconstructed:origin<latest,...ranks(history,anchor)});
  }
  if(rows.length)await db("china_t6_archive?on_conflict=origin",{method:"POST",headers:{Prefer:"resolution=ignore-duplicates,return=minimal"},body:JSON.stringify(rows)});
  return reply({ok:true,processed:rows.length,latest,savedThrough:end});
 }catch(e){console.error("China T6 sync",String(e));return reply({error:"China T6 sync failed"},503)}
});
