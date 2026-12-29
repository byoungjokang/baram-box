// Keep the local soundtrack separate from game saves and effects.
const musicKey='moon-vault.music.v1',defaultTrack='moon-loop.mp3';
let musicPlayer,musicCustom=null,musicURL='',musicRevision=0,musicReady=false;
let musicPrefs={volume:26,enabled:true,personal:false},musicNote='',musicWaiting=false;
function storeMusicPrefs(){
  try{localStorage.setItem(musicKey,JSON.stringify(musicPrefs))}
  catch{musicNote='현재 브라우저에서 설정을 저장할 수 없습니다.'}
}
function trackStorage(action,track){
  return new Promise((resolve,reject)=>{
    if(!window.indexedDB)return reject();
    const req=indexedDB.open('moon-vault-audio',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('music');
    req.onerror=req.onblocked=()=>reject();
    req.onsuccess=()=>{
      const db=req.result;
      try{
        const tx=db.transaction('music',action==='read'?'readonly':'readwrite'),table=tx.objectStore('music');
        const result=action==='read'?table.get('personal'):action==='delete'?table.delete('personal'):table.put(track,'personal');
        tx.oncomplete=()=>{db.close();resolve(result.result)};
        tx.onabort=tx.onerror=()=>{db.close();reject()}
      }catch(e){db.close();reject(e)}
    }
  })
}
function syncMusic(){
  const playing=musicPlayer&&!musicPlayer.paused&&musicPrefs.enabled&&musicPrefs.volume>0;
  const menu=$('musicMenu');
  menu.classList.toggle('on',!!playing);
  menu.classList.toggle('off',!musicPrefs.enabled||!musicPrefs.volume);
  menu.title='배경음악 설정 · '+(playing?musicPrefs.volume+'%':musicWaiting?'재생 대기':'꺼짐');
  if(view!=='music'||!$('trackName'))return;
  $('trackName').textContent=musicCustom?musicCustom.name:'달빛 나루';
  $('trackStatus').textContent=(musicCustom?'내 음악':'기본 음악')+' · '+(playing?'반복 재생 중':musicWaiting?'재생 대기':'꺼짐');
  $('musicSwitch').textContent=playing?'음악 끄기':'음악 켜기';
  $('musicSwitch').setAttribute('aria-pressed',String(!!playing));
  $('musicSwitch').classList.toggle('playing',!!playing);
  $('musicLevel').value=musicPrefs.volume;
  $('musicValue').textContent=musicPrefs.volume+'%';
  $('musicLevel').style.setProperty('--amount',musicPrefs.volume+'%');
  $('restoreTrack').hidden=!musicCustom;
  $('musicNote').textContent=musicNote||(musicWaiting?'화면을 누르면 음악이 시작됩니다.':'선택한 파일은 이 브라우저에만 저장됩니다.');
}
function playMusic(){
  if(!musicReady)return;
  const rev=musicRevision;
  musicPlayer.volume=musicPrefs.volume/100;
  if(!musicPrefs.enabled||musicPrefs.volume===0){
    musicWaiting=false;musicPlayer.pause();syncMusic();return
  }
  if(!musicPlayer.paused){syncMusic();return}
  musicPlayer.play().then(()=>{
    if(rev===musicRevision){musicWaiting=false;syncMusic()}
  }).catch(error=>{
    if(rev!==musicRevision||error.name==='AbortError')return;
    musicWaiting=error.name==='NotAllowedError';
    if(!musicWaiting)musicNote='음악을 재생할 수 없습니다. 다른 파일을 선택해 주세요.';
    syncMusic()
  })
}
function useTrack(file){
  musicRevision++;
  musicPlayer.pause();
  if(musicURL)URL.revokeObjectURL(musicURL);
  musicCustom=file;
  musicURL=file?URL.createObjectURL(file):'';
  musicPlayer.src=musicURL||defaultTrack;
  musicPlayer.loop=true;
  musicPrefs.personal=!!file;
  musicWaiting=false;musicReady=true;
  playMusic();syncMusic()
}
async function musicInit(){
  musicPlayer=new Audio();
  musicPlayer.preload='metadata';
  musicPlayer.addEventListener('playing',()=>{musicWaiting=false;syncMusic()});
  musicPlayer.addEventListener('pause',syncMusic);
  musicPrefs.enabled=state.sound;
  try{
    const saved=JSON.parse(localStorage.getItem(musicKey));
    if(saved&&typeof saved.enabled==='boolean'&&Number.isInteger(saved.volume)&&saved.volume>=0&&saved.volume<=100)
      musicPrefs={enabled:saved.enabled,volume:saved.volume,personal:saved.personal===true};
  }catch{}
  const begin=ev=>{
    if(!musicReady||!musicPlayer.paused||!musicPrefs.enabled||!musicPrefs.volume||ev.repeat||ev.target?.id==='musicSwitch')return;
    playMusic()
  };
  for(const event of ['click','keydown','touchend'])document.addEventListener(event,begin,true);
  let file=null;
  if(musicPrefs.personal){
    const rev=musicRevision;
    try{file=await trackStorage('read')}catch{}
    if(musicRevision!==rev)return;
    if(!(file instanceof Blob)){file=null;musicNote='내 음악을 불러오지 못해 기본 음악을 재생합니다.'}
  }
  useTrack(file);
}
async function replaceTrack(file){
  const rev=musicRevision;
  if(file){
    musicNote='음악 파일을 확인하고 있습니다.';syncMusic();
    const probe=new Audio(),url=URL.createObjectURL(file);
    try{
      await new Promise((ok,fail)=>{
        probe.onloadeddata=ok;probe.onerror=fail;probe.preload='auto';probe.src=url;
      })
    }catch{
      musicNote='재생할 수 없는 파일입니다. MP3, WAV, OGG 등 지원되는 파일을 선택해 주세요.';syncMusic();return
    }finally{probe.removeAttribute('src');probe.load();URL.revokeObjectURL(url)}
  }
  if(rev!==musicRevision)return;
  musicNote='';musicPrefs.enabled=true;
  if(!musicPrefs.volume)musicPrefs.volume=26;
  useTrack(file);
  const current=musicRevision;
  storeMusicPrefs();
  try{
    await trackStorage(file?'write':'delete',file)
  }catch{
    if(current!==musicRevision)return;
    musicPrefs.personal=false;storeMusicPrefs();
    musicNote=file?'저장 공간을 사용할 수 없어 현재 탭에서만 재생합니다.':'기본 음악으로 바꿨지만 저장된 파일을 지우지 못했습니다.'
  }
  syncMusic()
}
function musicOptions(back){
  panel('music','배경음악','<div class="musicCard"><div class="musicBadge">'+ico('music',28)+'</div><div class="musicLabel"><strong id="trackName"></strong><small id="trackStatus"></small></div><button id="musicSwitch" class="basic" type="button"></button></div>'+
    '<div class="musicMix"><label for="musicLevel">음량</label><input type="range" min="0" max="100" step="1" id="musicLevel"><output id="musicValue" for="musicLevel"></output></div>'+
    '<div class="tools"><button id="chooseTrack" class="basic primary">내 음악 선택</button><button id="restoreTrack" class="basic">기본곡으로 변경</button><input id="musicFile" type="file" accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac" hidden></div>'+
    '<p id="musicNote" role="status"></p><p>직접 사용할 수 있는 음악 파일을 선택하세요. 기본곡으로 변경하면 브라우저에 보관한 사본이 삭제됩니다.</p>'+
    (back?'<div class="tools"><button class="basic" data-act="settings">설정으로</button></div>':''));
  $('musicSwitch').onclick=()=>{
    musicPrefs.enabled=musicPlayer.paused||!musicPrefs.volume;
    if(musicPrefs.enabled&&!musicPrefs.volume)musicPrefs.volume=26;
    storeMusicPrefs();playMusic();syncMusic()
  };
  $('musicLevel').oninput=e=>{
    musicPrefs.volume=Number(e.currentTarget.value);
    musicPrefs.enabled=musicPrefs.volume>0;
    storeMusicPrefs();playMusic();syncMusic()
  };
  $('chooseTrack').onclick=()=>$('musicFile').click();
  $('musicFile').onchange=e=>{
    const file=e.target.files[0];e.target.value='';if(file)replaceTrack(file)
  };
  $('restoreTrack').onclick=()=>replaceTrack(null);
  syncMusic()
}
