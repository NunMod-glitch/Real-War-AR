
let THREE;
let renderer, scene, camera, gun, animation;
let selectedGun = "ASSAULT RIFLE";

const weapons = ["ASSAULT RIFLE", "SNIPER RIFLE", "LASER SMG"];

async function openLobby() {
  document.getElementById("lobby")?.remove();

  const lobby = document.createElement("div");
  lobby.id = "lobby";
  lobby.style.cssText = `
    position:fixed;inset:0;z-index:9999;
    overflow:auto;padding:20px;box-sizing:border-box;
    background:linear-gradient(#101a17dd,#050807),
    url("https://images.unsplash.com/photo-1519608487953-e999c86e7455")
    center/cover;color:white;font-family:Arial;text-align:center;
  `;

  lobby.innerHTML = `
    <h1 style="color:#c8e5a5;letter-spacing:4px">REAL WAR AR</h1>
    <p>3D TACTICAL BATTLE LOBBY</p>

    <div id="gun3D" style="
      height:300px;width:100%;max-width:600px;
      margin:20px auto;background:#17231c;
      border:1px solid #81956c;border-radius:14px;
      overflow:hidden"></div>

    <h2>WEAPON ARMORY</h2>
    <div id="weaponButtons"></div>
    <h3 id="selectedGun">ASSAULT RIFLE</h3>

    <p>TEAM BATTLE · 5 VS 5 · 10 PLAYERS</p>

    <button id="startMatch" style="
      width:100%;max-width:400px;padding:18px;
      background:#536f39;color:white;border:1px solid #c7e5a1;
      border-radius:8px;font-size:19px;font-weight:bold">
      START MATCH
    </button>
  `;

  document.body.appendChild(lobby);

  weapons.forEach(name => {
    const button = document.createElement("button");
    button.textContent = name;
    button.style.cssText =
      "padding:13px;margin:5px;background:#293a2d;color:white;border:1px solid #849b6d;border-radius:7px";

    button.onclick = () => {
      selectedGun = name;
      document.getElementById("selectedGun").textContent = name;
      buildGun();
    };

    document.getElementById("weaponButtons").appendChild(button);
  });

  document.getElementById("startMatch").onclick = startMatch;

  await create3D();
}

async function create3D() {
  try {
    THREE = await import(
      "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js"
    );

    const holder = document.getElementById("gun3D");
    if (!holder) return;

    if (animation) cancelAnimationFrame(animation);
    if (renderer) {
      renderer.dispose();
      renderer.domElement.remove();
    }

    scene = new THREE.Scene();
    scene.background = new THREE.Color("#17231c");

    camera = new THREE.PerspectiveCamera(
      45, holder.clientWidth / holder.clientHeight, 0.1, 100
    );
    camera.position.set(0, 1.3, 7);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(holder.clientWidth, holder.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    holder.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x263326, 2));

    const light = new THREE.DirectionalLight(0xffffff, 3);
    light.position.set(3, 5, 5);
    scene.add(light);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: "#26332a" })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.5;
    scene.add(floor);

    buildGun();

    function animate() {
      animation = requestAnimationFrame(animate);
      if (gun) gun.rotation.y += 0.008;
      renderer.render(scene, camera);
    }

    animate();

  } catch (error) {
    document.getElementById("gun3D").textContent =
      "3D loading failed. Check your internet connection.";
  }
}

function buildGun() {
  if (!THREE || !scene) return;

  if (gun) scene.remove(gun);
  gun = new THREE.Group();

  const metal = new THREE.MeshStandardMaterial({
    color: "#64747a", metalness: 0.8, roughness: 0.3
  });

  const dark = new THREE.MeshStandardMaterial({
    color: "#141b20", metalness: 0.5, roughness: 0.6
  });

  const glow = new THREE.MeshStandardMaterial({
    color: "#00cfff",
    emissive: "#0077aa",
    emissiveIntensity: 2
  });

  function part(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d), material
    );
    mesh.position.set(x, y, z);
    gun.add(mesh);
  }

  const length = selectedGun === "SNIPER RIFLE" ? 4.5 :
                 selectedGun === "LASER SMG" ? 2.5 : 3.2;

  part(length, 0.45, 0.65, 0, 0, 0, metal);
  part(length * 0.7, 0.18, 0.72, 0, 0.3, 0, dark);
  part(1.1, 0.75, 0.5, -0.3, -0.55, 0, dark);
  part(0.18, 0.18, 0.9, length / 2 + 0.4, 0, 0, glow);
  part(0.7, 0.25, 0.8, 0, 0.65, 0, dark);
  part(0.45, 0.12, 0.9, 0, 0.82, 0, glow);

  scene.add(gun);
  gun.rotation.x = 0.15;
}

async function startMatch() {
  alert("Lobby ready! Camera gameplay and multiplayer are the next development stage.");
}

function playGame() {
  openLobby();
}

function weapons() {
  openLobby();
}

function multiplayer() {
  alert("Online multiplayer coming soon!");
}

function settings() {
  alert("Settings coming soon!");
}
