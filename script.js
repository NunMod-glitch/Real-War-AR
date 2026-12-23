
async function playGame() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false
    });

    let camera = document.getElementById("gameCamera");

    if (!camera) {
      camera = document.createElement("video");
      camera.id = "gameCamera";
      camera.autoplay = true;
      camera.playsInline = true;
      camera.style.cssText =
        "position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:10;background:black";

      document.body.appendChild(camera);
    }

    camera.srcObject = stream;
    document.getElementById("gameControls")?.remove();

    const controls = document.createElement("div");
    controls.id = "gameControls";
    controls.style.cssText =
      "position:fixed;bottom:30px;left:0;width:100%;z-index:20;display:flex;justify-content:space-evenly";

    controls.innerHTML = `
      <button onclick="alert('AIM mode activated!')">AIM</button>
      <button onclick="alert('FIRE!')">FIRE</button>
      <button onclick="stopGame()">EXIT</button>
    `;

    document.body.appendChild(controls);
  } catch (error) {
    alert("Camera unavailable. Please allow camera access.");
  }
}

function stopGame() {
  const camera = document.getElementById("gameCamera");

  if (camera?.srcObject) {
    camera.srcObject.getTracks().forEach(track => track.stop());
  }

  camera?.remove();
  document.getElementById("gameControls")?.remove();
}

function multiplayer() {
  const code = prompt("Enter your room code:");
  if (code) alert("Room code: " + code);
}

function weapons() {
  alert("Weapon selection coming soon!");
}

function settings() {
  alert("Settings coming soon!");
}
