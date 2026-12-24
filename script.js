
// ============================================
// REAL WAR AR - COMPLETE UPDATED GAME
// ============================================

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db = null;
let roomCode = "";
let playerId = crypto.randomUUID();
let playerName = "";
let myTeam = "";
let myX = 50;
let myY = 50;

let channel = null;
let cameraStream = null;

let THREE = null;
let renderer = null;
let gunScene = null;
let gunCamera = null;
let gunAnimation = null;

let ammo = 30;
let playerHP = 100;
let scopeOn = false;
let busy = false;

// ---------- GAME INTERFACE ----------

document.head.innerHTML += `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
`;

document.body.innerHTML = `
<div id="game">

  <header>
    <h1>REAL WAR AR</h1>
    <p>WORLDWIDE MULTIPLAYER</p>
    <div id="status">Connecting...</div>
  </header>

  <section id="menu">
    <input id="name" placeholder="Your player name" maxlength="16">
    <button id="createBtn">CREATE ROOM</button>

    <input id="room" placeholder="Enter room ID">
    <button id="joinBtn">JOIN ROOM</button>
  </section>

  <section id="lobby" hidden>
    <h2>ROOM: <span id="roomLabel"></span></h2>
    <h3>RED TEAM vs BLUE TEAM</h3>
    <div id="players"></div>
    <button id="startBtn">START MATCH</button>
    <button id="leaveLobbyBtn">LEAVE ROOM</button>
  </section>

  <section id="battle" hidden>

    <div id="cameraBox">
      <video id="camera" autoplay playsinline muted></video>
      <div id="gunStage"></div>
      <div id="crosshair">＋</div>
    </div>

    <div id="teamLabel"></div>

    <div id="healthUI">
      <div>
        <b>❤️ HEALTH</b>
        <b id="hpNumber">100 / 100</b>
      </div>
      <div id="hpTrack">
        <div id="hpFill"></div>
      </div>
    </div>

    <div id="battlePlayers"></div>

    <div id="controls">
      <button id="fireBtn">🔥 FIRE</button>
      <button id="reloadBtn">RELOAD</button>
      <button id="scopeBtn">SCOPE</button>
    </div>

    <div id="ammo">AMMO: 30 / 90</div>

    <button id="fullscreenBtn">⛶ FULL SCREEN</button>
    <button id="leaveBtn">LEAVE MATCH</button>

  </section>
</div>

<style>
* {
  box-sizing:border-box;
}

html,body {
  margin:0;
  width:100%;
  min-height:100%;
  background:#090d13;
  color:white;
  font-family:Arial,sans-serif;
}

body {
  overflow-x:hidden;
}

#game {
  min-height:100vh;
  padding:12px;
  text-align:center;
  background:#090d13;
}

h1 {
  color:#e63946;
  font-size:30px;
}

button {
  background:#c62828;
  color:white;
  border:0;
  border-radius:9px;
  padding:14px 16px;
  margin:6px;
  font-weight:bold;
  font-size:15px;
  cursor:pointer;
  touch-action:manipulation;
}

input {
  display:block;
  width:90%;
  max-width:400px;
  padding:15px;
  margin:12px auto;
  border-radius:8px;
  border:0;
  font-size:16px;
}

[hidden] {
  display:none !important;
}

#players div,#battlePlayers div {
  padding:10px;
  margin:6px;
  background:#18212c;
  border-radius:8px;
}

#cameraBox {
  position:relative;
  width:100%;
  height:65vh;
  min-height:300px;
  max-height:800px;
  overflow:hidden;
  background:#111;
  border-radius:12px;
}

#camera {
  position:absolute;
  inset:0;
  width:100%;
  height:100%;
  object-fit:cover;
  transform-origin:center;
}

#gunStage {
  position:absolute;
  inset:0;
  pointer-events:none;
}

#gunStage canvas {
  width:100%;
  height:100%;
  display:block;
}

#crosshair {
  position:absolute;
  top:50%;
  left:50%;
  transform:translate(-50%,-50%);
  font-size:30px;
  color:white;
  pointer-events:none;
  text-shadow:0 0 5px black;
}

#teamLabel {
  margin:12px;
  font-weight:bold;
}

#healthUI {
  width:90%;
  max-width:350px;
  margin:12px auto;
  padding:12px;
  background:#20242a;
  border-radius:10px;
  text-align:left;
}

#hpNumber {
  float:right;
}

#hpTrack {
  height:15px;
  background:#444;
  border-radius:10px;
  margin-top:8px;
  overflow:hidden;
}

#hpFill {
  height:100%;
  width:100%;
  background:#20d45a;
}

#controls {
  display:flex;
  justify-content:center;
  flex-wrap:wrap;
  gap:5px;
  margin:15px 0;
}

#controls button {
  min-width:90px;
  flex:1;
}

#fireBtn {
  background:#e02020;
  min-height:60px;
  font-size:18px;
}

#reloadBtn {
  background:#555;
}

#scopeBtn {
  background:#1769aa;
}

#fullscreenBtn {
  background:#333;
  width:90%;
  max-width:350px;
}

#leaveBtn {
  background:#555;
}

#ammo {
  font-weight:bold;
  margin:12px;
}

#game:fullscreen {
  overflow-y:auto;
  background:#090d13;
}

#game:fullscreen #cameraBox {
  height:70vh;
  max-height:none;
}

</style>
`;

// ---------- HELPERS ----------

const $ = id => document.getElementById(id);

function showScreen(screen) {
  ["menu","lobby","battle"].forEach(id => {
    $(id).hidden = id !== screen;
  });
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  })[c]);
}

function getName() {
  playerName = $("name").value.trim();

  if (!playerName) {
    alert("Enter your player name!");
    return false;
  }

  return true;
}

function makeCode() {
  return Math.random().toString(36)
    .substring(2,8).toUpperCase();
}

// ---------- SUPABASE CONNECTION ----------

async function connect() {
  try {
    const {createClient} = await import(
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
    );

    db = createClient(SUPABASE_URL,SUPABASE_KEY);

    $("status").textContent = "ONLINE - Ready to play";

  } catch(error) {
    $("status").textContent =
      "Connection failed: " + error.message;
  }
}

// ---------- CREATE ROOM ----------

async function createRoom() {
  if (busy || !db || !getName()) return;

  busy = true;

  try {
    roomCode = makeCode();
    myTeam = "RED";

    const {error} = await db
      .from("game_rooms")
      .insert({
        room_code:roomCode,
        host_id:playerId,
        max_players:10
      });

    if (error) throw error;

    await enterRoom();

  } catch(error) {
    alert("Room error: " + error.message);
  } finally {
    busy = false;
  }
}

// ---------- JOIN ROOM ----------

async function joinRoom() {
  if (busy || !db || !getName()) return;

  busy = true;

  try {
    roomCode = $("room").value.trim().toUpperCase();

    if (!roomCode) {
      throw new Error("Enter a room ID");
    }

    const {data:room,error} = await db
      .from("game_rooms")
      .select("*")
      .eq("room_code",roomCode)
      .maybeSingle();

    if (error) throw error;
    if (!room) throw new Error("Room not found");

    const {data:existing,error:listError} = await db
      .from("game_players")
      .select("id,team")
      .eq("room_code",roomCode);

    if (listError) throw listError;

    if (existing.length >= 10) {
      throw new Error("Room is full!");
    }

    const red = existing.filter(p => p.team === "RED").length;
    const blue = existing.filter(p => p.team === "BLUE").length;

    if (red >= 5 && blue >= 5) {
      throw new Error("Both teams are full!");
    }

    myTeam = red <= blue && red < 5
      ? "RED" : "BLUE";

    await enterRoom();

  } catch(error) {
    alert("Join error: " + error.message);
  } finally {
    busy = false;
  }
}

// ---------- ENTER ROOM ----------

async function enterRoom() {
  const {error} = await db
    .from("game_players")
    .insert({
      id:playerId,
      room_code:roomCode,
      player_name:playerName,
      team:myTeam,
      x:myX,
      y:myY
    });

  if (error) throw error;

  $("roomLabel").textContent = roomCode;

  showScreen("lobby");

  channel = db.channel("room-" + roomCode)
    .on("postgres_changes",{
      event:"*",
      schema:"public",
      table:"game_players",
      filter:"room_code=eq." + roomCode
    },refreshPlayers)
    .subscribe();

  await refreshPlayers();
}

// ---------- PLAYER LIST ----------

async function refreshPlayers() {
  if (!db || !roomCode) return;

  const {data,error} = await db
    .from("game_players")
    .select("id,player_name,team,x,y")
    .eq("room_code",roomCode);

  if (error || !data) return;

  $("players").innerHTML = data.map(p => `
    <div style="border-left:5px solid ${
      p.team === "RED" ? "#ef4444" : "#3b82f6"
    }">
      ${escapeText(p.player_name)}
      - ${p.team}
      ${p.id === playerId ? "(YOU)" : ""}
    </div>
  `).join("");

  $("battlePlayers").innerHTML = data.map(p => `
    <div style="color:${
      p.team === "RED" ? "#ff7777" : "#77aaff"
    }">
      ${escapeText(p.player_name)}
      (${p.team})
      - Position: ${Math.round(p.x)}, ${Math.round(p.y)}
    </div>
  `).join("");
}

// ---------- START MATCH ----------

async function startMatch() {
  if (!roomCode) return;

  showScreen("battle");

  $("teamLabel").textContent = "YOUR TEAM: " + myTeam;

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera requires HTTPS.");
    }

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:"environment"}},
      audio:false
    });

    $("camera").srcObject = cameraStream;

    await $("camera").play();

  } catch(error) {
    alert("Camera error: " + error.message);
  }

  await create3Dgun();
  updateHealth();
  await refreshPlayers();
}

// ---------- 3D GUN ----------

async function create3Dgun() {
  if (renderer) {
    resizeGun();
    return;
  }

  try {
    THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
    );

    const stage = $("gunStage");

    gunScene = new THREE.Scene();

    gunCamera = new THREE.PerspectiveCamera(
      45,
      stage.clientWidth/stage.clientHeight,
      0.1,
      100
    );

    gunCamera.position.set(0,0,0);

    renderer = new THREE.WebGLRenderer({
      alpha:true,
      antialias:true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio,2)
    );

    stage.appendChild(renderer.domElement);

    gunScene.add(
      new THREE.HemisphereLight(0xffffff,0x222222,2)
    );

    const light = new THREE.DirectionalLight(0xffffff,3);
    light.position.set(2,3,4);
    gunScene.add(light);

    const gun = new THREE.Group();

    const black = new THREE.MeshStandardMaterial({
      color:0x17191d,
      metalness:0.75,
      roughness:0.3
    });

    const dark = new THREE.MeshStandardMaterial({
      color:0x08090b,
      metalness:0.5,
      roughness:0.5
    });

    function box(w,h,d,x,y,z,material=black) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),
        material
      );

      mesh.position.set(x,y,z);
      gun.add(mesh);
    }

    // Receiver
    box(0.30,0.20,0.75,0,0,0);

    // Barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.035,0.035,0.65,16
      ),
      dark
    );

    barrel.rotation.x = Math.PI/2;
    barrel.position.set(0,0.015,-0.65);
    gun.add(barrel);

    // Muzzle
    box(0.09,0.09,0.12,0,0.015,-1.0,dark);

    // Stock
    box(0.10,0.12,0.48,0,0.03,0.60,dark);
    box(0.18,0.18,0.10,0,0.03,0.86);

    // Magazine and grip
    box(0.16,0.38,0.20,0,-0.27,0.05,dark);
    box(0.13,0.35,0.16,0.04,-0.26,0.34);

    // Rail and sights
    box(0.12,0.055,0.75,0,0.14,0);
    box(0.045,0.12,0.05,0,0.22,-0.40,dark);
    box(0.06,0.10,0.05,0,0.21,0.30,dark);

    // Handguard
    box(0.23,0.16,0.38,0,0,-0.40,dark);

    gun.position.set(0.40,-0.42,-1.5);
    gun.rotation.y = -0.12;
    gun.rotation.x = -0.08;

    gunScene.add(gun);

    resizeGun();

    function animate() {
      if (!renderer) return;

      gunAnimation = requestAnimationFrame(animate);
      renderer.render(gunScene,gunCamera);
    }

    animate();

  } catch(error) {
    console.error("3D gun error:",error);
    alert("3D gun could not load: " + error.message);
  }
}

function resizeGun() {
  if (!renderer || !gunCamera) return;

  const stage = $("gunStage");

  if (!stage.clientWidth || !stage.clientHeight) return;

  gunCamera.aspect =
    stage.clientWidth/stage.clientHeight;

  gunCamera.updateProjectionMatrix();

  renderer.setSize(
    stage.clientWidth,
    stage.clientHeight
  );
}

window.addEventListener("resize",resizeGun);

// ---------- BULLET EFFECT ----------

function shootBullet() {
  if (!THREE || !gunScene || !renderer) {
    return;
  }

  const bulletMaterial = new THREE.MeshBasicMaterial({
    color:0xffdd55
  });

  const bullet = new THREE.Mesh(
    new THREE.CylinderGeometry(
      0.018,0.018,0.30,8
    ),
    bulletMaterial
  );

  // Align bullet with the forward direction
  bullet.rotation.x = Math.PI/2;

  // Starting point at the gun muzzle
  bullet.position.set(
    0.40,
    -0.40,
    -2.50
  );

  gunScene.add(bullet);

  const startTime = performance.now();
  const duration = 450;

  function animateBullet(now) {
    if (!renderer || !gunScene) return;

    const progress = (now-startTime)/duration;

    if (progress >= 1) {
      gunScene.remove(bullet);
      bullet.geometry.dispose();
      bullet.material.dispose();
      return;
    }

    // Move bullet out from the gun
    bullet.position.z = -2.50 - progress*14;

    requestAnimationFrame(animateBullet);
  }

  requestAnimationFrame(animateBullet);
}

// ---------- FIRE ----------

function fire() {
  if (ammo <= 0) {
    alert("Reload!");
    return;
  }

  ammo--;

  $("ammo").textContent =
    "AMMO: " + ammo + " / 90";

  shootBullet();
}

// ---------- RELOAD ----------

function reload() {
  ammo = 30;

  $("ammo").textContent = "AMMO: 30 / 90";
}

// ---------- SCOPE ----------

function scope() {
  scopeOn = !scopeOn;

  $("camera").style.transform =
    scopeOn ? "scale(1.5)" : "scale(1)";
}

// ---------- FULL SCREEN ----------

async function enterFullscreen() {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    const target = $("game");

    if (target.requestFullscreen) {
      await target.requestFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else {
      alert(
        "On iPhone: open Safari Share menu and choose Add to Home Screen."
      );
    }

  } catch(error) {
    alert(
      "Fullscreen is not available in this browser. Try Add to Home Screen on iPhone."
    );
  }
}

// ---------- HEALTH ----------

function updateHealth() {
  $("hpFill").style.width = playerHP + "%";

  $("hpFill").style.background =
    playerHP > 50 ? "#20d45a" :
    playerHP > 25 ? "#ffb020" :
    "#ff2222";

  $("hpNumber").textContent =
    playerHP + " / 100";
}

function takeDamage(amount=10) {
  playerHP = Math.max(0,playerHP-amount);

  updateHealth();

  if (playerHP === 0) {
    alert("YOU ARE ELIMINATED!");
  }
}

function healPlayer(amount=20) {
  playerHP = Math.min(100,playerHP+amount);
  updateHealth();
}

// ---------- LEAVE MATCH ----------

async function leaveRoom() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (channel && db) {
    await db.removeChannel(channel);
    channel = null;
  }

  if (db && roomCode) {
    await db.from("game_players")
      .delete()
      .eq("id",playerId)
      .eq("room_code",roomCode);
  }

  if (renderer) {
    if (gunAnimation) {
      cancelAnimationFrame(gunAnimation);
    }

    renderer.dispose();
    renderer.domElement.remove();

    renderer = null;
    gunScene = null;
    gunCamera = null;
    gunAnimation = null;
  }

  roomCode = "";
  playerHP = 100;
  ammo = 30;
  scopeOn = false;

  $("camera").style.transform = "scale(1)";
  $("ammo").textContent = "AMMO: 30 / 90";
  $("status").textContent = "You left the room";

  showScreen("menu");
}

// ---------- BUTTONS ----------

$("createBtn").onclick = createRoom;
$("joinBtn").onclick = joinRoom;
$("startBtn").onclick = startMatch;

$("fireBtn").onclick = fire;
$("reloadBtn").onclick = reload;
$("scopeBtn").onclick = scope;

$("fullscreenBtn").onclick = enterFullscreen;

$("leaveBtn").onclick = leaveRoom;
$("leaveLobbyBtn").onclick = leaveRoom;

window.takeDamage = takeDamage;
window.healPlayer = healPlayer;

connect();
