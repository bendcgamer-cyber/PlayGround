const canvas=document.getElementById('game'), ctx=canvas.getContext('2d');
let W=0,H=0,DPR=1; const world={x:0,y:0};
const inventory={wood:18,stone:12,crystal:3}; let selected='house'; let toastTimer;
const keys={}; const player={x:0,y:10,vx:0,vy:0,dir:1,step:0};
const buildings=[]; const particles=[];
const nodes=[];

function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=false}
addEventListener('resize',resize);resize();

function seeded(n){const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)}
for(let i=-28;i<29;i++)for(let j=-22;j<23;j++){const n=i*313+j*17; if(seeded(n)>.72)nodes.push({type:seeded(n+1)>.55?'tree':'rock',x:i*48+(seeded(n+2)-.5)*18,y:j*48+(seeded(n+3)-.5)*18,phase:seeded(n+4)*6});}

function screenX(x){return W/2+(x-world.x)} function screenY(y){return H/2+(y-world.y)}
function worldAt(sx,sy){return {x:world.x+(sx-W/2),y:world.y+(sy-H/2)}}

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function tree(x,y,scale=1){x=Math.round(screenX(x));y=Math.round(screenY(y));ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);rect(-5,-2,10,18,'#7b6043');rect(-13,-19,26,18,'#4f8357');rect(-18,-13,36,18,'#659b66');rect(-10,-29,20,16,'#72a86d');rect(-17,-20,6,7,'#86b678');ctx.restore()}
function rock(x,y){x=Math.round(screenX(x));y=Math.round(screenY(y));ctx.fillStyle='#7f9190';ctx.beginPath();ctx.moveTo(x-12,y+6);ctx.lineTo(x-8,y-9);ctx.lineTo(x+6,y-13);ctx.lineTo(x+15,y-2);ctx.lineTo(x+11,y+9);ctx.closePath();ctx.fill();rect(x-6,y-7,7,5,'#aebbb1')}
function flower(x,y,c='#ef9b9b'){x=screenX(x);y=screenY(y);rect(x-1,y-5,3,8,'#4f8454');rect(x-5,y-8,4,4,c);rect(x+1,y-10,4,4,c);rect(x-2,y-13,4,4,'#ffe6a4')}

function drawGround(){
  rect(0,0,W,H,'#8fc49b');
  const size=32, ox=((screenX(0)%size)+size)%size, oy=((screenY(0)%size)+size)%size;
  ctx.fillStyle='#98cba3';
  for(let y=-size+oy;y<H+size;y+=size)for(let x=-size+ox;x<W+size;x+=size){if((Math.floor((x-ox)/size)+Math.floor((y-oy)/size))%2===0)ctx.fillRect(Math.round(x),Math.round(y),size,size)}
  ctx.fillStyle='rgba(76,145,91,.22)';
  for(let i=0;i<35;i++){let sx=((i*137-world.x*.08)% (W+80)+W+80)%(W+80)-40, sy=((i*83-world.y*.05)% (H+60)+H+60)%(H+60)-30;ctx.fillRect(Math.round(sx),Math.round(sy),2,5)}
}

function drawHouse(b){let x=screenX(b.x),y=screenY(b.y);ctx.save();ctx.translate(Math.round(x),Math.round(y));rect(-30,-2,60,35,'#bd8759');rect(-34,-8,68,10,'#a46f4e');ctx.fillStyle='#744f3d';ctx.beginPath();ctx.moveTo(-38,-8);ctx.lineTo(0,-43);ctx.lineTo(38,-8);ctx.closePath();ctx.fill();rect(-29,-11,58,5,'#e0a84f');rect(-7,10,14,23,'#6f503f');rect(-27,7,12,11,'#7db3ac');rect(15,7,12,11,'#7db3ac');ctx.restore()}
function drawFire(b){let x=screenX(b.x),y=screenY(b.y);rect(x-16,y+6,32,5,'#9a9b78');ctx.fillStyle='#70564a';ctx.fillRect(x-13,y+2,26,5);ctx.fillStyle='#4d4840';ctx.fillRect(x-9,y+10,18,3);ctx.fillStyle='#d9653d';ctx.beginPath();ctx.moveTo(x,y-20);ctx.lineTo(x-10,y-2);ctx.lineTo(x+10,y-2);ctx.fill();ctx.fillStyle='#f1c85c';ctx.beginPath();ctx.moveTo(x,y-13);ctx.lineTo(x-5,y-1);ctx.lineTo(x+5,y-1);ctx.fill()}
function drawGarden(b){let x=screenX(b.x),y=screenY(b.y);rect(x-25,y-18,50,36,'#977759');for(let i=-16;i<=16;i+=16)for(let j=-10;j<=10;j+=10)flower(x+i,y+j, i%32===0?'#efb0c2':'#f2cd72')}
function drawTelescope(b){let x=screenX(b.x),y=screenY(b.y);ctx.save();ctx.translate(x,y);ctx.strokeStyle='#5d6865';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-12,18);ctx.lineTo(0,-3);ctx.lineTo(12,18);ctx.stroke();ctx.rotate(-.55);rect(-18,-18,36,11,'#789a98');rect(-22,-15,7,5,'#b4cbc4');ctx.restore()}

function drawPlayer(){const x=screenX(player.x),y=screenY(player.y);ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(player.dir,1);rect(-8,10,16,13,'#8eaa58');rect(-6,-7,12,19,'#efbb76');rect(-9,-13,18,8,'#7a5b46');rect(-7,-20,14,8,'#6d503e');rect(-13,-6,5,14,'#efbb76');rect(8,-6,5,14,'#efbb76');rect(-7,22,6,5,'#5f4e40');rect(2,22,6,5,'#5f4e40');ctx.restore()}

function update(){let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);if(dx||dy){const l=Math.hypot(dx,dy);dx/=l;dy/=l;player.vx=dx*2.1;player.vy=dy*2.1;if(dx)player.dir=dx>0?1:-1;player.step+=.15}else{player.vx*=.75;player.vy*=.75}player.x+=player.vx;player.y+=player.vy;world.x+=(player.x-world.x)*.12;world.y+=(player.y-world.y)*.12;}

function collectNearby(){for(let i=nodes.length-1;i>=0;i--){let n=nodes[i];if(Math.hypot(n.x-player.x,n.y-player.y)<28){nodes.splice(i,1);if(n.type==='tree'){inventory.wood+=3}else{inventory.stone+=2}inventory.crystal+=seeded(i+performance.now()*0.001)>.985?1:0;updateInventory();for(let p=0;p<8;p++)particles.push({x:n.x,y:n.y,vx:(seeded(p+i)-.5)*3,vy:(seeded(p*2+i)-.5)*3,life:30,c:n.type==='tree'?'#668d54':'#aebbb1'});toast(n.type==='tree'?'+3 wood':'+2 stone')}}}

function updateInventory(){wood.textContent=inventory.wood;stone.textContent=inventory.stone;crystal.textContent=inventory.crystal}
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1400)}

function place(sx,sy){const p=worldAt(sx,sy); if(buildings.some(b=>Math.hypot(b.x-p.x,b.y-p.y)<38)){if(selected==='erase'){let i=buildings.findIndex(b=>Math.hypot(b.x-p.x,b.y-p.y)<38);if(i>=0)buildings.splice(i,1)}return}if(selected==='erase')return;const cost=selected==='house'?['wood',12]:selected==='campfire'||selected==='telescope'?selected==='campfire'?['wood',8]:['stone',8]:['wood',3];if(inventory[cost[0]]<cost[1]){toast('Need more '+cost[0]);return}inventory[cost[0]]-=cost[1];buildings.push({type:selected,x:p.x,y:p.y});updateInventory();updateQuests();toast(selected==='house'?'Cozy hut built':selected+' placed')}

function updateQuests(){const fire=buildings.filter(b=>b.type==='campfire').length;const garden=buildings.filter(b=>b.type==='garden').length;const tele=buildings.filter(b=>b.type==='telescope').length;q1count.textContent=Math.min(fire,1)+'/1';q1bar.style.width=(Math.min(fire,1)*100)+'%';q2count.textContent=Math.min(garden,3)+'/3';q2bar.style.width=(Math.min(garden,3)/3*100)+'%';q3count.textContent=Math.min(tele,1)+'/1';q3bar.style.width=(Math.min(tele,1)*100)+'%';q1.classList.toggle('complete',fire>=1);q2.classList.toggle('active',fire>=1);if(fire>=1){q1.classList.remove('active');q2.classList.add('active')}if(garden>=3)q2.classList.add('complete');if(garden>=3){q2.classList.remove('active');q3.classList.add('active')}if(tele>=1){q3.classList.add('complete');q3.classList.remove('active')}let done=[fire>=1,garden>=3,tele>=1].filter(Boolean).length;questCount.textContent=done+'/3'}

canvas.addEventListener('pointerdown',e=>place(e.clientX,e.clientY));
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false});
document.querySelectorAll('.build-slot').forEach(b=>b.onclick=()=>{selected=b.dataset.build;document.querySelectorAll('.build-slot').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');toast(selected==='erase'?'Select a structure to remove':'Placing '+b.querySelector('span:nth-child(2)').textContent)});

const joy=document.getElementById('joystick'),stick=document.getElementById('stick');let joyId=null;
function joyMove(e){if(joyId===null)return;const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,l=Math.hypot(dx,dy),m=r.width*.32;if(l>m){dx=dx/l*m;dy=dy/l*m}stick.style.transform=`translate(${dx}px,${dy}px)`;keys.d=dx>12;keys.a=dx<-12;keys.s=dy>12;keys.w=dy<-12}
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)});joy.addEventListener('pointermove',joyMove);function joyEnd(){joyId=null;stick.style.transform='';keys.d=keys.a=keys.s=keys.w=false}joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);

document.getElementById('menuBtn').onclick=()=>toast('Little world • '+buildings.length+' structures');

function frame(){update();collectNearby();drawGround();const things=[...nodes.map(n=>({z:n.y,draw:()=>n.type==='tree'?tree(n.x,n.y):rock(n.x,n.y)})),...buildings.map(b=>({z:b.y,draw:()=>b.type==='house'?drawHouse(b):b.type==='campfire'?drawFire(b):b.type==='garden'?drawGarden(b):drawTelescope(b)})),{z:player.y,draw:drawPlayer}].sort((a,b)=>a.z-b.z);things.forEach(t=>t.draw());for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.life--;rect(screenX(p.x),screenY(p.y),3,3,p.c);if(p.life<=0)particles.splice(i,1)}requestAnimationFrame(frame)}
updateInventory();frame();
