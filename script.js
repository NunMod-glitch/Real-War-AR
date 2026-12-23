
/* ==========================================
   REAL WAR AR - COMPLETE MOBILE GAME
   ========================================== */

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db = null;
let myId = crypto.randomUUID();
let roomCode = "";
let myName = "Player";
let myTeam = "RED";
let players = [];
let ammo = 30;
let gameStarted = false;
let channel = null;
let syncTimer = null;
let cameraStream = null;
let renderer = null;
let scene = null;
let camera3D = null;
let gun = null;
let recoil = 0;
let aiming = false;

/* ============== INTERFACE ============== */

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#070a0e;color:white;font-family:Arial}
button,input{font:inherit}
button{background:#d71920;color:white;border:0;border-radius:10px;padding:13px;font-weight:bold}
input{background:#19212b;color:white;border:0;border-radius:10px;padding:14px;width:100%;margin:7px 0}
#lobby{height:100vh;overflow:auto;text-align:center;padding:25px;background:linear-gradient(150deg,#202a38,#080b10)}
.logo{font-size:35px;font-weight:900;color:#e52c32;margin:45px 0 10px}
.sub{color:#929eaa;margin-bottom:35px}
.panel{background:#151d27;padding:20px;border-radius:15px;margin:15px auto;max-width:440px;text-align:left}
.panel button{width:100%;margin-top:8px}
#status{color:#a9e6b9}
#game{display:none;position:fixed;inset:0;background:#000}
#video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#shade{position:absolute;inset:0;background:linear-gradient(#0007,transparent 35%,transparent 70%,#0008);pointer-events:none}
#top{position:absolute;top:9px;left:9px;right:9px;display:flex;justify-content:space-between;gap:6px;align-items:center;z-index:5}
.tag{background:#101820dd;border:1px solid #ffffff33;padding:9px;border-radius:8px;font-size:12px;font-weight:bold}
#roomTag{color:#ffe16b}
.red{color:#ff6666}.blue{color:#6cb4ff}
#exit{background:#333}
#players{position:absolute;top:58px;left:9px;background:#101820dd;padding:9px;border-radius:9px;width:140px;max-height:145px;overflow:auto;font-size:11px;z-index:5}
.player{padding:5px 0;border-bottom:1px solid #ffffff22}
#crosshair{position:absolute;left:50%;top:48%;width:34px;height:34px;transform:translate(-50%,-50%);z-index:4;pointer-events:none}
#crosshair:before,#crosshair:after{content:"";position:absolute;background:#aaffd8;box-shadow:0 0 7px #00ff9d}
#crosshair:before{width:2px;height:34px;left:16px}
#crosshair:after{height:2px;width:34px;top:16px}
#targetText{position:absolute;top:calc(48% + 27px);left:50%;transform:translateX(-50%);font-size:10px;color:#aaffd8;z-index:4;white-space:nowrap}
#gunCanvas{position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:min(60vw,520px);height:43%;z-index:3;pointer-events:none}
#bottom{position:absolute;bottom:12px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:end;z-index:7}
#health{background:#101820dd;padding:9px;border-radius:8px;width:110px;font-size:12px}
#healthBar{height:7px;background:#333;margin-top:5px;border-radius:8px}
#healthFill{height:100%;width:100%;background:#20d875}
#actions{display:flex;gap:6px;align-items:end}
.control{background:#26394e;padding:10px;border-radius:9px;font-size:11px}
#fire{width:68px;height:68px;border-radius:50%;background:#e52c26}
#ammo{background:#101820dd;padding:10px;border-radius:8px;font-weight:bold}
#flash{position:absolute;inset:0;background:white;opacity:0;pointer-events:none;z-index:6}
#message{display:none;position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:#101820ee;padding:14px;border-radius:9px;z-index:12}
#orientation{display:none;position:absolute;inset:0;background:#080b10;z-index:20;align-items:center;justify-content:center;text-align:center;padding:20px}
@media(orientation:portrait){#orientation{display:flex}}
</style>

<div id="lobby">
 <div class="logo">REAL WAR AR</div>
 <div class="sub">MOBILE MULTIPLAYER PROTOTYPE</div>

 <div class="panel">
  <h3>CREATE ROOM</h3>
  <input id="createName" placeholder="Your player name" maxlength="18">
  <button onclick="createRoom()">CREATE ROOM</button>
 </div>

 <div class="panel">
  <h3>JOIN ROOM</h3>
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
  <div><h2>ROTATE YOUR PHONE</h2><p>Hold your iPhone horizontally to play.</p></div>
 </div>

 <div id="top">
  <div class="tag" id="roomTag">ROOM: -----</div>
  <div class="tag" id="teamTag">TEAM: RED</div>
  <button id="exit" onclick="leaveGame()">EXIT</button>
 </div>

 <div id="players"><b>PLAYERS</b><div id="playerList">Waiting...</div></div>

 <div id="crosshair"></div>
 <div id="targetText">AR SCANNER</div>
 <canvas id="gunCanvas"></canvas>

 <div id="bottom">
  <div id="health">
   HP: 100
   <div id="healthBar"><div id="healthFill"></div></div>
  </div>
  <div id="actions">
   <button class="control" id="aim" onclick="toggleAim()">AIM</button>
   <button class="control" onclick="reloadGun()">RELOAD</button>
   <div id="ammo">30 / 30</div>
   <button id="fire" onclick="fireGun()">FIRE</button>
  </div>
 </div>
 <div id="message"></div>
</div>
`;

/* ============== CONNECT SUPABASE ============== */

const supabaseScript = document.createElement("script");
supabaseScript.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

supabaseScript.onload = () => {
 try {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  document.getElementById("status").textContent = "SERVER CONNECTED";
 } catch(e) {
  document.getElementById("status").textContent = e.message;
 }
};
supabaseScript.onerror = () => {
 document.getElementById("status").textContent = "Supabase failed to load.";
};
document.head.appendChild(supabaseScript);

/* ============== ROOM SYSTEM ============== */

function randomCode() {
 return Math.random().toString(36).substring(2,8).toUpperCase();
}

async function createRoom() {
 if (!db) return alert("Wait for server connection.");

 myName = document.getElementById("createName").value.trim() || "Player";
 roomCode = randomCode();

 // FIX: send required host_id
 const {error} = await db.from("game_rooms").insert({
  room_code: roomCode,
  host_id: myId
 });

 if (error) return alert("Room error: " + error.message);

 await enterRoom();
}

async function joinRoom() {
 if (!db) return alert("Wait for server connection.");

 myName = document.getElementById("joinName").value.trim() || "Player";
 roomCode = document.getElementById("roomInput").value.trim().toUpperCase();

 if (!roomCode) return alert("Enter room code.");

 const {data,error} = await db.from("game_rooms")
  .select("room_code")
  .eq("room_code",roomCode)
  .maybeSingle();

 if (error || !data) return alert("Room not found.");

 await enterRoom();
}

async function enterRoom() {
 const {data:existing,error} = await db.from("game_players")
  .select("id,team")
  .eq("room_code",roomCode);

 if (error) return alert("Player error: " + error.message);
 if ((existing || []).length >= 10) return alert("Room is full.");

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

 if (joinError) return alert("Join error: " + joinError.message);

 gameStarted = true;
 document.getElementById("lobby").style.display = "none";
 document.getElementById("game").style.display = "block";
 document.getElementById("roomTag").textContent = "ROOM: " + roomCode;

 const teamTag = document.getElementById("teamTag");
 teamTag.textContent = "TEAM: " + myTeam;
 teamTag.className = "tag " + myTeam.toLowerCase();

 await startCamera();
 startMultiplayer();
 startGun();

 syncTimer = setInterval(refreshPlayers,1000);
}

/* ============== CAMERA ============== */

async function startCamera() {
 try {
  if (!navigator.mediaDevices?.getUserMedia) {
   throw new Error("Camera requires HTTPS.");
  }

  cameraStream = await navigator.mediaDevices.getUserMedia({
   video:{facingMode:{ideal:"environment"},width:{ideal:1280},height:{ideal:720}},
   audio:false
  });

  document.getElementById("video").srcObject = cameraStream;

  if (screen.orientation?.lock) {
   screen.orientation.lock("landscape").catch(()=>{});
  }
 } catch(e) {
  showMessage("Camera error: allow camera access.");
  console.error(e);
 }
}

/* ============== MULTIPLAYER ============== */

function startMultiplayer() {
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

async function refreshPlayers() {
 if (!gameStarted) return;

 const {data,error} = await db.from("game_players")
  .select("id,player_name,team,hp,alive,x,y")
  .eq("room_code",roomCode);

 if (error) return;

 players = data || [];

 document.getElementById("playerList").innerHTML = players.map(p=>{
  const color = p.team==="RED" ? "red" : "blue";
  const you = p.id===myId ? " (YOU)" : "";
  return `<div class="player ${color}">
   ${safe(p.player_name)}${you}<br>${p.team} | HP ${p.hp}
  </div>`;
 }).join("") || "Waiting...";
}

function safe(s) {
 return String(s).replace(/[&<>"']/g,c=>({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
 }[c]));
}

/* ============== 3D GAME GUN ============== */

async function startGun() {
 try {
  const THREE = await import(
   "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
  );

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
   color:0x252d36,metalness:.8,roughness:.3
  });
  const black = new THREE.MeshStandardMaterial({
   color:0x090d13,metalness:.4,roughness:.5
  });
  const red = new THREE.MeshStandardMaterial({color:0xd21e2b});

  function block(x,y,z,w,h,d,mat) {
   const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
   m.position.set(x,y,z);
   gun.add(m);
  }

  block(0,0,0,1.7,.32,.42,metal);
  block(.2,.23,0,.8,.15,.25,black);
  block(.7,0,0,.55,.2,.28,black);
  block(-.35,-.42,0,.38,.65,.32,black);
  block(-.75,0,0,.25,.22,.3,metal);
  block(0,-.02,.23,.65,.08,.08,red);

  gun.position.set(0,-.55,0);
  gun.rotation.z=-.08;
  scene.add(gun);

  function resize() {
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if (!w || !h) return;
   renderer.setSize(w,h,false);
   camera3D.aspect=w/h;
   camera3D.updateProjectionMatrix();
  }

  window.addEventListener("resize",resize);
  resize();

  function animate() {
   if (!renderer) return;
   requestAnimationFrame(animate);

   if (gun) {
    recoil *= .82;
    gun.position.z=recoil;
    gun.rotation.x=recoil*.25;
   }

   renderer.render(scene,camera3D);
  }
  animate();

 } catch(e) {
  console.error(e);
  showMessage("3D gun failed to load.");
 }
}

/* ============== AIM / FIRE ============== */

function toggleAim() {
 aiming = !aiming;
 document.getElementById("aim").textContent = aiming ? "AIM ON" : "AIM";
 document.getElementById("crosshair").style.transform =
  aiming ? "translate(-50%,-50%) scale(1.5)" : "translate(-50%,-50%)";
 document.getElementById("targetText").textContent =
  aiming ? "AIMING - MOVE PHONE" : "AR SCANNER";
}

function fireGun() {
 if (!gameStarted) return;

 if (ammo <= 0) {
  showMessage("RELOAD YOUR GUN");
  return;
 }

 ammo--;
 document.getElementById("ammo").textContent = ammo + " / 30";

 recoil = -.55;

 const flash = document.getElementById("flash");
 flash.style.opacity = ".35";
 setTimeout(()=>flash.style.opacity="0",65);

 showMessage("FIRE!");

 // Visual firing only. No enemy HP is changed.
}

function reloadGun() {
 ammo = 30;
 document.getElementById("ammo").textContent = "30 / 30";
 showMessage("RELOADED");
}

/* ============== MESSAGES ============== */

let messageTimer;

function showMessage(message) {
 const box = document.getElementById("message");
 box.textContent = message;
 box.style.display = "block";
 clearTimeout(messageTimer);
 messageTimer = setTimeout(()=>box.style.display="none",1400);
}

/* ============== EXIT GAME ============== */

async function leaveGame() {
 gameStarted = false;

 if (syncTimer) clearInterval(syncTimer);
 if (channel) await db.removeChannel(channel);

 if (cameraStream) {
  cameraStream.getTracks().forEach(t=>t.stop());
  cameraStream = null;
 }

 if (db) {
  await db.from("game_players")
   .delete()
   .eq("id",myId)
   .eq("room_code",roomCode);
 }

 if (renderer) {
  renderer.dispose();
  renderer = null;
 }

 gun = null;
 roomCode = "";

 document.getElementById("video").srcObject = null;
 document.getElementById("game").style.display = "none";
 document.getElementById("lobby").style.display = "block";
 document.getElementById("status").textContent = "You left the room.";
}
