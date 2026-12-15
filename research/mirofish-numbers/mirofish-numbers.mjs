// MiroFish Numbers — independent numerical research prototype inspired by multi-agent architecture.
// No MiroFish/OASIS code is copied. Not a predictor with proven advantage.
// Usage: node mirofish-numbers.mjs path/to/combo-history-v1.json
import fs from 'node:fs';
function runMirofishNumbers(records, config={}){
 const window=config.window??240, shortWindow=config.shortWindow??40, warmup=config.warmup??300, testCount=config.testCount??2000;
 const names=["pairs","triples","positions","mirrors","returns","transitions","short","rearrangements"];
 const K=names.length, p0=0.25, hist=records.slice().sort((a,b)=>a.draw-b.draw);
 if(hist.length<window+warmup+testCount+2)throw Error("Not enough history");
 for(let i=0;i<hist.length;i++){const d=hist[i];if(!Number.isSafeInteger(d.draw)||!Array.isArray(d.balls)||d.balls.length!==20||new Set(d.balls).size!==20||d.balls.some(n=>!Number.isInteger(n)||n<1||n>80)||(i&&d.draw!==hist[i-1].draw+1))throw Error("Invalid or discontinuous draw "+d.draw)}
 const first=hist.length-testCount, start=first-warmup;
 const slice=hist.slice(start-window-2);
 const balls=slice.map(d=>d.balls);
 const masks=balls.map(b=>{const a=new Uint8Array(81);for(const n of b)a[n]=1;return a});
 const returns=balls.map((b,i)=>i?b.filter(n=>masks[i-1][n]):[]);
 const returned=returns.map(b=>{const a=new Uint8Array(81);for(const n of b)a[n]=1;return a});
 const transformations=[n=>n+1,n=>n-1,n=>n+10,n=>n-10,n=>10*(n%10)+Math.floor(n/10)];
 const scoreStats=()=>({n:0,hits:Array(7).fill(0),sum:0,brier:0});
 function group(){return Object.fromEntries([...names,"equal","collective","random"].map(n=>[n,scoreStats()]))}
 const stats=[group(),group()];
 const quality=new Float64Array(K).fill(0.1875);
 let seed=0x5ca7a1;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function randomSix(){const ns=Array.from({length:80},(_,i)=>i+1);for(let i=0;i<6;i++){const j=i+Math.floor(rand()*(80-i));[ns[i],ns[j]]=[ns[j],ns[i]]}return ns.slice(0,6)}
 function ranks(v){return Array.from({length:80},(_,i)=>i+1).sort((a,b)=>v[b]-v[a]||a-b)}
 function agents(t){
  const cur=balls[t-1],prev=balls[t-2],curMask=masks[t-1],prevMask=masks[t-2],ret=returns[t-1],retMask=returned[t-1];
  const transformed=transformations.map(f=>cur.map(f).filter(n=>n>=1&&n<=80));
  const sums=Array.from({length:K},()=>new Float64Array(81)),mass=new Float64Array(K),mass2=new Float64Array(K);
  for(let i=t-1-window;i<t-1;i++){
   const old=balls[i],oldMask=masks[i];let shared=0,pos=0,mirror=0,sharedPrev=0,sharedReturn=0,shift=0;
   for(let j=0;j<20;j++){const n=old[j];shared+=curMask[n];pos+=+(n===cur[j]);mirror+=curMask[81-n];sharedPrev+=prevMask[balls[i-1][j]];sharedReturn+=retMask[n]*returned[i][n];if(j>0)shift+=+(n===cur[j-1]);if(j<19)shift+=+(n===cur[j+1])}
   let trans=0;for(const arr of transformed){let h=0;for(const n of arr)h+=oldMask[n];if(h>trans)trans=h}
   const w=[shared*(shared-1)/2,shared*(shared-1)*(shared-2)/6,pos*(pos+1)+0.25*shift,mirror*(mirror-1)/2,ret.length?sharedReturn*(sharedReturn+1):0,shared*sharedPrev, i>=t-1-shortWindow?shared*(shared-1)/2:0,trans*(trans-1)/2];
   const outcome=balls[i+1];
   for(let k=0;k<K;k++){const a=w[k];if(a<=0)continue;mass[k]+=a;mass2[k]+=a*a;const s=sums[k];for(const n of outcome)s[n]+=a}
  }
  return sums.map((s,k)=>{const ess=mass2[k]?mass[k]*mass[k]/mass2[k]:0;const shrink=ess/(ess+40);const v=new Float64Array(81);for(let n=1;n<=80;n++)v[n]=mass[k]?p0+shrink*(s[n]/mass[k]-p0):p0;return v});
 }
 function controller(scores){
  // Pair and triple agents share one family allocation; correlated short-window pair agent also shares it.
  const families=[[0,1,6],[2],[3],[4],[5],[7]];
  const w=new Float64Array(K);
  let min=Infinity;for(const f of families){let q=0;for(const k of f)q+=quality[k]/f.length;min=Math.min(min,q)}
  let total=0;for(const f of families){let q=0;for(const k of f)q+=quality[k]/f.length;const mass=Math.exp(-100*(q-min));total+=mass;let inside=0;for(const k of f)inside+=Math.exp(-100*(quality[k]-q));for(const k of f)w[k]=mass*Math.exp(-100*(quality[k]-q))/inside}
  for(let k=0;k<K;k++)w[k]/=total;
  const combined=new Float64Array(81),equal=new Float64Array(81);
  for(let n=1;n<=80;n++)for(let k=0;k<K;k++){combined[n]+=w[k]*scores[k][n];equal[n]+=scores[k][n]/K}
  return {combined,equal,w};
 }
 function loss(p,truth){let x=0;for(let n=1;n<=80;n++)x+=(p[n]-truth[n])**2;return x/80}
 function record(obj,p,pick,truth){let h=0;for(const n of pick)h+=truth[n];obj.n++;obj.hits[h]++;obj.sum+=h;obj.brier+=p?loss(p,truth):0.1875}
 const offset=start-window-2;
 for(let global=start;global<hist.length;global++){
  const t=global-offset,scores=agents(t),{combined,equal}=controller(scores),truth=masks[t];
  // Every score for draw t has been computed before accessing its outcome.
  if(global>=first){const g=stats[global-first<Math.floor(testCount/2)?0:1];for(let k=0;k<K;k++)record(g[names[k]],scores[k],ranks(scores[k]).slice(0,6),truth);record(g.equal,equal,ranks(equal).slice(0,6),truth);record(g.collective,combined,ranks(combined).slice(0,6),truth);record(g.random,null,randomSix(),truth)}
  for(let k=0;k<K;k++)quality[k]=0.98*quality[k]+0.02*loss(scores[k],truth);
 }
 const summarize=g=>Object.fromEntries(Object.entries(g).map(([k,s])=>[k,{...s,mean:s.sum/s.n,brier:s.brier/s.n}]));
 const all=group();for(const n of Object.keys(all)){const a=stats[0][n],b=stats[1][n];all[n]={n:a.n+b.n,hits:a.hits.map((h,i)=>h+b.hits[i]),sum:a.sum+b.sum,brier:a.brier+b.brier}}
 return {version:"mirofish-numbers-research-v1",archive:{count:hist.length,first:hist[0].draw,last:hist.at(-1).draw},config:{window,shortWindow,warmup,testCount,shrinkESS:40,qualityEMA:0.02,weightTemperature:100},test:{first:hist[first].draw,split:hist[first+Math.floor(testCount/2)].draw,last:hist.at(-1).draw},half1:summarize(stats[0]),half2:summarize(stats[1]),total:summarize(all),theory:{mean:1.5,brier:0.1875}};
}
export { runMirofishNumbers };
if(process.argv[2])console.log(JSON.stringify(runMirofishNumbers(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))),null,2));
