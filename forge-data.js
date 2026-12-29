// Starting items are keyed by the original name. Results never overwrite drop history.
const forgeSources={
  일본:'https://now.nexon.com/service/baram?page=aa28d57d-0392-4878-951b-0e74ab1c69dc',
  환웅:'https://now.nexon.com/service/baram?page=e309257d-5e92-4873-811c-2487df01d8f2',
  타계:'https://now.nexon.com/service/baram?page=7b48808c-2c10-4873-b40c-9626b8c76231',
  용:'https://now.nexon.com/service/baram?page=927f74c8-a24d-4219-b60e-dba627524e00',
  신수:'https://baram.nexon.com/Shop/OtherProbability/58'
};
const hwanFinal={
  천갑:'갑주 활복 궁포 흑의 창의',연갑:'연갑 도복 궁의 흑예 창예',신복:'도포 천의 신복',신의:'치마 천예 신의',
  천의:'장삼 쾌자',천예:'통옷 답호',천투:'투구 두건 머릿깃 갓 복면',천관:'모자 천관 신모',신모:'머리띠 마관 화관',
  장갑:'장갑 팔찌 깍지 보호대 투수',천환:'반지 천수 염주',천수:'선류 토시'
};
function isCollectible(o){return o.stars>=7&&!o.name.includes('흑령')}
function makeGear(o){
  const {name,stars}=o,base=name.replace(/\d+성$/,'');
  const family=name.startsWith('환웅의')?'환웅':name.startsWith('용')?'용':name.includes('마령')?'타계':name.includes('유물:')?'신수':mythUpgrades.has(base+'9성')?'일본':'기타';
  const steps=[{name,level:stars}];
  function extend(target,level,material,chance){
    const rates=family==='신수'?[chance,0,0,100-chance]:[chance,10,90-chance,0];
    Object.assign(steps.at(-1),{material,rates,target});
    steps.push({name:target,level});
  }
  if(family==='신수'){
    const stages=['7성','7성+1','8성','8성+1','8성+2','9성','9성+1','9성+2'];
    [8,4,4,4,2,1,1].forEach((rate,i)=>extend(base+stages[i+1],parseInt(stages[i+1]),'신수의정수',rate))
  }else if(family!=='기타'){
    for(let level=stars;level<10;level++){
      let target=base+(level+1)+'성',rate=[20,15,10][level-7],material;
      if(family==='용'){
        if(/^용.제[칠팔구]/.test(name))target=name.replace(/제[칠팔구]/,'제'+['팔','구','십'][level-7]);
        material=level===7?'은나무결정':'은나무가지'
      }else if(family==='타계'){
        material=level===7?'거마족의결정':'거마족의혼'
      }else if(family==='일본'){
        rate=[20,10,5][level-7];material=level===7?'태염신의결정':'태염신의보물';
        if(level===9)target="극'"+base
      }else if(family==='환웅'){
        rate=[15,10,5][level-7];material=level===7?'천제의결정':'천제의보물';
        if(level===9){
          const part=base.replace(/^환웅의/,'').replace(/'$/,''),out=Object.keys(hwanFinal).find(k=>hwanFinal[k].split(' ').includes(part));
          target=out?"환인"+out+"'1성":"환인 장비'1성 (세부 명칭 미확인)"
        }
      }
      extend(target,level+1,material,rate)
    }
  }
  return {name,family,rank:o.rank,steps,locations:[]}
}
const gearIndex=new Map(),equipmentList=[];
tables.forEach((table,z)=>table.forEach(o=>{
  if(!isCollectible(o))return;
  if(!gearIndex.has(o.name)){
    gearIndex.set(o.name,equipmentList.length);
    equipmentList.push({...makeGear(o),id:equipmentList.length})
  }
  equipmentList[gearIndex.get(o.name)].locations.push([z,o.id])
}));
// Free equipment follows the same paths, independently of inventory and opening counts.
const freeList=[],freeIndex=new Map();
for(const g of equipmentList){
  if(g.steps.length<2)continue;
  const start=g.name.replace(/\d+성$/,'7성').replace(/^([용].제)[팔구]/,'$1칠');
  if(freeIndex.has(start))continue;
  const chain=makeGear({name:start,stars:7,rank:g.rank});
  for(const level of [7,8,9]){
    const steps=chain.steps.slice(chain.steps.findIndex(s=>s.level===level));
    const id=freeList.length,name=steps[0].name;
    freeIndex.set(name,id);
    freeList.push({...chain,id,name,steps})
  }
}
function readFree(record){
  if(!record||typeof record!=='object')return;
  for(const [name,p] of Object.entries(record)){
    const g=freeList[freeIndex.get(name)];
    if(!g||!p||!Number.isInteger(p.step)||!g.steps[p.step]||!Number.isInteger(p.damage)||
      p.damage<0||p.damage>3||!Number.isSafeInteger(p.attempts)||p.attempts<0)continue;
    state.free[name]={step:p.step,damage:p.damage,attempts:p.attempts}
  }
}
function gearCount(g){return g.locations.reduce((n,[z,id])=>n+state.counts[z][id],0)}
function gearStock(){
  return equipmentList.map(g=>({...g,count:gearCount(g)})).filter(g=>g.count)
}
function readUpgrades(record){
  if(!record||typeof record!=='object')return;
  for(const [name,copies] of Object.entries(record)){
    const g=equipmentList[gearIndex.get(name)];
    if(!g||!copies||typeof copies!=='object')continue;
    const count=gearCount(g);
    for(const [key,row] of Object.entries(copies)){
      if(!/^[1-9]\d*$/.test(key)||Number(key)>count||!row||typeof row!=='object')continue;
      const {step,damage,attempts}=row;
      if(!Number.isInteger(step)||!g.steps[step]||!Number.isInteger(damage)||damage<0||damage>3||
        !Number.isSafeInteger(attempts)||attempts<0||damage&&(g.family==='신수'||!g.steps[step].target))continue;
      (state.upgrades[name]??={})[key]={step,damage,attempts}
    }
  }
}
function gearProgress(g,copy){return state.upgrades[g.name]?.[copy]??{step:0,damage:0,attempts:0}}
function rollGear(g,p,random=uniform){
  const stage=g.steps[p.step];
  if(!stage.target)return null;
  if(p.damage===3)p={...p,damage:0};
  const [win,chip,rust]=stage.rates,r=random()*100;
  const next={...p,attempts:p.attempts+1};
  let outcome;
  if(r<win){
    outcome='success';next.step++;next.damage=0
  }else if(r<win+chip){
    next.damage++;outcome=next.damage===3?'rust':'damage'
  }else if(r<win+chip+rust){
    outcome='rust';next.damage=3
  }else outcome='keep';
  return {outcome,next}
}
