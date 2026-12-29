// Original 36 x 36 pixel sprites. Pixel lines, shaded facets and enamel insets.
const artwork=new Map();
function sprite(name){
  if(artwork.has(name))return artwork.get(name);
  const size=36,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const paint=Array.from({length:size},()=>Array(size).fill(null));
  const put=(x,y,c)=>{x=Math.round(x);y=Math.round(y);if(paint[y]&&x>=0&&x<size)paint[y][x]=c};
  function line(c,x,y,...a){
    while(a.length){const u=a.shift(),v=a.shift(),n=Math.max(1,Math.abs(x-u),Math.abs(y-v));for(let i=0;i<=n;i++)put(x+(u-x)*i/n,y+(v-y)*i/n,c);x=u;y=v}
  }
  function fill(c,...a){
    for(let y=0;y<size;y++){
      let xs=[];
      for(let i=0;i<a.length;i+=2){
        const j=(i+2)%a.length,p=a[i+1],q=a[j+1];
        if((p<=y&&q>y)||(p>y&&q<=y))xs.push(Math.round(a[i]+(y-p)*(a[j]-a[i])/(q-p)));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2)for(let x=xs[i];x<=xs[i+1];x++)put(x,y,c)
    }
    line(c,...a,a[0],a[1]);
  }
  function oval(c,x,y,a,b=a){for(let j=-b;j<=b;j++){let w=Math.round(a*Math.sqrt(1-(j/b)**2));line(c,x-w,y+j,x+w,y+j)}}
  let seed=0;for(let ch of name)seed=(seed*37+ch.codePointAt(0))>>>0;
  const G=['#572534','#a85224','#e88b26','#ffd158','#fff29f','#fffdec'],S=['#172855','#4a5192','#707ec3','#97c9ef','#cefaff','#ffffff'],
    colors=[['#301656','#5722a0','#9042f1','#bf83ff','#e2c1ff','#fff1ff'],['#202462','#3243b3','#4169eb','#66baff','#a5f1ff','#fff'],['#072c46','#04616d','#12a198','#42dfbc','#96ffd9','#faffff'],['#550d36','#962352','#e13448','#ff7458','#ffd098','#fffbe1'],['#460e48','#8e2571','#e5489a','#ff80c4','#ffc8ef','#fff8ff'],G,S];
  let C=colors[seed%5],M=S;
  if(/황금|금조각|금관|금반지|금두꺼비/.test(name))M=G;
  if(/마령|적혈|적영|홍접/.test(name))C=colors[3];
  if(/용마|진월|청월|청일|천룡/.test(name))C=colors[1];
  if(/용천|용랑|흑령|흑염|진일/.test(name))C=colors[0];
  if(/녹염|신수|귀문|여의주/.test(name))C=colors[2];
  if(/금홍|황염/.test(name))C=G;
  const dark='#161127',white='#ffffed';
  function gem(x,y,r,c=C){
    fill(c[0],x,y-r-1,x+r+1,y,x,y+r+1,x-r-1,y);
    fill(c[2],x,y-r,x+r,y,x,y+r,x-r,y);
    fill(c[4],x,y-r,x,y+1,x-r,y);
    fill(c[3],x,y-r,x+r,y,x,y);
    line(c[1],x+1,y+r-1,x+r,y);line(c[5],x-r+1,y,x,y-r+1);put(x,y,white)
  }
  function shaft(){
    line(G[0],4,31,25,10,26,10,5,32);
    line(G[3],3,30,24,9);line(G[2],4,30,24,10);line(S[0],4,31,24,11);
    for(let j=5;j<22;j+=4)line(C[2],j,34-j,j+1,35-j);
    gem(5,30,2,G)
  }
  if(/구슬|보주|정수|열매|혈청|심단|조각|신묘|령$|령\d성|영요광석|벽옥|마옥석|신수|정석|가루/.test(name)){
    if(name==='한가위옥구슬')C=G;
    oval(C[0],17,18,12);oval(C[2],17,17,11);oval(C[1],18,16,9);oval(C[3],16,15,8);
    oval(C[2],18,17,7);line(C[4],9,17,14,14,18,19,23,13,25,17);line(C[3],10,24,15,26,22,25,26,21);
    oval(C[4],13,12,4,3);oval(white,13,11,2,1);put(19,10,white);line(C[4],22,26,26,22);
    if(name!=='한가위옥구슬'){line(G[3],5,22,9,27,18,30,26,27,30,22);gem(18,28,2,G)}
  }else if(/상자/.test(name)){
    fill(C[0],4,12,8,7,28,7,32,12,32,29,4,29);
    fill(C[2],5,12,9,8,27,8,31,12,31,27,5,27);
    for(let y of [8,17,26]){line(G[1],5,y+1,31,y+1);line(G[4],5,y,31,y)}
    for(let x of [8,26]){line(G[2],x,8,x,28,x+2,28,x+2,8);line(G[4],x,8,x,26)}
    line(C[4],11,11,25,11);gem(18,18,5,G);gem(18,18,3,C)
  }else if(/비급|연마권|부적|파편/.test(name)){
    fill(G[1],12,4,32,9,24,31,4,26);fill(G[4],13,6,30,9,23,29,5,26);
    for(let i=0;i<4;i++)line(G[1],14-i,9+3*i,23-i,11+3*i);
    line(C[2],8,16,27,21,26,22,8,17);gem(17,19,4,C);
    for(let x of [3,11]){let y=x===3?25:4;line(C[0],x,y,x+20,y+5,x+20,y+8,x,y+3,x,y);line(C[3],x,y+1,x+20,y+6);gem(x+20,y+6,2,G)}
  }else if(/투구|천관|신관|신모|모자|왕관|금관|갓|머리|두건|익관|화관|마관|복면|장식/.test(name)){
    let m=/금|왕관/.test(name)?G:C;
    fill(m[0],6,29,6,14,12,9,18,6,25,9,30,14,30,29,24,26,23,18,13,18,12,26);
    fill(m[2],7,25,8,13,17,7,27,12,29,25,25,22,24,17,12,17,11,22);
    fill(m[3],10,15,13,10,18,8,15,14);line(m[4],10,14,14,10,17,9);
    for(let s of [-1,1]){
      let f=x=>18+x*s;
      fill(G[1],18,18,f(12),13,f(16),5,f(12),18,f(6),20,f(5),28,f(3),29,f(4),20);
      line(G[4],18,17,f(12),13,f(16),5);line(G[3],18,19,f(12),16,f(14),11);
      line(G[3],f(6),20,f(4),28);line(m[4],f(11),20,f(11),26);
      line(G[2],18,15,f(6),9,f(7),4);line(G[5],f(5),9,f(7),5)
    }
    gem(18,15,5,G);gem(18,15,3,M===G?colors[3]:C);line(G[4],18,20,18,24)
  }else if(/갑주|연갑|갑옷|신복|의복|망토|용갑|배갑|장견|신부|활복|도복|도포|치마|장삼|통옷|궁포|궁의|천의|천예|쾌자|답호|신의|흑의|흑예|창의|창예|암의|암예|마옥갑|마옥포|불괴갑|군화|신발/.test(name)){
    fill(C[1],12,5,18,10,24,5,29,11,24,20,28,31,18,28,8,31,12,19,6,10);
    for(let s of [-1,1]){
      let f=x=>18+s*x;
      fill(C[2],f(1),12,f(6),6,f(9),11,f(5),18,f(1),20);
      fill(C[3],f(2),12,f(6),7,f(8),11,f(6),13);
      fill(C[1],f(6),8,f(11),7,f(15),4,f(13),10,f(16),16,f(9),20,f(7),15);
      line(G[3],f(1),11,f(6),4,f(9),5);line(G[3],f(6),9,f(12),8,f(15),5);
      line(G[4],f(7),11,f(12),10,f(15),14);line(C[4],f(9),14,f(13),13);
      line(G[2],f(8),17,f(15),15);line(G[3],18,18,f(7),14);
      line(C[3],f(4),22,f(7),28);line(G[3],18,28,f(9),30);
      line(G[4],18,20,f(6),19);line(G[2],18,22,f(6),21)
    }
    gem(18,14,3,G);gem(18,21,2,C)
  }else if(/반지|팔찌|염주|깍지|선류|손목|토시|보호대|투수|수포|천수|장갑|노리개/.test(name)){
    let m=/흑|마령/.test(name)?S:G;
    oval(m[0],17,20,11,11);oval(m[2],17,19,11,10);oval(m[4],17,20,10,9);oval(m[1],17,19,8,8);oval(null,17,20,7,7);
    line(m[5],7,19,8,15,12,12);line(m[5],20,28,24,26,26,23);
    for(let d of [-1,1]){gem(18+7*d,12,3,m);gem(18+10*d,17,2,C)}
    gem(18,10,7,m);gem(18,10,5,C);put(15,8,white)
  }else if(/궁|강노|팔노|사노|구노|신노|혈노/.test(name)){
    line(S[3],4,9,27,32);line(G[1],3,10,10,7,19,8,28,17,28,25,26,32);line(G[4],3,9,10,6,20,7,29,16,30,24,26,32);
    line(C[2],6,8,15,3,25,6,32,18,28,30);line(C[3],12,6,18,5,24,8,30,15,29,21);
    line(S[4],7,28,29,6);fill(G[4],25,6,33,2,30,10,29,6);gem(23,12,3,C)
  }else if(/접선|혈선|홍선|은성선|진산선/.test(name)){
    fill(G[2],4,16,8,8,18,4,26,5,32,12,29,22,17,28);
    fill(C[2],5,15,9,9,17,5,26,6,31,12,28,21,15,25);
    for(let [x,y] of [[5,15],[9,9],[16,5],[22,5],[28,8],[31,14],[28,21]])line(G[4],11,28,x,y);
    gem(11,27,3,G);line(C[3],10,30,5,33)
  }else if(/겸|낫|극|기창|환창|진산창/.test(name)){
    shaft();fill(C[2],9,8,18,4,25,6,30,3,29,9,32,16,30,26,28,17,22,11,18,8);
    line(M[4],9,8,18,4,25,6,30,3);line(M[3],29,8,32,16,30,26);
    line(C[4],13,7,19,6,23,8,29,14,30,20);gem(24,10,4,G);gem(24,10,2,C);
  }else if(/봉|신장|팔장|사장|구장|환장|혈장|영장|방망이|무령|뿔|나무|영포|진산장|피리|지옥구편|팔편/.test(name)){
    shaft();line(G[4],13,14,14,20,21,23,23,22);gem(18,17,3,G);
    for(let s of [-1,1]){let f=x=>23+s*x;fill(G[2],22,17,f(8),14,f(10),6,f(5),10,f(5),14);line(G[4],22,17,f(8),14,f(10),6)}
    gem(23,11,7,G);gem(23,11,5,C);put(23,2,white);
  }else{
    shaft();
    let b=/용|진일|월아|천지|혈|영검/.test(name)?1:0;
    fill(M[1],9,20,23,6,33,2,29,13,15,26);
    fill(M[3],10,20,23,7,33,2,17,18,14,23);
    fill(C[2],13,22,33,2,27,12,15,25);
    line(M[5],10,20,24,6,33,2);line(M[4],16,24,29,11,33,2);
    line(C[4],14,21,24,11,30,6);
    if(b){line(C[3],11,17,16,9,20,10,23,5);line(G[3],13,19,20,15,19,19,24,18);gem(17,18,2,G)}
    fill(G[1],4,15,11,18,18,25,21,32,15,28,12,24,7,21);
    line(G[4],4,15,11,18,18,25,21,32);line(G[2],5,18,11,21,16,26,18,31);
    gem(12,23,4,G);gem(12,23,2,C);gem(4,31,2,C);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let v=paint[y][x];
    if(!v&&(paint[y-1]?.[x]||paint[y+1]?.[x]||paint[y][x-1]||paint[y][x+1]))v=dark;
    if(v){ctx.fillStyle=v;ctx.fillRect(x,y,1,1)}
  }
  const url=canvas.toDataURL();artwork.set(name,url);return url;
}
