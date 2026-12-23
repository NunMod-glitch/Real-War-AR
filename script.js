
const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db;
let roomCode = "";
let playerId = crypto.randomUUID();
let playerName = "";
let myTeam = "";
let myX = 50;
let myY = 50;
let channel = null;
let cameraStream = null;
let moveTimer = null;

document.body.innerHTML = `
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<div id="game" style="background:#090d13;color:white;min-height:100vh;padding:18px;font-family:Arial;text-align:center">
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
<video id="camera" autoplay playsinline muted
style="width:100%;height:48vh;object-fit:cover;background:#222;border-radius:12px"></video>
<div style="font-size:24px;margin:8px">＋</div>
<div id="battlePlayers"></div>
<div style="display:flex;justify-content:space-around;gap:8px">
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
button{background:#c62828;color:white;border:0;border-radius:9px;padding:14px 20px;margin:7px;font-weight:bold}
input{box-sizing:border-box}
#players div,#battlePlayers div{padding:10px;margin:6px;background:#18212c;border-radius:8px}
</style>
`;

const $ = id => document.getElementById(id);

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

function getName() {
  playerName = $("name").value.trim();
  if (!playerName) {
    alert("Enter your player name first!");
    return false;
  }
  return true;
}

function makeCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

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

  myTeam = redCount <= blueCount && redCount < 5 ? "RED" : "BLUE";

  await enterRoom();
}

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

async function refreshPlayers() {
  if (!db || !roomCode) return;

  const { data, error } = await db
    .from("game_players")
    .select("*")
    .eq("room_code", roomCode);

  if (error) return;

  $("players").innerHTML = data.map(p => `
    <div style="border-left:5px solid ${p.team === "RED" ? "#ef4444" : "#3b82f6"}">
      ${escapeText(p.player_name)}
      - ${p.team}
      ${p.id === playerId ? "(YOU)" : ""}
    </div>
  `).join("");

  $("battlePlayers").innerHTML = data.map(p => `
    <div style="color:${p.team === "RED" ? "#ff7777" : "#77aaff"}">
      ${escapeText(p.player_name)} (${p.team})
      - Position: ${Math.round(p.x)}, ${Math.round(p.y)}
    </div>
  `).join("");
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

async function startMatch() {
  $("lobby").style.display = "none";
  $("battle").style.display = "block";

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });
    $("camera").srcObject = cameraStream;
  } catch (error) {
    alert("Camera permission needed. You can still test the room.");
  }
}

async function move(dx, dy) {
  myX = Math.max(0, Math.min(100, myX + dx));
  myY = Math.max(0, Math.min(100, myY + dy));

  if (!db || !roomCode) return;

  await db.from("game_players")
    .update({ x: myX, y: myY })
    .eq("id", playerId)
    .eq("room_code", roomCode);

  await refreshPlayers();
}

let ammo = 30;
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
  $("camera").style.transform =
    $("camera").style.transform === "scale(1.5)"
      ? "scale(1)" : "scale(1.5)";
}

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
      .eq("id", playerId)
      .eq("room_code", roomCode);
  }

  roomCode = "";
  $("battle").style.display = "none";
  $("lobby").style.display = "none";
  $("menu").style.display = "block";
  $("status").textContent = "You left the room";
}

window.createRoom = createRoom;
window.joinRoom = joinRoom;
window.startMatch = startMatch;
window.move = move;
window.fire = fire;
window.reload = reload;
window.scope = scope;
window.leaveRoom = leaveRoom;

connect();
