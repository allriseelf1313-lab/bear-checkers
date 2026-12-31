const {chromium}=require('playwright'),fs=require('fs');const S=(process.env.OUT||__dirname)+'/';
(async()=>{const b=await chromium.launch(),p=await b.newPage();const o=await p.evaluate(()=>{
const W=640,H=880,OX=17,OY=26,Z=2; // the traced left wing, then mirrored
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
let seed=5;const R=()=>{seed=seed*16807%2147483647;return seed/2147483647};
// edges: [x,y] corner points; between two of them the line bulges by the third number, to the left of travel
const path=(pts,x)=>{x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<=pts.length;i++){const a=pts[i-1],q=pts[i%pts.length],k=q[2]||0,mx=(a[0]+q[0])/2,my=(a[1]+q[1])/2,dx=q[0]-a[0],dy=q[1]-a[1];if(q[3])x.bezierCurveTo(...q[3],q[0],q[1]);else x.quadraticCurveTo(mx+dy*k,my-dx*k,q[0],q[1])}x.closePath()};
const fore=[[655,522],[62,82,0,[560,330,330,120]],[116,190,.14],[168,290,-.2],[224,382,-.22],[286,474,-.22],[392,536,-.2],[655,528,-.09]];
const hind=[[655,548],[268,680,0,[540,545,320,545]],[276,768,-.14],[226,872,.16],[312,790,.3],[384,842,-.26],[462,846,-.3],[536,828,-.3],[592,764,-.3],[655,548,0,[612,690,622,600]]];
const [c,x]=mk(W*Z,H*Z);x.scale(Z,Z);x.translate(-OX,-OY);x.lineJoin=x.lineCap='round';
const glow=(col,bl,f)=>{x.save();x.shadowColor=col;x.shadowBlur=bl*Z;f();x.restore()};
// 1 the light around it
for(const[col,bl,w,a]of[['#3fc4ee',34,9,.55],['#8a7cff',22,7,.35],['#36d6e6',12,8,.8]])for(const s of[hind,fore]){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
for(const s of[hind,fore]){const F=s===fore;x.save();path(s,x);x.clip();x.save();x.globalCompositeOperation='destination-out';x.globalAlpha=.55;x.fillRect(-60,-60,900,1000);x.restore();
 // 2 the film: like a soap bubble
 let g=x.createLinearGradient(...(F?[620,520,90,110]:[640,560,260,840]));for(const[k,v]of[[0,'rgba(255,250,255,.78)'],[.22,'rgba(178,232,255,.52)'],[.45,'rgba(196,190,255,.46)'],[.63,'rgba(255,196,236,.44)'],[.8,'rgba(170,236,255,.5)'],[1,'rgba(235,255,250,.8)']])g.addColorStop(k,v);x.fillStyle=g;x.fillRect(-60,-60,900,1000);
 g=x.createLinearGradient(...(F?[250,60,480,560]:[300,560,480,860]));for(const[k,v]of[[0,'rgba(90,214,236,.42)'],[.35,'rgba(255,255,255,0)'],[.6,'rgba(255,240,190,.16)'],[1,'rgba(74,206,234,.5)']])g.addColorStop(k,v);x.fillStyle=g;x.fillRect(-60,-60,900,1000);
 // 3 the rim shines inwards
 for(const[col,bl,w,a]of[['#48dff0',34,26,.55],['#a8f6ff',16,16,.6],['#ffffff',7,8,.8]]){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
 // 4 veins: out of the cell to each notch, with a fork near the edge
 const V=F?[[470,400,90,120],[470,410,122,196],[462,424,176,294],[456,440,232,386],[460,466,292,476],[490,500,392,534],[500,360,200,130],[520,385,330,196]]:[[640,570,276,690],[640,574,280,766],[640,580,314,790],[640,586,384,838],[642,592,462,842],[644,600,540,828],[648,610,604,768]];
 for(const[i,[a,b,e,f]]of V.entries()){const mx=(a+e)/2,my=(b+f)/2,dx=e-a,dy=f-b,cx=mx-dy*.09,cy=my+dx*.09*(F?1:-1)*(F&&i>5?-1:1),at=k=>[(1-k)**2*a+2*k*(1-k)*cx+k*k*e,(1-k)**2*b+2*k*(1-k)*cy+k*k*f];
  const line=(w,al,col)=>{x.save();x.globalAlpha=al;x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(cx,cy,e,f);x.stroke();if(F&&(i<3||i===6))return x.restore();for(const m of[-1,1]){const p=at(.62),q=[e+dy*.11*m,f-dx*.11*m];x.lineWidth=w*.7;x.beginPath();x.moveTo(...p);x.quadraticCurveTo(...at(.84),...q);x.stroke()}x.restore()};
  glow('#4fe0f2',9,()=>line(4,.5,'#8ff0fb'));line(1.9,.95,'#ffffff')}
 // 6 dust and round lights in the film
 for(let i=0;i<(F?150:80);i++){const X=(F?60:240)+R()*(F?560:400),Y=(F?80:560)+R()*(F?470:290),r=R()**3*2.6+.6;x.globalAlpha=.35+R()*.6;x.fillStyle=['#fff','#fff','#d6fbff','#ffe6f6','#fff3c4'][i%5];x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 for(let i=0;i<(F?9:5);i++){const X=(F?170:300)+R()*(F?330:260),Y=(F?190:610)+R()*(F?260:180),r=8+R()*18,q=x.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,'rgba(255,255,255,.34)');q.addColorStop(.8,'rgba(220,250,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');x.globalAlpha=1;x.fillStyle=q;x.beginPath();x.arc(X,Y,r,0,7);x.fill()}
 x.restore();
 // 7 the rim itself: aqua so that it holds on a light ground, then white hot
 for(const[col,bl,w,a]of[['#2fbfe0',6,13,.9],['#9ff4ff',8,9,1],['#ffffff',5,6,1]]){x.save();x.globalAlpha=a;x.strokeStyle=col;x.lineWidth=w;path(s,x);glow(col,bl,()=>x.stroke());x.restore()}
 if(F){// thicker towards the tip and along the front
  const P=k=>[(1-k)**3*655+3*k*(1-k)**2*560+3*k*k*(1-k)*330+k**3*62,(1-k)**3*522+3*k*(1-k)**2*330+3*k*k*(1-k)*120+k**3*82];for(const[col,w]of[['#c9fbff',20],['#ffffff',14]]){x.save();x.fillStyle=x.strokeStyle=col;x.lineWidth=2;x.beginPath();for(let i=0;i<=60;i++){const[a,b]=P(i/60);x.lineTo(a,b)}for(let i=60;i>=0;i--){const u=i/60,[a,b]=P(u),t=w*(.25+.75*Math.sin(Math.min(1,u*1.05)*2.5)**.8);x.lineTo(a-t*.35,b+t)}x.closePath();glow('#7fefff',10,()=>x.fill());x.restore()}
 }}
// 5 the bright cell near the body: a drop with a drop in it
const drop=(k,X=0,Y=0)=>{const P=(a,b)=>[640+(a-640)*k+X,520+(b-520)*k+Y];x.beginPath();x.moveTo(...P(640,520));x.bezierCurveTo(...P(560,505),...P(440,470),...P(432,400));x.bezierCurveTo(...P(428,350),...P(500,345),...P(540,392));x.bezierCurveTo(...P(580,440),...P(610,480),...P(640,520));x.closePath()};
drop(1);let g=x.createRadialGradient(500,410,5,520,430,130);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.6,'rgba(190,246,255,.72)');g.addColorStop(1,'rgba(255,214,244,.6)');x.fillStyle=g;x.fill();
for(const[col,bl,w]of[['#45d4ec',10,12],['#ffffff',8,7]]){x.strokeStyle=col;x.lineWidth=w;drop(1);glow(col,bl,()=>x.stroke())}drop(.62,-6,-6);x.strokeStyle='rgba(120,226,244,.9)';x.lineWidth=4;x.stroke();
// the jewel on the spine, one half on each side
{x.beginPath();x.moveTo(657,470);x.quadraticCurveTo(628,520,640,560);x.quadraticCurveTo(646,610,657,650);x.closePath();const g=x.createLinearGradient(630,470,657,650);for(const[k,v]of[[0,'#ffffff'],[.35,'#a9f0ff'],[.6,'#d7c8ff'],[1,'#ffffff']])g.addColorStop(k,v);x.fillStyle=g;x.strokeStyle='#fff';x.lineWidth=4;glow('#45d4ec',10,()=>x.fill());x.stroke()}
// 8 stars
const star=(X,Y,r,a=1)=>{x.save();x.globalAlpha=a;x.translate(X,Y);const q=x.createRadialGradient(0,0,0,0,0,r*.6);q.addColorStop(0,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(150,240,255,0)');x.fillStyle=q;x.beginPath();x.arc(0,0,r*.6,0,7);x.fill();x.fillStyle='#fff';x.shadowColor='#7fefff';x.shadowBlur=8*Z;x.beginPath();for(let i=0;i<8;i++){const e=i*Math.PI/4,l=i%2?r*.13:r;x.lineTo(Math.sin(e)*l,-Math.cos(e)*l)}x.closePath();x.fill();x.restore()};
star(72,88,40);star(228,868,22,.9);star(300,250,22);star(236,384,17);star(392,300,15,.9);star(292,478,19);star(350,690,18);star(462,846,15);star(268,690,18);star(480,395,30);star(170,170,13);star(430,760,14);star(540,700,12);
const out=(m,w)=>{const h=Math.round(H*w/W),[d,y]=mk(w,h);y.imageSmoothingQuality='high';if(m){y.translate(w,0);y.scale(-1,1)}y.drawImage(c,0,0,w,h);return d};
const w=460,L=out(0,w),r=out(1,w),[d,y]=mk(w*2+2,L.height);y.drawImage(L,0,0);y.drawImage(r,w+2,0);
const[e,v]=mk(1400,1000);v.fillStyle='#26345c';v.fillRect(0,0,700,1000);v.fillStyle='#f6e9d8';v.fillRect(700,0,700,1000);v.drawImage(c,0,0,W*Z,H*Z,60,40,640,880);v.save();v.translate(1390,40);v.scale(-1,1);v.drawImage(c,0,0,W*Z,H*Z,50,0,640,880);v.restore();
return{a:d.toDataURL(),b:e.toDataURL(),h:L.height,root:(530-OY)*w/W,k:w/W}});
for(const[k,f]of[['a','wing47.png'],['b','r3.png']])fs.writeFileSync(S+f,Buffer.from(o[k].split(',')[1],'base64'));console.log(o.h,o.root,o.k);await b.close()})()
