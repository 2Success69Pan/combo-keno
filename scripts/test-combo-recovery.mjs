import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {fetchUpdates,mergeVerified,parseOfficial} from './combo-backfill-v1.mjs';
const original=globalThis.fetch;after(()=>globalThis.fetch=original);
const balls=Array.from({length:20},(_,i)=>i+1);
const item=(n,date='2026-12-02')=>({number:n,date:date+'T01:02:00',winningCombination:balls});
const local=[parseOfficial(item(100))];
function mock(handler){const calls=[];globalThis.fetch=async url=>{calls.push(new URL(url));return {ok:true,json:async()=>handler(new URL(url))}};return calls}
test('no new draw: latest-five only',async()=>{const c=mock(()=>({draws:[item(100)]}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);assert.equal(r.catchup,false);assert.equal(mergeVerified(local,r.draws).length,1);assert.equal(c.length,1)});
test('one new draw and repeated run produce no duplicates',async()=>{mock(()=>({draws:[item(101),item(100)]}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);const merged=mergeVerified(local,r.draws);assert.equal(merged.length,2);assert.deepEqual(mergeVerified(merged,r.draws),merged)});
test('18 missed draws recover instead of GAP; order preserved',async()=>{const c=mock(u=>({draws:Array.from({length:u.searchParams.get('count')==='5'?5:19},(_,i)=>item(118-i))}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);const merged=mergeVerified(local,r.draws);assert.equal(r.catchup,true);assert.equal(merged.length,19);assert.equal(merged.at(-1).draw,118);assert.deepEqual(merged.at(-1).balls,balls);assert.equal(c.length,2)});
test('midnight outage recovers both days',async()=>{mock(u=>{const from=u.searchParams.get('date_from');if(u.searchParams.get('count')==='5')return {draws:[item(112)]};return {draws:from==='2026-12-01'?Array.from({length:6},(_,i)=>item(100+i,from)):Array.from({length:7},(_,i)=>item(106+i,from))}});const r=await fetchUpdates('2026-12-01','2026-12-02',100);assert.equal(mergeVerified([parseOfficial(item(100,'2026-12-01'))],r.draws).length,13)});
test('incomplete latest draw triggers recovery then remains pending',async()=>{mock(u=>({draws:u.searchParams.get('count')==='5'?[{...item(118),winningCombination:[]},item(117)]:[...Array.from({length:18},(_,i)=>item(100+i)),{...item(118),winningCombination:[]}]}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);assert.equal(r.catchup,true);assert.deepEqual(r.pending,[118]);assert.equal(mergeVerified(local,r.draws).at(-1).draw,117)});
test('missing draw in recovered day remains fatal',async()=>{mock(u=>({draws:u.searchParams.get('count')==='5'?[item(118)]:[item(100),item(102),item(118)]}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);assert.throws(()=>mergeVerified(local,r.draws),/MISSING draw 101/)});
test('conflicting anchor remains fatal',async()=>{mock(()=>({draws:[{...item(100),winningCombination:[...balls].reverse()}]}));const r=await fetchUpdates('2026-12-02','2026-12-02',100);assert.throws(()=>mergeVerified(local,r.draws),/CONFLICT/)});
test('malformed completed result rejected',()=>assert.throws(()=>parseOfficial({...item(101),winningCombination:Array(20).fill(1)}),/Invalid/));
test('recovery bound rejects excessive outage',async()=>{mock(()=>({draws:[item(118)]}));await assert.rejects(fetchUpdates('2026-11-01','2026-12-02',100),/14 days/)});
