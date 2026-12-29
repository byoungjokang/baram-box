let chosen=0,serial=1,guideMode=false,forgeLock=false,screenCode=0;
const effects=['success','damage','rust','keep','restore'];
const resultText={success:'강화 성공',damage:'강화 실패 · 손상',rust:'강화 실패 · 부식',keep:'제작 실패 · 단계 유지',restore:'복원 완료'};
function openForge(requested){
  const ownedGear=gearStock();
  const recentGear=state.records.flatMap(r=>r.ids.map(id=>gearIndex.get(tables[r.z][id].name))).find(i=>i!==undefined);
  guideMode=ownedGear.length===0;
  const g=equipmentList[requested];
  chosen=g&&gearCount(g)?g.id:recentGear??ownedGear[0]?.id??gearIndex.get('진일신검7성');
  panel('forge','장비 강화','<div class="forgeTabs"><button data-act="forgeTab" data-id="0" id="myTab">7성 이상 획득 목록 · '+fmt(sum(ownedGear.map(g=>g.count)))+'개</button><button data-act="forgeTab" data-id="1" id="mapTab">강화 도감</button></div>'+
    '<div class="forgeWrap"><section class="forgeAside"><div class="gearPicker"><input type="search" id="gearQuery" aria-label="장비 검색" placeholder="장비 이름 검색"><select aria-label="장비 계열" id="gearType"><option value="">전체</option>'+['용','환웅','타계','일본','신수','기타'].map(t=>'<option>'+t+'</option>').join('')+'</select></div><div id="gearList"></div></section>'+
    '<section id="bench"></section></div><details class="rules"><summary>강화와 복원 규칙 · 자료 출처</summary>'+
    '<p>획득 목록은 모든 상자에서 나온 7성 이상 장비를 모읍니다. 이름에 ‘흑령’이 들어간 아이템은 제외합니다. 보관함과 개봉 기록에는 처음 얻은 이름이 남습니다. 중복 장비는 번호별로 따로 강화됩니다.</p>'+
    '<p>강화에는 넥슨 나우의 기본 설정 확률만 적용합니다. 축복 포인트는 적용하지 않으며 재료와 금전은 무한입니다. 손상 1~2회에는 강화할 수 있고, 손상 3회 또는 부식 시에는 복원이 필요합니다. 성공하거나 복원하면 손상이 사라집니다.</p>'+
    '<p>일반 신수 유물은 실패해도 단계가 유지됩니다. 이 도감은 전설장비 10단계와 일반 신수 유물 9성+2까지 다룹니다. 환인 장비는 10단계에 해당합니다. 일부 환인 장비의 세부 이름은 확인되지 않았습니다.</p>'+
    '<p class="links">'+Object.entries(forgeSources).map(([k,url])=>sourceLink(k,url)).join('')+sourceLink('장비 재련','https://baram.nexon.com/GameGuide/View/116')+sourceLink('강화 재료','https://baram.nexon.com/GameGuide/View/175')+'</p></details>');
  $('gearQuery').oninput=()=>fillGearList(true);
  $('gearType').onchange=()=>fillGearList(true);
  chooseGear(chosen)
}
function sourceLink(label,url){return '<a rel="noopener noreferrer" target="_blank" href="'+url+'">'+label+' ↗</a>'}
function setForgeTab(id){
  guideMode=id===1;
  $('gearQuery').value='';$('gearType').value='';
  chooseGear(guideMode||gearCount(equipmentList[chosen])?chosen:gearStock()[0]?.id??chosen)
}
function gearState(p,s){
  return p.damage===3?'부식':p.damage?'손상 '+p.damage+'회':!s.target?'최종 단계':'정상'
}
function fillGearList(filter=false){
  const q=($('gearQuery').value||'').trim(),type=$('gearType').value;
  const all=guideMode?equipmentList:gearStock();
  const matches=all.filter(g=>(!type||g.family===type)&&g.steps.some(s=>s.name.includes(q)));
  if(filter&&matches.length&&!matches.some(g=>g.id===chosen)){
    chosen=matches[0].id;serial=1;resetBench()
  }
  const box=$('gearList'),y=box.scrollTop;
  box.innerHTML=matches.map(g=>{
    const p=guideMode?{step:0,damage:0}:gearProgress(g,g.id===chosen?serial:1),s=g.steps[p.step];
    const line=guideMode?g.family+' · '+(s.target?'강화 경로 보기':'최종 단계'):g.count+'개 · '+(p.step?s.name:gearState(p,s));
    return '<button class="gearRow" data-act="chooseGear" data-id="'+g.id+'" aria-pressed="'+(chosen===g.id)+'">'+tile(g)+'<span><b>'+g.name+'</b><small>'+line+'</small></span></button>'
  }).join('')||'<p class="none">'+(all.length?'검색 결과가 없습니다.':'7성 이상 장비를 얻으면 여기에 자동으로 저장됩니다.')+'</p>';
  box.scrollTop=filter?0:y;
  $('myTab').setAttribute('aria-pressed',!guideMode);
  $('mapTab').setAttribute('aria-pressed',guideMode);
  $('bench').hidden=matches.length===0;
  if(!matches.length&&all.length===0)$('bench').innerHTML='';
  if(!filter&&matches.length){
    const current=box.querySelector?.('[aria-pressed=true]');
    if(current){
      const frame=box.getBoundingClientRect(),r=current.getBoundingClientRect();
      box.scrollTop+=Math.min(0,r.top-frame.top)+Math.max(0,r.bottom-frame.bottom);
      box.scrollLeft+=Math.min(0,r.left-frame.left)+Math.max(0,r.right-frame.right);
    }
  }
}
function chooseGear(id){chosen=id;serial=1;resetBench();fillGearList()}
function changeCopy(dir){
  const count=gearCount(equipmentList[chosen]);
  if(count<2||guideMode)return;
  serial=(serial-1+dir+count)%count+1;
  resetBench();fillGearList()
}
function resetBench(){screenCode++;forgeLock=false;paintBench()}
function tryUpgrade(){
  if(forgeLock||guideMode||view!=='forge')return;
  const g=equipmentList[chosen];
  if(!g||serial>gearCount(g))return;
  const p=gearProgress(g,serial),result=rollGear(g,p);
  if(!result)return;
  (state.upgrades[g.name]??={})[serial]=result.next;save();
  showImpact(g,p,result)
}
function previewUpgrade(id){
  if(!guideMode||forgeLock)return;
  const g=equipmentList[chosen],p={step:0,attempts:0,damage:0};
  const stage=g.steps[0];
  if(!stage.target||!stage.rates[id])return;
  const result=rollGear(g,p,()=>(sum(stage.rates.slice(0,id))+stage.rates[id]/2)/100);
  showImpact(g,p,result)
}
function showImpact(g,p,result){
  forgeLock=true;
  const mark=++screenCode;
  const {outcome,next}=result;
  const from=g.steps[p.step].name,to=g.steps[next.step].name;
  const desc=outcome==='success'?from+' → '+to:outcome==='damage'?(next.damage===2?'손상 2회 · 한 번 더 손상되면 부식됩니다.':'손상 1회 · 강화 가능'):outcome==='rust'?'동일 장비로 복원 가능':outcome==='restore'?'손상과 부식이 사라졌습니다.':'현재 유물이 유지됩니다.';
  synth(outcome==='restore'?1:outcome);
  if(!guideMode)fillGearList();
  paintBench({outcome,desc,to});
  const scroller=dlg.querySelector?.('.body');
  if(scroller){
    const bounds=scroller.getBoundingClientRect(),top=$('bench').getBoundingClientRect().top;
    const action=$('bench').querySelector('.forgeAction,.samples,.material:last-child');
    const bottom=(action?.getBoundingClientRect().bottom??top)+10;
    const gap=bounds.top+6-top;
    if(gap>0||bottom>bounds.bottom){
      scroller.scrollTop+=bottom-top<bounds.height-16?Math.min(-gap,bottom-bounds.bottom):top-bounds.top;
    }
  }
  setTimeout(()=>{
    if(mark!==screenCode||view!=='forge')return;
    forgeLock=false;
    for(const b of document.querySelectorAll('#bench button[data-act]'))b.disabled=false;
  },state.calm?90:750)
}
function emblem(name,mode){
  const particles=Array.from({length:18},(_,i)=>'<i style="--angle:'+(i*20)+'deg;--dist:'+(47+i*13%39)+'px"></i>').join('');
  const crack='<svg class="breakLine" viewBox="0 0 100 100" aria-hidden="true"><path d="M66 3 47 34 58 43 39 60 47 67 28 97M40 59 22 50 11 53M55 46 72 49 86 33"/></svg>';
  return '<div class="furnace '+mode+'"><span class="seal"></span><img alt="" src="'+sprite(name)+'">'+(mode==='damage'?crack:'')+(mode?'<span class="embers">'+particles+'</span>':'')+'</div>'
}
function paintBench(fxResult){
  const g=equipmentList[chosen],count=gearCount(g);
  const p=guideMode?{step:0,damage:0,attempts:0}:gearProgress(g,serial);
  const s=g.steps[p.step],isRust=p.damage===3;
  const mode=fxResult?.outcome||'';
  const copies=!guideMode&&count>1?'<div class="copySelect"><button aria-label="이전 장비" data-act="copy" data-id="-1">‹</button>'+serial+' / '+fmt(count)+'<button aria-label="다음 장비" data-act="copy" data-id="1">›</button></div>':'';
  let html='<div class="workTop"><small>'+g.family+' · '+(guideMode?'도감 미리보기 · 저장 안 됨':gearState(p,s)+' · '+fmt(p.attempts)+'회 시도')+'</small>'+copies+'</div>';
  html+=emblem(fxResult?.to||s.name,mode)+'<div class="verdict '+(mode||'ready')+'" role="status">'+(mode?'<strong>'+resultText[mode]+'</strong><small>'+fxResult.desc+'</small>':'<strong>'+s.name+'</strong><small>'+(isRust?'부식 상태 · 복원 필요':s.target?'다음 단계　'+s.target:'최종 단계')+'</small>')+'</div>';
  if(s.target){
    if(isRust){
      html+='<p class="material">'+s.name+' · 복원 재료 <b>∞</b></p><button class="forgeAction restore" data-act="enhance">무료 복원 · 100%</button>'
    }else{
      const labels=['성공','손상','부식','유지'];
      html+='<div class="chances">'+s.rates.map((r,i)=>r?'<span class="'+effects[i]+'">'+labels[i]+' <b>'+r+'%</b></span>':'').join('')+'</div>';
      html+='<p class="material">'+s.material+' <b>∞</b>　금전 <b>∞</b></p>';
      if(guideMode){
        html+='<div class="samples">'+s.rates.map((r,i)=>r?'<button class="'+effects[i]+'" data-act="showFX" data-id="'+i+'">'+labels[i]+' 연출</button>':'').join('')+'</div>';
        if(!gearStock().length)html+='<p class="hint">상자에서 7성 이상 장비를 얻으면 획득 목록에서 강화할 수 있어요.</p>'
      }else{
        html+='<button class="forgeAction" data-act="enhance">'+ico('hammer')+(g.family==='신수'?'유물 제작':'장비 강화')+'</button>'
      }
    }
  }else html+='<p class="material">'+s.name+' · 추가 강화 없음</p>';
  if(g.steps.length>1){
    html+='<div class="route"><div class="row"><b>강화 경로</b>'+sourceLink('확률 출처',forgeSources[g.family])+'</div>'+
      g.steps.map((v,i)=>'<div class="routeLine '+(i===p.step?'current':'')+'"><span>'+v.name+'</span><small>'+(v.target?v.material+' · '+v.rates[0]+'%':'완료 단계')+'</small></div>').join('')+'</div>'
  }
  $('bench').innerHTML=html;
  if(forgeLock)for(const b of document.querySelectorAll('#bench button[data-act]'))b.disabled=true;
}
