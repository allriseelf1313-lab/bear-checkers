// Draws the wings of night light (wear/wg47.webp): node wing47.cjs writes wing47.png, a preview r3.png and the places that twinkle.
const {chromium}=require('playwright'),fs=require('fs');const S=(process.env.OUT||__dirname)+'/';
(async()=>{const b=await chromium.launch(),p=await b.newPage();const o=await p.evaluate(()=>{
const W=820,H=1010,OX=-18,OY=8,Z=2,ROOT=534; // the left wing, then mirrored; the spine is at x 802
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
let seed=11;const R=()=>{seed=seed*16807%2147483647;return seed/2147483647};
// corner points; between two of them the line bulges by the third number, or follows a curve
const path=(pts,x)=>{x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<=pts.length;i++){const a=pts[i-1],q=pts[i%pts.length],k=q[2]||0,mx=(a[0]+q[0])/2,my=(a[1]+q[1])/2,dx=q[0]-a[0],dy=q[1]-a[1];if(q[3])x.bezierCurveTo(...q[3],q[0],q[1]);else x.quadraticCurveTo(mx+dy*k,my-dx*k,q[0],q[1])}x.closePath()};
const FN=[[74,172],[124,270],[198,362],[292,440],[402,500],[530,536]],HN=[[262,640],[236,716],[262,792]],HB=[[424,890],[508,900],[590,878],[660,828]];
const fore=[[800,520],[30,62,0,[690,300,390,96]],[...FN[0],.1],...FN.slice(1).map((v,i)=>[...v,-.22-i*.01]),[800,532,-.07]];
const hind=[[800,546],[...HN[0],0,[640,520,350,530]],[...HN[1],-.16],[...HN[2],-.2],[150,984,0,[276,868,226,946]],[336,856,0,[262,976,318,926]],[...HB[0],-.26],[...HB[1],-.28],[...HB[2],-.28],[...HB[3],-.28],[800,546,0,[716,740,752,630]]];
const P=k=>{const j=1-k;return[800*j**3+3*690*k*j*j+3*390*k*k*j+30*k**3,520*j**3+3*300*k*j*j+3*96*k*k*j+62*k**3]};
const[c,x]=mk(W*Z,H*Z);x.scale(Z,Z);x.translate(-OX,-OY);x.lineJoin=x.lineCap='round';
const glow=(col,bl,f)=>{x.save();x.shadowColor=col;x.shadowBlur=bl*Z;f();x.restore()};
const ALL=[hind,fore];
// 1 the light around it
for(const[col,bl,w,a]of[['#3fc4ee',36,9,.55],['#9a7cff',24,7,.45],['#36d6e6',12,8,.8]])for(const s of ALL){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
const inside=(s,X,Y)=>{x.save();x.setTransform(1,0,0,1,0,0);path(s,x);const r=x.isPointInPath(X,Y);x.restore();return r};
for(const s of ALL){const F=s===fore;x.save();path(s,x);x.clip();x.save();x.globalCompositeOperation='destination-out';x.globalAlpha=.6;x.fillRect(-60,-60,1000,1200);x.restore();
 // 2 the film: like a soap bubble, from white at the body over blue, violet and rose to aqua
 let g=x.createLinearGradient(...(F?[780,530,60,100]:[780,570,280,900]));for(const[k,v]of[[0,'rgba(255,252,255,.85)'],[.16,'rgba(190,238,255,.62)'],[.34,'rgba(150,190,255,.56)'],[.5,'rgba(196,160,255,.56)'],[.65,'rgba(255,168,226,.54)'],[.8,'rgba(150,222,255,.58)'],[1,'rgba(225,255,250,.85)']])g.addColorStop(k,v);x.fillStyle=g;x.fillRect(-60,-60,1000,1200);
 g=x.createLinearGradient(...(F?[330,70,560,560]:[400,560,520,900]));for(const[k,v]of[[0,'rgba(80,214,240,.4)'],[.35,'rgba(255,255,255,0)'],[.62,'rgba(255,238,180,.2)'],[1,'rgba(70,196,240,.55)']])g.addColorStop(k,v);x.fillStyle=g;x.fillRect(-60,-60,1000,1200);
 // 3 the rim shines inwards
 for(const[col,bl,w,a]of[['#48dff0',38,30,.55],['#a8f6ff',18,16,.6],['#ffffff',7,8,.8]]){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
 // 4 veins: a fan to the notches, each forking before it gets there
 const V=F?[[600,390,60,104,.07],[596,398,...FN[0],.07],[590,410,...FN[1],.07],[586,424,...FN[2],.07],[590,440,...FN[3],.06],[606,462,...FN[4],.05],[640,490,...FN[5],.03],[640,370,250,110,.05]]:[[770,564,...HN[0],-.1],[772,568,...HN[1],-.1],[774,574,...HN[2],-.08],[776,580,340,858,-.06],[778,586,...HB[0],-.05],[780,592,...HB[1],-.04],[782,598,...HB[2],-.03],[784,604,...HB[3],-.02]];
 for(const[i,[a,b,e,f,q]]of V.entries()){const mx=(a+e)/2,my=(b+f)/2,dx=e-a,dy=f-b,cx=mx-dy*q*2,cy=my+dx*q*2,at=k=>[(1-k)**2*a+2*k*(1-k)*cx+k*k*e,(1-k)**2*b+2*k*(1-k)*cy+k*k*f];
  const line=(w,al,col)=>{x.save();x.globalAlpha=al;x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(cx,cy,e,f);x.stroke();if(!(F&&(i===0||i===7)))for(const m of[-1,1]){const u=at(.7),v=[e+dy*.075*m,f-dx*.075*m];x.lineWidth=w*.7;x.beginPath();x.moveTo(...u);x.quadraticCurveTo(...at(.88),...v);x.stroke()}x.restore()};
  glow('#4fe0f2',9,()=>line(4.4,.55,'#8ff0fb'));line(2.1,.95,'#ffffff')}
 // 5 a lace of small drops inside the scalloped edge
 {const E=F?[[42,100],...FN]:[...HN,[340,850],...HB];for(let i=1;i<E.length;i++)for(const u of[.3,.7]){const X=E[i-1][0]+(E[i][0]-E[i-1][0])*u,Y=E[i-1][1]+(E[i][1]-E[i-1][1])*u,[tx,ty]=F?[620,380]:[720,600],l=Math.hypot(tx-X,ty-Y),X1=X+(tx-X)/l*(F?24:26),Y1=Y+(ty-Y)/l*(F?24:26);x.save();x.translate(X1,Y1);x.rotate(Math.atan2(ty-Y,tx-X));const q=x.createRadialGradient(-3,0,0,0,0,13);q.addColorStop(0,'#ffffff');q.addColorStop(1,'rgba(160,236,255,.55)');x.fillStyle=q;x.strokeStyle='#ffffff';x.lineWidth=2;x.beginPath();x.moveTo(17,0);x.quadraticCurveTo(2,-9,-8,-5);x.quadraticCurveTo(-13,0,-8,5);x.quadraticCurveTo(2,9,17,0);x.fill();x.stroke();x.restore()}}
 // 6 dust, thick near the edges, and round lights in the film
 for(let i=0;i<(F?620:380);i++){const X=(F?40:240)+R()*(F?740:540),Y=(F?70:550)+R()*(F?470:350),r=R()**4*3.4+.6;x.globalAlpha=.4+R()*.6;x.fillStyle=['#fff','#fff','#d6fbff','#ffd9f2','#fff0b8','#dcd0ff'][i%6];x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 for(let i=0;i<(F?12:7);i++){const X=(F?170:330)+R()*(F?440:330),Y=(F?160:620)+R()*(F?300:210),r=8+R()*20,q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,'rgba(255,255,255,.36)');q.addColorStop(.8,'rgba(220,250,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.fillStyle=q;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 x.restore();
 // 7 the rim itself: aqua so that it holds on a light ground, then white hot
 for(const[col,bl,w,a]of[['#2fb6e0',6,14,.9],['#9ff4ff',8,10,1],['#ffffff',5,6.5,1]]){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
 if(F)for(const[col,w]of[['#c9fbff',24],['#ffffff',17]]){x.save();x.fillStyle=col;x.beginPath();for(let i=0;i<=60;i++)x.lineTo(...P(i/60));for(let i=60;i>=0;i--){const u=i/60,[a,b]=P(u),t=w*(.25+.75*Math.sin(Math.min(1,u*1.05)*2.6)**.8);x.lineTo(a-t*.3,b+t)}x.closePath();glow('#7fefff',10,()=>x.fill());x.restore()}
}
// 8 the bright cell near the body: a drop with a drop in it
const drop=(k,X=0,Y=0)=>{const Q=(a,b)=>[784+(a-640)*k*1.12+X,518+(b-520)*k*1.05+Y];x.beginPath();x.moveTo(...Q(640,520));x.bezierCurveTo(...Q(560,512),...Q(430,480),...Q(418,412));x.bezierCurveTo(...Q(412,362),...Q(484,350),...Q(528,392));x.bezierCurveTo(...Q(575,436),...Q(610,480),...Q(640,520));x.closePath()};
drop(1);let g=x.createRadialGradient(612,420,5,640,440,150);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.6,'rgba(190,246,255,.72)');g.addColorStop(1,'rgba(255,214,244,.6)');x.fillStyle=g;x.fill();
for(const[col,bl,w]of[['#45d4ec',10,12],['#ffffff',8,7]]){x.strokeStyle=col;x.lineWidth=w;drop(1);glow(col,bl,()=>x.stroke())}drop(.66,-6,-5);x.strokeStyle='rgba(120,226,244,.95)';x.lineWidth=4;x.stroke();drop(.36,-10,-9);x.fillStyle='rgba(255,255,255,.8)';x.fill();
// 9 the jewel on the spine, one half on each side
{x.beginPath();x.moveTo(803,456);x.quadraticCurveTo(768,515,784,560);x.quadraticCurveTo(790,620,803,680);x.closePath();const g=x.createLinearGradient(780,456,803,680);for(const[k,v]of[[0,'#ffffff'],[.35,'#8fe9ff'],[.6,'#c9b4ff'],[1,'#ffffff']])g.addColorStop(k,v);x.fillStyle=g;x.strokeStyle='#fff';x.lineWidth=4;glow('#45d4ec',10,()=>x.fill());x.stroke()}
// 10 a cut diamond on every notch, stars between
const gem=(X,Y,r)=>{x.save();x.translate(X,Y);glow('#5fe6ff',9,()=>{x.fillStyle='#e9fdff';x.beginPath();x.moveTo(0,-r*1.35);x.lineTo(r,0);x.lineTo(0,r*1.35);x.lineTo(-r,0);x.closePath();x.fill()});for(const[a,b,v]of[[[0,-1.35],[1,0],'#ffffff'],[[1,0],[0,1.35],'#7fdcff'],[[0,1.35],[-1,0],'#b9a4ff'],[[-1,0],[0,-1.35],'#c6f7ff']]){x.fillStyle=v;x.beginPath();x.moveTo(0,0);x.lineTo(a[0]*r,a[1]*r);x.lineTo(b[0]*r,b[1]*r);x.closePath();x.fill()}x.fillStyle='#fff';x.beginPath();x.moveTo(0,-r*.55);x.lineTo(r*.42,0);x.lineTo(0,r*.55);x.lineTo(-r*.42,0);x.closePath();x.fill();x.strokeStyle='#fff';x.lineWidth=1.6;x.beginPath();x.moveTo(0,-r*1.35);x.lineTo(r,0);x.lineTo(0,r*1.35);x.lineTo(-r,0);x.closePath();x.stroke();x.restore()};
for(const[i,q]of[...FN,...HN,...HB].entries())gem(q[0],q[1],i<6?13:11);gem(152,984,13);
const star=(X,Y,r,a=1)=>{x.save();x.globalAlpha=a;x.translate(X,Y);const q=x.createRadialGradient(0,0,0,0,0,r*.6);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(150,240,255,0)');x.fillStyle=q;x.beginPath();x.arc(0,0,r*.6,0,7);x.fill();x.fillStyle='#fff';x.shadowColor='#7fefff';x.shadowBlur=8*Z;x.beginPath();for(let i=0;i<8;i++){const e=i*Math.PI/4,l=i%2?r*.13:r;x.lineTo(Math.sin(e)*l,-Math.cos(e)*l)}x.closePath();x.fill();x.restore()};
star(38,66,42);star(600,410,30);for(const[X,Y,r]of[[330,210,22],[200,190,15],[440,300,18],[300,350,14],[470,430,13],[410,660,20],[520,760,16],[330,740,13],[600,690,14],[470,840,12],[150,130,12]])star(X,Y,r,.95);
// the places that twinkle: spread evenly over both wings and along the edges
const T=[];for(let n=0;T.length<96&&n<20000;n++){const X=30+R()*760,Y=60+R()*900;if((inside(fore,X,Y)||inside(hind,X,Y))&&T.every(([a,b])=>Math.hypot(a-X,b-Y)>46))T.push([X,Y])}for(const q of[...FN,...HN,...HB,[152,984]])T.push(q);
const w=560,out=m=>{const h=Math.round(H*w/W),[d,y]=mk(w,h);y.imageSmoothingQuality='high';if(m){y.translate(w,0);y.scale(-1,1)}y.drawImage(c,0,0,w,h);return d};
const L=out(0),r=out(1),[d,y]=mk(w*2+2,L.height);y.drawImage(L,0,0);y.drawImage(r,w+2,0);
const[e,v]=mk(1400,870);v.fillStyle='#26345c';v.fillRect(0,0,700,870);v.fillStyle='#f6e9d8';v.fillRect(700,0,700,870);v.drawImage(c,0,0,W*Z,H*Z,0,4,700,700*H/W);v.save();v.translate(1400,4);v.scale(-1,1);v.drawImage(c,0,0,W*Z,H*Z,0,0,700,700*H/W);v.restore();
return{a:d.toDataURL(),b:e.toDataURL(),h:L.height,root:(ROOT-OY)*w/W,T:T.map(([X,Y])=>[Math.round(802-X),Math.round(Y-ROOT)])}});
for(const[k,f]of[['a','wing47.png'],['b','r3.png']])fs.writeFileSync(S+f,Buffer.from(o[k].split(',')[1],'base64'));console.log(o.h,o.root,o.T.length);fs.writeFileSync(S+'wing47.json',JSON.stringify(o.T));await b.close()})()
