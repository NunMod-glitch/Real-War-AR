
// =====================================
// REAL WAR AR - FIXED GAME SCRIPT
// =====================================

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

// Movement
let joyX = 0;
let joyY = 0;
let joyActive = false;
let sprinting = false;
let movementTimer = null;
let lastMoveTime = 0;

// ---------- INTERFACE ----------

document.body.innerHTML = `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">

<div id="game">
<h1>REAL WAR AR</h1>
<p>WORLDWIDE MULTIPLAYER</p>
<div id="status">Connecting...</div>

<div id="menu">
<input id="name" placeholder="Your player name" maxlength="16">
<button id="createBtn">CREATE ROOM</button>
<input id="room" placeholder="Enter room ID">
<button id="joinBtn">JOIN ROOM</button>
</div>

<div id="lobby" hidden>
<h2>ROOM: <span id="roomLabel"></span></h2>
<h3>RED TEAM vs BLUE TEAM</h3>
<div id="players"></div>
<button id="startBtn">START MATCH</button>
<button id="leaveLobbyBtn">LEAVE ROOM</button>
</div>

<div id="battle" hidden>
<div id="cameraBox">
<video id="camera" autoplay playsinline muted></video>
<div id="gunStage"></div>
<div id="crosshair">＋</div>
</div>

<div id="teamLabel"></div>

<div id="healthUI">
<div>❤️ HEALTH <span id="hpNumber">100 / 100</span></div>
<div id="hpTrack"><div id="hpFill"></div></div>
</div>

<div id="battlePlayers"></div>

<div id="controls">
<div id="joystick">
<div id="joyKnob"></div>
</div>
<button id="sprintBtn">SPRINT</button>

<div id="actionButtons">
<button id="fireBtn">FIRE</button>
<button id="reloadBtn">RELOAD</button>
<button id="scopeBtn">SCOPE</button>
</div>
</div>

<div id="ammo">AMMO: 30 / 90</div>
<button id="leaveBtn">LEAVE MATCH</button>
</div>
</div>

<style>
*{box-sizing:border-box}
html,body{margin:0;background:#090d13;color:white;font-family:Arial}
body{min-height:100vh;overflow-x:hidden}
#game{padding:14px;text-align:center;min-height:100vh}
h1{color:#e63946}
button{
background:#c62828;color:white;border:0;border-radius:9px;
padding:13px 16px;margin:6px;font-weight:bold;font-size:14px;
touch-action:manipulation
}
input{
width:90%;padding:14px;margin:9px;border-radius:8px;
border:0;font-size:16px
}
[hidden]{display:none!important}
#players div,#battlePlayers div{
padding:9px;margin:6px;background:#18212c;border-radius:8px
}
#cameraBox{
position:relative;width:100%;height:48vh;min-height:260px;
overflow:hidden;background:#111;border-radius:12px
}
#camera{
width:100%;height:100%;object-fit:cover;
transform-origin:center
}
#gunStage{position:absolute;inset:0;pointer-events:none}
#gunStage canvas{width:100%;height:100%;display:block}
#crosshair{
position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
font-size:30px;color:white;pointer-events:none
}
#healthUI{
width:90%;max-width:300px;margin:12px auto;padding:10px;
background:#20242a;border-radius:10px;text-align:left
}
#hpNumber{float:right}
#hpTrack{height:15px;background:#444;border-radius:10px;margin-top:8px;overflow:hidden}
#hpFill{height:100%;width:100%;background:#20d45a}
#controls{
position:relative;min-height:175px;margin-top:15px;
display:flex;align-items:center;justify-content:space-between
}
#joystick{
width:125px;height:125px;border-radius:50%;
background:#ffffff30;border:2px solid #ffffff99;
position:relative;touch-action:none;flex-shrink:0
}
#joyKnob{
position:absolute;left:37px;top:37px;width:47px;height:47px;
border-radius:50%;background:#ffffffcc;border:2px solid white;
pointer-events:none
}
#sprintBtn{background:#1769aa;align-self:flex-end}
#actionButtons{display:flex;flex-direction:column;gap:3px}
#actionButtons button{min-width:80px}
#ammo{margin:12px;font-weight:bold}
</style>
`;

// ---------- HELPERS ----------

const $ = id => document.getElementById(id);

function show(id) {
  ["menu","lobby","battle"].forEach(name => {
    $(name).hidden = name !== id;
  });
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  })[c]);
}

function getName() {
  playerName = $("name").value.trim();
  if (!playerName) {
    alert("Enter your player name first!");
    return false;
  }
  return true;
}

function makeCode() {
  return Math.random().toString(36).substring(2,8).toUpperCase();
}

// ---------- DATABASE ----------

async function connect() {
  try {
    const {createClient} = await import(
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
    );
    db = createClient(SUPABASE_URL,SUPABASE_KEY);
    $("status").textContent = "ONLINE - Ready to play";
  } catch(error) {
    $("status").textContent = "Connection failed: " + error.message;
  }
}

async function createRoom() {
  if (busy || !db || !getName()) return;
  busy = true;

  try {
    roomCode = makeCode();
    myTeam = "RED";

    const {error} = await db.from("game_rooms").insert({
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

async function joinRoom() {
  if (busy || !db || !getName()) return;
  busy = true;

  try {
    roomCode = $("room").value.trim().toUpperCase();
    if (!roomCode) throw new Error("Enter a room ID");

    const {data:room,error} = await db.from("game_rooms")
      .select("*").eq("room_code",roomCode).maybeSingle();

    if (error) throw error;
    if (!room) throw new Error("Room not found");

    const {data:existing,error:listError} = await db
      .from("game_players").select("id,team")
      .eq("room_code",roomCode);

    if (listError) throw listError;

    if (existing.length >= 10) throw new Error("Room is full!");

    const red = existing.filter(p => p.team === "RED").length;
    const blue = existing.filter(p => p.team === "BLUE").length;

    if (red >= 5 && blue >= 5) throw new Error("Both teams are full!");

    myTeam = red <= blue && red < 5 ? "RED" : "BLUE";

    await enterRoom();
  } catch(error) {
    alert("Join error: " + error.message);
  } finally {
    busy = false;
  }
}

async function enterRoom() {
  const {error} = await db.from("game_players").insert({
    id:playerId,
    room_code:roomCode,
    player_name:playerName,
    team:myTeam,
    x:myX,
    y:myY
  });

  if (error) throw error;

  $("roomLabel").textContent = roomCode;
  show("lobby");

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

async function refreshPlayers() {
  if (!db || !roomCode) return;

  const {data,error} = await db.from("game_players")
    .select("id,player_name,team,x,y")
    .eq("room_code",roomCode);

  if (error || !data) return;

  $("players").innerHTML = data.map(p => `
    <div style="border-left:5px solid ${p.team==="RED"?"#ef4444":"#3b82f6"}">
      ${escapeText(p.player_name)} - ${p.team}
      ${p.id===playerId?"(YOU)":""}
    </div>
  `).join("");

  $("battlePlayers").innerHTML = data.map(p => `
    <div style="color:${p.team==="RED"?"#ff7777":"#77aaff"}">
      ${escapeText(p.player_name)} (${p.team})
      - Position: ${Math.round(p.x)}, ${Math.round(p.y)}
    </div>
  `).join("");
}

// ---------- CAMERA ----------

async function startMatch() {
  if (!roomCode) return;

  show("battle");
  $("teamLabel").textContent = "YOUR TEAM: " + myTeam;

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera requires HTTPS and browser permission.");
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

// ---------- 3D GAME GUN ----------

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
      45,stage.clientWidth/stage.clientHeight,0.1,100
    );
    gunCamera.position.set(0,0,0);

    renderer = new THREE.WebGLRenderer({
      alpha:true,antialias:true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    stage.appendChild(renderer.domElement);

    gunScene.add(new THREE.HemisphereLight(0xffffff,0x222222,2));

    const light = new THREE.DirectionalLight(0xffffff,3);
    light.position.set(2,3,4);
    gunScene.add(light);

    const gun = new THREE.Group();

    const black = new THREE.MeshStandardMaterial({
      color:0x17191d,metalness:0.75,roughness:0.3
    });

    const dark = new THREE.MeshStandardMaterial({
      color:0x08090b,metalness:0.5,roughness:0.5
    });

    function box(w,h,d,x,y,z,material=black) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),material
      );
      mesh.position.set(x,y,z);
      gun.add(mesh);
    }

    box(0.30,0.20,0.75,0,0,0);
    box(0.09,0.09,0.12,0,0.015,-1.0,dark);
    box(0.10,0.12,0.48,0,0.03,0.60,dark);
    box(0.18,0.18,0.10,0,0.03,0.86);
    box(0.16,0.38,0.20,0,-0.27,0.05,dark);
    box(0.13,0.35,0.16,0.04,-0.26,0.34);
    box(0.12,0.055,0.75,0,0.14,0);
    box(0.045,0.12,0.05,0,0.22,-0.40,dark);
    box(0.06,0.10,0.05,0,0.21,0.30,dark);
    box(0.23,0.16,0.38,0,0,-0.40,dark);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035,0.035,0.65,16),dark
    );
    barrel.rotation.x = Math.PI/2;
    barrel.position.set(0,0.015,-0.65);
    gun.add(barrel);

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
  }
}

function resizeGun() {
  if (!renderer || !gunCamera) return;
  const stage = $("gunStage");
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (!width || !height) return;

  gunCamera.aspect = width/height;
  gunCamera.updateProjectionMatrix();
  renderer.setSize(width,height);
}

window.addEventListener("resize",resizeGun);

// ---------- PUBG STYLE JOYSTICK ----------

function setupJoystick() {
  const base = $("joystick");
  const knob = $("joyKnob");

  function update(e) {
    const rect = base.getBoundingClientRect();
    let dx = e.clientX - (rect.left+rect.width/2);
    let dy = e.clientY - (rect.top+rect.height/2);

    const max = 38;
    const distance = Math.hypot(dx,dy);

    if (distance > max) {
      dx = dx/distance*max;
      dy = dy/distance*max;
    }

    joyX = dx/max;
    joyY = dy/max;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
  }

  function stop() {
    joyActive = false;
    joyX = 0;
    joyY = 0;
    knob.style.transform = "translate(0,0)";
  }

  base.addEventListener("pointerdown",e => {
    e.preventDefault();
    joyActive = true;
    base.setPointerCapture(e.pointerId);
    update(e);
  });

  base.addEventListener("pointermove",e => {
    if (joyActive) update(e);
  });

  base.addEventListener("pointerup",stop);
  base.addEventListener("pointercancel",stop);
  base.addEventListener("lostpointercapture",stop);

  $("sprintBtn").addEventListener("pointerdown",e => {
    e.preventDefault();
    sprinting = true;
  });
  ["pointerup","pointercancel","pointerleave"].forEach(event => {
    $("sprintBtn").addEventListener(event,() => sprinting=false);
  });
}

setupJoystick();

async function updatePosition() {
  if (!joyActive || !db || !roomCode || $("battle").hidden) return;

  const now = Date.now();
  if (now-lastMoveTime < 250) return;
  lastMoveTime = now;

  const speed = sprinting ? 2.2 : 1.1;

  myX = Math.max(0,Math.min(100,myX+joyX*speed));
  myY = Math.max(0,Math.min(100,myY+joyY*speed));

  const {error} = await db.from("game_players")
    .update({x:myX,y:myY})
    .eq("id",playerId)
    .eq("room_code",roomCode);

  if (error) console.error("Movement error:",error.message);
}

movementTimer = setInterval(updatePosition,100);

// ---------- OPTIONAL TAP MOVEMENT ----------

async function move(dx,dy) {
  myX = Math.max(0,Math.min(100,myX+dx));
  myY = Math.max(0,Math.min(100,myY+dy));
  await savePosition();
}

async function savePosition() {
  if (!db || !roomCode) return;
  const {error} = await db.from("game_players")
    .update({x:myX,y:myY})
    .eq("id",playerId)
    .eq("room_code",roomCode);
  if (error) console.error(error.message);
}

// ---------- WEAPONS ----------

function fire() {
  if (ammo<=0) {
    alert("Reload!");
    return;
  }
  ammo--;
  $("ammo").textContent = "AMMO: " + ammo + " / 90";
}

function reload() {
  ammo = 30;
  $("ammo").textContent = "AMMO: 30 / 90";
}

function scope() {
  scopeOn = !scopeOn;
  $("camera").style.transform = scopeOn ? "scale(1.5)" : "scale(1)";
}

// ---------- HEALTH ----------

function updateHealth() {
  $("hpFill").style.width = playerHP + "%";
  $("hpFill").style.background =
    playerHP>50 ? "#20d45a" :
    playerHP>25 ? "#ffb020" : "#ff2222";
  $("hpNumber").textContent = playerHP + " / 100";
}

function takeDamage(amount=10) {
  playerHP = Math.max(0,playerHP-amount);
  updateHealth();
  if (playerHP===0) alert("YOU ARE ELIMINATED!");
}

function healPlayer(amount=20) {
  playerHP = Math.min(100,playerHP+amount);
  updateHealth();
}

// ---------- LEAVE ROOM ----------

async function leaveRoom() {
  joyActive = false;
  sprinting = false;
  joyX = 0;
  joyY = 0;

  if (cameraStream) {
    cameraStream.getTracks().forEach(track=>track.stop());
    cameraStream = null;
  }

  if (channel && db) {
    await db.removeChannel(channel);
    channel = null;
  }

  if (db && roomCode) {
    await db.from("game_players")
      .delete().eq("id",playerId).eq("room_code",roomCode);
  }

  if (renderer) {
    if (gunAnimation) cancelAnimationFrame(gunAnimation);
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
  show("menu");
}

// ---------- BUTTONS ----------

$("createBtn").onclick = createRoom;
$("joinBtn").onclick = joinRoom;
$("startBtn").onclick = startMatch;
$("leaveBtn").onclick = leaveRoom;
$("leaveLobbyBtn").onclick = leaveRoom;
$("fireBtn").onclick = fire;
$("reloadBtn").onclick = reload;
$("scopeBtn").onclick = scope;

window.takeDamage = takeDamage;
window.healPlayer = healPlayer;
window.move = move;

connect();
