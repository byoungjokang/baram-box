const $=id=>document.getElementById(id);
const paths={
 music:'<path d="M9 17.5v-12L21 3v12M9 9l12-2.5"/><ellipse cx="5.6" cy="17.7" rx="3.4" ry="2.8"/><ellipse cx="17.6" cy="15.2" rx="3.4" ry="2.8"/>',
 hammer:'<path d="m3 20 10-10 2 2L5 22l-2-2ZM8 6l4-4 10 10-4 4L8 6ZM4 3v4M2 5h4m11 13v4m-2-2h4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.4"/>',
 tea:'<path d="M3 8h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Zm14 1h2a3 3 0 0 1 0 6h-2M3 22h16M7 5V2m5 3V2"/>',
 box:'<path d="M3 10V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v3m-18 0v10h18V10m-18 0h7m4 0h7M7 4v6m10-6v6m-7-1h4v5h-4z"/>',
 history:'<path d="M3 11a9 9 0 1 1 2.4 7.2M3 4v7h6m3-4v5l3 2"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q3 4 0 8m3-11q6 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6"/>',
 settings:'<path d="M9.6 3.3 10 2h4l.6 2.5 2.1 1.1 2.5-.7 2 3.5-2 2V14l2 1.6-2 3.5-2.5-.7-2.1 1.1L14 22h-4l-.6-2.5-2.1-1.1-2.5.7-2-3.5 2-1.6v-3.6l-2-2 2-3.5 2.5.7 2.1-1.1Z"/><circle cx="12" cy="12" r="3.25"/>',
 diamond:'<path d="M3 12 12 2l9 10-9 10Z"/><path fill="currentColor" d="m9 12 3-4 3 4-3 4Z"/>',
 shield:'<path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5Zm-4 9 3 3 5-5"/>',
 right:'<path d="m9 5 7 7-7 7"/>',down:'<path d="m5 9 7 7 7-7"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
 shine:'<path d="m10 4 2.3 6.7L19 13l-6.7 2.3L10 22l-2.3-6.7L1 13l6.7-2.3ZM19 1v6m-3-3h6"/>'
};
function ico(id,size=20){return '<svg class="ico" aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">'+paths[id]+'</svg>'}
for(let node of document.querySelectorAll('i[data-i]'))node.innerHTML=ico(node.dataset.i,node.closest('.sub,footer,.stats')?16:20);
let audioCtx;
const cues={open:'상자 열기',land:'일반 획득',rare:'특별 획득',success:'강화 성공',damage:'손상',rust:'부식'};
const customSounds=new Map();
function getAudio(){
  audioCtx??=new AudioContext();
  if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  return audioCtx
}
function soundPicker(){
  panel('soundPicker','효과음','<p>소리를 눌러 미리 들어 보세요. 내 파일은 이 탭에서만 재생하며, 새로고침하면 기본음으로 돌아갑니다.</p>'+
    Object.entries(cues).map(([key,title])=>'<div class="cueRow"><button class="basic" data-act="hear" data-cue="'+key+'">'+ico('sound',16)+title+'</button><small>'+(customSounds.has(key)?'내 효과음':'기본음')+'</small><button class="basic" data-act="pickSound" data-cue="'+key+'">파일 선택</button><button aria-label="'+title+' 기본음 복원" data-act="resetSound" data-cue="'+key+'" class="basic">↺</button></div>').join('')+
    '<input id="localCue" type="file" accept="audio/wav,audio/ogg,audio/mpeg,.wav,.ogg,.mp3" hidden><p id="cueNote" role="status">사용할 권한이 있는 3초 이내의 효과음을 선택하세요.</p><div class="tools"><button class="basic" data-act="settings">설정으로</button></div>')
}
function pickSound(key){
  const input=$('localCue');
  input.onchange=async()=>{
    const f=input.files[0];if(!f)return;
    try{
      if(f.size>2000000)throw Error();
      const a=getAudio(),buf=await a.decodeAudioData(await f.arrayBuffer());
      if(buf.duration>3.01)throw Error();
      customSounds.set(key,buf);
      if(view==='soundPicker')soundPicker()
    }catch{if(view==='soundPicker')$('cueNote').textContent='2MB 이하, 3초 이내의 WAV, OGG, MP3 파일을 선택하세요.'}
  };
  input.value='';input.click()
}
function synth(reveal=0){
  if(!state.sound||!window.AudioContext)return;
  try{
    const a=getAudio(),now=a.currentTime;
    const key=['open','land','rare'][reveal]||reveal;
    if(customSounds.has(key)){
      const src=a.createBufferSource(),v=a.createGain();
      src.buffer=customSounds.get(key);v.gain.value=.32;
      src.connect(v);v.connect(a.destination);src.start(now);
      src.onended=()=>{src.disconnect();v.disconnect()};return
    }
    function sound(hz,end,vol,delay,duration,shape){
      const o=a.createOscillator(),g=a.createGain(),start=now+delay;
      o.type=shape;o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+duration);
      g.gain.setValueAtTime(.0001,start);g.gain.exponentialRampToValueAtTime(vol,start+.005);g.gain.exponentialRampToValueAtTime(.0001,start+duration);
      o.connect(g);g.connect(a.destination);o.start(start);o.stop(start+duration+.02);o.onended=()=>{o.disconnect();g.disconnect()}
    }
    // Short filtered noise transients for the metal catch, wood and escaping air.
    function noise(hz,end,volume,offset,duration,q=1){
      const b=a.createBuffer(1,Math.ceil(a.sampleRate*duration),a.sampleRate),w=b.getChannelData(0);
      for(let i=0;i<w.length;i++)w[i]=(Math.random()*2-1)*Math.pow(1-i/w.length,2);
      const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=now+offset;
      s.buffer=b;f.type='bandpass';f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(end,t+duration);f.Q.value=q;
      g.gain.value=volume;s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);
      s.onended=()=>{s.disconnect();f.disconnect();g.disconnect()}
    }
    if(key==='damage'){
      noise(5200,1400,.19,0,.093);noise(1400,530,.24,.095,.18);
      sound(1220,310,.034,0,.093,'triangle');sound(460,61,.04,.052,.22,'sawtooth')
    }else if(key==='rust'){
      noise(4400,520,.11,0,.74);
      sound(190,46,.065,0,.66,'triangle');
      for(let i=0;i<6;i++)sound(720+i*175,98,.016,i*.048,.2,'sine')
    }else if(key==='success'){
      noise(890,6500,.16,0,.36);
      for(const ratio of [1,2.37,3.71,5.46])sound(680*ratio,675*ratio,.057/ratio,0,1.15/Math.sqrt(ratio),'sine')
    }else if(key==='open'){
      noise(4900,2100,.17,0,.046,1.4);sound(1750,1490,.033,0,.068,'sine');
      noise(2350,570,.21,.052,.095);sound(312,127,.085,.052,.168,'triangle');
      sound(173,64,.115,.084,.235,'sine');sound(740,368,.026,.095,.154,'triangle');
      noise(840,5200,.17,.116,.29,1.2)
    }else if(key==='keep'){
      noise(1170,570,.16,0,.13);sound(312,88,.064,.022,.23,'triangle')
    }else{
      const rare=key==='rare',f=rare?875:710;
      noise(2800,1050,.1,0,.083);sound(242,98,.064,.004,.127,'triangle');
      for(let [ratio,v] of [[1,.042],[2.13,.015],[3.67,.009],[5.3,.005]])sound(f*ratio,f*ratio*.998,v,0,(rare?1.14:.46)/Math.sqrt(ratio),'sine');
      if(rare)noise(7500,1690,.04,0,.67,2);
    }
  }catch{}
}
const cv=$('sky'),ctx=cv.getContext('2d');
let W,H,frame=0,burstTime=-1e5,rays=[],running=false,lastPaint=0;
const motes=Array.from({length:54},(_,i)=>({x:Math.random(),y:Math.random(),w:.45+Math.random(),phase:i*4.38,speed:7+Math.random()*10}));
new ResizeObserver(()=>{
  W=cv.clientWidth;H=cv.clientHeight;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
}).observe(cv);
function star(x,y,r){
  const c=ctx;c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r*.2,y-r*.18);c.lineTo(x+r*.72,y);c.lineTo(x+r*.2,y+r*.18);c.lineTo(x,y+r);c.lineTo(x-r*.2,y+r*.18);c.lineTo(x-r*.72,y);c.lineTo(x-r*.2,y-r*.18);c.closePath();c.fill();
}
function burst(rank){
  if(state.calm)return;
  burstTime=performance.now();
  rays=Array.from({length:rank>=3?64:23},(_,i)=>{
    const a=Math.random()*Math.PI*2,v=H*(.12+Math.random()*.55);
    return {vx:Math.cos(a)*v,vy:Math.sin(a)*v-H*.21,r:2+Math.random()*9,hue:['#fff5c4','#fff',rankColors[rank]][i%3]}
  })
}
function tick(ms){
  if(!running)return;
  frame=requestAnimationFrame(tick);if(ms-lastPaint<32||!H)return;lastPaint=ms;
  let t=ms/1000;ctx.clearRect(0,0,W,H);
  for(let p of motes){
    let a=(Math.cos(p.phase+t*p.w*1.8)+1)*.5;
    let x=p.x*W+Math.sin(t*p.w+p.phase)*16,y=H*.9-((H*p.y+t*p.speed)%(H*.85));
    ctx.globalAlpha=.75*a;ctx.fillStyle=(p.x>.33&&p.x<.66)?'#fce0ff':'#ffe999';
    star(x,y,1.3+p.w*3.8*a)
  }
  const dt=(ms-burstTime)*.001;
  if(dt>=0&&dt<1.15){
    for(let p of rays){let k=1-Math.exp(-dt*2.8);ctx.globalAlpha=Math.max(0,1-dt/1.15);ctx.fillStyle=p.hue;
      star(W*.5+p.vx*k,H*.51+p.vy*k+H*dt*dt*.35,p.r*(1-dt/1.15))}
  }
  ctx.globalAlpha=1
}
function fx(){
  running=false;cancelAnimationFrame(frame);ctx.clearRect(0,0,cv.width,cv.height);
  document.body.classList.toggle('calm',state.calm);
  if(!state.calm&&!document.hidden&&!$('modal').open){running=true;frame=requestAnimationFrame(tick)}
}
