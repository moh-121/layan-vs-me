
(()=>{
"use strict";

const canvas=document.getElementById("game");
const ctx=canvas.getContext("2d");
if(!ctx)return;

const W=900,H=520;
let dpr=1,scale=1,ox=0,oy=0,last=0,elapsed=0,shake=0;
let player,boss,keys={},touch={left:false,right:false};
let gameOver=false,particles=[],potions=[];

const $=id=>document.getElementById(id);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

function resize(){
 dpr=Math.min(window.devicePixelRatio||1,2);
 canvas.width=Math.max(1,Math.floor(innerWidth*dpr));
 canvas.height=Math.max(1,Math.floor(innerHeight*dpr));
 scale=Math.min(canvas.width/W,canvas.height/H);
 ox=(canvas.width-W*scale)/2;
 oy=(canvas.height-H*scale)/2;
}
window.addEventListener("resize",resize);
resize();

function fighter(name,x,kind){
 return {
  name,x,y:390,kind,face:kind==="layan"?1:-1,
  health:kind==="layan"?115:100,
  maxHealth:kind==="layan"?115:100,
  state:"idle",move:null,timer:0,duration:0,hit:false,
  cooldown:0,stun:0,flash:0,vx:0,walk:0,aiWait:1.2
 };
}

function reset(){
 player=fighter("LAYAN",270,"layan");
 boss=fighter("MOHAMMED",640,"mohammed");
 gameOver=false;
 elapsed=0;
 shake=0;
 particles=[];
 potions=[];
 $("message").style.opacity=0;
 $("restart").style.display="none";
 $("moveName").textContent="";
 updateBars();
}
reset();

const moves={
 jab:{
  label:"QUICK JAB",duration:.37,
  active:[.12,.25],damage:8,range:95,stun:.2
 },
 cross:{
  label:"CROSS PUNCH",duration:.5,
  active:[.17,.34],damage:13,range:108,stun:.32
 },
 special:{
  label:"CHEMICAL POTION!",duration:.8
 },
 weld:{
  label:"WELDER'S SWING",duration:.67,
  active:[.28,.46],damage:9,range:105,stun:.32
 }
};

function startMove(f,type){
 if(gameOver||f.stun>0||f.cooldown>0||f.state==="attack")return false;
 const m=moves[type];
 if(!m)return false;

 f.state="attack";
 f.move=type;
 f.timer=0;
 f.duration=m.duration;
 f.hit=false;
 f.cooldown=m.duration*(type==="special"?1.1:.68);

 if(f===player)$("moveName").textContent=m.label;
 return true;
}

function light(){startMove(player,"jab");}
function heavy(){startMove(player,"cross");}
function chem(){startMove(player,"special");}

function burst(x,y,color,count){
 for(let i=0;i<count;i++){
  const a=Math.random()*Math.PI*2;
  const s=45+Math.random()*190;
  particles.push({
   x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-35,
   life:.4+Math.random()*.35,max:.75,
   color,size:2+Math.random()*5
  });
 }
}

function updateBars(){
 $("playerBar").style.width=player.health/player.maxHealth*100+"%";
 $("bossBar").style.width=boss.health/boss.maxHealth*100+"%";
}

function finish(won){
 gameOver=true;
 $("message").innerHTML=won?
  'CHEMISTRY WINS! <small>LAYAN IS THE CHAMPION! ❤️</small>':
  'ONE MORE EXPERIMENT! <small>GET BACK IN THERE, LAYAN!</small>';
 $("message").style.opacity=1;
 $("restart").style.display="block";
}

function damage(target,amount,stun,from){
 target.health=Math.max(0,target.health-amount);
 target.stun=stun;
 target.state="hurt";
 target.flash=.2;
 target.vx=from*120;
 shake=6;
 burst(target.x,target.y-80,"#f6d6a3",12);
 updateBars();
 if(target.health<=0)finish(target===boss);
}

function hit(a,b){
 if(a.move==="special"||a.hit)return;
 const m=moves[a.move];
 if(!m)return;

 const t=a.timer/a.duration;
 if(t<m.active[0]||t>m.active[1])return;

 if(Math.abs(a.x-b.x)<m.range){
  a.hit=true;
  damage(b,m.damage,m.stun,a.face);
 }
}

function throwPotion(f){
 const direction=f.face;
 potions.push({
  x:f.x+direction*35,y:f.y-104,
  vx:direction*350,vy:-115,
  rotation:0,life:2.5,hit:false
 });
 burst(f.x+direction*30,f.y-104,"#a4ffe4",6);
}

function potionImpact(p){
 if(p.hit)return;
 p.hit=true;
 burst(p.x,p.y,"#77f2c7",24);
 burst(p.x,p.y,"#b68aff",15);
 shake=10;
 damage(boss,25,.65,player.face);
}

function update(dt){
 if(gameOver)return;

 elapsed+=dt;
 shake=Math.max(0,shake-dt*28);

 for(const f of [player,boss]){
  f.face=f===player?
   (player.x<boss.x?1:-1):
   (boss.x<player.x?1:-1);

  f.cooldown=Math.max(0,f.cooldown-dt);
  f.flash=Math.max(0,f.flash-dt);
  f.stun=Math.max(0,f.stun-dt);

  if(f.state==="attack"){
   const previous=f.timer;
   f.timer+=dt;

   if(f===player&&f.move==="special"&&!f.hit&&
      previous/f.duration<.36&&
      f.timer/f.duration>=.36){
    f.hit=true;
    throwPotion(f);
   }else if(f!==player){
    hit(f,player);
   }else{
    hit(f,boss);
   }

   if(f.timer>=f.duration){
    f.state="idle";
    f.move=null;
   }
  }else if(f.stun<=0){
   f.state="idle";
  }

  f.x+=f.vx*dt;
  f.vx*=Math.pow(.001,dt);
  f.x=clamp(f.x,70,830);
 }

 if(player.state!=="attack"&&player.stun<=0){
  const dir=
   (keys.ArrowRight||keys.KeyD||touch.right?1:0)-
   (keys.ArrowLeft||keys.KeyA||touch.left?1:0);

  player.vx=dir*205;
  if(dir)player.walk+=dt*11;
 }

 if(boss.state!=="attack"&&boss.stun<=0){
  const distance=player.x-boss.x;
  boss.aiWait-=dt;

  if(Math.abs(distance)>115){
   boss.vx=Math.sign(distance)*70;
  }else{
   boss.vx=0;
  }

  if(boss.aiWait<=0&&Math.abs(distance)<160){
   const choices=["jab","cross","weld"];
   startMove(boss,choices[Math.floor(Math.random()*choices.length)]);
   boss.aiWait=1.3+Math.random();
  }
 }

 if(Math.abs(player.x-boss.x)<49){
  const mid=(player.x+boss.x)/2;
  if(player.x<boss.x){
   player.x=mid-25;
   boss.x=mid+25;
  }else{
   player.x=mid+25;
   boss.x=mid-25;
  }
 }

 for(let i=potions.length-1;i>=0;i--){
  const p=potions[i];
  p.life-=dt;
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
  p.vy+=360*dt;
  p.rotation+=dt*5;

  if(p.x>boss.x-25&&p.x<boss.x+25&&
     p.y>boss.y-145&&p.y<boss.y){
   potionImpact(p);
   potions.splice(i,1);
   continue;
  }

  if(p.life<=0||p.x<0||p.x>W||p.y>H){
   burst(p.x,p.y,"#a4ffe4",8);
   potions.splice(i,1);
  }
 }

 for(let i=particles.length-1;i>=0;i--){
  const p=particles[i];
  p.life-=dt;
  p.x+=p.vx*dt;
  p.y+=p.vy*dt;
  p.vy+=240*dt;
  if(p.life<=0)particles.splice(i,1);
 }
}

function rounded(x,y,w,h,r,color){
 ctx.fillStyle=color;
 ctx.beginPath();
 ctx.moveTo(x+r,y);
 ctx.lineTo(x+w-r,y);
 ctx.quadraticCurveTo(x+w,y,x+w,y+r);
 ctx.lineTo(x+w,y+h-r);
 ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
 ctx.lineTo(x+r,y+h);
 ctx.quadraticCurveTo(x,y+h,x,y+h-r);
 ctx.lineTo(x,y+r);
 ctx.quadraticCurveTo(x,y,x+r,y);
 ctx.closePath();
 ctx.fill();
}

function circle(x,y,r,color){
 ctx.fillStyle=color;
 ctx.beginPath();
 ctx.arc(x,y,r,0,Math.PI*2);
 ctx.fill();
}

function line(x1,y1,x2,y2,width,color){
 ctx.strokeStyle=color;
 ctx.lineWidth=width;
 ctx.lineCap="round";
 ctx.beginPath();
 ctx.moveTo(x1,y1);
 ctx.lineTo(x2,y2);
 ctx.stroke();
}

function limb(x,y,a,b,l1,l2,color,width,hand){
 const ex=x+Math.cos(a)*l1;
 const ey=y+Math.sin(a)*l1;
 const wx=ex+Math.cos(b)*l2;
 const wy=ey+Math.sin(b)*l2;
 line(x,y,ex,ey,width,color);
 circle(ex,ey,width*.48,color);
 line(ex,ey,wx,wy,width*.78,color);
 circle(wx,wy,width*.62,hand);
}

function drawLayan(){
 rounded(-20,-105,40,62,8,"#e8eee9");
 rounded(-5,-102,10,48,2,"#b5d4d0");
 line(-13,-90,-3,-78,2,"#72a9a1");
 line(13,-90,3,-78,2,"#72a9a1");
 circle(0,-83,6,"#72c9b7");
 line(-3,-86,3,-86,2,"#f2ffff");
 line(0,-89,0,-86,2,"#f2ffff");

 circle(0,-124,18,"#34232f");
 circle(-12,-119,8,"#34232f");
 circle(0,-119,15,"#f0c9ac");
 circle(-6,-121,2,"#34232f");
 circle(6,-121,2,"#34232f");
 line(-2,-111,3,-110,1.5,"#a66c65");

 line(-13,-134,13,-134,3,"#70c9c2");
 circle(-8,-134,5,"#b5f5e9");
 circle(8,-134,5,"#b5f5e9");
}

function drawMohammed(){
 rounded(-21,-105,42,63,8,"#34343f");
 rounded(-15,-100,30,13,3,"#5c5660");
 line(-12,-88,12,-88,3,"#d28b45");
 rounded(-17,-67,34,22,3,"#55515a");

 circle(0,-120,16,"#d8ad91");
 circle(0,-134,17,"#29232a");
 rounded(-16,-135,32,8,4,"#29232a");
 circle(-6,-121,2,"#211c20");
 circle(6,-121,2,"#211c20");
 line(-2,-113,3,-112,1.5,"#805548");

 rounded(-19,-148,38,12,4,"#35313b");
 rounded(-14,-145,28,5,2,"#d6a65b");
}

function drawFighter(f){
 ctx.save();
 ctx.translate(f.x,f.y);
 ctx.scale(f.face,1);

 const attacking=f.state==="attack";
 const t=attacking?clamp(f.timer/f.duration,0,1):0;
 const type=f.move;
 let lean=0;

 let frontA=.55,frontB=-.75;
 let backA=.55,backB=-.75;
 let frontLeg=1.15,backLeg=2.0;

 if(attacking){
  if(type==="jab"){
   frontA=.12+Math.sin(t*Math.PI)*.08;
   frontB=-.05;
   lean=4;
  }
  if(type==="cross"||type==="weld"){
   backA=.08;
   backB=-.05;
   lean=8;
  }
  if(type==="special"){
   frontA=-.25;
   frontB=-.1;
   backA=-.4;
   backB=-.2;
   lean=10;
  }
 }

 if(f.state==="hurt"){
  lean=-10;
  frontA=-1.1;
  backA=-1.1;
  frontB=-1.5;
  backB=-1.5;
 }

 ctx.fillStyle="#0005";
 ctx.beginPath();
 ctx.ellipse(0,4,37,9,0,0,Math.PI*2);
 ctx.fill();

 limb(-10,-48,backLeg,backLeg+.1,30,30,"#34333c",13,"#27242d");
 limb(10,-48,frontLeg,frontLeg+.05,30,30,"#34333c",13,"#27242d");
 rounded(-39,-1,24,10,3,"#282631");
 rounded(13,-1,25,10,3,"#282631");

 ctx.save();
 ctx.rotate(lean*Math.PI/180);
 if(f.kind==="layan")drawLayan();
 else drawMohammed();
 ctx.restore();

 const sleeve=f.kind==="layan"?"#e7ece7":"#393640";
 const glove=f.kind==="layan"?"#b9e9df":"#d3a77e";

 limb(-16,-91,backA,backB,19,19,sleeve,11,glove);
 limb(16,-91,frontA,frontB,19,19,sleeve,12,glove);

 if(f.flash>0){
  ctx.globalAlpha=.3;
  rounded(-28,-145,56,150,10,"#fff");
  ctx.globalAlpha=1;
 }
 ctx.restore();
}

function drawPotion(p){
 ctx.save();
 ctx.translate(p.x,p.y);
 ctx.rotate(p.rotation);

 ctx.fillStyle="#9af7d7";
 ctx.strokeStyle="#effff9";
 ctx.lineWidth=2;
 ctx.beginPath();
 ctx.moveTo(-5,-15);
 ctx.lineTo(-5,-23);
 ctx.lineTo(5,-23);
 ctx.lineTo(5,-15);
 ctx.quadraticCurveTo(13,-10,12,2);
 ctx.quadraticCurveTo(12,14,0,15);
 ctx.quadraticCurveTo(-12,14,-12,2);
 ctx.quadraticCurveTo(-13,-10,-5,-15);
 ctx.fill();
 ctx.stroke();

 rounded(-9,0,18,10,4,"#55d9bd");
 rounded(-4,-28,8,7,2,"#d8b46b");
 circle(0,-4,3,"#effff9");
 ctx.restore();
}

function drawParticles(){
 for(const p of particles){
  ctx.globalAlpha=clamp(p.life/p.max,0,1);
  circle(p.x,p.y,p.size,p.color);
 }
 ctx.globalAlpha=1;
}

function drawBackground(){
 const sky=ctx.createLinearGradient(0,0,0,H);
 sky.addColorStop(0,"#25253e");
 sky.addColorStop(.58,"#57445e");
 sky.addColorStop(1,"#b77a72");
 ctx.fillStyle=sky;
 ctx.fillRect(0,0,W,H);

 for(let i=0;i<5;i++){
  const x=35+i*175;
  rounded(x,75,125,165,5,"#2b2c45");
  ctx.strokeStyle="#d6b4a355";
  ctx.lineWidth=3;
  ctx.strokeRect(x,75,125,165);
  line(x+62,75,x+62,240,2,"#d6b4a355");
  line(x,155,x+125,155,2,"#d6b4a355");
 }

 circle(745,110,38,"#f6d4b0");

 rounded(30,250,840,18,3,"#493e51");
 for(let i=0;i<5;i++){
  const x=75+i*155;
  rounded(x,205,35,44,5,"#4e6976");
  rounded(x+7,191,21,17,3,"#86d8cb");
  rounded(x+9,222,17,23,3,"#69b7b0");
 }

 for(let i=0;i<3;i++){
  const x=160+i*290;
  line(x,0,x,48,3,"#383343");
  rounded(x-26,45,52,9,4,"#e9c58e");
 }

 rounded(710,270,140,20,4,"#3a3540");
 rounded(755,220,50,50,4,"#373743");
 line(780,220,780,195,5,"#b3a4a0");

 for(let i=0;i<5;i++){
  circle(700+i*8,220+Math.sin(elapsed*7+i)*8,2,"#ffc76b");
 }

 ctx.fillStyle="#292635";
 ctx.fillRect(0,325,W,195);
 for(let x=0;x<W;x+=60)line(x,325,x-70,520,1,"#ffffff12");
 for(let y=360;y<520;y+=35)line(0,y,W,y,1,"#ffffff12");
 line(0,325,W,325,4,"#e5b28e");
}

function draw(){
 ctx.setTransform(1,0,0,1,0,0);
 ctx.fillStyle="#171522";
 ctx.fillRect(0,0,canvas.width,canvas.height);

 ctx.setTransform(scale*dpr,0,0,scale*dpr,ox,oy);
 ctx.save();

 if(shake>0){
  ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
 }

 drawBackground();
 drawFighter(player);
 drawFighter(boss);

 for(const p of potions)drawPotion(p);
 drawParticles();

 ctx.textAlign="center";
 ctx.font="bold 13px Arial";
 ctx.fillStyle="#fff";
 ctx.fillText("LAYAN ✦",player.x,player.y-164);
 ctx.fillText("MOHAMMED",boss.x,boss.y-164);

 ctx.restore();
}

function frame(now){
 const dt=Math.min((now-last)/1000||0,.033);
 last=now;
 update(dt);
 draw();
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keyboard controls
window.addEventListener("keydown",e=>{
 keys[e.code]=true;

 if(["ArrowLeft","ArrowRight","Space"].includes(e.code)){
  e.preventDefault();
 }

 if(e.repeat)return;
 if(e.code==="KeyJ")light();
 if(e.code==="KeyK")heavy();
 if(e.code==="KeyL")chem();
});

window.addEventListener("keyup",e=>keys[e.code]=false);

window.addEventListener("blur",()=>{
 keys={};
 touch.left=false;
 touch.right=false;
});

function hold(id,prop){
 const el=$(id);
 const down=e=>{e.preventDefault();touch[prop]=true;};
 const up=e=>{e.preventDefault();touch[prop]=false;};

 el.addEventListener("pointerdown",down);
 el.addEventListener("pointerup",up);
 el.addEventListener("pointercancel",up);
 el.addEventListener("pointerleave",up);
}

hold("left","left");
hold("right","right");

function tap(id,fn){
 $(id).addEventListener("pointerdown",e=>{
  e.preventDefault();
  fn();
 });
}

tap("light",light);
tap("heavy",heavy);
tap("special",chem);

$("restart").addEventListener("click",reset);

})();
