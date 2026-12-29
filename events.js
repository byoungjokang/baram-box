function settings(){
  panel('settings','설정','<div class="row setting"><b>배경음악</b><button class="basic" data-act="music">음량 · 곡 선택</button></div><div class="row setting"><b>효과음</b><button data-act="soundPicker" class="basic">미리듣기 · 변경</button><button class="basic" data-act="sound" id="soundBtn">'+(state.sound?'켜짐':'꺼짐')+'</button></div><div class="row setting"><b>움직임 줄이기</b><button data-act="calm" id="calmBtn" class="basic">'+(state.calm?'켜짐':'꺼짐')+'</button></div><div class="row setting"><b>휴식 알림</b><select aria-label="휴식 알림" id="pace">'+[5,10,15,30].map(n=>'<option '+(n===state.pause?'selected':'')+' value="'+n+'">'+n+'분마다</option>').join('')+'</select></div><details><summary>확률 자료와 계산 방식</summary><p>한가위대박상자는 넥슨 고객지원 2026. 9. 24. 추가정보 안내(34732)의 326종과 개봉당 옥구슬 1개를 반영했습니다. 개별 확률은 자체 모의값입니다. 옥구슬은 기록용으로만 쌓이고 교환, 합성, 감정은 지원하지 않습니다.</p><p>황금뚝배기는 바람의나라 홈페이지 확률형 아이템의 1~9지역 보상표(2026. 4. 2. 수정)를 사용합니다. 공개 수치는 소수점 9자리까지 표시하고 반올림 오차는 전체 합으로 나눠 보정합니다.</p><p>개봉은 매번 독립입니다. 신화 장비는 넥슨 등급표를 참고했고, 일본 무기 9성은 8성을 기준으로 분류했습니다. 나머지 등급과 색상, 그림, 효과음은 이 시뮬레이터에서 정했습니다. 실제 게임의 결과를 예측할 수 없습니다.</p></details><details><summary>한가위 확률표 바꾸기</summary><p>아이템명과 퍼센트 수치를 쉼표나 탭으로 나눠 한 줄에 한 항목씩 붙여 넣으세요. 세 번째 열부터는 무시합니다. 누락과 중복이 없어야 하며 합계는 100%여야 합니다. 보유 수량은 유지됩니다.</p><div class="tools"><button class="basic" data-act="template">현재 표 채우기</button><button class="basic" data-act="original">모의값으로 복원</button></div><textarea id="raw" aria-label="확률표" rows="5" spellcheck="false" placeholder="황금장갑,1.25"></textarea><button data-act="apply" class="basic primary">검사 후 적용</button><p id="rateMsg" role="status"></p></details><details><summary>저장과 초기화</summary><p>연 파일과 브라우저에 따라 기록이 달라질 수 있어요. 시크릿 창을 닫거나 브라우저 데이터를 지우면 저장이 사라질 수 있습니다.</p><div class="tools"><button class="basic" data-act="clear">개봉 기록과 보관함 비우기</button></div></details>');
  $('pace').onchange=()=>{state.pause=Number($('pace').value);restAt=time;needRest=false;save()}
}
function applyRates(reset){
  try{
    state.rates=reset?null:importRates($('raw').value);
    assignRates(state.rates);draw=makeDraw(list());save();update();
    $('raw').value='';$('rateMsg').textContent=reset?'모의 확률로 복원했어요.':'326종을 확인하고 사용자 확률로 적용했어요.'
  }catch(e){$('rateMsg').textContent=e.message}
}
function rest(){
  dismiss();needRest=false;
  panel('rest','쉬어가기','<div class="rest">'+ico('tea',42)+'<h3>잠깐, 눈을 쉬어 주세요.</h3><p>이번에 머문 시간은 '+Math.floor(time/60000)+'분이에요. '+(storable?'지금 닫아도 기록은 남아 있어요.':'브라우저 저장이 꺼져 있어요.')+'</p><p>실제 결제 생각이 더 강해지면 여기서 멈추고 잠시 화면에서 벗어나세요.</p><details><summary>과금이 걱정될 때</summary><p>넥슨캐시 충전한도를 낮추거나 저장한 결제수단을 삭제해 두세요. 혼자 조절하기 어렵다면 한국도박문제예방치유원 1336에 전화해서 게임 상자에 쓰는 돈을 줄이고 싶다고 말씀하셔도 돼요.</p></details><div class="tools"><button class="basic primary" data-act="finish">오늘은 여기까지</button><button class="basic" data-act="close">돌아가기</button></div></div>')
}
function resume(){
  if(view==='rest'){last=performance.now();needRest=false;restAt=time}
  closeDlg();
  if(needRest)rest()
}
dlg.addEventListener('cancel',e=>{e.preventDefault();resume()});
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)resume()}});
document.addEventListener('keydown',e=>{
  if(e.repeat&&['Enter',' '].includes(e.key)){e.preventDefault();return}
  if(!dlg.open&&e.key==='Escape'&&phase==='showing')dismiss();
});
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');
  if(!b)return;
  const id=Number(b.dataset.id),z=Number(b.dataset.z??state.zone),act=b.dataset.act;
  if(phase==='lifting')return;
  if(phase==='showing'&&!['dismiss','sound','rest'].includes(act))dismiss();
  switch(act){
    case 'music':musicOptions(view==='settings');break;
    case 'soundPicker':soundPicker();break;
    case 'pickSound':pickSound(b.dataset.cue);break;
    case 'resetSound':customSounds.delete(b.dataset.cue);soundPicker();break;
    case 'hear':if(state.sound)synth(b.dataset.cue);else $('cueNote').textContent='설정에서 효과음을 켜면 미리 들을 수 있습니다.';break;
    case 'forge':openForge(b.dataset.gear);break;
    case 'chooseGear':chooseGear(id);break;
    case 'copy':changeCopy(id);break;
    case 'enhance':tryUpgrade();break;
    case 'forgeTab':setForgeTab(id);break;
    case 'single':play(1);break;
    case 'ten':play(10);break;
    case 'thirty':play(30);break;
    case 'preview':play(0,state.zone?(list().find(isHighlight)||list().find(o=>o.rank===3)||list()[0]):[288,253,279].map(i=>eventList[i]));break;
    case 'dismiss':dismiss();break;
    case 'boxes':boxMenu();break;
    case 'zone':closeDlg();selectZone(id);break;
    case 'book':case 'odds':catalog(act);break;
    case 'item':itemDetails(id,z);break;
    case 'demoItem':closeDlg();play(0,tables[z][id]);break;
    case 'history':showHistory();break;
    case 'back':if(pageFrom==='history')showHistory(true);else if(pageFrom)catalog(pageFrom,true);break;
    case 'settings':settings();break;
    case 'sound':state.sound=!state.sound;syncSound();save();if($('soundBtn'))$('soundBtn').textContent=state.sound?'켜짐':'꺼짐';if(state.sound)synth(1);break;
    case 'calm':state.calm=!state.calm;fx();save();$('calmBtn').textContent=state.calm?'켜짐':'꺼짐';break;
    case 'template':$('raw').value=eventList.map(o=>o.name+','+percent(o.p)).join('\n');$('rateMsg').textContent='현재 한가위 확률표입니다.';break;
    case 'original':applyRates(true);break;
    case 'apply':applyRates(false);break;
    case 'clear':panel('clear','기록 초기화','<p>모든 개봉 기록과 보관함, 7성 이상 획득 목록과 강화 기록, 옥구슬을 지울까요? 지운 기록은 복구할 수 없어요. 설정과 사용자 확률표는 유지됩니다.</p><div class="tools"><button class="basic primary" data-act="settings">취소</button><button class="basic" data-act="confirm">모든 기록 삭제</button></div>');break;
    case 'confirm':state.records=[];state.counts=blank().counts;state.upgrades={};state.free={};state.lastFree='';save();recent();update();resume();break;
    case 'rest':rest();break;
    case 'finish':panel('rest','휴식 중','<div class="rest">'+ico('tea',40)+'<h3>오늘은 여기까지</h3><p>이 창을 닫아도 됩니다.</p><div class="tools"><button class="basic" data-act="close">휴식 마치기</button></div></div>');break;
    case 'close':resume();break;
  }
});
document.addEventListener('visibilitychange',()=>{last=performance.now();fx()});
read();selectZone(state.zone);
if(typeof Audio!=='undefined')musicInit();
setInterval(syncTime,1000);



