
let cameraStream;
let aiming = false;
let health = 100;

async function playGame() {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    document.getElementById("gameLayer")?.remove();

    const layer = document.createElement("div");
    layer.id = "gameLayer";
    layer.style.cssText = `
      position:fixed;inset:0;z-index:9999;
      background:#000;
    `;

    layer.innerHTML = `
      <video id="gameCamera" autoplay playsinline
        style="width:100%;height:100%;object-fit:cover"></video>

      <div id="crosshair" style="
        position:absolute;left:50%;top:50%;
        transform:translate(-50%,-50%);
        color:#ff3030;font-size:38px;font-weight:bold;
      ">+</div>

      <div style="
        position:absolute;top:25px;left:20px;
        color:white;font:bold 18px Arial;
      ">
        REAL WAR AR
        <div id="health">HEALTH: 100</div>
      </div>

      <div id="flash" style="
        position:absolute;inset:0;
        background:#ff0000;opacity:0;
        pointer-events:none;
      "></div>

      <div style="
        position:absolute;bottom:35px;width:100%;
        display:flex;justify-content:space-evenly;
      ">
        <button id="aimBtn">AIM</button>
        <button id="fireBtn">FIRE</button>
        <button id="exitBtn">EXIT</button>
      </div>
    `;

    document.body.appendChild(layer);

    const video = document.getElementById("gameCamera");
    video.srcObject = cameraStream;
    await video.play();

    document.getElementById("aimBtn").onclick = () => {
      aiming = !aiming;
      document.getElementById("crosshair").style.fontSize =
        aiming ? "55px" : "38px";
    };

    document.getElementById("fireBtn").onclick = () => {
      const flash = document.getElementById("flash");
      flash.style.opacity = "0.35";
      setTimeout(() => flash.style.opacity = "0", 120);
    };

    document.getElementById("exitBtn").onclick = stopGame;

  } catch (error) {
    alert("Camera error: " + error.message);
  }
}

function stopGame() {
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }

  document.getElementById("gameLayer")?.remove();
  aiming = false;
}

function multiplayer() {
  alert("Online multiplayer coming soon!");
}

function weapons() {
  alert("Weapon selection coming soon!");
}

function settings() {
  alert("Settings coming soon!");
}

