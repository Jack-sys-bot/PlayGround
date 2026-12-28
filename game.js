(() => {
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),shell=document.querySelector('#shell');
const $=s=>document.querySelector(s), W=()=>shell.clientWidth,H=()=>shell.clientHeight;
const icons=['✦','◈','△','☾','✚'], keyNames=['1','2','3','4','5'];
let dpr=1,state='intro',time=0,score=0,player,foes=[],shots=[],enemyShots=[],sparks=[],clouds=[],spawnAt=0,fireAt=0,bossAt=36,bossSpawned=false,seq=[],seqIndex=0,shake=0,toastTimer=0,last=0;
let shootDir={x:0,y:-1};
const keys={};
function resize(){dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(W()*dpr);canvas.height=Math.floor(H()*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
window.addEventListener('resize',resize);resize();
function start(){state='run';time=0;score=0;foes=[];shots=[];enemyShots=[];sparks=[];bossSpawned=false;spawnAt=.4;fireAt=0;player={x:W()/2,y:H()*.77,r:13,lives:3,inv:1.5,dash:0,dashCd:0,dx:0,dy:-1};$('#intro').classList.add('hidden');$('#ending').classList.add('hidden');$('#sequence').classList.add('hidden');$('#mobile').style.display='flex';updateHud();last=performance.now();}
$('#start').addEventListener('click',start);$('#again').addEventListener('click',start);
function updateHud(){ $('#score').textContent=String(score).padStart(6,'0');$('#lives').textContent=Array.from({length:3},(_,i)=>i<player.lives?'◆':'◇').join(' ');$('#progress').style.width=`${Math.min(100,time/50*100)}%`;$('#sector').textContent=time<17?'01 / 03':time<34?'02 / 03':'03 / 03'; }
function popup(){const t=$('#toast');t.classList.add('show');toastTimer=.8;}
function addBurst(x,y,color,n=12){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=35+Math.random()*180;sparks.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.55,max:.8,color,r:1+Math.random()*2});}}
function spawnEnemy(){let boss=time>=bossAt&&!bossSpawned;if(boss)bossSpawned=true;let x=40+Math.random()*(W()-80);foes.push({x,y:boss?-60:-30,hp:boss?38:4,max:boss?38:4,r:boss?29:17,speed:boss?42:65+Math.random()*35,phase:Math.random()*7,fire:.5+Math.random()*1.1,boss,score:boss?1800:150});}
function shootEnemy(e){let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,s=e.boss?150:125;enemyShots.push({x:e.x,y:e.y+e.r*.5,vx:dx/d*s,vy:dy/d*s,r:e.boss?5:4,color:e.boss?'#ff8b67':'#ffb16d'});if(e.boss){for(let a of [-.42,0,.42]){let c=Math.cos(a),q=Math.sin(a);enemyShots.push({x:e.x,y:e.y+e.r*.5,vx:(dx/d*c-dy/d*q)*s,vy:(dx/d*q+dy/d*c)*s,r:4,color:'#ff8b67'});}}}
function fire(){
  let len=Math.hypot(shootDir.x,shootDir.y)||1;
  let dx=shootDir.x/len,dy=shootDir.y/len;
  shots.push({x:player.x-5,y:player.y-10,vx:dx*480,vy:dy*480,r:3});
  shots.push({x:player.x+5,y:player.y-10,vx:dx*480,vy:dy*480,r:3});
}
function hitPlayer(){if(player.inv>0||player.dash>0)return;player.lives--;player.inv=1.5;shake=9;addBurst(player.x,player.y,'#ff9d67',23);popup();if(player.lives<=0)end(false);updateHud();}
function end(win){state=win?'win':'lose';$('#mobile').style.display='none';$('#sequence').classList.add('hidden');$('#ending').classList.remove('hidden');$('#end-eyebrow').textContent=win?'MISIÓN COMPLETADA':'AERONAVE PERDIDA';$('#end-title').innerHTML=win?'RUTA<span>LIBRE.</span>':'SEÑAL<span>PERDIDA.</span>';$('#end-copy').textContent=win?'Has atravesado el corredor Aurora. La escuadrilla vuelve a casa.':'El corredor sigue bajo fuego. Reagrúpate y vuelve a intentarlo.';$('#final-score').textContent=String(score).padStart(6,'0');}
function openSequence(){state='sequence';$('#mobile').style.display='none';seq=Array.from({length:5},()=>Math.floor(Math.random()*icons.length));seqIndex=0;let row=$('#seqicons'),pads=$('#pads');row.innerHTML='';pads.innerHTML='';seq.forEach((v,i)=>{let el=document.createElement('div');el.className='seqslot'+(i===0?' active':'');el.textContent=icons[v];row.append(el)});icons.forEach((icon,i)=>{let b=document.createElement('button');b.className='pad';b.innerHTML=`${icon}<small>${keyNames[i]}</small>`;b.addEventListener('click',()=>pressSymbol(i));pads.append(b)});$('#seqnote').textContent='PULSA EL PRIMER SÍMBOLO';$('#sequence').classList.remove('hidden');}
function pressSymbol(i){if(state!=='sequence')return;if(i===seq[seqIndex]){let slot=$$('.seqslot')[seqIndex];slot.classList.remove('active');slot.classList.add('done');seqIndex++;if(seqIndex>=seq.length){score+=2500;updateHud();end(true);return;}$$('.seqslot')[seqIndex].classList.add('active');$('#seqnote').textContent=`SÍMBOLO ${seqIndex+1} DE ${seq.length}`;}else{seqIndex=0;$$('.seqslot').forEach((el,j)=>el.classList.toggle('active',j===0));$$('.seqslot').forEach(el=>el.classList.remove('done'));$('#seqnote').textContent='INCORRECTO — VUELVE A EMPEZAR';}}
const $$=s=>Array.from(document.querySelectorAll(s));
function dash(){if(state==='run'&&player.dashCd<=0){player.dash=.24;player.dashCd=1.6;player.inv=Math.max(player.inv,.35);addBurst(player.x,player.y,'#a9f6c6',8);}}
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys[e.key.toLowerCase()]=true;if(state==='sequence'&&'12345'.includes(e.key))pressSymbol(+e.key-1);if(e.key==='Shift'||e.key===' ')dash();});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('.dpad button').forEach(b=>{let k={up:'w',down:'s',left:'a',right:'d'}[b.dataset.dir];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});
document.querySelectorAll('.aimpad button').forEach(b=>{let k={up:'i',down:'k',left:'j',right:'l'}[b.dataset.aim];b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;b.setPointerCapture(e.pointerId)});['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});
$('#dash').addEventListener('pointerdown',e=>{e.preventDefault();dash()});
function update(dt){if(state!=='run')return;time+=dt;player.inv=Math.max(0,player.inv-dt);player.dash=Math.max(0,player.dash-dt);player.dashCd=Math.max(0,player.dashCd-dt);let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0),len=Math.hypot(mx,my)||1;if(mx||my){player.dx=mx/len;player.dy=my/len}
let aimX=(keys.j||keys.arrowleft? -1:0)+(keys.l||keys.arrowright?1:0)+(keys['4']?-1:0)+(keys['6']?1:0);
let aimY=(keys.k||keys.arrowdown?1:0)-(keys.i||keys.arrowup?1:0)+(keys['2']?1:0)-(keys['8']?-1:0);
if(aimX||aimY){let al=Math.hypot(aimX,aimY)||1;shootDir={x:aimX/al,y:aimY/al}}
let speed=player.dash>0?820:285;player.x=Math.max(25,Math.min(W()-25,player.x+mx/len*speed*dt));player.y=Math.max(145,Math.min(H()-55,player.y+my/len*speed*dt));if(player.dash>0)sparks.push({x:player.x,y:player.y+10,vx:(Math.random()-.5)*45,vy:60+Math.random()*60,life:.2,max:.2,color:'#a9f6c6',r:2});
if(time>=bossAt&&!bossSpawned&&foes.filter(e=>e.boss).length===0){spawnEnemy()}spawnAt-=dt;if(spawnAt<=0&&time<49){spawnEnemy();spawnAt=Math.max(.36,1.05-time*.009)+Math.random()*.42}fireAt-=dt;if(fireAt<=0){fire();fireAt=.19}
foes.forEach(e=>{e.phase+=dt;e.y+=e.speed*dt;e.x+=Math.sin(e.phase*1.6)*55*dt;if(e.boss){e.y=Math.min(H()*.28,e.y);e.x=W()/2+Math.sin(e.phase*.65)*Math.min(190,W()*.25);e.fire-=dt;if(e.fire<=0){shootEnemy(e);e.fire=.65}}else{e.fire-=dt;if(e.fire<=0&&e.y>80){shootEnemy(e);e.fire=1.2+Math.random()*.8}}});
shots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt});enemyShots.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt});
for(let i=shots.length-1;i>=0;i--){let s=shots[i],hit=false;for(let j=foes.length-1;j>=0;j--){let e=foes[j];if(Math.hypot(s.x-e.x,s.y-e.y)<e.r+s.r){e.hp--;shots.splice(i,1);hit=true;if(e.hp<=0){score+=e.score;addBurst(e.x,e.y,e.boss?'#ff8864':'#ffc17b',e.boss?40:14);foes.splice(j,1);if(e.boss)score+=1200;updateHud()}break}}if(hit)continue}
for(let i=enemyShots.length-1;i>=0;i--){let s=enemyShots[i];if(Math.hypot(s.x-player.x,s.y-player.y)<s.r+player.r*.65){enemyShots.splice(i,1);hitPlayer()}}
for(let i=foes.length-1;i>=0;i--){let e=foes[i];if(!e.boss&&Math.hypot(e.x-player.x,e.y-player.y)<e.r+player.r){foes.splice(i,1);addBurst(e.x,e.y,'#ffb16d');hitPlayer()}else if(e.y>H()+70)foes.splice(i,1)}
shots=shots.filter(s=>s.y>-30&&s.x>-30&&s.x<W()+30);enemyShots=enemyShots.filter(s=>s.y<H()+30&&s.x>-30&&s.x<W()+30);sparks.forEach(s=>{s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=.98;s.life-=dt});sparks=sparks.filter(s=>s.life>0);if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('#toast').classList.remove('show')}
updateHud();if(time>=50)openSequence();}
function plane(x,y,size,color,enemy=false,boss=false){ctx.save();ctx.translate(x,y);if(enemy)ctx.rotate(Math.PI);ctx.scale(size/24,size/24);ctx.shadowColor=color;ctx.shadowBlur=boss?18:10;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(4,-4);ctx.lineTo(17,5);ctx.lineTo(17,9);ctx.lineTo(4,6);ctx.lineTo(3,14);ctx.lineTo(8,18);ctx.lineTo(8,20);ctx.lineTo(0,18);ctx.lineTo(-8,20);ctx.lineTo(-8,18);ctx.lineTo(-3,14);ctx.lineTo(-4,6);ctx.lineTo(-17,9);ctx.lineTo(-17,5);ctx.lineTo(-4,-4);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#e7fff0';ctx.globalAlpha=.7;ctx.fillRect(-1.3,-12,2.6,13);ctx.restore();}
function drawBackground(t){let w=W(),h=H();ctx.clearRect(0,0,w,h);let g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'#142d37');g.addColorStop(.55,'#1d4650');g.addColorStop(1,'#0b2029');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
// distant aurora haze
for(let i=0;i<4;i++){ctx.beginPath();let y=h*(.25+i*.12)+Math.sin(t*.25+i)*18;ctx.ellipse(w*.5,y,w*(.28+i*.1),40+i*18,0,0,Math.PI*2);ctx.fillStyle=`rgba(118,220,184,${.025-i*.003})`;ctx.fill()}
// floating isometric cloudbanks
for(let i=0;i<9;i++){let x=((i*193-t*(8+i%3)*3)%(w+300)+w+300)%(w+300)-150,y=((i*131+t*(12+i%4)*4)%(h+150)+h+150)%(h+150)-50;ctx.save();ctx.translate(x,y);ctx.rotate(-.16);ctx.fillStyle=i%2?'#b9edcf0a':'#b9edcf10';ctx.beginPath();ctx.ellipse(0,0,90+i%3*20,24,0,0,Math.PI*2);ctx.fill();ctx.restore()}
// diagonal flight corridor grid
ctx.save();ctx.strokeStyle='#b8f5d20c';ctx.lineWidth=1;let offset=(t*35)%90;for(let x=-h;x<w+h;x+=70){ctx.beginPath();ctx.moveTo(x,130);ctx.lineTo(x-h*.55,h);ctx.stroke()}for(let y=150-offset;y<h;y+=55){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}ctx.restore();
// soft edge vignette
let vg=ctx.createRadialGradient(w/2,h*.5,h*.12,w/2,h*.5,h*.72);vg.addColorStop(0,'#06131a00');vg.addColorStop(1,'#06131a85');ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
}
function draw(){let w=W(),h=H();ctx.save();if(shake>0){ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake=Math.max(0,shake-.6)}drawBackground(time); // atmospheric motes
for(let i=0;i<38;i++){let x=(i*167+Math.sin(time*.4+i)*32)%w,y=(i*109+time*(12+i%3)*5)%h;ctx.fillStyle=`rgba(190,255,219,${.16+(i%3)*.1})`;ctx.fillRect(x,y,1.5,1.5)}
foes.forEach(e=>{if(e.boss){ctx.strokeStyle='#ff9d6780';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,e.y,e.r+10,e.r*.64+7,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ff9d6720';ctx.beginPath();ctx.ellipse(e.x,e.y,e.r+10,e.r*.64+7,0,0,Math.PI*2);ctx.fill()}plane(e.x,e.y,e.boss?58:34,e.boss?'#ff795f':'#e8b779',true,e.boss);if(e.boss){ctx.fillStyle='#0a1a20';ctx.fillRect(e.x-32,e.y-42,64,4);ctx.fillStyle='#ff8864';ctx.fillRect(e.x-32,e.y-42,64*e.hp/e.max,4)}});
shots.forEach(s=>{ctx.shadowBlur=12;ctx.shadowColor='#adffd0';ctx.fillStyle='#d9ffe3';ctx.beginPath();ctx.ellipse(s.x,s.y,2.2,6,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0});enemyShots.forEach(s=>{ctx.shadowBlur=12;ctx.shadowColor=s.color;ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0});sparks.forEach(s=>{ctx.globalAlpha=Math.max(0,s.life/s.max);ctx.fillStyle=s.color;ctx.beginPath();ctx.arc(s.x,s.y,s.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;
if(player&&state!=='intro'&&state!=='win'&&state!=='lose'&&state!=='sequence'){ctx.save();ctx.globalAlpha=player.inv>0&&Math.floor(time*15)%2===0?.35:1;ctx.translate(player.x,player.y+18);ctx.fillStyle='#030d12';ctx.globalAlpha*=.45;ctx.beginPath();ctx.ellipse(0,0,18,7,0,0,Math.PI*2);ctx.fill();ctx.restore();if(player.dash>0){ctx.strokeStyle='#a9f6c670';ctx.lineWidth=2;ctx.beginPath();ctx.arc(player.x,player.y,24+Math.random()*4,0,Math.PI*2);ctx.stroke()}ctx.save();ctx.globalAlpha=player.inv>0&&Math.floor(time*15)%2===0?.35:1;plane(player.x,player.y,40,'#a9f6c6');ctx.restore()}
if(state==='intro'){plane(w*.72,h*.52,76,'#a9f6c6');plane(w*.82,h*.35,36,'#e8b779',true);plane(w*.61,h*.25,31,'#e8b779',true)}ctx.restore();}
function frame(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;if(state==='run')update(dt);draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
})();
