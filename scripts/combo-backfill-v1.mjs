import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const BASE='combo-history-v1.json';
const TAIL='combo-history-tail-restored-v1.json';
const STATUS='combo-status-v1.json';
const ENDPOINTS=[
 'https://www.stoloto.ru/p/api/mobile/api/v35/service/draws/archive',
 'https://www.stoloto.ru/p/api/mobile/api/v34/service/draws/archive'
];
const HEADERS={
 Accept:'application/json, text/plain, */*',
 'Device-Type':'MOBILE',
 'Gosloto-Partner':'bXMjXFRXZ3coWXh6R3s1NTdUX3dnWlBMLUxmdg',
 Referer:'https://www.stoloto.ru/keno2/archive/',
 'User-Agent':'Mozilla/5.0 (compatible; COMBOArchiveVerifier/1.0)'
};
const CHECK_ONLY=process.argv.includes('--check-only');
function isoDate(value){
 const s=String(value||'');
 let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
 if(m)return `${m[1]}-${m[2]}-${m[3]}`;
 m=s.match(/^(\d{2})\.(\d{2})\.(\d{2,4})$/);
 if(m)return `${m[3].length===2?'20'+m[3]:m[3]}-${m[2]}-${m[1]}`;
 throw Error('Bad date '+s);
}
function formatDate(iso){const [y,m,d]=iso.split('-');return `${d}.${m}.${y.slice(-2)}`}
function localToday(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function daysBetween(start,end){const out=[];let t=Date.parse(start+'T00:00:00Z'),limit=Date.parse(end+'T00:00:00Z');while(t<=limit){out.push(new Date(t).toISOString().slice(0,10));t+=86400000;if(out.length>550)throw Error('Too many days: '+out.length)}return out}
function validRecord(x){const n=Number(x.draw);if(!Number.isSafeInteger(n)||n<=0||!/^\d{2}\.\d{2}\.\d{2}$/.test(String(x.date))||!/^\d{2}:\d{2}$/.test(String(x.time))||!Array.isArray(x.balls)||x.balls.length!==20||new Set(x.balls).size!==20||x.balls.some(v=>!Number.isInteger(v)||v<1||v>80))throw Error('Invalid draw record '+n);return x}
function same(a,b){return a.draw===b.draw&&a.date===b.date&&a.time===b.time&&JSON.stringify(a.balls)===JSON.stringify(b.balls)}
function mergeVerified(base,extra){const m=new Map();for(const r of [...base,...extra]){validRecord(r);const previous=m.get(r.draw);if(previous&&!same(previous,r))throw Error('CONFLICT on draw '+r.draw);if(!previous)m.set(r.draw,r)}const out=[...m.values()].sort((a,b)=>a.draw-b.draw);for(let i=1;i<out.length;i++)if(out[i].draw!==out[i-1].draw+1)throw Error('MISSING draw '+(out[i-1].draw+1));return out}
function inferColumn(balls){
 const count=Array(10).fill(0),last=Array(10).fill(-1);
 for(let i=0;i<balls.length;i++){const c=(Number(balls[i])-1)%10;count[c]++;last[c]=i}
 const maximum=Math.max(...count);let result=0,completed=Infinity;
 for(let c=0;c<10;c++)if(count[c]===maximum&&last[c]<completed){result=c;completed=last[c]}
 return result+1;
}
// Only a newest not-yet-published draw can be postponed; malformed completed draws remain fatal.
class DrawNotReady extends Error {
 constructor(draw){super('Winning combination lacks 20 balls: '+draw);this.draw=draw}
}
function parseOfficial(item){
 const draw=Number(item.number??item.draw??item.id);
 const iso=isoDate(item.date??item.drawDate);
 const match=String(item.date??item.drawDate).match(/T(\d{2}):(\d{2})/);
 if(!match)throw Error(`Official date lacks time for ${draw}`);
 const nums=item.winningCombination??item.numbers??item.balls;
 if(!Array.isArray(nums)||nums.length<20)throw new DrawNotReady(draw);
 // Official payload may prefix 9 column/bonus digits; only the final 20 are KENO balls.
 const balls=nums.slice(-20).map(Number);
 const record={draw,date:formatDate(iso),time:`${match[1]}:${match[2]}`,balls,source:'Столото · официальный API'};
 const col=Number(item.column??item.columnNumber);
 record.column=Number.isInteger(col)&&col>=1&&col<=10?col:inferColumn(balls);
 return validRecord(record);
}
// Live update reads at most five latest KENO draws from one official API page.
// Date range starts at the last saved draw ONLY to cover midnight boundaries;
// we never iterate through a day's archive or fetch yesterday's full results.
const RECENT_LIMIT=5;
// A pending result must be newer than every completed result. Never conceal a gap.
function validatePendingWindow(recent,pending,lastSavedDraw){
 const ids=[...pending].sort((a,b)=>a-b);
 const latestComplete=recent.at(-1)?.draw??lastSavedDraw;
 if(ids.some(draw=>draw<=latestComplete))
  throw Error('INCONSISTENT: unfinished draw precedes a completed draw');
 const known=new Set([...recent.filter(r=>r.draw>lastSavedDraw).map(r=>r.draw),...ids]);
 const highest=Math.max(lastSavedDraw,...known);
 if(highest-lastSavedDraw>RECENT_LIMIT)
  throw Error('GAP: official latest-five window cannot cover missing draws after #'+lastSavedDraw);
 for(let draw=lastSavedDraw+1;draw<=highest;draw++)
  if(!known.has(draw))throw Error('GAP: official results missing draw #'+draw);
 return ids;
}
async function fetchLatestFive(fromDate,toDate,lastSavedDraw=null,limit=RECENT_LIMIT){
 const failures=[];
 for(const endpoint of ENDPOINTS){
  for(let attempt=1;attempt<=2;attempt++){
   const url=new URL(endpoint);
   for(const [key,value] of Object.entries({
    game:'keno2',count:String(limit),
    date_from:fromDate,date_to:toDate,page:'1'
   }))url.searchParams.set(key,value);
   try{
    const control=new AbortController(),timeout=setTimeout(()=>control.abort(),25000);
    let response;try{response=await fetch(url,{headers:HEADERS,signal:control.signal})}finally{clearTimeout(timeout)}
    if(!response.ok)throw Error('HTTP '+response.status);
    const json=await response.json();
    if(!Array.isArray(json.draws))throw Error('Unexpected official schema: draws is missing');
    if(json.draws.length>limit)throw Error('Official API ignored the requested draw limit');
    const results=new Map(),pending=new Set();
    for(const item of json.draws){
     let record;
     try{record=parseOfficial(item)}
     catch(error){
      // Stoloto can publish a draw number before its 20 balls are available.
      // Wait only for draws newer than our last verified one; do not mask older corruption.
      if(error instanceof DrawNotReady&&lastSavedDraw!==null
       &&Number.isSafeInteger(error.draw)&&error.draw>lastSavedDraw){
       pending.add(error.draw);continue;
      }
      throw error;
     }
     const day=isoDate(record.date);
     if(day<fromDate||day>toDate)throw Error('OFF-DATE draw '+record.draw);
     const previous=results.get(record.draw);
     if(previous&&!same(previous,record))throw Error('Duplicate conflict for draw '+record.draw);
     results.set(record.draw,record);
    }
    const recent=[...results.values()].sort((a,b)=>a.draw-b.draw);
    const pendingDraws=pending.size?(limit===RECENT_LIMIT?validatePendingWindow(recent,pending,lastSavedDraw):[...pending].sort((a,b)=>a-b)):[];
    if(!recent.length&&!pendingDraws.length)throw Error('Official API returned an empty draw page');
    console.log('OFFICIAL LATEST FIVE: '+recent.map(x=>x.draw).join(', ')+'; API returned '+json.draws.length);
    if(pendingDraws.length)console.log('WAIT: draw(s) '+pendingDraws.join(', ')+' not yet published with 20 balls; retry at next scheduled check.');
    return {draws:recent,pending:pendingDraws};
   }catch(error){
    failures.push(endpoint+' attempt='+attempt+' '+error.message);
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,750*attempt));
   }
  }
 }
 throw Error('Failed to fetch five latest: '+failures.join(' | '));
}
// Recovery is bounded to 14 days and at most 56 HTTP attempts (two API versions,
// two attempts per day). Normal checks still request just the latest five.
async function fetchCatchup(fromDate,toDate,lastSavedDraw){
 const days=daysBetween(fromDate,toDate);
 if(days.length>14)throw Error('Catch-up exceeds 14 days; manual archive recovery required');
 const records=[],pending=new Set();
 for(const day of days){
  const page=await fetchLatestFive(day,day,lastSavedDraw,200);
  // Refuse a possibly truncated day rather than silently accepting missing draws.
  if(page.draws.length+page.pending.length>=200)throw Error('Catch-up day reached 200-record cap: '+day);
  records.push(...page.draws);
  for(const draw of page.pending)pending.add(draw);
 }
 const draws=[...records].sort((a,b)=>a.draw-b.draw);
 const latestComplete=draws.at(-1)?.draw??lastSavedDraw;
 if([...pending].some(draw=>draw<=latestComplete))throw Error('INCONSISTENT: unfinished draw precedes a completed draw');
 console.log('CATCH-UP: checked '+days.length+' day(s), received '+draws.length+' completed draws');
 return {draws,pending:[...pending],catchup:true};
}
async function fetchUpdates(fromDate,toDate,lastSavedDraw){
 let page;
 try{page=await fetchLatestFive(fromDate,toDate,lastSavedDraw)}
 catch(error){
  if(!String(error.message).includes('GAP:'))throw error;
  return fetchCatchup(fromDate,toDate,lastSavedDraw);
 }
 const firstNew=page.draws.find(r=>r.draw>lastSavedDraw);
 if(firstNew&&firstNew.draw!==lastSavedDraw+1)
  return fetchCatchup(fromDate,toDate,lastSavedDraw);
 return {...page,catchup:false};
}
async function main(){
 const base=JSON.parse(await fs.readFile(BASE,'utf8'));
 const tail=JSON.parse(await fs.readFile(TAIL,'utf8'));
 if(!Array.isArray(base)||!Array.isArray(tail))throw Error('Base or tail not an array');
 const initial=mergeVerified(base,tail);
 const missingOfficialColumns=initial.filter(row=>String(row.source||'').startsWith('Столото ·')&&!Number.isInteger(row.column)).length;
 const archivedWithColumns=initial.map(row=>String(row.source||'').startsWith('Столото ·')&&!Number.isInteger(row.column)?{...row,column:inferColumn(row.balls)}:row);
 const last=initial.at(-1),today=localToday(),from=isoDate(last.date);
 if(from>today)throw Error('Last archive record is in future');
 console.log(`COMBO: ${initial.length} stored, last #${last.draw} ${last.date} ${last.time}; request only five latest`);
 const {draws:official,pending,catchup}=await fetchUpdates(from,today,last.draw);
 if(!official.length){
  if(pending.length){console.log('WAIT: all returned new draws are unfinished; no archive changes.');return}
  throw Error('Official API returned no latest KENO draws');
 }
 // Recovery must include the first missing draw before any files can be changed.
 const firstNew=official.find(r=>r.draw>last.draw);
 if(firstNew&&firstNew.draw!==last.draw+1)throw Error('GAP: newest five start at #'+firstNew.draw+' but next expected #'+(last.draw+1));
 const merged=mergeVerified(archivedWithColumns,official);
 // Require a matching overlap and never silently trust a disjoint API history.
 const oldById=new Map(initial.map(x=>[x.draw,x]));
 const anchor=official.filter(x=>oldById.has(x.draw));
 if(!anchor.length&&!firstNew)throw Error('NO ANCHOR: latest official five do not overlap local history');
 // No overlap is also valid when exactly five consecutive new draws fill the window.
 if(!anchor.length&&official[0]?.draw!==last.draw+1)throw Error('NO ANCHOR: disjoint official window');
 for(const r of anchor)if(!same(r,oldById.get(r.draw)))throw Error('ANCHOR conflict '+r.draw);
 const fresh=merged.length-initial.length;
 if(fresh===0)console.log('No new official draws.');
 if(missingOfficialColumns)console.log('COMBO: derived RETIE columns for '+missingOfficialColumns+' official records with missing column metadata');
 if(CHECK_ONLY){console.log('CHECK ONLY validated '+merged.length);return}
 if(fresh===0&&missingOfficialColumns===0)return;
 const lastNew=merged.at(-1);
 const status={version:'restored-live-v1',source:ENDPOINTS[0],updatedAt:new Date().toISOString(),drawsStored:merged.length,latestDraw:lastNew.draw,latestDate:lastNew.date,latestTime:lastNew.time,verification:'official-api-contiguous',checkedFrom:from,checkedThrough:today,requestedLatest:catchup?200:RECENT_LIMIT,receivedLatest:official.length,added:fresh,columnsRestored:missingOfficialColumns,mode:catchup?'catch-up-by-day':'latest-five'};
 await fs.writeFile(BASE+'.tmp',JSON.stringify(merged)+'\n');
 await fs.writeFile(STATUS+'.tmp',JSON.stringify(status,null,2)+'\n');
 // Crash-safe rename after all checks; snapshot remains reconstructable from git history.
 await fs.rename(BASE+'.tmp',BASE);
 await fs.rename(STATUS+'.tmp',STATUS);
 await fs.writeFile(TAIL,'[]\n');
 console.log(`PASS latest-five: ${initial.length} + ${fresh} = ${merged.length}; latest ${lastNew.draw}.`);
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){main().catch(e=>{console.error('SAFE STOP:',e.message);process.exitCode=1})}
export {isoDate,formatDate,daysBetween,validRecord,same,mergeVerified,parseOfficial,fetchLatestFive,fetchCatchup,fetchUpdates,validatePendingWindow,DrawNotReady};
