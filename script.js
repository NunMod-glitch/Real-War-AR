
/* =========================================
   REAL WAR AR - COMPLETE MOBILE PROTOTYPE
   ========================================= */

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db = null;
let myId = crypto.randomUUID();
let myName = "Player";
let myTeam = "RED";
let roomCode = "";
let players = [];
let myX = 50;
let myY = 50;
let hp = 100;
let ammo = 30;
let isSprinting = false;
let gameStarted = false;
let channel = null;
let gun = null;
let gunScene = null;
let gunCamera = null;
let gunRenderer = null;
let recoil = 0;
let shooting = false;
let joyActive = false;
let joyX = 0;
let joyY = 0;
let syncTimer = null;

/* ---------- PAGE DESIGN ---------- */

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
body{
 margin:0;background:#080b10;color:white;
 font-family:Arial,sans-serif;overflow:hidden;
}
button,input{
 font-size:16px;border:0;border-radius:10px;
 padding:13px;
}
button{
 background:#d71920;color:white;font-weight:bold;
 cursor:pointer;
}
input{background:#202832;color:white;width:100%;margin:6px 0}
#lobby{
 padding:22px;max-width:480px;margin:auto;
 text-align:center;height:100vh;overflow:auto;
 background:linear-gradient(160deg,#161d28,#080b10);
}
.logo{font-size:30px;font-weight:900;color:#ff3030;margin:35px 0}
.subtitle{color:#9da9b8;margin-bottom:30px}
.panel{
 background:#151d27;padding:18px;border-radius:15px;
 margin:15px 0;text-align:left;
}
.panel h3{margin-top:0}
.secondary{background:#263443}
#game{
 display:none;position:fixed;inset:0;background:#05080c;
 overflow:hidden;
}
#camera{
 position:absolute;width:100%;height:100%;
 object-fit:cover;inset:0;
}
#dark{
 position:absolute;inset:0;
 background:linear-gradient(180deg,#0008,transparent 35%,#0007);
 pointer-events:none;
}
#topbar{
 position:absolute;top:0;left:0;right:0;
 display:flex;justify-content:space-between;align-items:center;
 padding:12px;gap:8px;z-index:5;
}
.info{
 background:#111d;color:white;padding:10px;
 border-radius:10px;font-size:13px;
}
#roomLabel{color:#ffdf55;font-weight:bold}
#playersBox{
 position:absolute;top:65px;left:10px;z-index:5;
 background:#101820dd;padding:10px;border-radius:10px;
 max-width:155px;font-size:12px;max-height:180px;overflow:auto;
}
.player{padding:5px;border-bottom:1px solid #ffffff22}
.red{color:#ff5555}.blue{color:#65aaff}
#healthBox{
 position:absolute;bottom:18px;left:12px;z-index:6;
 background:#101820dd;padding:10px;border-radius:10px;
 width:145px;
}
#healthBar{height:9px;background:#333;border-radius:8px;overflow:hidden}
#healthFill{height:100%;width:100%;background:#20d46b}
#ammoBox{
 position:absolute;bottom:22px;right:18px;z-index:6;
 background:#101820dd;padding:12px;border-radius:10px;
 font-weight:bold;
}
#gunCanvas{
 position:absolute;right:0;bottom:65px;width:55%;height:42%;
 z-index:3;pointer-events:none;
}
#controls{
 position:absolute;bottom:15px;left:0;right:0;
 z-index:8;display:flex;justify-content:space-between;
 align-items:end;padding:0 12px;pointer-events:none;
}
#joystick{
 width:125px;height:125px;border-radius:50%;
 background:#ffffff30;border:2px solid #ffffff77;
 position:relative;pointer-events:auto;touch-action:none;
}
#knob{
 width:48px;height:48px;border-radius:50%;
 background:#ffffffbb;position:absolute;left:36px;top:36px;
}
.actions{display:flex;gap:8px;align-items:end;pointer-events:auto}
.action{
 width:66px;height:66px;border-radius:50%;
 background:#d71920;border:2px solid white;
 font-size:12px;padding:5px;
}
#fireBtn{width:82px;height:82px;background:#f04422}
#aimBtn{background:#283d65}
#sprintBtn{background:#555}
#reloadBtn{background:#333}
#exitBtn{background:#333;padding:9px}
#message{
 position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
 z-index:10;background:#111d;padding:15px;border-radius:12px;
 display:none;text-align:center;
}
</style>

<div id="lobby">
 <div class="logo">REAL WAR AR</div>
 <div class="subtitle">MOBILE MULTIPLAYER PROTOTYPE</div>

 <div class="panel">
  <h3>CREATE ROOM</h3>
  <input id="nameCreate" placeholder="Your player name" maxlength="18">
  <button style="width:100%" onclick="createRoom()">CREATE ROOM</button>
 </div>

 <div class="panel">
  <h3>JOIN ROOM</h3>
  <input id="nameJoin" placeholder="Your player name" maxlength="18">
  <input id="roomInput" placeholder="Enter room code" maxlength="8">
  <button style="width:100%" onclick="joinRoom()">JOIN ROOM</button>
 </div>
 <p id="status">Connecting to server...</p>
</div>

<div id="game">
 <video id="camera" autoplay playsinline muted></video>
 <div id="dark"></div>

 <div id="topbar">
  <div class="info" id="roomLabel">ROOM: -----</div>
  <div class="info" id="teamLabel">TEAM: RED</div>
  <button id="exitBtn" onclick="leaveGame()">EXIT</button>
 </div>

 <div id="playersBox">
  <b>PLAYERS</b>
  <div id="playerList">Waiting for players...</div>
 </div>

 <canvas id="gunCanvas"></canvas>

 <div id="healthBox">
  <div>HP: <span id="hpText">100</span></div>
  <div id="healthBar"><div id="healthFill"></div></div>
 </div>

 <div id="ammoBox">AMMO: <span id="ammoText">30</span></div>

 <div id="controls">
  <div id="joystick"><div id="knob"></div></div>
  <div class="actions">
   <button class="action" id="sprintBtn" onclick="toggleSprint()">RUN</button>
   <button class="action" id="reloadBtn" onclick="reloadGun()">RELOAD</button>
   <button class="action" id="aimBtn" onclick="toggleAim()">AIM</button>
   <button class="action" id="fireBtn" onclick="fireGun()">FIRE</button>
  </div>
 </div>

 <div id="message"></div>
</div>
`;

/* ---------- CONNECT SUPABASE ---------- */

const supabaseScript = document.createElement("script");
supabaseScript.src =
 "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

supabaseScript.onload = async () => {
 try {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const { error } = await db.from("game_rooms").select("room_code").limit(1);
  if (error) throw error;
  document.getElementById("status").textContent = "SERVER CONNECTED";
 } catch (error) {
  document.getElementById("status").textContent =
   "Connection error: " + error.message;
 }
};

supabaseScript.onerror = () => {
 document.getElementById("status").textContent =
  "Could not load Supabase. Check your internet connection.";
};

document.head.appendChild(supabaseScript);

/* ---------- ROOM FUNCTIONS ---------- */

function makeRoomCode() {
 return Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function createRoom() {
 if (!db) return alert("Connecting to server. Try again.");
 myName = document.getElementById("nameCreate").value.trim() || "Player";
 roomCode = makeRoomCode();

 const { error } = await db.from("game_rooms").insert({
  room_code: roomCode
 });

 if (error) return alert("Room error: " + error.message);

 await enterRoom();
}

async function joinRoom() {
 if (!db) return alert("Connecting to server. Try again.");

 myName = document.getElementById("nameJoin").value.trim() || "Player";
 roomCode = document.getElementById("roomInput").value.trim().toUpperCase();

 if (!roomCode) return alert("Enter a room code.");

 const { data, error } = await db
  .from("game_rooms")
  .select("room_code")
  .eq("room_code", roomCode)
  .maybeSingle();

 if (error || !data) return alert("Room not found.");

 await enterRoom();
}

async function enterRoom() {
 const { data: existing, error } = await db
  .from("game_players")
  .select("id,team")
  .eq("room_code", roomCode);

 if (error) return alert("Could not load players: " + error.message);

 if ((existing || []).length >= 10) {
  return alert("Room is full (10 players maximum).");
 }

 const redCount = (existing || []).filter(p => p.team === "RED").length;
 const blueCount = (existing || []).filter(p => p.team === "BLUE").length;

 myTeam = redCount <= blueCount ? "RED" : "BLUE";

 const { error: insertError } = await db.from("game_players").insert({
  id: myId,
  room_code: roomCode,
  player_name: myName,
  team: myTeam,
  x: myX,
  y: myY,
  hp: 100,
  alive: true
 });

 if (insertError) return alert("Join error: " + insertError.message);

 gameStarted = true;

 document.getElementById("lobby").style.display = "none";
 document.getElementById("game").style.display = "block";
 document.getElementById("roomLabel").textContent = "ROOM: " + roomCode;
 document.getElementById("teamLabel").textContent = "TEAM: " + myTeam;

 await startCamera();
 startGun();
 subscribePlayers();
 await refreshPlayers();

 syncTimer = setInterval(syncPosition, 500);
}

/* ---------- CAMERA ---------- */

async function startCamera() {
 try {
  const stream = await navigator.mediaDevices.getUserMedia({
   video: { facingMode: "environment" },
   audio: false
  });
  document.getElementById("camera").srcObject = stream;
 } catch (error) {
  showMessage("Camera unavailable. Check camera permission.");
 }
}

/* ---------- MULTIPLAYER ---------- */

function subscribePlayers() {
 if (channel) db.removeChannel(channel);

 channel = db.channel("room-" + roomCode)
  .on("postgres_changes", {
   event: "*",
   schema: "public",
   table: "game_players",
   filter: "room_code=eq." + roomCode
  }, () => refreshPlayers())
  .subscribe();
}

async function refreshPlayers() {
 if (!gameStarted) return;

 const { data, error } = await db
  .from("game_players")
  .select("id,player_name,team,x,y,hp,alive")
  .eq("room_code", roomCode);

 if (error) return;

 players = data || [];
 drawPlayerList();
}

function drawPlayerList() {
 const list = document.getElementById("playerList");

 list.innerHTML = players.map(p => {
  const color = p.team === "RED" ? "red" : "blue";
  const you = p.id === myId ? " (YOU)" : "";
  return `
   <div class="player ${color}">
    ${escapeHTML(p.player_name)}${you}<br>
    ${p.team} | HP: ${p.hp}
   </div>`;
 }).join("") || "No players";
}

function escapeHTML(value) {
 return String(value).replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",
  '"':"&quot;","'":"&#39;"
 }[c]));
}

async function syncPosition() {
 if (!gameStarted || !db) return;

 myX = Math.max(0, Math.min(100, myX + joyX * (isSprinting ? 2 : 1)));
 myY = Math.max(0, Math.min(100, myY + joyY * (isSprinting ? 2 : 1)));

 await db.from("game_players")
  .update({ x: myX, y: myY })
  .eq("id", myId)
  .eq("room_code", roomCode);
}

/* ---------- JOYSTICK ---------- */

const joystick = document.getElementById("joystick");
const knob = document.getElementById("knob");

function moveJoystick(event) {
 const rect = joystick.getBoundingClientRect();
 const touch = event.touches ? event.touches[0] : event;
 let x = touch.clientX - rect.left - rect.width / 2;
 let y = touch.clientY - rect.top - rect.height / 2;

 const max = 38;
 const distance = Math.sqrt(x*x + y*y);
 if (distance > max) {
  x = x / distance * max;
  y = y / distance * max;
 }

 knob.style.left = (36 + x) + "px";
 knob.style.top = (36 + y) + "px";

 joyX = x / max;
 joyY = y / max;
}

function stopJoystick() {
 joyActive = false;
 joyX = 0;
 joyY = 0;
 knob.style.left = "36px";
 knob.style.top = "36px";
}

joystick.addEventListener("pointerdown", e => {
 joyActive = true;
 joystick.setPointerCapture(e.pointerId);
 moveJoystick(e);
});
joystick.addEventListener("pointermove", e => {
 if (joyActive) moveJoystick(e);
});
joystick.addEventListener("pointerup", stopJoystick);
joystick.addEventListener("pointercancel", stopJoystick);

function toggleSprint() {
 isSprinting = !isSprinting;
 document.getElementById("sprintBtn").textContent =
  isSprinting ? "RUN ON" : "RUN";
}

/* ---------- GUN ---------- */

async function startGun() {
 try {
  const THREE = await import(
   "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
  );

  const canvas = document.getElementById("gunCanvas");

  gunScene = new THREE.Scene();
  gunCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  gunCamera.position.set(0, 0, 5);

  gunRenderer = new THREE.WebGLRenderer({
   canvas: canvas,
   alpha: true,
   antialias: true
  });
  gunRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const light = new THREE.DirectionalLight(0xffffff, 2);
  light.position.set(2, 3, 5);
  gunScene.add(light);
  gunScene.add(new THREE.AmbientLight(0xffffff, 1));

  gun = new THREE.Group();

  const metal = new THREE.MeshStandardMaterial({
   color: 0x252a30, metalness: 0.8, roughness: 0.3
  });
  const dark = new THREE.MeshStandardMaterial({
   color: 0x111318, metalness: 0.3, roughness: 0.8
  });
  const red = new THREE.MeshStandardMaterial({
   color: 0xc51c26, metalness: 0.5, roughness: 0.4
  });

  function part(x,y,z,sx,sy,sz,material) {
   const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(sx,sy,sz), material
   );
   mesh.position.set(x,y,z);
   gun.add(mesh);
  }

  // Original stylized 3D game prop, not a real weapon.
  part(0,0,0,1.5,0.35,0.4,metal);
  part(0.55,0.25,0,0.65,0.16,0.25,dark);
  part(-0.55,-0.32,0,0.35,0.7,0.3,dark);
  part(0,-0.05,0.25,0.55,0.12,0.1,red);
  part(0.7,0,0,0.35,0.2,0.25,dark);
  part(-0.8,0,0,0.3,0.25,0.3,metal);

  gun.rotation.y = -0.25;
  gun.rotation.z = -0.12;
  gun.position.set(0.2,-0.35,0);
  gunScene.add(gun);

  function resizeGun() {
   const w = canvas.clientWidth;
   const h = canvas.clientHeight;
   if (!w || !h) return;
   gunRenderer.setSize(w,h,false);
   gunCamera.aspect = w/h;
   gunCamera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resizeGun);
  resizeGun();

  function animate() {
   if (!gunRenderer) return;
   requestAnimationFrame(animate);

   if (gun) {
    recoil *= 0.82;
    gun.position.z = recoil;
    gun.rotation.x = recoil * 0.3;
   }

   gunRenderer.render(gunScene,gunCamera);
  }

  animate();

 } catch (error) {
  console.error("3D gun could not load:", error);
  showMessage("3D gun failed to load. Check your internet.");
 }
}

function fireGun() {
 if (ammo <= 0) {
  showMessage("OUT OF AMMO - RELOAD");
  return;
 }

 ammo--;
 recoil = -0.45;
 updateAmmo();

 // Visual firing only. No enemy damage is applied.
}

function reloadGun() {
 ammo = 30;
 updateAmmo();
 showMessage("RELOADED");
}

function updateAmmo() {
 document.getElementById("ammoText").textContent = ammo;
}

let aiming = false;

function toggleAim() {
 aiming = !aiming;
 const camera = document.getElementById("camera");
 camera.style.transform = aiming ? "scale(1.5)" : "scale(1)";
 camera.style.transition = "transform .2s";
 document.getElementById("aimBtn").textContent =
  aiming ? "ZOOM OFF" : "AIM";
}

/* ---------- UI ---------- */

let messageTimer;

function showMessage(message) {
 const box = document.getElementById("message");
 box.textContent = message;
 box.style.display = "block";
 clearTimeout(messageTimer);
 messageTimer = setTimeout(() => {
  box.style.display = "none";
 }, 1800);
}

async function leaveGame() {
 gameStarted = false;

 if (syncTimer) clearInterval(syncTimer);
 if (channel) await db.removeChannel(channel);

 const video = document.getElementById("camera");
 if (video.srcObject) {
  video.srcObject.getTracks().forEach(track => track.stop());
  video.srcObject = null;
 }

 if (db) {
  await db.from("game_players")
   .delete()
   .eq("id", myId)
   .eq("room_code", roomCode);
 }

 if (gunRenderer) {
  gunRenderer.dispose();
  gunRenderer = null;
 }

 gun = null;
 players = [];
 roomCode = "";
 document.getElementById("game").style.display = "none";
 document.getElementById("lobby").style.display = "block";
 document.getElementById("status").textContent = "You left the room.";
}
