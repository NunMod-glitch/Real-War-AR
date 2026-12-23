
const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db;
let cameraStream = null;
let currentRoom = null;
let playerName = "";
let ammo = 30;
let reloading = false;
let channel = null;

const MAX_AMMO = 30;

// SUPABASE
async function database() {
  if (db) return db;
  const { createClient } = await import(
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
  );
  db = createClient(SUPABASE_URL, SUPABASE_KEY);
  return db;
}

// STYLES
function styles() {
  if (document.getElementById("rw-style")) return;

  const style = document.createElement("style");
  style.id = "rw-style";
  style.textContent = `
    #rw-app {
      position:fixed;inset:0;z-index:99999;overflow:auto;
      background:#101820;color:white;font-family:Arial;
    }
    .rw-panel {
      background:#1b2b37;border:1px solid #607080;
      border-radius:12px;padding:16px;margin:15px auto;
      max-width:500px;
    }
    .rw-btn {
      padding:15px;margin:5px;border-radius:10px;
      background:#263c50;color:white;border:1px solid #8296a5;
      font-size:15px;font-weight:bold;
    }
    .rw-green {background:#176b48}
    .rw-input {
      width:100%;box-sizing:border-box;padding:14px;
      margin:7px 0;background:#0b151d;color:white;
      border:1px solid #667788;border-radius:8px;font-size:16px;
    }
    #rw-camera {
      position:absolute;width:100%;height:100%;object-fit:cover;
    }
    #rw-hud {position:absolute;inset:0;pointer-events:none}
    #rw-top {
      position:absolute;top:20px;left:15px;right:15px;
      display:flex;justify-content:space-between;
      text-shadow:0 2px 5px black;font-weight:bold;
    }
    #rw-cross {
      position:absolute;top:43%;left:50%;
      transform:translate(-50%,-50%);
      color:#baffd7;font-size:35px;
    }
    #rw-gun {
      position:absolute;bottom:110px;left:50%;
      transform:translateX(-50%);width:240px;
    }
    #rw-controls {
      position:absolute;bottom:15px;left:10px;right:10px;
      display:flex;justify-content:space-between;
      align-items:end;pointer-events:auto;
    }
    #rw-fire {
      width:90px;height:80px;border-radius:50%;
      background:#a92828;font-size:18px;
    }
    #rw-message {
      position:absolute;top:25%;left:50%;
      transform:translateX(-50%);font-weight:bold;color:#ffe58b;
    }
  `;
  document.head.appendChild(style);
}

// MAIN MENU
function playGame() {
  openLobby();
}

function multiplayer() {
  openLobby();
}

function weapons() {
  openLobby();
}

function settings() {
  alert("REAL WAR AR SETTINGS");
}

function openLobby() {
  styles();
  document.getElementById("rw-app")?.remove();

  const app = document.createElement("div");
  app.id = "rw-app";

  app.innerHTML = `
    <div style="padding:20px;text-align:center">
      <h1 style="color:#baffd7;letter-spacing:3px">REAL WAR AR</h1>
      <p>TACTICAL BATTLE LOBBY</p>

      <div class="rw-panel" style="height:150px">
        <div style="font-size:70px">🔫</div>
        <b>COMPACT SMG</b>
        <p>WEAPON PREVIEW</p>
      </div>

      <p>TEAM BATTLE · 5 VS 5 · 10 PLAYERS</p>

      <div class="rw-panel">
        <h2>MULTIPLAYER</h2>
        <input id="rw-name" class="rw-input"
          placeholder="Your player name" maxlength="20">

        <button class="rw-btn rw-green"
          style="width:100%" onclick="createLobby()">
          CREATE LOBBY
        </button>

        <input id="rw-room" class="rw-input"
          placeholder="Enter room ID">

        <button class="rw-btn"
          style="width:100%" onclick="joinLobby()">
          JOIN LOBBY
        </button>

        <div id="rw-status"></div>
        <div id="rw-players"></div>
      </div>

      <button class="rw-btn rw-green"
        style="width:100%" onclick="startMatch()">
        PLAY GAME
      </button>
    </div>
  `;

  document.body.appendChild(app);
}

// CREATE ROOM
async function createLobby() {
  const name = document.getElementById("rw-name").value.trim();
  if (!name) return alert("Enter your player name.");

  try {
    const client = await database();
    const code = Math.random().toString(36)
      .slice(2,8).toUpperCase();

    const { error } = await client.from("game_rooms").insert({
      room_code:code,
      host_id:name,
      max_players:10
    });

    if (error) throw error;

    playerName = name;
    currentRoom = code;

    await enterRoom(code,name);
    alert("LOBBY CREATED!\nROOM ID: " + code);

  } catch (e) {
    alert("CREATE ROOM ERROR: " + e.message);
  }
}

// JOIN ROOM
async function joinLobby() {
  const name = document.getElementById("rw-name").value.trim();
  const code = document.getElementById("rw-room").value
    .trim().toUpperCase();

  if (!name || !code) {
    return alert("Enter your name and room ID.");
  }

  try {
    playerName = name;
    currentRoom = code;
    await enterRoom(code,name);
    alert("JOINED ROOM: " + code);
  } catch (e) {
    alert("JOIN ERROR: " + e.message);
  }
}

// ENTER ROOM
async function enterRoom(code,name) {
  const client = await database();

  const { data:room,error:roomError } = await client
    .from("game_rooms").select("*")
    .eq("room_code",code).single();

  if (roomError || !room) throw new Error("Room not found.");

  const { count,error:countError } = await client
    .from("game_players")
    .select("*",{count:"exact",head:true})
    .eq("room_code",code);

  if (countError) throw countError;
  if (count >= 10) throw new Error("Room is full.");

  const team = count < 5 ? "RED" : "BLUE";

  const { error } = await client.from("game_players").insert({
    room_code:code,
    player_name:name,
    team:team
  });

  if (error) throw error;

  await refreshPlayers();

  if (channel) await client.removeChannel(channel);

  channel = client.channel("rw-" + code)
    .on("postgres_changes",{
      event:"*",
      schema:"public",
      table:"game_players",
      filter:"room_code=eq." + code
    },refreshPlayers)
    .subscribe();
}

// PLAYER LIST
async function refreshPlayers() {
  if (!currentRoom) return;

  const client = await database();
  const { data,error } = await client
    .from("game_players")
    .select("player_name,team")
    .eq("room_code",currentRoom);

  if (error) {
    console.error(error);
    return;
  }

  const status = document.getElementById("rw-status");
  const list = document.getElementById("rw-players");

  if (status) {
    status.innerHTML =
      "<h3>ROOM ID: " + currentRoom +
      "</h3><p>PLAYERS: " + data.length + "/10</p>";
  }

  if (list) {
    list.innerHTML = "<h3>PLAYERS</h3>";
    data.forEach(p => {
      const row = document.createElement("p");
      row.textContent = p.player_name + " - " + p.team;
      row.style.color = p.team === "RED" ? "#ff7777" : "#78baff";
      list.appendChild(row);
    });
  }
}

// START GAME
async function startMatch() {
  styles();
  document.getElementById("rw-app")?.remove();

  const app = document.createElement("div");
  app.id = "rw-app";
  app.innerHTML = `
    <video id="rw-camera" autoplay playsinline muted></video>
    <div id="rw-hud">
      <div id="rw-top">
        <span>REAL WAR AR</span>
        <span id="rw-ammo">AMMO: 30/30</span>
      </div>
      <div id="rw-cross">+</div>
      <div id="rw-message"></div>

      <div id="rw-gun">
        <svg viewBox="0 0 300 120" width="100%">
          <path d="M15 40 L70 40 L85 25 L210 25 L235 42 L280 42 L280 60 L210 60 L190 75 L85 75 L70 60 L15 60Z"
            fill="#34383e" stroke="#111" stroke-width="5"/>
          <path d="M120 75 L160 75 L170 115 L135 115Z"
            fill="#22282e" stroke="#111" stroke-width="4"/>
          <path d="M185 75 L220 75 L220 115 L190 115Z"
            fill="#555b60" stroke="#111" stroke-width="4"/>
          <path d="M90 25 L90 12 L190 12 L190 25"
            fill="#22282e" stroke="#111" stroke-width="4"/>
        </svg>
      </div>

      <button class="rw-btn" style="position:absolute;top:65px;right:10px;pointer-events:auto"
        onclick="exitMatch()">EXIT</button>

      <div id="rw-controls">
        <div>
          <button class="rw-btn" onclick="toggleAim()">AIM</button>
          <br>
          <button class="rw-btn" onclick="toggleScope()">SCOPE</button>
        </div>
        <div>
          <button class="rw-btn" onclick="reloadGun()">RELOAD</button>
          <br>
          <button class="rw-btn" id="rw-fire" onclick="fireGun()">FIRE</button>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(app);

  ammo = MAX_AMMO;
  reloading = false;
  updateAmmo();

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:"environment"},
      audio:false
    });
    document.getElementById("rw-camera").srcObject = cameraStream;
  } catch(e) {
    message("CAMERA PERMISSION NEEDED");
  }
}

// FIRE
function fireGun() {
  if (reloading) return;
  if (ammo <= 0) return message("RELOAD!");

  ammo--;
  updateAmmo();
  message("FIRE!");

  const gun = document.getElementById("rw-gun");
  if (gun) {
    gun.style.bottom = "95px";
    setTimeout(() => {
      if (gun) gun.style.bottom = "110px";
    },100);
  }
}

// RELOAD
function reloadGun() {
  if (reloading || ammo === MAX_AMMO) return;

  reloading = true;
  message("RELOADING...");

  setTimeout(() => {
    ammo = MAX_AMMO;
    reloading = false;
    updateAmmo();
    message("READY!");
  },1500);
}

function updateAmmo() {
  const el = document.getElementById("rw-ammo");
  if (el) el.textContent = "AMMO: " + ammo + "/" + MAX_AMMO;
}

function message(text) {
  const el = document.getElementById("rw-message");
  if (!el) return;
  el.textContent = text;
  setTimeout(() => {
    if (el) el.textContent = "";
  },1000);
}

function toggleAim() {
  const cross = document.getElementById("rw-cross");
  if (cross) {
    cross.style.fontSize =
      cross.style.fontSize === "60px" ? "35px" : "60px";
  }
}

function toggleScope() {
  const cross = document.getElementById("rw-cross");
  if (cross) {
    cross.style.color =
      cross.style.color === "yellow" ? "#baffd7" : "yellow";
  }
}

// EXIT
async function exitMatch() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }

  if (db && channel) {
    await db.removeChannel(channel);
    channel = null;
  }

  openLobby();
}

// BUTTON CONNECTIONS
window.playGame = playGame;
window.multiplayer = multiplayer;
window.weapons = weapons;
window.settings = settings;
window.openLobby = openLobby;
window.createLobby = createLobby;
window.joinLobby = joinLobby;
window.startMatch = startMatch;
window.fireGun = fireGun;
window.reloadGun = reloadGun;
window.toggleAim = toggleAim;
window.toggleScope = toggleScope;
window.exitMatch = exitMatch;
d
