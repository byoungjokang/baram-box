const KEY='moon-vault.local.v2',dlg=$('modal'),stage=$('stage');
const blank=()=>({zone:0,sound:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,pause:10,
  records:[],counts:tables.map(t=>t.map(()=>0)),rates:null,upgrades:{},free:{},lastFree:''});
let state=blank(),draw,phase='idle',shown=[],time=0,restAt=0,last=performance.now(),needRest=false,view=null,storable=true;
const list=()=>tables[state.zone],stock=()=>state.counts[state.zone],fmt=n=>n.toLocaleString('ko-KR'),sum=a=>a.reduce((s,n)=>s+n,0),total=()=>state.counts.reduce((s,a)=>s+sum(a),0);
const nameOf=z=>z?'황금뚝배기 '+z+'지역':'한가위대박상자';
const source=()=>state.zone?'공개 확률':state.rates?'사용자 확률':'모의 확률';
function read(){
  try{
    const s=JSON.parse(localStorage.getItem(KEY));
    if(!s||!Number.isInteger(s.zone)||!tables[s.zone]||!Array.isArray(s.counts)||s.counts.length!==tables.length)return;
    if(!s.counts.every((row,z)=>Array.isArray(row)&&row.length===tables[z].length&&row.every(n=>Number.isSafeInteger(n)&&n>=0)))return;
    state.zone=s.zone;state.sound=!!s.sound;state.calm=!!s.calm;
    state.pause=[5,10,15,30].includes(s.pause)?s.pause:10;
    state.counts=s.counts;
    readUpgrades(s.upgrades);
    readFree(s.free);
    if(freeIndex.has(s.lastFree))state.lastFree=s.lastFree;
    state.records=Array.isArray(s.records)?s.records.filter(o=>tables[o.z]&&Number.isInteger(o.z)&&Number.isFinite(o.at)&&Array.isArray(o.ids)&&[1,10,30].includes(o.ids.length)&&o.ids.every(i=>Number.isInteger(i)&&tables[o.z][i])).slice(0,100):[];
    if(validRates(s.rates)){state.rates=s.rates;assignRates(s.rates)}
  }catch{storable=false}
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));storable=true}catch{storable=false}
  $('saved').textContent=storable?'이 브라우저에 저장':'저장 불가 · 임시 기록'
}
function syncSound(){
  $('sound').innerHTML=ico(state.sound?'sound':'mute');$('sound').title=state.sound?'효과음 끄기':'효과음 켜기';$('sound').setAttribute('aria-label',$('sound').title)
}
function colors(o){return '--color:'+rankColors[o.rank]+';--tint:'+rankTints[o.rank]}
function tile(o){return '<span class="tile" style="'+colors(o)+'"><img alt="" src="'+sprite(o.name)+'"></span>'}
function update(){
  const num=gearStock().reduce((a,g)=>a+g.count,0);
  $('forgeCount').textContent=num>999?'999+':String(num);$('forgeCount').hidden=!num;
  $('boxTitle').textContent=nameOf(state.zone);$('type').textContent=source()+'표';$('total').textContent='총 '+fmt(total())+'개 개봉';
  $('jades').innerHTML=state.zone?'':'<img alt="" src="'+sprite('한가위옥구슬')+'">옥구슬 '+fmt(sum(state.counts[0]));
  $('jades').hidden=state.zone!==0;
  $('previewTitle').textContent=state.zone?'아이템 미리보기':'신화 3개 미리보기';
  stage.classList.toggle('alt',!!state.zone);
}
function displaySlots(items,isSample=false,fresh=false){
  shown=items;
  const batch=items.length===30;
  $('trayTitle').textContent=isSample?'주요 아이템':batch?'30개 개봉 결과':items.length===1?'개봉 결과':'최근 획득';
  $('slots').classList.toggle('batch',batch);
  $('slots').innerHTML=Array.from({length:Math.max(10,items.length)},(_,j)=>{
    let o=items[j];if(!o)return '<div class="slot empty" aria-hidden="true"><span class="tile">'+ico('diamond',18)+'</span></div>';
    let tip=o.name+' · '+rankNames[o.rank]+' · '+percent(o.p);
    return '<button class="slot'+(fresh?' shown':'')+'" style="'+colors(o)+';--wait:'+((j%10)*30)+'ms" data-act="item" data-id="'+o.id+'" title="'+tip+'">'+tile(o)+'<span>'+o.name+'</span></button>'
  }).join('')
}
function recent(fresh=false){
  const records=state.records.filter(r=>r.z===state.zone);
  const ids=records[0]?.ids.length===30 ? records[0].ids : records.flatMap(r=>r.ids).slice(0,10);
  const items=ids.map(i=>list()[i]);
  if(!items.length){
    const featured=state.zone?list().filter(o=>o.rank>=3).slice(-10):[314,253,288,301,276,289,292,279,322,316].map(i=>list()[i]);
    displaySlots(featured,true)
  }else displaySlots(items,false,fresh);
}
function selectZone(z){
  state.zone=z;draw=makeDraw(list());recent();syncSound();save();update();fx();
}
function syncTime(){
  const now=performance.now();
  if(!document.hidden&&view!=='rest')time+=Math.min(now-last,2000);
  last=now;
  $('timer').textContent=Math.floor(time/60000)+'분';
  if(time-restAt>=state.pause*60000&&view!=='rest'){
    needRest=true;
    if(phase!=='lifting'&&!dlg.open)rest()
  }
}
function dismiss(){
  if(phase!=='showing')return;
  phase='idle';stage.classList.remove('opened','showing','busy');$('reveal').hidden=true;
  $('controls').inert=false;
}
function reveal(items,demo){
  phase='showing';stage.classList.add('showing');
  const o=items[0],multi=items.length>1;
  for(const id of ['wheel','resultGem','ribbon'])$(id).hidden=multi;
  $('multiResult').hidden=!multi;
  $('multiGrid').innerHTML='';
  const label=demo?'미리보기 · 기록 안 됨':rankNames[o.rank]+' 획득';
  if(multi){
    $('multiTitle').textContent=demo?'신화 미리보기 · 기록 안 됨':'신화 장비 '+items.length+'개 획득';
    $('multiGrid').classList.toggle('compact',items.length>3);
    $('multiGrid').classList.toggle('dense',items.length>8);
    $('multiGrid').innerHTML=items.map(item=>'<span class="reward" style="'+colors(item)+'"><small>'+rankNames[item.rank]+' · '+item.stars+'성</small><img alt="" src="'+sprite(item.name)+'"><strong>'+item.name+'</strong></span>').join('');
  }else{
    $('dropIcon').src=sprite(o.name);$('dropName').textContent=o.name;
    $('dropTag').textContent=label+(demo||!isHighlight(o)?'':' · '+o.stars+'성')+'  ✦';
  }
  $('reveal').style.setProperty('--shine',rankColors[o.rank]);$('reveal').hidden=false;
  $('multiGrid').scrollTop=0;
  $('reveal').focus({preventScroll:true});$('live').textContent=label+' '+items.map(item=>item.name).join(', ');
}
function play(n,example=null){
  if(phase!=='idle'||dlg.open)return;
  syncTime();if(dlg.open)return;
  phase='lifting';stage.classList.add('busy','lifting');$('controls').inert=true;
  const picked=example?[].concat(example):Array.from({length:n},()=>draw());
  const featured=example||n===1?picked:picked.filter(isHighlight);
  const show=featured.length>0,accent=show?featured[0].rank:0;
  if(!example){
    for(let o of picked)stock()[o.id]++;
    state.records.unshift({z:state.zone,at:Date.now(),ids:picked.map(o=>o.id),custom:!!state.rates&&!state.zone});
    state.records.length=Math.min(100,state.records.length);save()
  }
  synth();
  setTimeout(()=>{
    stage.classList.remove('lifting');stage.classList.add('opened');burst(accent);synth(accent>=3?2:1);
    if(!example){
      recent(true);update();
      $('live').textContent=n+'개 개봉 · '+picked.map(o=>o.name).join(', ')
    }
    setTimeout(()=>{
      if(show)reveal(featured,!!example);
      else{phase='idle';stage.classList.remove('opened','busy');$('controls').inert=false}
      if(needRest)rest()
    },state.calm?10:show?250:540);
  },state.calm?10:380)
}
function closeDlg(){
  dlg.classList.remove('wide');
  view=null;dlg.close();fx()
}
function panel(key,title,html){
  dlg.classList.toggle('wide',key==='forge');
  view=key;
  $('panel').innerHTML='<div class="row head"><h2 id="dlgTitle">'+title+'</h2><button data-act="close" class="close" aria-label="닫기">'+ico('close')+'</button></div><div class="body">'+html+'</div>';
  if(!dlg.open)dlg.showModal();
  fx();

}
function boxMenu(){
  panel('boxes','상자 선택','<button class="boxrow '+(!state.zone?'selected':'')+'" data-act="zone" data-id="0"><i class="mini"></i><b>한가위대박상자<small>장비 등 326종 · '+(state.rates?'사용자':'모의')+' 확률</small></b></button><h3 class="section">황금뚝배기</h3><p>넥슨이 공개한 지역별 보상 확률을 적용합니다. 지역을 선택하면 해당 표에서 한 번에 한 아이템씩 뽑습니다.</p><br><div class="bins">'+region.slice(1).map((v,j)=>'<button class="bin '+(state.zone===j+1?'selected':'')+'" data-act="zone" data-id="'+(j+1)+'"><b>'+(j+1)+'지역</b><small>'+v+'</small></button>').join('')+'</div>')
}
function getOddsSummary(){
  let s=state.zone?'넥슨 바람의나라 「황금뚝배기 지역별 아이템 획득 확률」의 '+state.zone+'지역 보상 '+list().length+'종입니다. 사냥 중 보상 발생 빈도는 포함하지 않습니다.':
    state.rates?'직접 불러온 확률입니다. 넥슨 검증 자료로 표시하지 않습니다.':
    '2026년 한가위대박상자 공식 목록 326종입니다. 당시 개별 확률을 확인할 수 없어 자체 모의 확률을 적용합니다. 표시 등급을 바꿔도 추첨 확률은 유지됩니다.';
  let byRank=rankNames.map((_,r)=>sum(list().filter(o=>o.rank===r).map(o=>o.p)));
  return '<div class="notice"><p class="gold">'+nameOf(state.zone)+' · '+source()+'</p><p>'+s+'</p><div class="grades">'+byRank.map((n,r)=>'<span style="color:'+rankColors[r]+'">'+rankNames[r]+'<b>'+(n>0&&n<.001?'&lt;0.001':Number(n.toFixed(3)))+'%</b></span>').join('')+'</div><p>상자마다 독립적으로 추첨합니다. 10개·30개 개봉 시 신화 이상이면서 7성 이상인 장비를 한 번에 보여 줍니다. 이름에 ‘흑령’이 들어가면 강조에서 제외합니다. 모든 결과는 보관함에 남습니다.</p></div>'
}
let query='',facet='all',owned=false,pageFrom='',scrollPos=0;
function catalog(mode,back=false){
  if(!back){query='';facet='all';owned=mode==='book';scrollPos=0}
  let info=mode==='book'?'<p>'+nameOf(state.zone)+' 보관함 · '+stock().filter(Boolean).length+' / '+list().length+'종 · 누적 '+fmt(sum(stock()))+'개</p>':getOddsSummary();
  panel(mode,mode==='book'?'보관함':'아이템 확률표',info+'<div class="tools"><input type="search" id="q" aria-label="아이템 검색" placeholder="아이템 이름으로 검색"><select id="rank" aria-label="등급 선택"><option value="all">전체 등급</option>'+rankNames.map((r,i)=>'<option value="'+i+'">'+r+'</option>').join('')+'</select>'+(mode==='book'?'<select id="own" aria-label="보유 여부"><option value="yes">보유만</option><option value="all">전체</option></select>':'')+'</div><div class="entries" id="entries"></div>');
  $('q').value=query;$('rank').value=facet;
  if($('own'))$('own').value=owned?'yes':'all';
  function fillList(){
    query=$('q').value;facet=$('rank').value;owned=$('own')?.value==='yes';
    const found=list().filter(o=>(!owned||stock()[o.id])&&(facet==='all'||o.rank===Number(facet))&&o.name.toLowerCase().includes(query.trim().toLowerCase()));
    if(mode==='book')found.sort((a,b)=>b.rank-a.rank||stock()[b.id]-stock()[a.id]);
    $('entries').innerHTML=found.map(o=>'<button class="entry" data-act="item" data-id="'+o.id+'" style="'+colors(o)+'">'+tile(o)+'<b>'+o.name+'</b><small>'+(mode==='book'?fmt(stock()[o.id])+'개':percent(o.p))+'</small></button>').join('')||'<p class="emptyNote">'+(owned&&!sum(stock())?'아직 보유한 아이템이 없어요.<br>‘전체’를 선택하면 모든 아이템을 살펴볼 수 있어요.':'일치하는 아이템이 없어요.')+'</p>'
  }
  for(let input of [$('q'),$('rank'),$('own')])if(input)input.oninput=fillList;
  fillList();dlg.querySelector('.body').scrollTop=scrollPos
}
function itemDetails(id,z=state.zone){
  const o=tables[z][id],count=state.counts[z][id];
  pageFrom=dlg.open?view:null;scrollPos=dlg.open?dlg.querySelector('.body').scrollTop:0;
  panel('item','아이템 정보','<div class="focus" style="'+colors(o)+'">'+tile(o)+'<h3>'+o.name+'</h3><p>'+rankNames[o.rank]+' · '+nameOf(z)+'</p><div class="desc"><p>'+(z?'공개':state.rates?'현재 사용자':'모의')+' 확률 <b class="gold">'+percent(o.p)+'</b>　보유 <b class="gold">'+fmt(count)+'개</b></p></div><p>미리보기는 개봉 기록과 보유 수량에 반영되지 않아요.</p><div class="tools">'+(pageFrom?'<button class="basic" data-act="back">목록으로</button>':'')+'<button class="basic primary" data-act="demoItem" data-id="'+id+'" data-z="'+z+'">'+ico('shine',16)+'획득 연출 보기</button></div></div>')
  if(isCollectible(o)&&count>0){
    const go=document.createElement('button');go.className='basic primary';go.dataset.act='forge';go.dataset.gear=String(gearIndex.get(o.name));
    go.textContent='장비 강화로 이동';dlg.querySelector('.focus .tools').append(go)
  }
}
function showHistory(back=false){
  const rows=state.records.map(r=>'<div class="group"><small>'+new Date(r.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+'　'+nameOf(r.z)+' · '+(r.z?'공개':r.custom?'사용자':'모의')+' · '+r.ids.length+'개</small><div>'+r.ids.map(id=>'<button data-act="item" data-id="'+id+'" data-z="'+r.z+'" title="'+tables[r.z][id].name+'">'+tile(tables[r.z][id])+'</button>').join('')+'</div></div>').join('');
  panel('history','개봉 기록','<p>모든 상자의 최근 100회 개봉 · 누적 '+fmt(total())+'개</p><br>'+(rows||'<p class="emptyNote">저장된 개봉 기록이 없어요.</p>'));
  if(back)dlg.querySelector('.body').scrollTop=scrollPos;
}



