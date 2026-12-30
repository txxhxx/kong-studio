// 크레용 브러시. 좌표는 400x400, 결과는 N x N 투명 캔버스. 작게 쓸 때는 window.DOODLE_N을 줄이면 결이 굵어진다
const N=window.DOODLE_N||1024,S=N/400,Q=Math.max(.5,S/2.56);let seed=1;
const R=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const J=a=>(R()-.5)*2*a;
function noise(cell){const m=Math.ceil(N/cell)+2,v=new Float32Array(m*m).map(R),o=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const X=x/cell,Y=y/cell,i=X|0,j=Y|0,f=X-i,h=Y-j,u=f*f*(3-2*f),w=h*h*(3-2*h),k=j*m+i;
  o[y*N+x]=(v[k]*(1-u)+v[k+1]*u)*(1-w)+(v[k+m]*(1-u)+v[k+m+1]*u)*w}return o}
const nx=noise(7*Q),ny=noise(7*Q),mx=noise(34*Q),my=noise(34*Q),g1=noise(Math.max(1.6,2.6*Q)),g2=noise(6*Q);
let out;
// 레이어 하나: 그린 뒤 가장자리를 떨고(rough) 종이결로 긁어낸다(grain)
function layer(fn,rough=5,grain=.35){rough*=Q*(Q<1?1.25:1);const c=new OffscreenCanvas(N,N),g=c.getContext('2d',{willReadFrequently:true});
 g.setTransform(S,0,0,S,0,0);g.lineCap=g.lineJoin='round';fn(g);
 const s=g.getImageData(0,0,N,N),d=new ImageData(N,N),a=s.data,b=d.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;
  const X=Math.max(0,Math.min(N-1,x+((nx[i]-.5)*2.4+(mx[i]-.5)*1.6)*rough|0)),Y=Math.max(0,Math.min(N-1,y+((ny[i]-.5)*2.4+(my[i]-.5)*1.6)*rough|0));
  const k=(Y*N+X)*4;if(!a[k+3])continue;const p=g1[i]*.65+g2[i]*.35,t=(p-grain)*9;
  const al=a[k+3]*Math.max(0,Math.min(1,t+.5));const l=(p-.5)*22;
  b[i*4]=a[k]+l;b[i*4+1]=a[k+1]+l;b[i*4+2]=a[k+2]+l;b[i*4+3]=al>95?Math.min(255,al*1.25):0}
 g.setTransform(1,0,0,1,0,0);g.putImageData(d,0,0);out.drawImage(c,0,0)}
// 점 → 손떨림 있는 곡선
function curve(p,closed=true,w=1.6){const o=[],n=p.length,q=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
 const ph=R()*9,ph2=R()*9;let s=0;
 for(let i=0;i<(closed?n:n-1);i++){const[a,b,c,d]=[q(i-1),q(i),q(i+1),q(i+2)],m=Math.max(3,Math.hypot(c[0]-b[0],c[1]-b[1])/4|0);
  for(let k=0;k<m;k++){const t=k/m,f=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);s+=.33;
   o.push([f(0)+Math.sin(s+ph)*w,f(1)+Math.sin(s*1.3+ph2)*w])}}
 if(!closed)o.push(p[n-1]);return o}
// 각진 도형: 모서리는 살리고 변만 삐뚤게
function poly(p,w=1.8,closed=true){const o=[];for(let i=0;i<p.length-(closed?0:1);i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(2,l/9|0),bow=J(2.2);
  for(let k=0;k<m;k++){const t=k/m,e=Math.sin(t*Math.PI)*bow;o.push([a[0]+(b[0]-a[0])*t+J(w*.5)-(b[1]-a[1])/l*e,a[1]+(b[1]-a[1])*t+J(w*.5)+(b[0]-a[0])/l*e])}}
 if(!closed)o.push(p.at(-1));return o}
const oval=(x,y,rx,ry=rx,rot=0,k=.05)=>curve([...Array(9)].map((_,i)=>{const t=i/9*6.283,q=1+J(k),a=Math.cos(t)*rx*q,b=Math.sin(t)*ry*q;return[x+a*Math.cos(rot)-b*Math.sin(rot),y+a*Math.sin(rot)+b*Math.cos(rot)]}),true,.5);
const P=(p,c=true)=>{const o=new Path2D;p.forEach((v,i)=>i?o.lineTo(...v):o.moveTo(...v));if(c)o.closePath();return o};
// 크레용 한 획: 심 + 결 여러 가닥
function line(g,p,col,w,c=false){g.strokeStyle=col;g.globalAlpha=1;g.lineWidth=w*.8;g.stroke(P(p,c));const n=Math.max(2,w/2.4|0);
 for(let b=0;b<n;b++){const o=(b/(n-1)-.5)*w,ph=R()*9;g.lineWidth=1.3+R()*1.6;g.globalAlpha=.5+R()*.5;g.stroke(P(p.map((v,i)=>[v[0]+o*.7+Math.sin(i*.4+ph)*.8,v[1]+o*.7+Math.cos(i*.3+ph)*.8]),c))}g.globalAlpha=1}
// 지그재그 채색
function hatch(g,sh,col,ang,gap,w,keep=1){const xs=sh.map(v=>v[0]),ys=sh.map(v=>v[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,r=Math.hypot(Math.max(...xs)-cx,Math.max(...ys)-cy)+8;
 g.save();g.clip(P(sh));g.translate(cx,cy);g.rotate(ang);let run=[],f=1;
 for(let y=-r;y<r;y+=gap*(.6+R()*.8)){if(R()>keep){if(run.length>1)line(g,curve(run,false,.8),col,w);run=[];continue}run.push([f*r*(.85+R()*.2),y+J(3)]);f=-f}
 if(run.length>1)line(g,curve(run,false,.8),col,w);g.restore()}
function body(sh,base,c2,c3,ang=-.7,o={}){layer(g=>{g.fillStyle=base;g.fill(P(sh));line(g,sh,base,o.rim||7,true)},o.rough||5,.17);
 if(c2)layer(g=>hatch(g,sh,c2,ang,o.gap||15,o.w||7,.86),4,.42);if(c3)layer(g=>hatch(g,sh,c3,ang+.14,(o.gap||15)*2.1,(o.w||7)*.7,.7),4,.46)}
const ink=(p,col,w=6,c=false,gr=.24)=>layer(g=>line(g,p,col,w,c),3,gr);
const dab=(sh,col,gr=.16)=>layer(g=>{g.fillStyle=col;g.fill(P(sh))},3,gr);
const arc=(x,y,r,a,b,ry=r)=>curve([...Array(6)].map((_,i)=>{const t=a+(b-a)*i/5;return[x+Math.cos(t)*r,y+Math.sin(t)*ry]}),false,.5);
const cheek=(x,y,c,r=15)=>layer(g=>hatch(g,oval(x,y,r,r*.68),c,-.6,6,4),3,.34);
const K='#171412',W='#fffdf5',PI=Math.PI;

// [id, 이름, 표정, 몸, 얼굴]
const M=[
['bomb','밤','발끈',()=>{ // 치켜뜬 짝눈 + 이 악물기
 ink(curve([[212,112],[216,82],[240,66],[262,72]],false),'#c98a4b',13);ink(curve([[214,104],[222,80],[244,70]],false),'#8a5526',4);
 body(poly([[272,18],[286,44],[316,30],[306,60],[338,74],[304,84],[310,116],[284,96],[258,112],[262,80],[234,62],[266,52]]),'#ff4a12','#ff8a00',null,.4,{gap:10});dab(oval(286,68,19,16),'#ffe52e');
 body(poly([[166,104],[250,104],[254,142],[162,142]]),'#8b8f9c','#c3c7d2',null,.1);
 body(oval(200,246,126,122),'#34323c','#55525f','#74707f',-.75);
 },()=>{
 dab(oval(154,232,29,30),W);dab(oval(246,232,25,26),W);dab(oval(164,238,11,12),K);dab(oval(238,238,10,11),K);
 ink(poly([[112,188],[182,216]],1,false),'#ff4a12',11);ink(poly([[288,186],[220,216]],1,false),'#ff4a12',11);
 dab(curve([[158,284],[200,276],[244,284],[242,310],[200,316],[160,310]]),W);ink(poly([[160,296],[176,288],[188,304],[202,289],[216,304],[228,288],[243,298]],1,false),K,4)}],
['bubble-wrap','팝팝','깜짝',()=>{ // 점처럼 줄어든 동공 + 동그란 입
 const c=['#7fd0ff','#b5e6ff','#4fb0f2'];
 for(const s of[oval(122,74,38),oval(278,74,38),oval(92,262,30,44,.5),oval(308,262,30,44,-.5),oval(154,350,36,30),oval(246,350,36,30),oval(200,280,88,82),oval(200,146,112,98)])body(s,...c,-.5);
 layer(g=>{for(const[x,y,r]of[[118,72,16],[282,72,16],[118,116,12],[284,120,12],[142,86,11],[172,72,13],[208,66,11],[240,76,13],[266,96,10],[104,150,11],[298,156,10],[154,268,15],[190,258,12],[226,268,15],[172,300,14],[210,302,16],[246,300,12],[190,336,12],[90,262,12],[310,262,12],[150,350,13],[250,350,13]])line(g,oval(x,y,r),'#1e7fd6',4,true)},2.5,.3);
 },()=>{
 dab(oval(156,146,29,32),W);dab(oval(246,146,32,34),W);dab(oval(158,148,7),K);dab(oval(244,148,7),K);
 dab(oval(201,204,15,20),'#c2183c');dab(oval(202,212,8,8),'#ff7d92');cheek(112,186,'#ff6f9f');cheek(290,188,'#ff6f9f')}],
['bullet','불릿','조준 윙크',()=>{ // 한쪽 감고 한쪽 크게 + 삐딱한 입
 body(poly([[22,142],[84,152],[84,218],[56,262],[22,258]]),'#5d6478','#8a92a8',null,.2);
 body(poly([[312,150],[384,146],[386,192],[312,194]]),'#4b5164','#7a8298',null,.1);
 body(poly([[118,214],[168,216],[158,302],[108,298]]),'#4b5164','#7a8298',null,.6);
 body(poly([[214,214],[272,212],[304,288],[254,306]]),'#5d6478','#8a92a8',null,.6);body(poly([[246,284],[300,264],[312,292],[258,314]]),'#ff2338','#ff6a5e',null,.2,{gap:10});
 body(poly([[120,92],[214,88],[234,124],[108,126]]),'#4b5164','#7a8298',null,.2);
 body(poly([[74,122],[322,116],[328,214],[72,226]]),'#c4cbda','#eef2fa','#99a3ba',.08);
 ink(arc(190,226,25,.1,PI-.1,24),'#4b5164',6);
 ink(poly([[352,152],[353,188]],1,false),'#c4cbda',5);ink(poly([[368,152],[369,188]],1,false),'#c4cbda',5);
 for(const x of[282,298,314])ink(poly([[x,134],[x-8,164]],1,false),'#4b5164',7);
 },()=>{
 ink(curve([[92,164],[112,148],[134,162]],false),K,8);
 dab(oval(222,162,29,28),W);dab(oval(225,164,16,17),K);dab(oval(231,157,6),W);
 dab(oval(166,206,12,11),'#ff5d7c');ink(curve([[134,190],[156,199],[184,182]],false),K,7)}],
['daisy','데이지','빵 터짐',()=>{ // ^ ^ + 활짝 벌린 입
 ink(curve([[200,250],[208,310],[198,384]],false),'#17a53a',22);body(curve([[208,340],[244,296],[296,292],[272,340],[222,360]]),'#22c04a','#7be04b',null,-.5);
 const ps=[...Array(8)].map((_,i)=>{const t=i*PI/4+.2;return oval(200+Math.cos(t)*92,158+Math.sin(t)*92,48+J(4),36+J(4),t)});
 layer(g=>ps.forEach(p=>line(g,p,'#ff7ab8',15,true)),6,.2);ps.forEach((p,i)=>body(p,'#fffaf2','#ffd3e6',null,i*PI/4+.2,{gap:17,w:4,rim:3}));
 body(oval(200,158,68,65),'#ffd21a','#ffb000','#fff07a',-.6);
 },()=>{
 ink(curve([[150,152],[164,132],[180,150]],false),K,8);ink(curve([[220,150],[236,130],[252,151]],false),K,8);
 dab(curve([[164,168],[200,174],[238,167],[230,200],[200,212],[172,200]]),'#8c1230');dab(oval(202,200,20,10),'#ff6e86');cheek(146,176,'#ff7a2e',12);cheek(256,176,'#ff7a2e',12)}],
['diamond','다이아','반짝 우쭐',()=>{ // 별눈 + 뽐내는 미소
 const sh=poly([[104,76],[296,72],[374,158],[202,362],[26,162]]);body(sh,'#8fe9f5','#d8fbff','#4ccbe8',-.9);
 dab(poly([[104,78],[152,78],[112,154],[32,160]]),'#d6faff',.34);dab(poly([[300,164],[370,160],[214,340]]),'#36b4e4',.38);dab(poly([[200,76],[246,76],[290,150]]),'#ff9fe0',.42);dab(poly([[40,170],[108,168],[170,300]]),'#c3a6ff',.4);
 layer(g=>{line(g,sh,'#1487c9',8,true);for(const p of[[[28,162],[372,158]],[[104,78],[112,160],[152,76],[200,158],[246,74],[290,158],[296,74]],[[110,264],[196,352]],[[292,250],[208,352]]])line(g,poly(p,1.5,false),'#1487c9',5)},3,.27);
 },()=>{
 const star=(x,y,r)=>poly([...Array(10)].map((_,i)=>{const t=-PI/2+i*PI/5+.1,q=i%2?r*.46:r;return[x+Math.cos(t)*q,y+Math.sin(t)*q]}),.6);
 for(const x of[148,252]){dab(oval(x,200,33,33),K);dab(star(x,200,26),'#ffe02e');}
 dab(curve([[176,240],[200,246],[230,236],[220,262],[200,270],[184,260]]),'#d81e5b');dab(curve([[182,243],[202,248],[224,241],[218,252],[190,254]]),W);
 for(const[x,y,r]of[[354,74,22],[52,90,15]])dab(poly([[x,y-r],[x+r*.25,y-r*.25],[x+r,y],[x+r*.25,y+r*.25],[x,y+r],[x-r*.25,y+r*.25],[x-r,y],[x-r*.25,y-r*.25]],.5),'#ffe02e')}],
['glass','글라스','울먹',()=>{ // 그렁그렁한 큰 눈 + 물결 입
 ink(curve([[200,84],[196,56],[212,34]],false),'#22b04a',8);body(oval(182,52,18,10,.5),'#4fd05a',null,null);
 for(let i=0;i<5;i++)dab(oval(222+Math.cos(i*1.257)*14,30+Math.sin(i*1.257)*14,11),'#ff6fa5');dab(oval(222,30,7),'#ffe02e');
 body(oval(94,266,24,42,.5),'#2fc6c0','#8df0e4',null);body(oval(306,266,24,42,-.5),'#2fc6c0','#8df0e4',null);body(oval(158,364,28,20),'#2fc6c0','#8df0e4',null);body(oval(242,364,28,20),'#2fc6c0','#8df0e4',null);
 body(curve([[202,76],[226,128],[286,192],[308,266],[274,340],[200,360],[126,340],[92,266],[116,192],[178,128]]),'#48d9cf','#a8f7ea','#17aeb4',-1);
 ink(curve([[132,212],[146,186],[164,166]],false),W,10);
 },()=>{
 for(const[x,r]of[[152,33],[250,36]]){dab(oval(x,246,r,r+3),K);dab(oval(x-9,234,12,13),W);dab(oval(x+11,256,7),W);ink(arc(x,250,r-7,.5,PI-.5),'#5cc8ff',7)}
 ink(poly([[118,206],[150,194]],1,false),K,6);ink(poly([[284,204],[250,192]],1,false),K,6);
 ink(curve([[176,300],[187,291],[199,301],[211,291],[224,301]],false),K,6);dab(curve([[290,282],[304,306],[292,322],[278,308]]),'#2f8dff');ink(arc(291,306,7,1.8,3.2),W,3)}],
['goldbar','골드','거만한 곁눈질',()=>{ // 반쯤 내린 눈꺼풀 + 옆 눈 + 금니
 body(poly([[88,118],[312,114],[338,160],[62,164]]),'#fff06a','#fffbc0',null,.1);
 const f=poly([[64,162],[336,158],[378,296],[22,300]]);body(f,'#ffc20a','#ffe14a','#f08c00',-.35);
 layer(g=>{line(g,f,'#d96a00',7,true);line(g,poly([[64,162],[88,118],[312,114],[336,158]],1.5,false),'#d96a00',6)},3,.28);
 ink(poly([[156,138],[244,136]],1.5,false),'#d96a00',5);
 },()=>{
 for(const x of[142,250]){dab(oval(x,216,32,27),W);dab(oval(x+16,222,11,13),K);dab(curve([[x-36,216],[x-30,190],[x,182],[x+30,188],[x+36,212],[x,211]]),'#f08c00',.14);ink(curve([[x-35,215],[x,211],[x+36,212]],false),K,6)}
 dab(curve([[168,262],[200,268],[246,246],[238,272],[204,284],[178,276]]),W);ink(curve([[162,260],[200,268],[252,240]],false),K,6);dab(poly([[208,268],[223,262],[225,277],[210,281]],.5),'#ff9d00')}],
['lego','블록','이 다 보이게 씩',()=>{ // 네모 짝눈 + 블록 이빨
 for(const[x,y,c,d]of[[120,72,'#ff2b2b','#ff7a5a'],[204,58,'#1e54ff','#6c98ff'],[286,74,'#ffd21a','#fff07a']])body(poly([[x-30,y-14],[x+30,y-16],[x+31,y+28],[x-31,y+28]]),c,d,null,.2);
 body(poly([[66,92],[202,90],[200,214],[64,216]]),'#ff2b2b','#ff6a4a','#d0101e',-.6);body(poly([[202,90],[338,94],[336,214],[200,214]]),'#1e54ff','#5b8aff','#0b36cf',-.9);
 body(poly([[64,216],[166,214],[168,342],[66,340]]),'#ffd21a','#fff07a','#ffae00',-.7);body(poly([[166,214],[336,214],[334,340],[168,342]]),'#12b551','#5fe07a','#078a3c',-.5);
 },()=>{
 dab(poly([[96,130],[164,126],[168,192],[98,196]]),W);dab(poly([[238,142],[292,144],[290,194],[236,192]]),W);dab(poly([[130,150],[158,148],[160,180],[132,182]],1),K);dab(poly([[244,150],[262,150],[262,170],[244,170]],1),K);
 const m=poly([[104,238],[298,234],[284,304],[122,308]]);dab(m,W);layer(g=>{line(g,m,K,7,true);line(g,poly([[112,272],[290,269]],1,false),K,5);for(const x of[142,178,214,250])line(g,poly([[x,238],[x+2,304]],1,false),K,4)},2.5,.24)}],
['lightning','볼트','찌릿',()=>{ // > < + 지그재그 입
 body(poly([[172,222],[262,218],[232,276],[284,274],[176,392],[200,312],[146,314]]),'#d8ff1f','#f6ff9a','#9be000',-1);
 const c=curve([[62,246],[30,204],[56,158],[92,148],[110,84],[172,56],[224,84],[284,76],[318,128],[364,152],[374,208],[334,246],[200,250]]);
 layer(g=>line(g,c,'#5b4bff',17,true),6,.2);body(c,'#f7f7ff','#c9cdff',null,-.3,{gap:20,w:6,rim:3});
 },()=>{
 ink(poly([[122,142],[158,164],[120,184]],1,false),K,10);ink(poly([[276,140],[238,164],[278,184]],1,false),K,10);
 ink(poly([[164,212],[178,198],[190,216],[204,199],[216,216],[230,200],[240,212]],1,false),K,7);cheek(100,206,'#ffb300',15);cheek(300,206,'#ffb300',15);
 ink(poly([[18,120],[36,104],[34,88],[52,72]],1,false),'#d8ff1f',8);ink(poly([[382,112],[362,96],[368,80],[348,62]],1,false),'#d8ff1f',8)}],
['porcelain-vase','밍','명상 중',()=>{ // 내리감은 눈 + 속눈썹
 const c=curve([[136,44],[264,42],[272,64],[246,82],[250,112],[318,158],[344,232],[312,312],[258,346],[262,370],[140,372],[144,346],[88,312],[56,232],[82,158],[150,112],[154,82],[128,64]]);
 layer(g=>line(g,c,'#123bd6',15,true),5,.2);body(c,'#f8fbff','#d3e2ff',null,-.6,{gap:22,w:6,rim:3});
 layer(g=>{g.fillStyle='#123bd6';for(const y of[60,350])line(g,curve([[y<99?136:148,y],[200,y+5],[y<99?264:252,y]],false),'#123bd6',9);line(g,curve([[150,116],[200,126],[250,116]],false),'#123bd6',7);
  for(const x of[166,189,212,235])line(g,poly([[x,88],[x-3,106]],1,false),'#123bd6',6);
  for(const[x,y,r]of[[200,314,17],[92,252,14],[308,250,14]]){for(let i=0;i<5;i++)g.fill(P(oval(x+Math.cos(i*1.257-1.57)*r,y+Math.sin(i*1.257-1.57)*r,r*.62)));}
  for(const p of[[[104,186],[122,164],[150,152]],[[296,186],[278,164],[250,152]],[[112,276],[132,304],[166,314]],[[288,276],[268,304],[234,314]]]){line(g,curve(p,false),'#123bd6',5);const[q]=[p[1]];g.fill(P(oval(q[0]+7,q[1]+9,10,5,.8)));g.fill(P(oval(q[0]-8,q[1]-6,10,5,.8)))}},3,.24);
 dab(oval(200,314,7),'#ffd21a');dab(oval(92,252,6),'#ffd21a');dab(oval(308,250,6),'#ffd21a');
 },()=>{
 for(const x of[156,244]){ink(arc(x,212,23,.15,PI-.15,17),'#0a1c70',7);for(const d of[-15,0,15])ink(poly([[x+d,d?224:229],[x+d*1.45,d?235:242]],.5,false),'#0a1c70',4)}
 ink(arc(200,250,13,.2,PI-.2,9),'#0a1c70',6);dab(oval(200,170,6,9),'#ff3a4e')}],
['mochi','모찌','냠냠 ω',()=>{ // 콩알 눈 멀찍이 + ω 입
 body(curve([[142,146],[166,84],[206,36],[240,82],[266,146],[204,164]]),'#ff2f45','#ff7467','#d00c2c',-.9);
 layer(g=>{for(const[x,y]of[[200,70],[180,100],[218,98],[198,122],[238,124],[166,130]]){g.fillStyle='#ffe98a';g.fill(P(oval(x,y,4,7,.2)))}},2,.12);
 const c=curve([[38,262],[66,186],[134,138],[200,144],[268,138],[338,188],[364,266],[330,334],[200,352],[72,334]]);
 layer(g=>line(g,c,'#ff8fb6',16,true),6,.2);body(c,'#fff8f3','#ffdbe4',null,-.4,{gap:21,w:7,rim:3});
 },()=>{
 dab(oval(112,236,10,13),K);dab(oval(290,236,10,13),K);ink(curve([[162,250],[166,268],[184,270],[200,250],[216,270],[234,268],[240,250]],false),K,7);
 cheek(92,276,'#ff5c93',26);cheek(310,276,'#ff5c93',26);dab(oval(252,276,8,6),'#ff2f45')}],
['mello','멜로지','스르르 졸림',()=>{ // 짝짝이로 감기는 눈 + 침
 const c=poly([[118,62],[284,58],[312,84],[362,316],[336,350],[64,354],[38,320],[90,88]],2.4);body(c,'#b78bff','#d9c0ff','#8a4df5',-.5);
 dab(curve([[124,72],[280,70],[296,104],[292,146],[110,150],[104,106]]),'#efe2ff',.28);
 dab(curve([[164,112],[176,92],[200,82],[226,92],[238,112]]),'#ff5fae');dab(poly([[168,116],[236,116],[226,138],[178,138]],1),'#8a4df5');dab(oval(200,79,7),'#ff2f45');
 },()=>{
 ink(curve([[110,236],[138,246],[168,236]],false),'#2a1155',8);
 dab(oval(262,232,31,28),W);dab(oval(260,244,12,12),'#2a1155');dab(curve([[226,234],[232,206],[262,198],[292,206],[298,232],[262,238]]),'#8a4df5',.12);ink(curve([[228,234],[262,239],[298,232]],false),'#2a1155',7);
 dab(oval(200,286,17,12),'#5a1470');dab(curve([[210,290],[219,312],[213,328],[203,314]]),'#7fe0ff');
 ink(poly([[326,60],[350,58],[328,84],[354,82]],1,false),'#b78bff',7);ink(poly([[362,24],[380,22],[364,42],[384,40]],1,false),'#b78bff',6)}],
];
function draw(body,face,s){seed=s;const c=document.createElement('canvas');c.width=c.height=N;out=c.getContext('2d');body();face();return c}

// ── 색과 표정 변형 ──
// 얼굴 자리: 중심x, 눈높이, 눈 사이 절반, 크기
const AT={bomb:[200,236,46,1.15],'bubble-wrap':[200,150,48,1.05],bullet:[168,160,46,.85],daisy:[200,150,30,.74],diamond:[200,202,50,1],glass:[200,250,46,1.05],goldbar:[200,214,58,1],lego:[200,172,58,1.25],lightning:[200,160,58,1.1],'porcelain-vase':[200,212,48,1.05],mochi:[200,232,64,1.2],mello:[200,224,60,1.2]};
const mouthD=(x,y,s)=>{dab(curve([[x-32*s,y],[x,y+5*s],[x+32*s,y],[x+22*s,y+27*s],[x,y+35*s],[x-22*s,y+27*s]]),'#8c1230');dab(oval(x,y+26*s,16*s,8*s),'#ff6e86')};
const blush=(x,y,d,s)=>{cheek(x-d-24*s,y+30*s,'#ff5c93',15*s);cheek(x+d+24*s,y+30*s,'#ff5c93',15*s)};
const F={
 happy:(x,y,d,s,k)=>{for(const e of[-d,d])ink(curve([[x+e-17*s,y+8*s],[x+e,y-12*s],[x+e+17*s,y+8*s]],false),k,9*s);mouthD(x,y+26*s,s)},
 bean:(x,y,d,s,k)=>{for(const e of[-d,d])dab(oval(x+e,y,10*s,14*s),k);ink(arc(x,y+22*s,17*s,.2,PI-.2,13*s),k,8*s);blush(x,y,d,s)},
 love:(x,y,d,s,k)=>{for(const e of[-d,d]){const X=x+e,q=1.25*s;dab(curve([[X,y+22*q],[X-24*q,y-2*q],[X-16*q,y-18*q],[X,y-8*q],[X+16*q,y-18*q],[X+24*q,y-2*q]]),'#ff1f55')}mouthD(x,y+30*s,s*.8)},
 side:(x,y,d,s,k)=>{for(const e of[-d,d]){dab(oval(x+e,y,26*s,24*s),W);dab(oval(x+e-12*s,y+2*s,11*s,13*s),K)}ink(poly([[x-14*s,y+44*s],[x+20*s,y+40*s]],1,false),k,8*s)},
 dead:(x,y,d,s,k)=>{for(const e of[-d,d]){ink(poly([[x+e-15*s,y-15*s],[x+e+15*s,y+15*s]],1,false),k,9*s);ink(poly([[x+e+15*s,y-15*s],[x+e-15*s,y+15*s]],1,false),k,9*s)}dab(oval(x+12*s,y+50*s,11*s,16*s),'#ff5d7c');ink(poly([[x-26*s,y+38*s],[x+28*s,y+38*s]],1,false),k,8*s)},
 wow:(x,y,d,s,k)=>{for(const e of[-d,d]){dab(oval(x+e,y,28*s,30*s),W);dab(oval(x+e,y,9*s),K)}dab(oval(x,y+52*s,14*s,18*s),'#8c1230')},
 kiss:(x,y,d,s,k)=>{dab(oval(x-d,y,11*s,15*s),k);ink(poly([[x+d+14*s,y-13*s],[x+d-14*s,y],[x+d+14*s,y+12*s]],1,false),k,9*s);ink(curve([[x-6*s,y+26*s],[x+10*s,y+31*s],[x-2*s,y+38*s],[x+10*s,y+45*s],[x-6*s,y+50*s]],false),'#e01850',8*s);blush(x,y,d,s)},
 one:(x,y,d,s,k)=>{dab(oval(x,y,40*s,38*s),W);dab(oval(x+5*s,y+3*s,20*s,21*s),K);dab(oval(x+12*s,y-6*s,7*s),W);ink(arc(x,y+42*s,22*s,.15,PI-.15,13*s),k,8*s)},
 cool:(x,y,d,s,k)=>{for(const e of[-d,d])dab(poly([[x+e-30*s,y-18*s],[x+e+30*s,y-18*s],[x+e+22*s,y+18*s],[x+e-20*s,y+18*s]],1),K);ink(poly([[x-d,y-14*s],[x+d,y-14*s]],1,false),K,9*s);for(const e of[-d,d])ink(poly([[x+e-14*s,y+5*s],[x+e-2*s,y-9*s]],1,false),W,6*s);ink(curve([[x-20*s,y+38*s],[x+4*s,y+44*s],[x+28*s,y+30*s]],false),k,8*s)},
 cry:(x,y,d,s,k)=>{for(const e of[-d,d]){dab(curve([[x+e-10*s,y+6*s],[x+e+10*s,y+6*s],[x+e+13*s,y+60*s],[x+e-13*s,y+60*s]]),'#3f9dff');ink(arc(x+e,y-6*s,19*s,.1,PI-.1,14*s),k,9*s)}dab(oval(x,y+46*s,19*s,15*s),'#8c1230')},
 dizzy:(x,y,d,s,k)=>{for(const e of[-d,d]){dab(oval(x+e,y,27*s),W);ink(curve([...Array(14)].map((_,i)=>[x+e+Math.cos(i*.95)*i*1.65*s,y+Math.sin(i*.95)*i*1.65*s]),false,.2),K,5*s)}ink(curve([[x-26*s,y+44*s],[x-13*s,y+36*s],[x,y+46*s],[x+13*s,y+36*s],[x+26*s,y+44*s]],false),k,8*s)},
 buck:(x,y,d,s,k)=>{for(const e of[-d,d]){dab(oval(x+e,y,e<0?25*s:18*s),W);dab(oval(x+e+3*s,y,9*s),K)}ink(arc(x,y+26*s,28*s,.1,PI-.1,12*s),k,8*s);dab(poly([[x-13*s,y+38*s],[x+13*s,y+38*s],[x+12*s,y+59*s],[x-12*s,y+59*s]],.6),W);ink(poly([[x,y+40*s],[x,y+57*s]],.4,false),K,3*s)},
};
const KEEP=new Set(['#22b04a','#4fd05a','#ff6fa5','#ffe02e','#ff2f45','#ffe98a','#17a53a','#22c04a','#7be04b','#171412','#fffdf5']);
function hue(hex,deg){const[r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),x=Math.max(r,g,b),n=Math.min(r,g,b),l=(x+n)/2,d=x-n;if(!d)return hex;
 const s=d/(1-Math.abs(2*l-1)),h=((x===r?(g-b)/d:x===g?(b-r)/d+2:(r-g)/d+4)*60+deg+720)%360,f=k=>{const t=(k+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(t-3,9-t,1)))).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
// 몸 색만 바꾼다: 숫자는 색상 회전, 객체는 색 짝짓기
const recolor=(fn,v)=>eval('('+fn.toString().replace(/#[0-9a-f]{6}/g,c=>typeof v==='number'?(KEEP.has(c)?c:hue(c,v)):v[c]||c)+')');
const V=[
 ['bomb',{'#34323c':'#e8242f','#55525f':'#ff6a55','#74707f':'#b30d25'},'wow'],['bomb',{'#34323c':'#7a35f0','#55525f':'#a877ff','#74707f':'#4e12bd'},'cool'],['bomb',{'#34323c':'#2a2b33','#55525f':'#4c4e5c','#74707f':'#6b6d80'},'dizzy','#fffdf5'],
 ['bubble-wrap',130,'love'],['bubble-wrap',-85,'happy'],['bubble-wrap',210,'bean'],['bubble-wrap',55,'side'],
 ['bullet',{'#c4cbda':'#ff8a1c','#eef2fa':'#ffc15a','#99a3ba':'#e85f00','#5d6478':'#1c5cff','#4b5164':'#1746c9','#8a92a8':'#6f9bff','#7a8298':'#4d7dff'},'happy'],['bullet',{'#c4cbda':'#b9f23a','#eef2fa':'#e8ff9a','#99a3ba':'#7fc814','#5d6478':'#ff4fa0','#4b5164':'#e0287f','#8a92a8':'#ff9ccb','#7a8298':'#ff7ab8'},'buck'],
 ['daisy',{'#fffaf2':'#2f7bff','#ffd3e6':'#8fc0ff','#ff7ab8':'#b8ff2e'},'bean'],['daisy',{'#fffaf2':'#ff2d3d','#ffd3e6':'#ff8a70','#ff7ab8':'#c70d2a'},'wow'],['daisy',{'#fffaf2':'#b79bff','#ffd3e6':'#dccfff','#ff7ab8':'#ff9b3d','#ffd21a':'#ffb03a'},'kiss'],['daisy',{'#fffaf2':'#ff6fb5','#ffd3e6':'#ffb3d8','#ff7ab8':'#28b765'},'one'],
 ['diamond',165,'happy'],['diamond',-50,'cool'],['diamond',95,'kiss'],['diamond',-135,'dead'],
 ['glass',{'#48d9cf':'#3d9bff','#a8f7ea':'#a9d6ff','#17aeb4':'#1c6fe8','#2fc6c0':'#1c6fe8','#8df0e4':'#a9d6ff'},'one'],['glass',{'#48d9cf':'#ff9a2e','#a8f7ea':'#ffd08a','#17aeb4':'#f06f00','#2fc6c0':'#f06f00','#8df0e4':'#ffd08a'},'happy'],['glass',{'#48d9cf':'#ff7ac0','#a8f7ea':'#ffc4e2','#17aeb4':'#e8408f','#2fc6c0':'#e8408f','#8df0e4':'#ffc4e2'},'cry'],
 ['goldbar',{'#fff06a':'#e9edf5','#fffbc0':'#ffffff','#ffc20a':'#c3cad8','#ffe14a':'#eef1f8','#f08c00':'#929cb2','#d96a00':'#66708a'},'dead'],['goldbar',{'#fff06a':'#ffd0e6','#fffbc0':'#fff0f7','#ffc20a':'#ff8fc6','#ffe14a':'#ffc0de','#f08c00':'#f0609f','#d96a00':'#c92a74'},'love'],['goldbar',95,'buck'],
 ['lego',50,'cool'],['lego',-60,'happy'],['lego',180,'side'],
 ['lightning',{'#5b4bff':'#0d62e8','#f7f7ff':'#35b6ff','#c9cdff':'#8fdcff','#d8ff1f':'#ffd21a','#f6ff9a':'#fff07a','#9be000':'#ff9d00'},'happy'],['lightning',{'#5b4bff':'#e0287f','#f7f7ff':'#ff9ccb','#c9cdff':'#ffd0e6','#d8ff1f':'#ffe02e','#9be000':'#ffb000'},'bean'],['lightning',{'#5b4bff':'#3a3d4d','#f7f7ff':'#7d8399','#c9cdff':'#a5abc0','#d8ff1f':'#ff5a1f','#f6ff9a':'#ffb03a','#9be000':'#e02020'},'cry'],
 ['porcelain-vase',130,'love'],['porcelain-vase',-85,'bean'],['porcelain-vase',{'#123bd6':'#c22a10','#f8fbff':'#ff9a3d','#d3e2ff':'#ffc27a'},'dizzy'],
 ['mochi',{'#ff8fb6':'#2f9a34','#fff8f3':'#a4e24f','#ffdbe4':'#d3f58e'},'side'],['mochi',{'#ff8fb6':'#f08c00','#fff8f3':'#ffd83a','#ffdbe4':'#fff08a'},'love'],['mochi',{'#ff8fb6':'#3f1c10','#fff8f3':'#8a4a2a','#ffdbe4':'#b06e44'},'wow'],['mochi',{'#ff8fb6':'#6a2fe0','#fff8f3':'#c9a8ff','#ffdbe4':'#e4d3ff'},'dizzy'],
 ['mello',-105,'bean'],['mello',130,'wow'],['mello',-55,'dead'],['mello',75,'cry'],
];
