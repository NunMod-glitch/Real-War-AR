
let ammo = 30;
const maxAmmo = 30;
let isReloading = false;
let isAiming = false;
let isScoped = false;
let cameraStream = null;

function addGameStyles() {
  if (document.getElementById("realwar-style")) return;

  const style = document.createElement("style");
  style.id = "realwar-style";
  style.textContent = `
    #rw-game {
      position:fixed;inset:0;z-index:10000;
      background:#101820;color:white;
      font-family:Arial;overflow:hidden;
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
      text-shadow:0 0 8px #00ffae;
    }
    #rw-gun {
      position:absolute;bottom:105px;left:50%;
      transform:translateX(-50%);
      width:230px;height:100px;
      transition:transform .12s;
    }
    .rw-controls {
      position:absolute;bottom:20px;left:15px;right:15px;
      display:flex;justify-content:space-between;
      align-items:end;pointer-events:auto;
    }
    .rw-btn {
      border:2px solid #ffffff66;border-radius:14px;
      color:white;font-weight:bold;
      padding:17px 20px;background:#263746dd;
      font-size:15px;min-width:85px;
    }
    #rw-fire {
      background:#b52222eF;border-color:#ff7777;
      width:100px;height:85px;border-radius:50%;
      font-size:18px;
    }
    #rw-reload {background:#263d55ee;}
    #rw-exit {
      position:absolute;right:15px;top:65px;
      pointer-events:auto;padding:9px 14px;
    }
    #rw-message {
      position:absolute;top:25%;left:50%;
      transform:translateX(-50%);
      color:#ffe68a;font-weight:bold;
      text-shadow:0 2px 5px black;
    }
    #rw-scope {
      position:absolute;inset:0;
      border:3px solid #b9ffdf;border-radius:50%;
      width:75vw;height:75vw;max-width:350px;max-height:350px;
      margin:auto;display:none;
      box-shadow:0 0 0 100vmax #000b;
    }
  `;
  document.head.appendChild(style);
}

function playGame() {
  openLobby();
}

function weapons() {
  openLobby();
}

function multiplayer() {
  alert("Online multiplayer setup is coming next.");
}

function settings() {
  alert("REAL WAR AR settings");
}

function openLobby() {
  addGameStyles();
  document.getElementById("rw-game")?.remove();

  const lobby = document.createElement("div");
  lobby.id = "rw-game";
  lobby.innerHTML = `
    <div style="position:absolute;inset:0;overflow:auto;text-align:center;padding:25px 15px;background:linear-gradient(#101820ee,#101820),url('https://images.unsplash.com/photo-1519608487953-e999c86e7455') center/cover">
      <h1 style="color:#b9ffdf;letter-spacing:4px">REAL WAR AR</h1>
      <p>TACTICAL GAME LOBBY</p>
      <div id="rw-preview" style="height:230px;max-width:550px;margin:20px auto;background:#263746;border:1px solid #789;border-radius:15px;overflow:hidden"></div>
      <h3>WEAPON: COMPACT SMG</h3>
      <p>TEAM BATTLE · 5 VS 5</p>
      <button class="rw-btn" onclick="startMatch()" style="width:90%;max-width:350px;background:#286348">START GAME</button>
    </div>
  `;
  document.body.appendChild(lobby);
  createPreview();
}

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
    camera.position.set(0, 1.4, 7);

    const renderer = new THREE.WebGLRenderer({antialias:true});
    renderer.setSize(holder.clientWidth, holder.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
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

    function box(w,h,d,x,y,z,mat) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w,h,d),mat
      );
      mesh.position.set(x,y,z);
      gun.add(mesh);
    }

    function cylinder(r1,r2,len,x,y,z,mat) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r1,r2,len,24),mat
      );
      mesh.rotation.z=Math.PI/2;
      mesh.position.set(x,y,z);
      gun.add(mesh);
    }

    // Compact SMG-style game model
    box(2.6,.45,.55,0,0,0,metal);
    cylinder(.12,.12,1.1,1.65,0,0,black);
    box(.8,.16,.6,-1.8,0,0,black);
    box(.25,.85,.4,-1.9,.25,0,metal);
    box(.3,.85,.4,-.4,-.55,0,black);
    box(.42,1.3,.4,.45,-.85,0,metal);
    box(1.8,.12,.5,0,.3,0,black);
    cylinder(.2,.2,.5,.1,.65,0,metal);
    box(.12,.08,.08,.1,.9,0,black);

    scene.add(gun);
    gun.rotation.x=.15;

    function animate() {
      requestAnimationFrame(animate);
      gun.rotation.y += .006;
      renderer.render(scene,camera);
    }
    animate();
  } catch(e) {
    const holder=document.getElementById("rw-preview");
    if(holder) holder.textContent="3D preview unavailable";
  }
}

async function startMatch() {
  addGameStyles();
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
          <path d="M20 45 L70 45 L90 30 L205 30 L235 43 L275 43 L275 60 L205 60 L185 75 L90 75 L70 62 L20 62 Z" fill="#34383e" stroke="#111" stroke-width="5"/>
          <path d="M20 45 L5 35 L5 72 L20 62" fill="#15191e" stroke="#111" stroke-width="4"/>
          <rect x="270" y="43" width="25" height="17" rx="3" fill="#15191e"/>
          <path d="M130 74 L170 74 L175 115 L140 115 Z" fill="#24282e" stroke="#111" stroke-width="4"/>
          <path d="M185 73 L218 73 L218 117 L190 117 Z" fill="#44484d" stroke="#111" stroke-width="4"/>
          <path d="M90 30 L90 15 L190 15 L190 30" fill="#24282e" stroke="#111" stroke-width="4"/>
          <path d="M45 45 L45 62 L65 62 L65 45" fill="#15191e"/>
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

  ammo = 30;
  updateAmmo();

  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video:{facingMode:{ideal:"environment"}},
      audio:false
    });
    document.getElementById("rw-camera").srcObject=cameraStream;
  } catch(e) {
    document.getElementById("rw-message").textContent =
      "Camera permission needed. Allow camera access in Safari.";
  }
}

function updateAmmo() {
  const display=document.getElementById("rw-ammo");
  if(display) display.textContent=`AMMO: ${ammo} / ${maxAmmo}`;
}

function fireGun() {
  if(isReloading || !document.getElementById("rw-game")) return;

  if(ammo<=0) {
    showMessage("RELOAD!");
    return;
  }

  ammo--;
  updateAmmo();

  const gun=document.getElementById("rw-gun");
  if(gun) {
    gun.style.transform="translateX(-50%) translateY(12px)";
    setTimeout(()=>{
      if(gun) gun.style.transform="translateX(-50%)";
    },100);
  }

  showMessage("FIRE!");
}

function reloadGun() {
  if(isReloading || ammo===maxAmmo) return;

  isReloading=true;
  showMessage("RELOADING...");

  setTimeout(()=>{
    ammo=maxAmmo;
    isReloading=false;
    updateAmmo();
    showMessage("READY!");
  },1500);
}

function toggleAim() {
  isAiming=!isAiming;
  const crosshair=document.getElementById("rw-crosshair");
  if(crosshair) crosshair.style.transform =
    isAiming ? "translate(-50%,-50%) scale(1.8)" :
    "translate(-50%,-50%) scale(1)";
}

function toggleScope() {
  isScoped=!isScoped;
  const scope=document.getElementById("rw-scope");
  if(scope) scope.style.display=isScoped?"block":"none";
}

function showMessage(message) {
  const el=document.getElementById("rw-message");
  if(!el) return;
  el.textContent=message;
  setTimeout(()=>{if(el) el.textContent="";},900);
}

function exitMatch() {
  if(cameraStream) {
    cameraStream.getTracks().forEach(track=>track.stop());
    cameraStream=null;
  }
  isReloading=false;
  isAiming=false;
  isScoped=false;
  openLobby();
}

window.playGame=playGame;
window.multiplayer=multiplayer;
window.weapons=weapons;
window.settings=settings;
window.startMatch=startMatch;
window.fireGun=fireGun;
window.reloadGun=reloadGun;
window.toggleAim=toggleAim;
window.toggleScope=toggleScope;
window.exitMatch=exitMatch;
const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";

const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";
