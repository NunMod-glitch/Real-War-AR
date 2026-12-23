
// ========================================
// REAL WAR AR - FULL SCREEN EDITION
// ========================================

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db, roomCode = "", playerId = crypto.randomUUID();
let playerName = "", myTeam = "", myX = 50, myY = 50;
let channel = null, cameraStream = null;
let renderer = null, gunScene = null, gunCamera = null;
let ammo = 30, playerHP = 100, scopeOn = false;

const $ = id => document.getElementById(id);

document.documentElement.style.cssText =
  "margin:0;width:100%;height:100%;overflow:hidden;background:#080b10";

document.body.style.cssText =
  "margin:0;width:100%;height:100%;overflow:hidden;background:#080b10";

document.body.innerHTML = `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">

<div id="game" style="
position:fixed;inset:0;width:100%;height:100%;height:100dvh;
background:#080b10;color:white;font-family:Arial;overflow:hidden">

<div id="menu" style="padding:25px;text-align:center">
<h1 style="color:#e63946;margin-top:45px">REAL WAR AR</h1>
<p>WORLDWIDE MULTIPLAYER</p>
<div id="status">Connecting...</div>
<input id="name" placeholder="Player name" maxlength="16"
style="padding:15px;width:85%;margin:12px 0;border-radius:8px">
<br>
<button onclick="createRoom()">CREATE ROOM</button>
<br>
<input id="room" placeholder="Room ID"
style="padding:15px;width:85%;margin:12px 0;border-radius:8px">
<br>
<button onclick="joinRoom()">JOIN ROOM</button>
</div>

<div id="lobby" style="display:none;text-align:center;padding:20px">
<h2>ROOM: <span id="roomLabel"></span></h2>
<h3>RED TEAM vs BLUE TEAM</h3>
<div id="players"></div>
<button onclick="startMatch()">START MATCH</button>
</div>

<div id="battle" style="display:none;position:absolute;inset:0;background:#111">

<video id="camera" autoplay playsinline muted
style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>

<div id="gunStage" style="
position:absolute;left:0;bottom:0;width:100%;height:48%;
pointer-events:none;z-index:3"></div>

<div style="
position:absolute;top:env(safe-area-inset-top,12px);
left:12px;z-index:10;width:190px;
padding:10px;background:#000a;border-radius:10px">

<div style="display:flex;justify-content:space-between">
<b>❤️ HP</b><b id="hpNumber">100 / 100</b>
</div>
<div style="height:12px;background:#444;margin-top:6px;border-radius:10px;overflow:hidden">
<div id="hpFill" style="width:100%;height:100%;background:#20d45a"></div>
</div>
<div id="teamLabel" style="margin-top:7px">TEAM</div>
</div>

<div id="crosshair" style="
position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
font-size:35px;color:white;z-index:4;pointer-events:none">＋</div>

<div id="battlePlayers" style="
position:absolute;top:95px;left:10px;z-index:5;
font-size:11px;max-width:180px"></div>

<div style="
position:absolute;bottom:env(safe-area-inset-bottom,12px);
left:10px;right:10px;z-index:10;
display:flex;justify-content:space-between;align-items:end">

<div style="display:grid;grid-template-columns:repeat(3,48px);gap:5px">
<span></span><button onclick="move(0,-5)">▲</button><span></span>
<button onclick="move(-5,0)">◀</button>
<button onclick="move(0,5)">▼</button>
<button onclick="move(5,0)">▶</button>
</div>

<div style="text-align:right">
<div id="ammo" style="font-weight:bold;margin-bottom:5px">30 / 90</div>
<button onclick="fire()">FIRE</button>
<br>
<button onclick="reload()">RELOAD</button>
<button onclick="scope()">AIM</button>
<br>
<button onclick="leaveRoom()">EXIT</button>
</div>
</div>

</div>
</div>

<style>
*{box-sizing:border-box;touch-action:manipulation}
button{
background:#c62828;color:white;border:0;border-radius:9px;
padding:13px 15px;margin:4px;font-weight:bold;font-size:14px
}
input{font-size:16px}
#players div{padding:10px;margin:6px;background:#18212c;border-radius:8px}
</style>
`;

// ---------- SUPABASE ----------

async function connect(){
 try{
  const {createClient}=await import(
   "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
  );
  db=createClient(SUPABASE_URL,SUPABASE_KEY);
  $("status").textContent="ONLINE";
 }catch(e){
  $("status").textContent="Connection error: "+e.message;
 }
}

function getName(){
 playerName=$("name").value.trim();
 if(!playerName){alert("Enter your name");return false}
 return true;
}

function makeCode(){
 return Math.random().toString(36).substring(2,8).toUpperCase();
}

// ---------- ROOMS ----------

async function createRoom(){
 if(!db||!getName())return;
 roomCode=makeCode();
 myTeam="RED";

 const {error}=await db.from("game_rooms").insert({
  room_code:roomCode,host_id:playerId,max_players:10
 });

 if(error){alert(error.message);return}
 await enterRoom();
}

async function joinRoom(){
 if(!db||!getName())return;
 roomCode=$("room").value.trim().toUpperCase();

 if(!roomCode){alert("Enter room ID");return}

 const {data:room,error}=await db.from("game_rooms")
  .select("*").eq("room_code",roomCode).maybeSingle();

 if(error||!room){alert("Room not found");return}

 const {data:existing,error:listError}=await db.from("game_players")
  .select("id,team").eq("room_code",roomCode);

 if(listError){alert(listError.message);return}
 if(existing.length>=10){alert("Room full");return}

 const red=existing.filter(p=>p.team==="RED").length;
 const blue=existing.filter(p=>p.team==="BLUE").length;

 if(red>=5&&blue>=5){alert("Teams full");return}
 myTeam=red<=blue&&red<5?"RED":"BLUE";

 await enterRoom();
}

async function enterRoom(){
 const {error}=await db.from("game_players").insert({
  id:playerId,room_code:roomCode,player_name:playerName,
  team:myTeam,x:myX,y:myY
 });

 if(error){alert(error.message);return}

 $("menu").style.display="none";
 $("lobby").style.display="block";
 $("roomLabel").textContent=roomCode;

 channel=db.channel("room-"+roomCode)
  .on("postgres_changes",{
   event:"*",schema:"public",table:"game_players",
   filter:"room_code=eq."+roomCode
  },refreshPlayers).subscribe();

 await refreshPlayers();
}

async function refreshPlayers(){
 if(!db||!roomCode)return;

 const {data,error}=await db.from("game_players")
  .select("*").eq("room_code",roomCode);

 if(error)return;

 $("players").innerHTML=data.map(p=>`
  <div style="border-left:5px solid ${
   p.team==="RED"?"#ef4444":"#3b82f6"
  }">${escapeText(p.player_name)} - ${p.team}
  ${p.id===playerId?"(YOU)":""}</div>
 `).join("");

 if($("battlePlayers")){
  $("battlePlayers").innerHTML=data.map(p=>`
   <div style="color:${p.team==="RED"?"#ff7777":"#77aaff"}">
   ${escapeText(p.player_name)}: ${Math.round(p.x)},${Math.round(p.y)}
   </div>
  `).join("");
 }
}

function escapeText(v){
 return String(v).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 })[c]);
}

// ---------- FULL SCREEN ----------

async function goFullscreen(){
 try{
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
   await document.documentElement.requestFullscreen();
  }
 }catch(e){
  console.log("Browser fullscreen not available");
 }
}

// ---------- CAMERA ----------

async function startMatch(){
 $("lobby").style.display="none";
 $("battle").style.display="block";
 $("teamLabel").textContent="TEAM: "+myTeam;

 await goFullscreen();

 try{
  cameraStream=await navigator.mediaDevices.getUserMedia({
   video:{facingMode:"environment"},audio:false
  });
  $("camera").srcObject=cameraStream;
 }catch(e){
  alert("Allow camera permission. Camera mode unavailable.");
 }

 await create3Dgun();
 await refreshPlayers();
}

// ---------- 3D GUN ----------

async function create3Dgun(){
 if(renderer)return;

 try{
  const THREE=await import(
   "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
  );

  const stage=$("gunStage");
  gunScene=new THREE.Scene();

  gunCamera=new THREE.PerspectiveCamera(
   45,stage.clientWidth/stage.clientHeight,0.1,100
  );
  gunCamera.position.set(0,0,0);

  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(stage.clientWidth,stage.clientHeight);
  stage.appendChild(renderer.domElement);
  renderer.domElement.style.cssText="width:100%;height:100%";

  gunScene.add(new THREE.HemisphereLight(0xffffff,0x222222,2));

  const light=new THREE.DirectionalLight(0xffffff,3);
  light.position.set(2,3,4);
  gunScene.add(light);

  const gun=new THREE.Group();

  const black=new THREE.MeshStandardMaterial({
   color:0x17191d,metalness:0.75,roughness:0.3
  });
  const dark=new THREE.MeshStandardMaterial({
   color:0x08090b,metalness:0.5,roughness:0.5
  });

  function box(w,h,d,x,y,z,mat=black){
   const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(x,y,z);
   gun.add(m);
  }

  box(0.30,0.20,0.75,0,0,0);
  box(0.10,0.12,0.48,0,0.03,0.60,dark);
  box(0.18,0.18,0.10,0,0.03,0.86);
  box(0.16,0.38,0.20,0,-0.27,0.05,dark);
  box(0.13,0.35,0.16,0.04,-0.26,0.34);
  box(0.12,0.055,0.75,0,0.14,0);
  box(0.23,0.16,0.38,0,0,-0.40,dark);

  const barrel=new THREE.Mesh(
   new THREE.CylinderGeometry(0.035,0.035,0.65,16),dark
  );
  barrel.rotation.x=Math.PI/2;
  barrel.position.set(0,0.015,-0.65);
  gun.add(barrel);

  gun.position.set(0.40,-0.42,-1.5);
  gun.rotation.y=-0.12;
  gun.rotation.x=-0.08;
  gunScene.add(gun);

  function animate(){
   if(!renderer)return;
   requestAnimationFrame(animate);
   renderer.render(gunScene,gunCamera);
  }
  animate();

  window.addEventListener("resize",resizeGun);
 }catch(e){
  console.log("3D error",e);
  alert("3D gun failed to load: "+e.message);
 }
}

function resizeGun(){
 if(!renderer||!gunCamera)return;
 const stage=$("gunStage");
 gunCamera.aspect=stage.clientWidth/stage.clientHeight;
 gunCamera.updateProjectionMatrix();
 renderer.setSize(stage.clientWidth,stage.clientHeight);
}

// ---------- MOVEMENT ----------

async function move(dx,dy){
 myX=Math.max(0,Math.min(100,myX+dx));
 myY=Math.max(0,Math.min(100,myY+dy));

 if(!db||!roomCode)return;

 await db.from("game_players").update({x:myX,y:myY})
  .eq("id",playerId).eq("room_code",roomCode);

 await refreshPlayers();
}

// ---------- WEAPONS ----------

function fire(){
 if(ammo<=0){alert("Reload!");return}
 ammo--;
 $("ammo").textContent="AMMO: "+ammo+" / 90";
}

function reload(){
 ammo=30;
 $("ammo").textContent="AMMO: 30 / 90";
}

function scope(){
 scopeOn=!scopeOn;
 $("camera").style.transform=scopeOn?"scale(1.5)":"scale(1)";
 $("crosshair").style.fontSize=scopeOn?"55px":"35px";
}

// ---------- HEALTH ----------

function updateHealth(){
 $("hpFill").style.width=playerHP+"%";
 $("hpFill").style.background=
  playerHP>50?"#20d45a":playerHP>25?"#ffb020":"#ff2222";
 $("hpNumber").textContent=playerHP+" / 100";
}

function takeDamage(amount=10){
 playerHP=Math.max(0,playerHP-amount);
 updateHealth();
 if(playerHP===0)alert("YOU ARE ELIMINATED!");
}

function healPlayer(amount=20){
 playerHP=Math.min(100,playerHP+amount);
 updateHealth();
}

window.takeDamage=takeDamage;
window.healPlayer=healPlayer;

// ---------- EXIT ----------

async function leaveRoom(){
 if(cameraStream){
  cameraStream.getTracks().forEach(t=>t.stop());
  cameraStream=null;
 }

 if(channel){
  await db.removeChannel(channel);
  channel=null;
 }

 if(db&&roomCode){
  await db.from("game_players").delete()
   .eq("id",playerId).eq("room_code",roomCode);
 }

 if(renderer){
  renderer.dispose();
  renderer.domElement.remove();
  renderer=null;
 }

 roomCode="";
 $("battle").style.display="none";
 $("lobby").style.display="none";
 $("menu").style.display="block";
 $("status").textContent="You left the room";

 if(document.fullscreenElement){
  try{await document.exitFullscreen()}catch(e){}
 }
}

window.createRoom=createRoom;
window.joinRoom=joinRoom;
window.startMatch=startMatch;
window.move=move;
window.fire=fire;
window.reload=reload;
window.scope=scope;
window.leaveRoom=leaveRoom;

connect();
