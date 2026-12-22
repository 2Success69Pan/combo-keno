'use strict';
window.comboT7=(()=>{
 const css="\n*{box-sizing:border-box}:host{display:block;min-width:0;margin:0;background:#071423;color:#f0f7ff;font:15px Arial,sans-serif;font-variant-numeric:tabular-nums}main{max-width:510px;margin:auto;padding:8px 0 24px;background:linear-gradient(165deg,#102f48,#091c30 52%);min-height:300px}header,.row,nav,.line{display:flex;align-items:center;gap:6px}header,.row{justify-content:space-between}h1,h2,p{margin:0}h1{font-size:23px;letter-spacing:-.6px}h2{font-size:17px}small,.sub,p{font-size:13px;color:#b1c9dd;line-height:1.45}button,select{cursor:pointer;background:#15334b;border:1px solid #335571;color:inherit;font:inherit;font-weight:bold;border-radius:10px;padding:8px;min-height:36px}button:disabled{opacity:.35}select{max-width:100%}.mark{background:#61e5a0;color:#072d27;border-radius:8px;padding:6px 8px;font-size:17px}.badge{color:#abcae0;font-size:11px;letter-spacing:1px;text-transform:uppercase}nav{margin:15px 0 12px;border-bottom:1px solid #2a4962}nav button{background:none;border:none;color:#a6c1d5;border-radius:0;font-size:14px;flex:auto;padding:10px 0 12px;border-bottom:3px solid transparent}nav button.on{color:#69edab;border-color:#69edab}section{border:1px solid #2c4b65;border-radius:15px;padding:12px;background:#0d2439;margin-top:12px}.ctrl{margin-top:16px}.ctrl button{font-size:24px;padding:0;width:38px}.ctrl select{flex:1;min-width:0;text-align:center;background:#0b2236}.ctrl small{font-size:12px;line-height:1.3;text-align:center}.green{color:#6de9ac}.cyan{color:#80dafa}.gold{color:#ffcb6b}.steps{display:flex;gap:5px;margin:9px 0}.steps button{flex:1;padding:6px 1px;line-height:1.25;font-size:14px}.steps small{display:block;font-weight:400;font-size:12px}.on:not(nav button){background:#175041;border-color:#5ce7a4;color:#8effc3}.grid{display:grid;grid-template-columns:16px repeat(10,minmax(0,1fr));gap:3px;margin:9px 0 12px}.grid button,.grid span{display:grid;place-items:center;padding:0;min-height:0;border:0;border-radius:5px;font-weight:bold;font-size:clamp(12px,3.55vw,16px);height:clamp(27px,7.6vw,36px);position:relative;background:#19364e;color:#b4cadb}.grid .head{color:#8aaec8;background:transparent;font-size:12px}.grid .stripe{background:#185975;color:#c5efff}.grid .cross{background:#ffd17b;color:#352003}.grid .marked{color:#6bffb5;box-shadow:inset 0 0 0 1.5px #55da97;background:#164436}.grid .marked.cross{background:#ffd17b;color:#352003;box-shadow:inset 0 0 0 2px #57ff99}.grid .marked:after{content:'';position:absolute;bottom:2px;right:2px;border-radius:50%;width:4px;height:4px;background:#6effae}.grid .head.on{background:#216b85;color:white}.legend{display:flex;justify-content:space-between;gap:3px;font-size:12px}.pill{font-size:13px;padding:5px 8px;border-radius:7px;background:#193951}.ball{display:inline-grid;place-items:center;border-radius:6px;background:#203e56;color:#dfedfc;width:30px;height:29px;font-size:14px;font-weight:bold}.ball.yes{background:#25634d;color:#90ffc9}.line{flex-wrap:wrap;margin-top:9px;gap:5px}.pick{display:grid;grid-template-columns:37px 1fr 32px;align-items:center;gap:5px;border-top:1px solid #294860;padding:9px 0}.pick .line{margin:0}.pick b:last-child{text-align:right}.mini{font-size:13px;padding:5px 8px;min-height:32px}.hist{display:grid;grid-template-columns:47px repeat(10,1fr);gap:3px;margin-top:12px}.hist>*{display:grid;place-items:center;min-height:29px;border-radius:4px;background:#19344b;font-size:13px}.hist button{min-height:34px;padding:0}.hist .hi{background:#28734f;color:#abffd4}.hist .sel{outline:1px solid #ffcb6b}.hint{margin-top:10px}.sep{border-top:1px solid #294860;margin:12px 0}footer{margin-top:14px;text-align:center;font-size:12px;color:#8daec6}summary{cursor:pointer;font-size:14px}details{margin-top:12px}button:focus-visible{outline:2px solid gold}\n@media(max-width:355px){.hist{grid-template-columns:36px repeat(10,minmax(0,1fr));gap:2px}.hist button{font-size:11px}.row h2{font-size:15px}.badge{font-size:9px}h1{font-size:19px}}  .hist .mini{padding:0;font-size:12px} .steps button{min-width:0} details{border-top:1px solid #335571;padding-top:10px} summary{line-height:1.55} .pick .line{min-width:0}.pick button{padding:2px}.steps select{width:53px;padding:3px} nav .mini{padding:8px 2px} main{max-width:100%} .grid button{min-width:0} ";
 const url='https://oviqrkdkahammpuyreil.supabase.co/rest/v1/t7_archive';
 let rows=[],busy=false,error=false,loaded=false,last=0,limit=30,total=0,tab=0,size=3,k=8,depth=7,c=2,rs=[3,8],focus=0,past=0,host,root;
 const seq=n=>Array.from({length:n},(_,i)=>i+1),pad=n=>String(n).padStart(2,'0'),col=n=>(n-1)%10+1,row=n=>Math.ceil(n/10);
 const nums=(a,hit=[])=>'<div class="line">'+a.map(n=>'<span class="ball '+(hit.includes(n)?'yes':'')+'">'+pad(n)+'</span>').join('')+'</div>';
 const btn=(name,act,on=false)=>'<button type="button" class="mini '+(on?'on':'')+'" data-a="'+act+'">'+name+'</button>';
 const clock=x=>new Date(x).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const late=x=>x.reconstructed||Date.parse(x.created_at)>=Date.parse(x.forecast.deadline);
 const matches=(a,b)=>a.filter(n=>b.includes(n)).length;
 const active=()=>host?.isConnected&&tableLayoutMode===7&&!$('tableDrawer').classList.contains('hidden');
 function valid(x){
  const legal=(v,n)=>Array.isArray(v)&&v.length===n&&new Set(v).size===n&&v.every(a=>Number.isInteger(a)&&a>0&&a<=80);
  return Number.isInteger(x.origin)&&x.target===x.origin+1&&Number.isFinite(Date.parse(x.forecast.deadline))&&(!x.fact||legal(x.fact,20))&&x.forecast.variants.length===5&&x.forecast.variants.every(v=>Number.isInteger(v.step)&&v.step>0&&v.step<=30&&v.lines.every(Number.isInteger)&&v.picks.length===10&&v.picks.every((q,i)=>legal(q,i+1)))
 }
 async function refresh(force=false){
  if(busy||(!force&&Date.now()-last<15000))return;
  busy=true;last=Date.now();
  try{
   const next=[];let count=0;
   do{
    const response=await fetch(url+'?select=origin,target,created_at,reconstructed,forecast,fact&order=origin.desc&limit='+Math.min(100,limit-next.length)+'&offset='+next.length,{headers:{apikey:T5_ARCHIVE_PUBLISHABLE,Prefer:'count=exact'},cache:'no-store',signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    const data=await response.json();if(!data.every(valid))throw Error('Invalid T7');
    count=Number(response.headers.get('content-range')?.split('/')[1])||data.length;
    next.push(...data);if(!data.length)break;
   }while(next.length<limit&&next.length<count);
   const changed=!loaded||error||JSON.stringify(rows)!==JSON.stringify(next);
   rows=next;total=count;loaded=true;error=false;if(changed&&host?.isConnected)render()
  }catch(e){error=true;if(host?.isConnected)render()}
  finally{busy=false}
 }
 function sizes(){return '<div class="steps">'+[3,4,5,6,7,10].map(j=>btn(j,'size'+j,size===j)).join('')+'<select aria-label="Размер комбинации" class="mini" id="sizes">'+seq(10).map(i=>'<option '+(size===i?'selected':'')+'>'+i+'</option>').join('')+'</select></div>'}
 function list(x){
  const f=x.fact;
  return x.forecast.variants.map((v,i)=>{
   const q=v.picks[size-1],h=f?matches(q,f):0;
   return '<div class="pick">'+btn('+'+v.step,'view'+x.origin+'-'+v.step)+'<div>'+nums(q,f||[])+'<small>№'+(i+1)+' · Ст'+v.lines[0]+' · строки '+v.lines.slice(1).join(', ')+'</small></div><b class="'+(h===size?'green':'')+'">'+(f?h+'/'+size:'—')+'</b></div>'
  }).join('')+(f?'<p>Факт №'+x.target+' в порядке выпадения</p>'+nums(f):'')+'<p class="hint">Записано '+clock(x.created_at)+' МСК · '+(late(x)?'вне статистики':'до тиража')+'</p>'
 }
 function archive(){
  let checked=0,full=0,paid=0,gross=0,firstGross=0,main=0;
  let html=rows.map(x=>{
   const f=x.fact,vs=x.forecast.variants,q=vs[0].picks[size-1],hits=f?vs.map(v=>matches(v.picks[size-1],f)):[],best=Math.max(...hits);
   if(f&&!late(x)){checked++;firstGross+=prizeForHits(size,hits[0]);main+=+(hits[0]===size);full+=+(best===size);for(let n of hits){const pay=prizeForHits(size,n);gross+=pay;paid+=+(pay>0)}}
   return '<details id="a'+x.origin+'"><summary><b>№'+x.origin+' → '+x.target+'</b><br><span class="cyan">№1 · '+q.map(pad).join(' ')+'</span><br>'+(f?'Первый '+hits[0]+'/'+size+' · лучший '+best+'/'+size:'Ожидается факт')+(late(x)?' · вне зачёта':'')+'</summary>'+list(x)+'</details>'
  }).join('');
  return '<section><h2>АРХИВ Т7 · записей '+total+'</h2>'+sizes()+'<p>Загружено '+rows.length+' · проверено '+checked+' тиражей. Только следующий тираж. Поздние и восстановленные записи исключены.</p><div class="sep"></div>Полное совпадение №1 — '+main+'<br>Хотя бы один из пяти — '+full+'<p>С выплатой '+paid+' из '+checked*5+' вариантов. Условно по 100 ₽ за вариант.</p>'+(PAYOUTS?.combination?.[size]?'<p>Только №1 · выплаты '+money(firstGross)+' · итог '+signedMoney(firstGross-checked*100)+'</p><p>Все пять · выплаты '+money(gross)+' · итог '+signedMoney(gross-checked*500)+'</p>':'<p>Нет тарифа</p>')+html+(rows.length<total?btn('Ещё 30','more'):'')+'</section>'
 }
 function live(x,end){
  return x&&x.origin===end&&!x.fact&&!late(x)&&Date.now()<Date.parse(x.forecast.deadline)
 }
 let variant=0,liveTarget=0,expiry;
 function forecastLines(x,end){
  if(!live(x,end))return '<section><h2>Ожидаем новый прогноз</h2><p>Прошедшие тиражи доступны в разделе «АРХ».</p></section>';
  if(liveTarget!==x.target){variant=0;focus=0;liveTarget=x.target}
  const v=x.forecast.variants[variant],q=v.picks[size-1], [column,u,w]=v.lines;
  let html='<section class="next"><div class="row"><h2>Прогноз №'+x.target+'</h2><b class="green">'+(variant||size!==3?'Вариант №'+(variant+1):'№1 · основной')+'</b></div>'+nums(q,q)+'<p>Шаг +'+v.step+' · источник №'+v.source+'</p></section>';
  html+='<div class="steps">'+x.forecast.variants.map((v,i)=>btn('№'+(i+1)+'<small>+'+v.step+'</small>','variant'+i,i===variant)).join('')+'</div>';
  html+='<div class="row"><b class="cyan">Столб '+column+' · строки '+u+', '+w+'</b><label>Чисел <select id="sizes" class="mini">'+seq(10).map(i=>'<option '+(size===i?'selected':'')+'>'+i+'</option>').join('')+'</select></label></div>';
  html+='<div class="grid"><span class="head">№</span>';
  for(const j of seq(10))html+='<span class="head '+(column===j?'on':'')+'">'+j+'</span>';
  for(const i of seq(8)){
   const stripe=i===u||i===w;
   html+='<span class="head '+(stripe?'on':'')+'">'+i+'</span>';
   for(const j of seq(10)){
    const n=(i-1)*10+j;
    html+='<button type="button" class="'+(q.includes(n)?'chosen':stripe||j===column?'stripe':'')+'" data-a="num'+n+'">'+pad(n)+'</button>'
   }
  }
  html+='</div><p><b class="green">Зелёные числа — прогноз.</b> Синим показаны линии для отбора.</p>';
  if(focus)html+='<p class="gold">'+pad(focus)+(q.includes(focus)?' входит в вариант':' вне варианта')+' №'+(variant+1)+'</p>';
  return html+'<p class="hint">Сохранено '+clock(x.created_at)+' МСК. Проверка после тиража — в АРХ.</p>'+btn('Разобрать прошлый тираж','history')
 }
 const pairCss=`
 .compare{padding:10px}
 .compare details{border:0;margin:0;padding:0}
 .compare summary{list-style:none;cursor:pointer}
 .compare summary::-webkit-details-marker{display:none}
 .compare .meta{display:flex;align-items:center;justify-content:space-between;gap:4px;flex-wrap:wrap;margin:5px 0;font-size:13px;color:#c3d9eb}
 .compare .toggle{display:block;color:#89ddff;font-weight:700;padding-top:10px}
 .compare .toggle:after{content:"Открыть оба тиража ▾"}
 .compare details[open] .toggle:after{content:"Свернуть тиражи ▴"}
 .compare article{margin-top:12px;padding-top:12px;border-top:1px solid #335571}
 .compare .numbers{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px 2px;margin:9px 0}
 .compare .numbers span{background:#203e56;border-radius:5px;text-align:center;padding:6px 0;font-size:clamp(12px,3.55vw,16px);font-weight:bold}
 .compare .numbers .both{background:#226449;color:#a6ffd0}
 .compare .numbers .lost{color:#ffb6ab;background:#50313b}
 .compare .numbers .added{color:#b0ecff;background:#195575}
 .compare .numbers .winner{box-shadow:inset 0 -3px #ffd17b}
 .compare .absent summary{padding:8px 0;color:#b1c9dd;font-size:13px}
 .compare .absent .hideList,.compare .absent[open] .showList{display:none}
 .compare .absent[open] .hideList{display:inline}
 `;
 function comparison(t,k,g,highlights){
  const pair=[t-k,t].map(n=>DRAWS[t5ArchiveLowerBound(DRAWS,n)]);
  if(pair.some((d,i)=>Number(d?.draw)!==[t-k,t][i]||d.balls?.length!==20))return '<section>Нет полного архива для этой пары.</section>';
  const cards=pair.map((d,i)=>{
   const balls=d.balls.map(Number),win=drawColumn(d),even=balls.filter(n=>n%2===0).length;
   const stamp=String(d.date).replace(/[^0-9.]/g,'')+' · '+String(d.time).replace(/[^0-9:]/g,'');
   const title=i?'Целевой':'Исходный';
   const head='<div class="meta"><span>'+stamp+'</span><b class="gold">Столб '+win+'</b></div>';
   const cells=balls.map((n,j)=>'<span title="М'+(j+1)+'" class="'+(g.includes(n)?'both':i?'added':'lost')+(col(n)===win?' winner':'')+'">'+pad(n)+'</span>').join('');
   const rest=seq(80).filter(n=>!balls.includes(n));
   const extra='<details class="absent" id="abs'+d.draw+'"><summary><span class="showList">Показать '+rest.length+' невыпавших чисел ▼</span><span class="hideList">Скрыть '+rest.length+' невыпавших чисел ▲</span></summary><div class="numbers">'+rest.map(n=>'<span>'+pad(n)+'</span>').join('')+'</div></details>';
   return {stamp,win,body:'<article><b>'+title+' №'+d.draw+'</b>'+head+'<p>Чётных '+even+' · нечётных '+(20-even)+'</p><div class="numbers">'+cells+'</div><p><b class="green">Общие '+g.length+'</b> · <b style="color:'+(i?'#b0ecff':'#ffb6ab')+'">'+(i?'Новые ':'Не перешли ')+(20-g.length)+'</b></p>'+extra+'</article>'}
  });
  return '<section class="compare"><details id="t7Pair"><summary><div class="row"><b>№'+(t-k)+' → №'+t+'</b><b class="green">'+g.length+'/20</b></div>'+cards.map((v,i)=>'<div class="meta"><b>№'+pair[i].draw+'</b>'+'<span>'+v.stamp+'</span><b class="gold">Столб '+v.win+'</b>'+'</div>').join('')+(g.length?nums(g,highlights):'<p>Совпадений нет</p>')+(highlights!==g?'<p>Зелёным в сводке — возвраты на линиях</p>':'')+'<span class="toggle"></span></summary><p class="hint">Порядок выпадения слева направо. Жёлтая черта отмечает числа победившего столба.</p>'+cards.map(v=>v.body).join('')+'</details></section>'
 }
 function render(){
  const open=Array.from(root.querySelectorAll('details[open]')).map(x=>x.id);
  const end=Number(DRAWS.at(-1)?.draw||0),t=past||end;
  const get=n=>{const d=DRAWS[t5ArchiveLowerBound(DRAWS,n)];return d?.draw==n?d.balls.map(Number):[]};
  const common=(n,j)=>get(n).filter(x=>get(n-j).includes(x));
  host.toggleAttribute('data-history',tab===1||tab===3||(tab===2&&!!past));
  clearTimeout(expiry);
  if((tab===0||tab===2&&!past)&&live(rows[0],end)){
   expiry=setTimeout(()=>{if(host?.isConnected){render();refresh(true)}},Math.max(1,Date.parse(rows[0].forecast.deadline)-Date.now()+50))
  }
  let html='<div class="row"><h2>Т7 · 30 шагов</h2>'+btn('Обновить','refresh')+'</div><nav>'+['Расчёт','Шаги','Линии','АРХ'].map((n,i)=>btn(n,'tab'+i,tab===i)).join('')+'</nav>';
  if(error)html+='<p class="gold">Нет связи с Supabase. Доступны только загруженные данные.</p>';
  if(!loaded&&!error)html+='<p>Загружаем архив…</p>';
  if(tab===0){
   const x=rows[0];
   if(live(x,end)){
    const v=x.forecast.variants[0];
    html+='<section><div class="row"><h2>На №'+x.target+'</h2><b class="green">Авто · №1</b></div>'+nums(v.picks[2])+'<p class="hint">Основная тройка · шаг +'+v.step+' · из №'+v.source+'</p><p>Записано '+clock(x.created_at)+' МСК</p></section><section><h2>Пять вариантов · размер</h2>'+sizes()+list(x)+'</section>'
   }else if(loaded)html+='<section><h2>'+(x&&x.origin>end?'Обновляется база тиражей':'Ожидаем новый расчёт')+'</h2><p>Последняя запись '+(x?'на №'+x.target:'ещё не создана')+'. '+(x?'Смотрите АРХ для проверки.':'')+'</p></section>';
   html+='<p class="hint">Каждый тираж фиксируются пять вариантов для каждого размера от 1 до 10. №1 выбирается до розыгрыша. Это расчёты без покупки билетов.</p>'
  }
  if(tab===3)html+=archive();
  if(tab===2&&!past)html+=forecastLines(rows[0],end);
  if(tab===1||(tab===2&&past)){
   html+='<div class="row"><b class="gold">'+(tab===1?'История возвратов':'Проверка · факт №'+t)+'</b>'+btn('К прогнозу','tab2')+'</div>';
   const old=rows.find(x=>x.target===t)?.forecast.variants.find(v=>v.step===k);
   if(tab===2&&old){
    const q=old.picks[size-1],fact=get(t);
    html+='<section><b>Было предложено · '+matches(q,fact)+'/'+size+'</b>'+nums(q,fact)+'<p>Зелёным в списке отмечены попадания.</p></section>'
   }
   html+='<div class="row"><b>'+(tab===2?'Из №'+(t-k):'Факт №'+t)+'</b>'+(past&&past!==end?btn('Последний','latest'):'')+'<select id="step" class="mini" aria-label="Шаг">'+seq(30).map(i=>'<option value="'+i+'" '+(i===k?'selected':'')+'>Шаг +'+i+'</option>').join('')+'</select></div>';
   const g=common(t,k);
   if(tab===1){
    const block=Math.floor((k-1)/10);
    html+='<div class="steps">'+[0,1,2].map(n=>btn('+'+(n*10+1)+' … +'+(n*10+10),'step'+(n*10+1),block===n)).join('')+'</div><div class="steps">'+[3,5,7,10,15,20,30].map(n=>btn(n,'depth'+n,n===depth)).join('')+'</div><div class="hist"><b>№</b>';
    const ks=seq(10).map(i=>block*10+i);
    for(let j of ks)html+=btn('+'+j,'step'+j,j===k);
    for(let i=0;i<depth;i++){
     html+='<b>'+String(t-i).slice(-3)+'</b>';
     for(let j of ks){const n=common(t-i,j).length;html+='<button type="button" data-a="cell'+(t-i)+'-'+j+'" class="'+(n>=8?'hi ':'')+(j===k?'sel':'')+'">'+n+'</button>'}
    }
    html+='</div><p class="hint">Зелёный фон — 8 и более возвратов. Нажмите ячейку, чтобы открыть линии.</p>'
   }else{
    html+='<div class="line"><b class="cyan">Ст'+c+' · строки '+rs.join(', ')+'</b><b class="gold">'+rs.map(r=>pad((r-1)*10+c)).join(' · ')+'</b>'+btn('Авто','auto')+'</div><div class="grid"><span class="head">№</span>';
    for(let j of seq(10))html+='<button data-a="col'+j+'" class="head '+(j===c?'on':'')+'">'+j+'</button>';
    for(let r of seq(8)){html+='<button data-a="row'+r+'" class="head '+(rs.includes(r)?'on':'')+'">'+r+'</button>';for(let j of seq(10)){
     const n=(r-1)*10+j;
     html+='<button data-a="num'+n+'" class="'+(rs.includes(r)&&c===j?'cross':rs.includes(r)||c===j?'stripe':'')+(g.includes(n)?' marked':'')+'">'+pad(n)+'</button>'
    }}
    html+='</div><p>Синие линии · жёлтые пересечения · зелёные возвраты. Нажмите номер строки или столба. Ручной выбор не меняет архив.</p>';
    if(focus)html+='<p class="gold">'+pad(focus)+' · '+[t-k,t].map(n=>'№'+n+' '+(get(n).includes(focus)?'М'+(get(n).indexOf(focus)+1):'—')).join(' · ')+'</p>';
   }
   html+=comparison(t,k,g,tab===2?g.filter(n=>col(n)===c||rs.includes(row(n))):g)
  }
  root.innerHTML='<style>'+css+pairCss+'.next{border-color:#59da99;margin:0}.next .line{margin:10px 0}.next .ball.yes,.grid .chosen{background:#75efab;color:#052d23;font-weight:800}.next .ball.yes{width:42px;height:36px;font-size:20px}.steps small{display:block;color:#b8d5e8}.grid .head.on{background:#216b85}</style><main>'+html+'</main>';
  for(const id of open){let el=root.getElementById(id);if(el)el.open=true}
 }
 function click(e){
  if(e.target.closest('#t7Pair > summary')){const panel=root.getElementById('t7Pair');requestAnimationFrame(()=>{if(panel.open&&panel.getBoundingClientRect().top>innerHeight*.32)panel.scrollIntoView({block:'start'})});return}
  const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
  const [n,j]=(a.match(/\d+/g)||[]).map(Number);
  focus=0;
  switch(a.replace(/[\d-]/g,'')){
   case 'tab':tab=n;past=0;variant=0;if(n!==1)refresh();break;
   case 'history':past=Number(DRAWS.at(-1).draw);break;
   case 'variant':variant=n;break;
   case 'refresh':last=0;refresh(true);break;
   case 'more':limit+=30;refresh(true);break;
   case 'latest':past=Number(DRAWS.at(-1).draw);break;
   case 'step':k=n;break;
   case 'size':size=n;break;
   case 'depth':depth=n;break;
   case 'col':c=n;break;
   case 'row':rs=rs.includes(n)?[...rs.filter(x=>x!==n),n]:[rs[1],n];break;
   case 'num':focus=n;break;
   case 'cell':past=n;k=j;tab=2;break;
   case 'view':{
    const x=rows.find(x=>x.origin===n),v=x.forecast.variants.find(v=>v.step===j);
    [c,...rs]=v.lines;k=j;
    if(x.fact&&x.target<=DRAWS.at(-1).draw){past=x.target;tab=2}
    else if(live(x,Number(DRAWS.at(-1).draw))){past=0;tab=2;liveTarget=x.target;variant=x.forecast.variants.indexOf(v)}
    else{tab=3;past=0;refresh(true)}break

   }
   case 'auto':{
    const t=past||DRAWS.at(-1).draw;
    const get=n=>DRAWS[t5ArchiveLowerBound(DRAWS,n)]?.balls||[];
    const h=seq(10).map(i=>get(t-i).filter(n=>get(t-i-k).includes(n)));
    let best=-1;
    for(let j of seq(10))for(let r=1;r<8;r++)for(let s=r+1;s<=8;s++){
     const v=h.filter(q=>q.some(x=>col(x)===j)&&q.some(x=>row(x)===r)&&q.some(x=>row(x)===s)).length;
     if(v>best){best=v;c=j;rs=[r,s]}
    }break
   }
  }
  render();if(a.startsWith('view')||a.startsWith('cell')||a==='tab2'||a==='history')host.scrollIntoView({block:'start'})
 }
 function mount(box){
  if(tab===2&&$('tableDrawer')?.classList.contains('hidden')){past=0;variant=0;focus=0}
  if(!host||host.parentElement!==box){past=0;variant=0;host=document.createElement('div');host.id='comboT7';box.replaceChildren(host);root=host.attachShadow({mode:'open'});root.addEventListener('click',click);root.addEventListener('change',e=>{if(e.target.id==='step'){k=+e.target.value;focus=0}else size=+e.target.value;render()})}
  render();refresh()
 }
 setInterval(()=>{if(!document.hidden&&active()){refresh()}},15000);
 return {mount}
})();
