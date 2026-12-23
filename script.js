
let cameraStream = null;
let selectedGun = "LASER RIFLE";

const guns = ["LASER RIFLE", "SNIPER", "LASER SMG"];

function openLobby() {
  document.getElementById("lobby")?.remove();

  const lobby = document.createElement("div");
  lobby.id = "lobby";
  lobby.style.cssText = `
    position:fixed;inset:0;z-index:9999;
    background:linear-gradient(#101b19dd,#080e0ddd),
    url('https://images.unsplash.com/photo-1519608487953-e999c86e7455') center/cover;
    color:white;font-family:Arial;text-align:center;
    padding:25px;box-sizing:border-box;overflow:auto;
  `;

  lobby.innerHTML = `
    <h1>REAL WAR AR</h1>
    <p>TACTICAL AR BATTLE</p>
    <h3>PLAYER LOBBY</h3>
    <div style="padding:15px;background:#26352dcc;border-radius:12px">
      PLAYER 01<br>LEVEL 1<br>READY
    </div>

    <h3>SELECT YOUR GUN</h3>
    <div id="gunList"></div>

    <div id="gunPreview" style="
      margin:20px auto;padding:25px;
      background:#26352d;border-radius:12px;
    ">
      <div style="font-size:65px">🔫</div>
      <h3 id="gunName">LASER RIFLE</h3>
    </div>

    <p>GAME MODE: TEAM BATTLE</p>
    <p>PLAYERS: 10 | 5 VS 5</p>

    <button id="startMatch" style="
      width:100%;padding:18px;background:#536b37;
      color:white;font-size:20px;border:0;border-radius:8px">
      START MATCH
    </button>
  `;

  document.body.appendChild(lobby);

  const list = document.getElementById("gunList");

  guns.forEach(gun => {
    const button = document.createElement("button");
    button.textContent = gun;
    button.style.cssText =
      "padding:12px;margin:5px;background:#354638;color:white;border:1px solid #9aaa80;border-radius:7px";

    button.onclick = () => {
      selectedGun = gun;
      document.getElementById("gunName").textContent = gun;
    };

    list.appendChild(button);
  });

  document.getElementById("startMatch").onclick = startMatch;
}

async function startMatch() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    document.getElementById("lobby")?.remove();

    const game = document.createElement("div");
    game.id = "game";
    game.style.cssText =
      "position:fixed;inset:0;z-index:9999;background:black";

    game.innerHTML = `
      <video id="camera" autoplay playsinline
        style="width:100%;height:100%;object-fit:cover"></video>

      <div style="position:absolute;top:20px;left:15px;color:white">
        REAL WAR AR<br>HEALTH: 100<br>${selectedGun}
      </div>

      <div style="position:absolute;top:45%;left:48%;
        color:red;font-size:40px">+</div>

      <div style="position:absolute;bottom:85px;right:10px;
        font-size:100px">🔫</div>

      <div style="position:absolute;bottom:20px;width:100%;
        display:flex;justify-content:space-around">
        <button id="aim">AIM</button>
        <button id="fire">FIRE</button>
        <button id="exit">EXIT</button>
      </div>
    `;

    document.body.appendChild(game);

    const video = document.getElementById("camera");
    video.srcObject = cameraStream;
    await video.play();

    document.getElementById("aim").onclick = () => {
      video.style.transform =
        video.style.transform ? "" : "scale(2)";
    };

    document.getElementById("fire").onclick = () => {
      alert("LASER FIRED!");
    };

    document.getElementById("exit").onclick = () => {
      stopGame();
      openLobby();
    };

  } catch (error) {
    alert("Camera error: " + error.message);
  }
}

function stopGame() {
  cameraStream?.getTracks().forEach(track => track.stop());
  cameraStream = null;
  document.getElementById("game")?.remove();
}

function playGame() {
  openLobby();
}

function multiplayer() {
  alert("Online multiplayer coming soon!");
}

function weapons() {
  openLobby();
}

function settings() {
  alert("Settings coming soon!");
}


