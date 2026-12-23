
// ======================================
// REAL WAR AR - COMPLETE GAME SCRIPT
// ======================================

// SUPABASE CONNECTION
const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

let db = null;
let cameraStream = null;
let ammo = 30;
let isReloading = false;
let isAiming = false;
let isScoped = false;
let currentRoom = null;
let playerName = null;
let realtimeChannel = null;

const MAX_AMMO = 30;

// LOAD SUPABASE
async function getDatabase() {
  if (db) return db;

  const { createClient } = await import(
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
  );

  db = createClient(SUPABASE_URL, SUPABASE_KEY);
  return db;
}

// GAME STYLES
function addStyles() {
  if (document.getElementById("realwar-style")) return;

  const style = document.createElement("style");
  style.id = "realwar-style";

  style.textContent = `
    #rw-game {
      position:fixed;inset:0;z-index:99999;
      background:#101820;color:white;
      font-family:Arial;overflow:auto;
    }
    #rw-camera {
      position:absolute;width:100%;height:100%;
      object-fit:cover;
    }
    #rw-hud {
      position:absolute;inset:0;
      pointer-events:none;
    }
    #rw-top {
      position:absolute;top:20px;left:15px;right:15px;
      display:flex;justify-content:space-between;
      font-weight:bold;text-shadow:0 2px 5px black;
    }
    #rw-crosshair {
      position:absolute;left:50%;top:45%;
      transform:translate(-50%,-50%);
      font-size:35px;color:#b9ffdf;
    }
    #rw-gun {
      position:absolute;bottom:105px;left:50%;
      transform:translateX(-50%);
      width:230px;height:100px;
    }
    .rw-controls {
      position:absolute;bottom:20px;left:15px;right:15px;
      display:flex;justify-content:space-between;
      align-items:end;pointer-events:auto;
    }
    .rw-btn {
      border:2px solid #ffffff66;border-radius:12px;
      color:white;font-weight:bold;padding:14px 17px;
      background:#263746dd;font-size:14px;
    }
    #rw-fire {
      background:#b52222;width:95px;height:80px;
      border-radius:50%;font-size:18px;
    }
    #rw-reload {background:#263d55;}
    #rw-exit {
      position:absolute;right:15px;top:65px;
      pointer-events:auto;
    }
    #rw-message {
      position:absolute;top:25%;left:50%;
      transform:translateX(-50%);
      color:#ffe68a;font-weight:bold;
    }
    #rw-scope {
      position:absolute;inset:0;margin:auto;
      width:75vw;height:75vw;max-width:350px;
      max-height:350px;border:3px solid #b9ffdf;
      border-radius:50%;display:none;
      box-shadow:0 0 0 100vmax #000b;
    }
    .rw-panel {
      background:#172631;border:1px solid #637787;
      border-radius:12px;padding:15px;
      margin:15px auto;max-width:500px;
    }
    .rw-input {
      box-sizing:border-box;width:100%;padding:14px;
      margin:7px 0;background:#0c151c;color:white;
      border:1px solid #607080;border-radius:8px;
      font-size:16px;
    }
    .rw-green {background:#286348;}
    .rw-red {color:#ff7474;}
    .rw-blue {color:#75baff;}
  `;

  document.head.appendChild(style);
}

// MAIN MENU
function playGame() {
  openLobby();
}

function weapons() {
  openLobby();
}

function settings() {
  alert("REAL WAR AR SETTINGS");
}

function openLobby() {
  addStyles();
  document.getElementById("rw-game")?.remove();

  const game = document.createElement("div");
  game.id = "rw-game";

  game.innerHTML = `
    <div style="
      min-height:100%;box-sizing:border-box;
      text-align:center;padding:25px 15px;
      background:linear-gradient(#101820ed,#101820);
    ">
      <h1 style="color:#b9ffdf;letter-spacing:4px">
        REAL WAR AR
      </h1>

      <p>TACTICAL BATTLE LOBBY</p>

      <div id="rw-preview" class="rw-panel"
        style="height:190px;background:#263746">
        3D SMG PREVIEW
      </div>

      <h3>COMPACT SMG</h3>
      <p>TEAM BATTLE · 5 VS 5 · 10 PLAYERS</p>

      <div class="rw-panel">
        <h2>MULTIPLAYER</h2>

        <input id="rw-name" class="rw-input"
          placeholder="Enter your player name"
          maxlength="20">

        <button class="rw-btn rw-green"
          style="width:100%;padding:17px"
          onclick="createLobby()">
          CREATE LOBBY
        </button>

        <br><br>

        <input id="rw-room" class="rw-input"
          placeholder="Enter room ID">

        <button class="rw-btn"
          style="width:100%;padding:17px"
          onclick="joinLobby()">
          JOIN LOBBY
        </button>

        <div id="rw-lobby-status"></div>
        <div id="rw-player-list"></div>
      </div>

      <button class="rw-btn rw-green"
        style="width:100%;max-width:350px;padding:17px"
        onclick="startMatch()">
        START GAME
      </button>
    </div>
  `;

  document.body.appendChild(game);
  createPreview();
}

// 3D WEAPON PREVIEW
async function createPreview() {
  try {
    const THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
    );

    const holder = document.getElementById("rw-preview");
    if (!holder) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#18242d");

    const camera = new THREE.PerspectiveCamera(
      45, holder.clientWidth / holder.clientHeight, 0.1, 100
    );
    camera.position.set(0, 1.2, 7);

    const renderer = new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(holder.clientWidth, holder.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    holder.innerHTML = "";
    holder.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff,0x303030,2));

    const light = new THREE.DirectionalLight(0xffffff,3);
    light.position.set(3,5,5);
    scene.add(light);

    const gun = new THREE.Group();

    const metal = new THREE.MeshStandardMaterial({
      color:0x34383e,metalness:.8,roughness:.35
    });

    const black = new THREE.MeshStandardMaterial({
      color:0x11151a,metalness:.5,roughness:.5
    });

    function box(w,h,d,x,y,z,material) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),material
      );
      mesh.position.set(x,y,z);
      gun.add(mesh);
    }

    // Stylized compact game SMG model
    box(2.6,.45,.55,0,0,0,metal);
    box(1.1,.18,.35,1.7,0,0,black);
    box(.8,.16,.6,-1.8,0,0,black);
    box(.25,.85,.4,-1.9,.25,0,metal);
    box(.3,.85,.4,-.4,-.55,0,black);
    box(.42,1.3,.4,.45,-.85,0,metal);
    box(1.8,.12,.5,0,.3,0,black);
    box(.5,.35,.4,.1,.6,0,metal);

    scene.add(gun);

    function animate() {
      requestAnimationFrame(animate);
      gun.rotation.y += .006;
      renderer.render(scene,camera);
    }

    animate();
  } catch(error) {
    const holder = document.getElementById("rw-preview");
    if(holder) holder.textContent = "3D preview unavailable";
  }
}

// CREATE MULTIPLAYER LOBBY
async function createLobby() {
  const name = document.getElementById("rw-name")?.value.trim();

  if (!name) {
    alert("Enter your player name first.");
    return;
  }

  try {
    const database = await getDatabase();

    const roomCode = Math.random().toString(36)
      .substring(2,8).toUpperCase();

    const { error } = await database
      .from("game_rooms")
      .insert({
        room_code:roomCode,
        host_id:name,
        max_players:10
      });

    if (error) throw error;

    currentRoom = roomCode;
    playerName = name;

    await enterRoom(roomCode,name);

    alert("LOBBY CREATED!\nROOM ID: " + roomCode);

  } catch(error) {
    alert("CREATE LOBBY ERROR:\n" + error.message);
  }
}

// JOIN MULTIPLAYER LOBBY
async function joinLobby() {
  const name = document.getElementById("rw-name")?.value.trim();
  const code = document.getElementById("rw-room")?.value.trim().toUpperCase();

  if (!name || !code) {
    alert("Enter your player name and room ID.");
    return;
  }

  try {
    const database = await getDatabase();
    currentRoom = code;
    playerName = name;

    await enterRoom(code,name);

    alert("JOINED ROOM: " + code);

  } catch(error) {
    alert("JOIN ERROR:\n" + error.message);
  }
}

// ENTER ROOM AND ASSIGN TEAM
async function enterRoom(code,name) {
  const database = await getDatabase();

  const { data:room,error:roomError } = await database
    .from("game_rooms")
    .select("*")
    .eq("room_code",code)
    .single();

  if (roomError || !room) {
    throw new Error("Room not found.");
  }

  const { count,error:countError } = await database
    .from("game_players")
    .select("*",{count:"exact",head:true})
    .eq("room_code",code);

  if (countError) throw countError;
  if (count >= 10) throw new Error("Lobby is full.");

  const team = count < 5 ? "RED" : "BLUE";

  const { error } = await database
    .from("game_players")
    .insert({
      room_code:code,
      player_name:name,
      team:team
    });

  if (error) throw error;

  await refreshPlayers();

  if (realtimeChannel) {
    await database.removeChannel(realtimeChannel);
  }

  realtimeChannel = database
    .channel("room-" + code)
    .on(
      "postgres_changes",
      {
        event:"*",
        schema:"public",
        table:"game_players",
        filter:"room_code=eq." + code
      },
      refreshPlayers
    )
    .subscribe();
}

// REFRESH LIVE PLAYER LIST
async function refreshPlayers() {
  if (!currentRoom) return;

  try {
    const database = await getDatabase();

    const { data,error } = await database
      .from("game_players")
      .select("player_name,team")
      .eq("room_code",currentRoom)
      .order("joined_at");

    if (error) throw error;

    const list = document.getElementById("rw-player-list");
    const status = document.getElementById("rw-lobby-status");

    if (status) {
      status.innerHTML =
        "<h3>ROOM ID: " + currentRoom + "</h3>" +
        "<p>PLAYERS: " + data.length + "/10</p>";
    }

    if (list) {
      list.innerHTML = "<h3>PLAYERS IN LOBBY</h3>";

      data.forEach(player => {
        const item = document.createElement("p");
        item.textContent =
          player.player_name + " — " + player.team;
        item.className =
          player.team === "RED" ? "rw-red" : "rw-blue";
        list.appendChild(item);
      });
    }
  } catch(error) {
    console.error(error);
  }
}

// START CAMERA GAME
async function startMatch() {
  addStyles();
  document.getElementById("rw-game")?.remove();

  const game = document.createElement("div");
  game.id = "rw-game";

  game.innerHTML = `
    <video id="rw-camera" autoplay playsinline muted></video>

    <div id="rw-hud">
      <div id="rw-top">
        <span>REAL WAR AR</span>
        <span id="rw-ammo">AMMO: 30 / 30</span>
      </div>

      <div id="rw-crosshair">+</div>
      <div id="rw-scope"></div>
      <div id="rw-message"></div>

      <div id="rw-gun">
        <svg viewBox="0 0 300 120" width="100%" height="100%">
          <path d="M20 45 L70 45 L90 30 L205 30 L235 43 L275 43 L275 60 L205 60 L185 75 L90 75 L70 62 L20 62 Z"
            fill="#34383e" stroke="#111" stroke-width="5"/>
          <path d="M20 45 L5 35 L5 72 L20 62"
            fill="#15191e" stroke="#111" stroke-width="4"/>
          <rect x="270" y="43" width="25" height="17" rx="3" fill="#15191e"/>
          <path d="M130 74 L170 74 L175 115 L140 115 Z"
            fill="#24282e" stroke="#111" stroke-width="4"/>
          <path d="M185 73 L218 73 L218 117 L190 117 Z"
            fill="#44484d" stroke="#111" stroke-width="4"/>
          <path d="M90 30 L90 15 L190 15 L190 30"
            fill="#24282e" stroke="#111" stroke-width="4"/>
        </svg>
      </div>

      <button class="rw-btn" id="rw-exit" onclick="exitMatch()">EXIT</button>

      <div class="rw-controls">
        <div>
          <button class="rw-btn" onclick="toggleAim()">AIM</button>
          <br><br>
          <button class="rw-btn" onclick="toggleScope()">SCOPE</button>
        </div>

        <div>
          <button class="rw-btn" id="rw-reload" onclick="reloadGun()">RELOAD</button>
          <br><br>
          <button class="rw-btn" id="rw-fire" onclick="fireGun()">FIRE</button>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(game);

  ammo = MAX_AMMO;
  updateAmmo();

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:"environment"}},
      audio:false
    });

    document.getElementById("rw-camera").srcObject = cameraStream;

  } catch(error) {
    showMessage("ALLOW CAMERA ACCESS");
  }
}

// FIRE BUTTON
function fireGun() {
  if (isReloading) return;

  if (ammo <= 0) {
    showMessage("RELOAD!");
    return;
  }

  ammo--;
  updateAmmo();

  const gun = document.getElementById("rw-gun");

  if (gun) {
    gun.style.transform =
      "translateX(-50%) translateY(12px)";

    setTimeout(() => {
      if (gun) gun.style.transform = "translateX(-50%)";
    },100);
  }

  showMessage("FIRE!");
}

// RELOAD BUTTON
function reloadGun() {
  if (isReloading || ammo === MAX_AMMO) return;

  isReloading = true;
  showMessage("RELOADING...");

  setTimeout(() => {
    ammo = MAX_AMMO;
    isReloading = false;
    updateAmmo();
    showMessage("READY!");
  },1500);
}

// AMMO DISPLAY
function updateAmmo() {
  const display = document.getElementById("rw-ammo");
  if (display) {
    display.textContent = "AMMO: " + ammo + " / " + MAX_AMMO;
  }
}

// AIM
function toggleAim() {
  isAiming = !isAiming;

  const crosshair = document.getElementById("rw-crosshair");

  if (crosshair) {
    crosshair.style.transform = isAiming
      ? "translate(-50%,-50%) scale(1.8)"
      : "translate(-50%,-50%) scale(1)";
  }
}

// SCOPE
function toggleScope() {
  isScoped = !isScoped;

  const scope = document.getElementById("rw-scope");
  if (scope) scope.style.display = isScoped ? "block" : "none";
}

// GAME MESSAGE
function showMessage(message) {
  const element = document.getElementById("rw-message");
  if (!element) return;

  element.textContent = message;

  setTimeout(() => {
    if (element) element.textContent = "";
  },1000);
}

// EXIT GAME
async function exitMatch() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  if (db && realtimeChannel) {
    await db.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }

  isReloading = false;
  isAiming = false;
  isScoped = false;

  openLobby();
}

// MAKE FUNCTIONS AVAILABLE TO HTML
window.playGame = playGame;
window.multiplayer = multiplayer;
window.weapons = weapons;
window.settings = settings;
window.startMatch = startMatch;
window.createLobby = createLobby;
window.joinLobby = joinLobby;
window.fireGun = fireGun;
window.reloadGun = reloadGun;
window.toggleAim = toggleAim;
window.toggleScope = toggleScope;
window.exitMatch = exitMatch;
window.openLobby = openLobby;
