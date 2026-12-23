
/* ==========================================
   REAL WAR AR - CAMERA LASER TAG VERSION
   ========================================== */

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db = null;
let myId = crypto.randomUUID();
let roomCode = "";
let myName = "Player";
let myTeam = "RED";
let players = [];
let hp = 100;
let ammo = 30;
let gameStarted = false;
let channel = null;
let syncTimer = null;
let cameraStream = null;
let three = null;
let gun = null;
let renderer = null;
let scene = null;
let camera3D = null;
let recoil = 0;
let muzzleTime = 0;
let aimMode = false;
let markedTarget = null;
let orientationHandler = null;

/* ---------- INTERFACE ---------- */

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
html,body{
 margin:0;width:100%;height:100%;overflow:hidden;
 background:#05080c;color:white;font-family:Arial,sans-serif;
}
button,input{font:inherit}
button{
 border:1px solid #ffffff55;border-radius:9px;
 padding:11px 14px;background:#d9232e;color:white;
 font-weight:bold;
}
input{
 background:#18212b;color:white;border:1px solid #ffffff44;
 border-radius:9px;padding:13px;width:100%;margin:6px 0;
}
#lobby{
 position:fixed;inset:0;overflow:auto;
 background:linear-gradient(140deg,#202a38,#080b10);
 padding:25px;text-align:center;
}
.logo{font-size:32px;font-weight:900;color:#ff343d;margin:35px 0 5px}
.sub{color:#aab5c2;margin-bottom:25px}
.panel{
 max-width:420px;margin:15px auto;padding:18px;
 border-radius:14px;background:#18212c;text-align:left;
}
.panel h3{margin-top:0}
.panel button{width:100%;margin-top:8px}
#status{color:#9ce6b0}
#game{display:none;position:fixed;inset:0;background:#000}
#video{
 position:absolute;inset:0;width:100%;height:100%;
 object-fit:cover;background:#080b10;
}
#shade{
 position:absolute;inset:0;pointer-events:none;
 background:linear-gradient(180deg,#0008,transparent 30%,transparent 65%,#0009);
}
#top{
 position:absolute;top:9px;left:9px;right:9px;
 display:flex;justify-content:space-between;align-items:center;
 gap:7px;z-index:5;
}
.tag{
 background:#101820d9;padding:9px 11px;
 border:1px solid #ffffff33;border-radius:8px;
 font-size:12px;font-weight:bold;
}
#roomTag{color:#ffe16b}
#teamTag.red{color:#ff6666}
#teamTag.blue{color:#65aaff}
#exit{background:#303944}
#players{
 position:absolute;top:55px;left:9px;z-index:5;
 background:#101820d9;border:1px solid #ffffff33;
 border-radius:9px;padding:9px;width:145px;
 max-height:145px;overflow:auto;font-size:11px;
}
.player{padding:5px 0;border-bottom:1px solid #ffffff22}
.red{color:#ff6666}.blue{color:#75b4ff}
#crosshair{
 position:absolute;left:50%;top:48%;
 width:35px;height:35px;transform:translate(-50%,-50%);
 z-index:4;pointer-events:none;
}
#crosshair:before,#crosshair:after{
 content:"";position:absolute;background:#aaffd8;
 box-shadow:0 0 7px #00ff9d;
}
#crosshair:before{width:2px;height:35px;left:16px}
#crosshair:after{height:2px;width:35px;top:16px}
#crosshair span{
 position:absolute;width:7px;height:7px;border:1px solid white;
 border-radius:50%;left:13px;top:13px;
}
#targetText{
 position:absolute;top:calc(48% + 30px);left:50%;
 transform:translateX(-50%);z-index:4;
 font-size:10px;letter-spacing:2px;color:#aaffd8;
 text-shadow:0 1px 5px black;white-space:nowrap;
}
#gunCanvas{
 position:absolute;bottom:0;left:50%;
 transform:translateX(-50%);
 width:min(58vw,520px);height:42%;
 z-index:3;pointer-events:none;
}
#bottom{
 position:absolute;bottom:10px;left:10px;right:10px;
 display:flex;justify-content:space-between;align-items:end;
 z-index:7;pointer-events:none;
}
#bottom>*{pointer-events:auto}
#health{
 background:#101820dc;padding:9px;border-radius:8px;
 width:115px;font-size:12px;
}
#healthBar{height:7px;background:#333;margin-top:5px;border-radius:8px}
#healthFill{height:100%;width:100%;background:#20db75}
#ammo{
 background:#101820dc;padding:10px;border-radius:8px;
 font-size:14px;font-weight:bold;
}
#buttons{display:flex;gap:7px;align-items:end}
.control{
 min-width:53px;min-height:48px;background:#1b2939dd;
 border-radius:9px;font-size:11px;padding:9px;
}
#fire{width:68px;height:68px;border-radius:50%;background:#e32c28}
#aim{background:#244d75}
#reload{background:#343b45}
#flash{
 position:absolute;inset:0;z-index:6;pointer-events:none;
 background:#fff;opacity:0;transition:opacity .08s;
}
#message{
 display:none;position:absolute;z-index:12;top:50%;left:50%;
 transform:translate(-50%,-50%);padding:13px 20px;
 border-radius:9px;background:#101820eF;
 text-align:center;font-weight:bold;
}
#orientation{
 display:none;position:absolute;inset:0;z-index:20;
 background:#080b10;align-items:center;justify-content:center;
 text-align:center;padding:25px;
}
@media(orientation:portrait){
 #orientation{display:flex}
}
</style>

<div id="lobby">
 <div class="logo">REAL WAR AR</div>
 <div class="sub">MULTIPLAYER AR LASER TAG</div>

 <div class="panel">
  <h3>CREATE GAME ROOM</h3>
  <input id="createName" placeholder="Your player name" maxlength="18">
  <button onclick="createRoom()">CREATE ROOM</button>
 </div>

 <div class="panel">
  <h3>JOIN GAME ROOM</h3>
  <input id="joinName" placeholder="Your player name" maxlength="18">
  <input id="roomInput" placeholder="Enter room code" maxlength="8">
  <button onclick="joinRoom()">JOIN ROOM</button>
 </div>

 <p id="status">Connecting to server...</p>
</div>

<div id="game">
 <video id="video" autoplay playsinline muted></video>
 <div id="shade"></div>
 <div id="flash"></div>

 <div id="orientation">
  <div>
   <h2>ROTATE YOUR PHONE</h2>
   <p>Hold your iPhone horizontally to play REAL WAR AR.</p>
  </div>
 </div>

 <div id="top">
  <div class="tag" id="roomTag">ROOM: -----</div>
  <div class="tag" id="teamTag">TEAM: RED</div>
  <button id="exit" onclick="leaveGame()">EXIT</button>
 </div>

 <div id="players">
  <b>PLAYERS</b>
  <div id="playerList">Waiting...</div>
 </div>

 <div id="crosshair"><span></span></div>
 <div id="targetText">AR SCANNER</div>

 <canvas id="gunCanvas"></canvas>

 <div id="bottom">
  <div id="health">
   HP: <span id="hpText">100</span>
   <div id="healthBar"><div id="healthFill"></div></div>
  </div>

  <div id="buttons">
   <button class="control" id="aim" onclick="toggleAim()">AIM</button>
   <button class="control" id="reload" onclick="reloadGun()">RELOAD</button>
   <div id="ammo">30 / 30</div>
   <button id="fire" onclick="fireGun()">FIRE</button>
  </div>
 </div>

 <div id="message"></div>
</div>
`;

/* ---------- SUPABASE ---------- */

const supabaseScript = document.createElement("script");
supabaseScript.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

supabaseScript.onload = () => {
 try {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  document.getElementById("status").textContent = "SERVER READY";
 } catch(e) {
  document.getElementById("status").textContent = e.message;
 }
};
supabaseScript.onerror = () => {
 document.getElementById("status").textContent = "Supabase failed to load.";
};
document.head.appendChild(supabaseScript);

/* ---------- ROOMS ---------- */

function randomCode(){
 return Math.random().toString(36).substring(2,8).toUpperCase();
}

async function createRoom(){
 if(!db) return alert("Wait for server connection.");

 myName = document.getElementById("createName").value.trim() || "Player";
 roomCode = randomCode();

 const {error} = await db.from("game_rooms").insert({
  room_code:roomCode
 });

 if(error) return alert("Create room failed: " + error.message);
 await enterRoom();
}

async function joinRoom(){
 if(!db) return alert("Wait for server connection.");

 myName = document.getElementById("joinName").value.trim() || "Player";
 roomCode = document.getElementById("roomInput").value.trim().toUpperCase();

 if(!roomCode) return alert("Enter room code.");

 const {data,error} = await db.from("game_rooms")
  .select("room_code")
  .eq("room_code",roomCode)
  .maybeSingle();

 if(error || !data) return alert("Room not found.");
 await enterRoom();
}

async function enterRoom(){
 const {data:existing,error} = await db.from("game_players")
  .select("id,team")
  .eq("room_code",roomCode);

 if(error) return alert(error.message);
 if((existing || []).length >= 10) return alert("Room is full.");

 const red = (existing || []).filter(p=>p.team==="RED").length;
 const blue = (existing || []).filter(p=>p.team==="BLUE").length;
 myTeam = red <= blue ? "RED" : "BLUE";

 const {error:joinError} = await db.from("game_players").insert({
  id:myId,
  room_code:roomCode,
  player_name:myName,
  team:myTeam,
  x:50,
  y:50,
  hp:100,
  alive:true
 });

 if(joinError) return alert("Join failed: " + joinError.message);

 gameStarted = true;
 document.getElementById("lobby").style.display = "none";
 document.getElementById("game").style.display = "block";
 document.getElementById("roomTag").textContent = "ROOM: " + roomCode;

 const teamTag = document.getElementById("teamTag");
 teamTag.textContent = "TEAM: " + myTeam;
 teamTag.className = "tag " + myTeam.toLowerCase();

 await startCamera();
 startMultiplayer();
 start3DGun();

 syncTimer = setInterval(refreshPlayers,1000);
}

/* ---------- CAMERA ---------- */

async function startCamera(){
 try{
  if(!navigator.mediaDevices?.getUserMedia){
   throw new Error("Camera requires HTTPS.");
  }

  cameraStream = await navigator.mediaDevices.getUserMedia({
   video:{
    facingMode:{ideal:"environment"},
    width:{ideal:1280},
    height:{ideal:720}
   },
   audio:false
  });

  document.getElementById("video").srcObject = cameraStream;

  if(screen.orientation?.lock){
   screen.orientation.lock("landscape").catch(()=>{});
  }
 }catch(e){
  showMessage("Camera error: allow camera access.");
  console.error(e);
 }
}

/* ---------- LIVE PLAYERS ---------- */

function startMultiplayer(){
 channel = db.channel("realwar-" + roomCode)
 .on("postgres_changes",{
  event:"*",
  schema:"public",
  table:"game_players",
  filter:"room_code=eq." + roomCode
 },refreshPlayers)
 .subscribe();

 refreshPlayers();
}

async function refreshPlayers(){
 if(!gameStarted) return;

 const {data,error} = await db.from("game_players")
  .select("id,player_name,team,hp,alive,x,y")
  .eq("room_code",roomCode);

 if(error) return;

 players = data || [];
 const list = document.getElementById("playerList");

 list.innerHTML = players.map(p=>{
  const color = p.team==="RED" ? "red":"blue";
  const you = p.id===myId ? " (YOU)":"";
  return `<div class="player ${color}">
   ${safe(p.player_name)}${you}<br>
   ${p.team} | HP ${p.hp}
  </div>`;
 }).join("") || "Waiting...";
}

function safe(s){
 return String(s).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));
}

/* ---------- 3D GUN ---------- */

async function start3DGun(){
 try{
  three = await import(
   "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
  );

  const THREE = three;
  const canvas = document.getElementById("gunCanvas");

  scene = new THREE.Scene();
  camera3D = new THREE.PerspectiveCamera(40,1,.1,100);
  camera3D.position.set(0,0,5);

  renderer = new THREE.WebGLRenderer({
   canvas,alpha:true,antialias:true
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));

  scene.add(new THREE.AmbientLight(0xffffff,1.5));
  const light = new THREE.DirectionalLight(0xffffff,2);
  light.position.set(2,4,5);
  scene.add(light);

  gun = new THREE.Group();

  const metal = new THREE.MeshStandardMaterial({
   color:0x252d36,metalness:.85,roughness:.3
  });
  const black = new THREE.MeshStandardMaterial({
   color:0x090d13,metalness:.4,roughness:.5
  });
  const red = new THREE.MeshStandardMaterial({
   color:0xd21e2b,metalness:.5,roughness:.35
  });

  function block(x,y,z,w,h,d,mat){
   const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(x,y,z);
   gun.add(m);
  }

  // Stylized fictional game prop.
  block(0,0,0,1.7,.32,.42,metal);
  block(.2,.23,0,.8,.15,.25,black);
  block(.7,0,0,.55,.2,.28,black);
  block(-.35,-.42,0,.38,.65,.32,black);
  block(-.75,0,0,.25,.22,.3,metal);
  block(0,-.02,.23,.65,.08,.08,red);
  block(.15,.42,0,.2,.1,.18,red);

  gun.position.set(0,-.55,0);
  gun.rotation.z=-.08;
  scene.add(gun);

  function resize(){
   const w=canvas.clientWidth;
   const h=canvas.clientHeight;
   if(!w || !h) return;
   renderer.setSize(w,h,false);
   camera3D.aspect=w/h;
   camera3D.updateProjectionMatrix();
  }
  window.addEventListener("resize",resize);
  resize();

  function animate(){
   if(!renderer) return;
   requestAnimationFrame(animate);

   if(gun){
    recoil *= .82;
    gun.position.z=recoil;
    gun.rotation.x=recoil*.25;
   }

   renderer.render(scene,camera3D);
  }
  animate();

 }catch(e){
  console.error(e);
  showMessage("3D gun could not load.");
 }
}

/* ---------- AIM AND FIRE ---------- */

function toggleAim(){
 aimMode=!aimMode;
 document.getElementById("aim").textContent=aimMode?"AIM ON":"AIM";
 document.getElementById("crosshair").style.transform=
  aimMode?"translate(-50%,-50%) scale(1.5)":"translate(-50%,-50%)";
 document.getElementById("targetText").textContent=
  aimMode?"AIMING - MOVE PHONE":"AR SCANNER";
}

function fireGun(){
 if(!gameStarted) return;
 if(ammo<=0){
  showMessage("RELOAD YOUR GAME GUN");
  return;
 }

 ammo--;
 document.getElementById("ammo").textContent=ammo+" / 30";

 recoil=-.55;
 muzzleTime=Date.now();

 const flash=document.getElementById("flash");
 flash.style.opacity=".35";
 setTimeout(()=>flash.style.opacity="0",65);

 showMessage("FIRE!");

 // Firing is visual only. No player HP is changed.
}

function reloadGun(){
 ammo=30;
 document.getElementById("ammo").textContent="30 / 30";
 showMessage("RELOADED");
}

/* ---------- MESSAGES ---------- */

let messageTimer;

function showMessage(msg){
 const box=document.getElementById("message");
 box.textContent=msg;
 box.style.display="block";
 clearTimeout(messageTimer);
 messageTimer=setTimeout(()=>box.style.display="none",1200);
}

/* ---------- EXIT ---------- */

async function leaveGame(){
 gameStarted=false;

 if(syncTimer) clearInterval(syncTimer);
 if(channel) await db.removeChannel(channel);

 if(cameraStream){
  cameraStream.getTracks().forEach(t=>t.stop());
  cameraStream=null;
 }

 if(db){
  await db.from("game_players")
   .delete()
   .eq("id",myId)
   .eq("room_code",roomCode);
 }

 if(renderer){
  renderer.dispose();
  renderer=null;
 }

 gun=null;
 roomCode="";
 document.getElementById("video").srcObject=null;
 document.getElementById("game").style.display="none";
 document.getElementById("lobby").style.display="block";
 document.getElementById("status").textContent="You left the room.";
}
