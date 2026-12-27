const c=document.getElementById('c'),x=c.getContext('2d');
let W,H,started=false,mouseLocked=false,last=0,shake=0;
const K={}; let keys={};
const map=[
'1111111111111111',
'1000000000000001',
'1011110111101101',
'1000010000100101',
'1011011110100101',
'1010000010110101',
'1010111010000101',
'1000101001111101',
'1110101000000001',
'1000101110111101',
'1010000010000001',
'1011111011111101',
'1000001000000001',
'1011101011110101',
'1000000000000301',
'1111111111111111'];
const player={x:1.7,y:1.7,a:0,hp:100,ammo:12,reserve:36,core:false};
let enemies=[{x:12.5,y:12.5,hp:3,phase:0},{x:8.5,y:3.5,hp:3,phase:2},{x:3.5,y:11.5,hp:3,phase:4},{x:13.5,y:7.5,hp:3,phase:1}];
function resize(){W=c.width=innerWidth*devicePixelRatio|0;H=c.height=innerHeight*devicePixelRatio|0;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px'}addEventListener('resize',resize);resize();
function solid(cx,cy){let mx=Math.floor(cx),my=Math.floor(cy);return !map[my]||map[my][mx]=='1'}
function cast(rx,ry,ang){let dx=Math.cos(ang),dy=Math.sin(ang),d=0,side=0;while(d<18){rx+=dx*.025;ry+=dy*.025;d+=.025;if(solid(rx,ry)){side=Math.abs((rx%1)-.5)>Math.abs((ry%1)-.5)?1:0;break}}return {d,side,rx,ry}}
function draw(){
 x.fillStyle='#090b0a';x.fillRect(0,0,W,H);let horizon=H*.47;
 let grd=x.createLinearGradient(0,horizon,0,H);grd.addColorStop(0,'#181916');grd.addColorStop(1,'#090a09');x.fillStyle=grd;x.fillRect(0,horizon,W,H-horizon);
 for(let i=0;i<W;i+=2){let ang=player.a+(i/W-.5)*.9;let z=cast(player.x,player.y,ang);let ca=Math.cos(ang-player.a),dist=z.d*ca;let sh=H/(dist+.001);let shade=Math.max(0,1-dist/12);let base=z.side?38:45;x.fillStyle=`rgb(${base*shade+10},${base*.95*shade+10},${base*.82*shade+8})`;x.fillRect(i,horizon-sh/2,3,sh);}
 // entities billboards
 let vis=enemies.map(e=>{let dx=e.x-player.x,dy=e.y-player.y,dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-player.a;a=Math.atan2(Math.sin(a),Math.cos(a));let lo=cast(player.x,player.y,player.a+a);return{e,dist,a,lo}}).sort((a,b)=>b.dist-a.dist);
 for(let o of vis){if(Math.abs(o.a)<.48&&o.lo.d>o.dist-.5){let sy=horizon-H/(o.dist*2)*.42,sz=H/(o.dist*2)*.9;let sc=Math.max(.2,1-o.dist/15);x.save();x.translate(W/2+o.a/.9*W/2,sy);x.fillStyle='#171d18';x.fillRect(-sz*.25,-sz*.55,sz*.5,sz*.95);x.fillStyle='#87917d';x.beginPath();x.ellipse(0,-sz*.65,sz*.18,sz*.25,0,0,7);x.fill();x.fillStyle='#5c1d18';x.fillRect(-sz*.14,-sz*.64,sz*.28,sz*.05);x.strokeStyle='#718067';x.lineWidth=2;for(let j=-1;j<=1;j+=2){x.beginPath();x.moveTo(j*sz*.14,-sz*.25);x.lineTo(j*sz*.38,sz*.35);x.stroke()}x.restore()}}
 // core marker
 let cx=14.5,cy=14.5,dx=cx-player.x,dy=cy-player.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-player.a;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<.48){let sy=horizon-H/(d*2)*.25,sz=H/(d*2)*.25;let glow=x.createRadialGradient(W/2+a/.9*W/2,sy,1,W/2+a/.9*W/2,sy,sz);glow.addColorStop(0,'#e0c65f');glow.addColorStop(1,'rgba(180,150,50,0)');x.fillStyle=glow;x.fillRect(W/2+a/.9*W/2-sz,sy-sz,sz*2,sz*2)}
 // weapon
 let bob=(K.w||0)*3;x.fillStyle='#151916';x.beginPath();x.moveTo(W*.38,H*.78+bob);x.lineTo(W*.62,H*.78+bob);x.lineTo(W*.68,H);x.lineTo(W*.28,H);x.fill();x.fillStyle='#4b5047';x.fillRect(W*.44,H*.74+bob,W*.11,H*.25);x.fillStyle='#8a927f';x.fillRect(W*.455,H*.76+bob,W*.08,H*.07);
 if(shake>0){shake-=.03}x.restore?.();
}
function update(dt){
 let sp=dt*.0022,Kw=false;if(keys.KeyW||keys.ArrowUp||K.up){let nx=player.x+Math.cos(player.a)*sp,ny=player.y+Math.sin(player.a)*sp;if(!solid(nx,player.y))player.x=nx;if(!solid(player.x,ny))player.y=ny;Kw=true}
 if(keys.KeyS||keys.ArrowDown||K.down){let nx=player.x-Math.cos(player.a)*sp,ny=player.y-Math.sin(player.a)*sp;if(!solid(nx,player.y))player.x=nx;if(!solid(player.x,ny))player.y=ny;Kw=true}
 if(keys.KeyA||keys.ArrowLeft||K.left){player.a-=dt*.002}if(keys.KeyD||keys.ArrowRight||K.right){player.a+=dt*.002}K.w=Kw;
 for(let e of enemies){if(e.hp<=0)continue;let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy);if(d<7){let ang=Math.atan2(dy,dx),nx=e.x+Math.cos(ang)*dt*.00055,ny=e.y+Math.sin(ang)*dt*.00055;if(!solid(nx,e.y))e.x=nx;if(!solid(e.x,ny))e.y=ny;if(d<.55){player.hp-=dt*.012;document.getElementById('damage').classList.add('on');setTimeout(()=>document.getElementById('damage').classList.remove('on'),80)}}else e.phase+=dt*.001}
 if(player.hp<=0){end(false)}
 if(Math.hypot(player.x-14.5,player.y-14.5)<.8){player.core=true;document.getElementById('task').textContent='Núcleo recuperado · regresa al ascensor';document.getElementById('hint').textContent='Muestra el núcleo de arranque'}
 if(player.core&&player.x<2.2&&player.y<2.2){end(true)}
}
let ammoTime=0;function shoot(){if(!started||ammoTime>0)return;if(player.ammo<=0){ammoTime=700;return}player.ammo--;ammoTime=180;shake=.8;document.getElementById('ammo').textContent=`${player.ammo} / ${player.reserve}`;document.getElementById('cross').classList.add('hit');setTimeout(()=>document.getElementById('cross').classList.remove('hit'),100);let best=null,bestDist=99;for(let e of enemies){if(e.hp<=0)continue;let dx=e.x-player.x,dy=e.y-player.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)-player.a;a=Math.atan2(Math.sin(a),Math.cos(a));if(d<bestDist&&Math.abs(a)<.07){let lo=cast(player.x,player.y,player.a+a);if(lo.d>d-.3)continue;best=e;bestDist=d}}if(best){best.hp--;if(best.hp<=0){best.x=-99;best.y=-99;document.getElementById('ping').textContent='BIOMASA █ ELIMINADA'}}
}
function loop(t){let dt=Math.min(40,t-last||16);last=t;if(started){update(dt);ammoTime=Math.max(0,ammoTime-dt)}draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR'&&player.reserve>0){let n=Math.min(12-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;document.getElementById('ammo').textContent=`${player.ammo} / ${player.reserve}`}});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('mousemove',e=>{if(document.pointerLockElement===c)player.a+=e.movementX*.002});c.addEventListener('click',()=>{if(started&&!mouseLocked)c.requestPointerLock()});document.addEventListener('pointerlockchange',()=>{mouseLocked=document.pointerLockElement===c});addEventListener('mousedown',e=>{if(e.button===0)shoot()});
document.getElementById('start').onclick=()=>{started=true;document.getElementById('panel').classList.add('hidden');if(innerWidth>800)c.requestPointerLock()};
function end(win){started=false;let p=document.querySelector('.card');p.innerHTML=win?'<div class="logo">EXTRACCIONES<span><em>DATOS RECUPERADOS</em></span></div><p>El núcleo confirmó una verdad imposible.<br>Helios ya no puede llamarse de vuelta.</p><button onclick="location.reload()">REINTENTAR</button>':'<div class="logo">SEÑAL PERDIDA<span><em>AGENTE DADO DE BAJA</em></span></div><p>La instalación continúa respirando.<br>Tu señal forma parte del protocolo.</p><button onclick="location.reload()">REANIMAR</button>';document.getElementById('panel').classList.remove('hidden')}
// touch
const shootBtn=document.getElementById('shoot');shootBtn.addEventListener('pointerdown',e=>{e.prevent;shoot()});
document.getElementById('aim').addEventListener('pointerdown',()=>player.a+=.18);const move=document.getElementById('move');move.addEventListener('touchstart',e=>{e.preventDefault();let r=e.touches[0];K.up=r.clientY<move.getBoundingClientRect().top+46});move.addEventListener('touchmove',e=>{let r=e.touches[0],b=move.getBoundingClientRect(),dx=r.clientX-(b.left+b.width/2),dy=r.clientY-(b.top+b.height/2);K.up=dy< -15;K.down=dy>15;K.left=dx< -15;K.right=dx>15});move.addEventListener('touchend',()=>{K.up=K.down=K.left=K.right=false});
