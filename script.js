
// =====================================
// REAL WAR AR - COMPLETE GAME SCRIPT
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
let ammo = 30;
let playerHP = 100;
let scopeOn = false;

// ---------- GAME INTERFACE ----------

document.body.innerHTML = `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">

<div id="game" style="
background:#090d13;color:white;min-height:100vh;
padding:18px;font-family:Arial;text-align:center">

<h1 style="color:#e63946">REAL WAR AR</h1>
<p>WORLDWIDE MULTIPLAYER</p>
<div id="status">Connecting...</div>

<div id="menu">
<input id="name" placeholder="Your player name" maxlength="16"
style="padding:14px;width:85%;margin:10px;border-radius:8px">
<br>
<button onclick="createRoom()">CREATE ROOM</button>
<br>
<input id="room" placeholder="Enter room ID"
style="padding:14px;width:85%;margin:10px;border-radius:8px">
<br>
<button onclick="joinRoom()">JOIN ROOM</button>
</div>

<div id="lobby" style="display:none">
<h2>ROOM: <span id="roomLabel"></span></h2>
<h3>RED TEAM vs BLUE TEAM</h3>
<div id="players"></div>
<button onclick="startMatch()">START MATCH</button>
</div>

<div id="battle" style="display:none">

<div style="position:relative;width:100%;height:48vh;overflow:hidden;background:#111;border-radius:12px">
<video id="camera" autoplay playsinline muted
style="width:100%;height:100%;object-fit:cover"></video>
<div id="gunStage" style="position:absolute;inset:0;pointer-events:none"></div>
<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:30px;color:white">＋</div>
</div>

<div style="margin:12px">
<b id="teamLabel"></b>
</div>

<div id="battlePlayers"></div>

<div id="healthUI" style="
width:90%;max-width:300px;margin:12px auto;
padding:10px;background:#20242a;border-radius:10px">
<div style="display:flex;justify-content:space-between">
<b>❤️ HEALTH</b>
<b id="hpNumber">100 / 100</b>
</div>
<div style="height:15px;background:#444;border-radius:10px;margin-top:8px;overflow:hidden">
<div id="hpFill" style="height:100%;width:100%;background:#20d45a"></div>
</div>
</div>

<div style="display:flex;justify-content:space-around;gap:5px">
<button onclick="move(-5,0)">◀</button>
<button onclick="move(0,-5)">▲</button>
<button onclick="move(0,5)">▼</button>
<button onclick="move(5,0)">▶</button>
</div>

<div style="margin:15px">
<button onclick="fire()">FIRE</button>
<button onclick="reload()">RELOAD</button>
<button onclick="scope()">SCOPE</button>
</div>

<div id="ammo">AMMO: 30 / 90</div>
<button onclick="leaveRoom()">LEAVE MATCH</button>
</div>
</div>

<style>
*{box-sizing:border-box}
body{margin:0}
button{
background:#c62828;color:white;border:0;
border-radius:9px;padding:14px 18px;
margin:7px;font-weight:bold;font-size:15px
}
input{font-size:16px}
#players div,#battlePlayers div{
padding:10px;margin:6px;background:#18212c;border-radius:8px
}
</style>
`;

// ---------- SUPABASE ----------

async function connect() {
  try {
    const { createClient } = await import(
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
    );

    db = createClient(SUPABASE_URL, SUPABASE_KEY);
    $("status").textContent = "ONLINE - Ready to play";
  } catch (error) {
    $("status").textContent = "Connection failed: " + error.message;
  }
}

const $ = id => document.getElementById(id);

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

// ---------- CREATE ROOM ----------

async function createRoom() {
  if (!db || !getName()) return;

  roomCode = makeCode();
  myTeam = "RED";

  const { error } = await db.from("game_rooms").insert({
    room_code: roomCode,
    host_id: playerId,
    max_players: 10
  });

  if (error) {
    alert("Room error: " + error.message);
    return;
  }

  await enterRoom();
}

// ---------- JOIN ROOM ----------

async function joinRoom() {
  if (!db || !getName()) return;

  roomCode = $("room").value.trim().toUpperCase();

  if (!roomCode) {
    alert("Enter a room ID");
    return;
  }

  const { data: room, error } = await db
    .from("game_rooms")
    .select("*")
    .eq("room_code", roomCode)
    .maybeSingle();

  if (error || !room) {
    alert("Room not found");
    return;
  }

  const { data: existing, error: listError } = await db
    .from("game_players")
    .select("id,team")
    .eq("room_code", roomCode);

  if (listError) {
    alert(listError.message);
    return;
  }

  if (existing.length >= 10) {
    alert("Room is full!");
    return;
  }

  const redCount = existing.filter(p => p.team === "RED").length;
  const blueCount = existing.filter(p => p.team === "BLUE").length;

  if (redCount >= 5 && blueCount >= 5) {
    alert("Both teams are full!");
    return;
  }

  myTeam = redCount <= blueCount && redCount < 5
    ? "RED" : "BLUE";

  await enterRoom();
}

// ---------- ENTER ROOM ----------

async function enterRoom() {
  const { error } = await db.from("game_players").insert({
    id: playerId,
    room_code: roomCode,
    player_name: playerName,
    team: myTeam,
    x: myX,
    y: myY
  });

  if (error) {
    alert("Could not join: " + error.message);
    return;
  }

  $("menu").style.display = "none";
  $("lobby").style.display = "block";
  $("roomLabel").textContent = roomCode;

  channel = db.channel("room-" + roomCode)
    .on("postgres_changes", {
      event: "*",
      schema: "public",
      table: "game_players",
      filter: "room_code=eq." + roomCode
    }, refreshPlayers)
    .subscribe();

  await refreshPlayers();
}

// ---------- PLAYER LIST ----------

async function refreshPlayers() {
  if (!db || !roomCode) return;

  const { data, error } = await db
    .from("game_players")
    .select("*")
    .eq("room_code", roomCode);

  if (error) return;

  $("players").innerHTML = data.map(p => `
    <div style="border-left:5px solid ${
      p.team === "RED" ? "#ef4444" : "#3b82f6"
    }">
      ${escapeText(p.player_name)} - ${p.team}
      ${p.id === playerId ? "(YOU)" : ""}
    </div>
  `).join("");

  $("battlePlayers").innerHTML = data.map(p => `
    <div style="color:${
      p.team === "RED" ? "#ff7777" : "#77aaff"
    }">
      ${escapeText(p.player_name)} (${p.team})
      - Position: ${Math.round(p.x)}, ${Math.round(p.y)}
    </div>
  `).join("");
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

// ---------- START GAME AND CAMERA ----------

async function startMatch() {
  $("lobby").style.display = "none";
  $("battle").style.display = "block";
  $("teamLabel").textContent = "YOUR TEAM: " + myTeam;

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    $("camera").srcObject = cameraStream;
  } catch (error) {
    alert("Allow camera access to use camera mode.");
  }

  await create3Dgun();
  await refreshPlayers();
}

// ---------- 3D GUN ----------

async function create3Dgun() {
  if (renderer) return;

  try {
    THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
    );

    const stage = $("gunStage");

    gunScene = new THREE.Scene();

    gunCamera = new THREE.PerspectiveCamera(
      45,
      stage.clientWidth / stage.clientHeight,
      0.1,
      100
    );

    gunCamera.position.set(0,0,0);

    renderer = new THREE.WebGLRenderer({
      alpha:true,
      antialias:true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.setSize(stage.clientWidth,stage.clientHeight);
    renderer.domElement.style.cssText =
      "width:100%;height:100%;display:block";

    stage.appendChild(renderer.domElement);

    gunScene.add(new THREE.HemisphereLight(0xffffff,0x222222,2));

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
      return mesh;
    }

    // SMG receiver
    box(0.30,0.20,0.75,0,0,0);

    // Barrel
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035,0.035,0.65,16),
      dark
    );

    barrel.rotation.x = Math.PI/2;
    barrel.position.set(0,0.015,-0.65);
    gun.add(barrel);

    // Muzzle
    box(0.09,0.09,0.12,0,0.015,-1.0,dark);

    // Folding stock
    box(0.10,0.12,0.48,0,0.03,0.60,dark);
    box(0.18,0.18,0.10,0,0.03,0.86);

    // Magazine
    box(0.16,0.38,0.20,0,-0.27,0.05,dark);

    // Grip
    box(0.13,0.35,0.16,0.04,-0.26,0.34);

    // Top rail
    box(0.12,0.055,0.75,0,0.14,0);

    // Sights
    box(0.045,0.12,0.05,0,0.22,-0.40,dark);
    box(0.06,0.10,0.05,0,0.21,0.30,dark);

    // Handguard
    box(0.23,0.16,0.38,0,0,-0.40,dark);

    gun.position.set(0.40,-0.42,-1.5);
    gun.rotation.y = -0.12;
    gun.rotation.x = -0.08;

    gunScene.add(gun);

    function animate() {
      if (!renderer) return;
      requestAnimationFrame(animate);
      renderer.render(gunScene,gunCamera);
    }

    animate();

    window.addEventListener("resize",resizeGun);

  } catch (error) {
    alert("3D gun could not load: " + error.message);
  }
}

function resizeGun() {
  if (!renderer || !gunCamera) return;

  const stage = $("gunStage");

  gunCamera.aspect = stage.clientWidth / stage.clientHeight;
  gunCamera.updateProjectionMatrix();

  renderer.setSize(stage.clientWidth,stage.clientHeight);
}

// ---------- MOVEMENT ----------

async function move(dx,dy) {
  myX = Math.max(0,Math.min(100,myX+dx));
  myY = Math.max(0,Math.min(100,myY+dy));

  if (!db || !roomCode) return;

  const { error } = await db.from("game_players")
    .update({x:myX,y:myY})
    .eq("id",playerId)
    .eq("room_code",roomCode);

  if (error) {
    console.log(error.message);
    return;
  }

  await refreshPlayers();
}

// ---------- WEAPONS ----------

function fire() {
  if (ammo <= 0) {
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

  $("camera").style.transform =
    scopeOn ? "scale(1.5)" : "scale(1)";
}

// ---------- HEALTH SYSTEM ----------

function updateHealth() {
  const fill = $("hpFill");
  const number = $("hpNumber");

  if (!fill || !number) return;

  fill.style.width = playerHP + "%";

  fill.style.background =
    playerHP > 50 ? "#20d45a" :
    playerHP > 25 ? "#ffb020" :
    "#ff2222";

  number.textContent = playerHP + " / 100";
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

window.takeDamage = takeDamage;
window.healPlayer = healPlayer;

// ---------- LEAVE MATCH ----------

async function leaveRoom() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (channel) {
    await db.removeChannel(channel);
    channel = null;
  }

  if (db && roomCode) {
    await db.from("game_players")
      .delete()
      .eq("id",playerId)
      .eq("room_code",roomCode);
  }

  roomCode = "";

  if (renderer) {
    renderer.dispose();
    renderer.domElement.remove();
    renderer = null;
  }

  $("battle").style.display = "none";
  $("lobby").style.display = "none";
  $("menu").style.display = "block";
  $("status").textContent = "You left the room";
}

// ---------- BUTTON CONNECTIONS ----------

window.createRoom = createRoom;
window.joinRoom = joinRoom;
window.startMatch = startMatch;
window.move = move;
window.fire = fire;
window.reload = reload;
window.scope = scope;
window.leaveRoom = leaveRoom;

connect();
