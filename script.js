
/* =====================================
   REAL WAR AR - MOBILE GAME PROTOTYPE
   ===================================== */

const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

/* LOAD SUPABASE */
const supabaseScript = document.createElement("script");
supabaseScript.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
document.head.appendChild(supabaseScript);

let db = null;
let playerId = crypto.randomUUID();
let playerName = "Player";
let roomCode = "";
let hp = 100;
let ammo = 30;
let joyX = 0;
let joyY = 0;
let sprinting = false;
let gun = null;
let recoil = 0;
let kick = 0;
let gameStarted = false;
let playerRows = [];

supabaseScript.onload = () => {
  db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  showLobby();
};

/* GAME INTERFACE */
document.body.innerHTML = `
<style>
*{box-sizing:border-box}
body{margin:0;background:#080b10;color:white;font-family:Arial;overflow:hidden}
button{background:#252b35;color:white;border:1px solid #777;border-radius:12px;padding:13px;font-weight:bold}
#game{position:fixed;inset:0;background:#111}
#camera{position:absolute;width:100%;height:100%;object-fit:cover}
#hud{position:absolute;inset:0;pointer-events:none}
#hud button,#joystick{pointer-events:auto}
#hpBox{position:absolute;top:20px;left:15px;width:155px;height:15px;background:#555;border:1px solid white}
#hpFill{height:100%;background:#24e45b;width:100%}
#hpText{position:absolute;top:40px;left:15px}
#gunStage{position:absolute;right:0;bottom:85px;width:250px;height:230px;z-index:5;pointer-events:none}
#gunStage canvas{width:100%;height:100%}
#joystick{position:absolute;bottom:30px;left:25px;width:130px;height:130px;border:3px solid #ffffff88;border-radius:50%;background:#ffffff22;touch-action:none}
#knob{position:absolute;width:55px;height:55px;border-radius:50%;background:#ddd9;left:35px;top:35px}
#sprint{position:absolute;bottom:175px;left:45px}
#controls{position:absolute;right:15px;bottom:25px;display:flex;gap:8px;align-items:center}
#fire{width:75px;height:75px;border-radius:50%;background:#a21c1c}
#scope{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:35px;color:#00ff99}
#roomList{max-height:160px;overflow:auto}
#players{position:absolute;top:65px;right:15px;text-align:right;font-size:12px}
#lobby{padding:25px}
input{padding:13px;border-radius:8px;border:0;width:100%;margin:8px 0}
</style>

<div id="lobby">
<h1>REAL WAR AR</h1>
<p>Online Multiplayer</p>
<input id="name" placeholder="Your player name" value="Player">
<input id="room" placeholder="Room code">
<button onclick="createRoom()">CREATE ROOM</button>
<button onclick="joinRoom()">JOIN ROOM</button>
</div>

<div id="game" style="display:none">
<video id="camera" autoplay playsinline muted></video>
<div id="hud">
<div id="hpBox"><div id="hpFill"></div></div>
<div id="hpText">HP: 100</div>
<div id="players"></div>
<div id="scope">+</div>
<div id="gunStage"></div>
<div id="joystick"><div id="knob"></div></div>
<button id="sprint">SPRINT</button>
<div id="controls">
<button id="aim">AIM</button>
<button id="reload">RELOAD</button>
<button id="fire">FIRE</button>
</div>
</div>
</div>
`;

function showLobby(){
 document.getElementById("lobby").style.display="block";
}

async function createRoom(){
 if(!db)return alert("Connecting to server...");
 playerName=document.getElementById("name").value||"Player";
 roomCode=Math.random().toString(36).substring(2,8).toUpperCase();

 const {error}=await db.from("game_rooms").insert({
  room_code:roomCode,
  host_id:playerId,
  max_players:10
 });
 if(error)return alert(error.message);

 document.getElementById("room").value=roomCode;
 await enterRoom();
}

async function joinRoom(){
 if(!db)return alert("Connecting to server...");
 playerName=document.getElementById("name").value||"Player";
 roomCode=document.getElementById("room").value.trim().toUpperCase();
 if(!roomCode)return alert("Enter room code");
 const {data,error}=await db.from("game_rooms")
  .select("room_code").eq("room_code",roomCode).maybeSingle();
 if(error||!data)return alert("Room not found");
 await enterRoom();
}

async function enterRoom(){
 const {data:existing}=await db.from("game_players")
  .select("id").eq("room_code",roomCode);

 if((existing||[]).length>=10)return alert("Room full");

 const team=(existing||[]).length%2===0?"RED":"BLUE";

 const {error}=await db.from("game_players").insert({
  id:playerId,
  room_code:roomCode,
  player_name:playerName,
  team:team,
  x:50,y:50,hp:100,alive:true
 });
 if(error)return alert(error.message);

 document.getElementById("lobby").style.display="none";
 document.getElementById("game").style.display="block";
 gameStarted=true;
 startCamera();
 startRealtime();
 create3Dgun();
}

/* CAMERA */
async function startCamera(){
 try{
  const stream=await navigator.mediaDevices.getUserMedia({
   video:{facingMode:"environment"},audio:false
  });
  document.getElementById("camera").srcObject=stream;
 }catch(e){
  alert("Allow camera access in Safari settings.");
 }
}

/* JOYSTICK */
const joy=document.getElementById("joystick");
const knob=document.getElementById("knob");

function moveJoy(e){
 const r=joy.getBoundingClientRect();
 let dx=e.clientX-(r.left+r.width/2);
 let dy=e.clientY-(r.top+r.height/2);
 const len=Math.hypot(dx,dy);
 if(len>42){dx=dx/len*42;dy=dy/len*42;}
 joyX=dx/42;
 joyY=dy/42;
 knob.style.transform=`translate(${dx}px,${dy}px)`;
}

function stopJoy(){
 joyX=0;joyY=0;
 knob.style.transform="translate(0,0)";
}

joy.addEventListener("pointerdown",e=>{
 joy.setPointerCapture(e.pointerId);
 moveJoy(e);
});
joy.addEventListener("pointermove",e=>{
 if(e.buttons)moveJoy(e);
});
joy.addEventListener("pointerup",stopJoy);
joy.addEventListener("pointercancel",stopJoy);

document.getElementById("sprint").onclick=()=>{
 sprinting=!sprinting;
 document.getElementById("sprint").style.background=sprinting?"#16833c":"#252b35";
};

/* POSITION SYNC */
setInterval(async()=>{
 if(!db||!gameStarted)return;
 if(joyX===0&&joyY===0)return;

 const speed=sprinting?4:1.5;
 const {data}=await db.from("game_players")
  .select("x,y").eq("id",playerId).maybeSingle();

 if(!data)return;
 const x=Math.max(0,Math.min(100,data.x+joyX*speed));
 const y=Math.max(0,Math.min(100,data.y+joyY*speed));

 await db.from("game_players")
  .update({x,y}).eq("id",playerId);
},400);

/* LIVE PLAYERS */
function startRealtime(){
 db.channel("room-"+roomCode)
 .on("postgres_changes",{
  event:"*",schema:"public",table:"game_players",
  filter:"room_code=eq."+roomCode
 },refreshPlayers).subscribe();
 refreshPlayers();
}

async function refreshPlayers(){
 const {data,error}=await db.from("game_players")
  .select("id,player_name,team,x,y,hp,alive")
  .eq("room_code",roomCode);

 if(error)return;
 playerRows=data||[];
 document.getElementById("players").innerHTML=
 playerRows.map(p=>`${p.player_name} (${p.team}) HP:${p.hp??100}`).join("<br>");
}

/* GUN */
async function create3Dgun(){
 const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js");
 const stage=document.getElementById("gunStage");
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(45,stage.clientWidth/stage.clientHeight,.1,100);
 camera.position.z=5;

 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
 renderer.setSize(stage.clientWidth,stage.clientHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 stage.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xffffff,0x333333,2));

 gun=new THREE.Group();
 const metal=new THREE.MeshStandardMaterial({color:0x252a30,metalness:.7,roughness:.3});
 const dark=new THREE.MeshStandardMaterial({color:0x090b0e});

 function part(w,h,d,x,y,z,mat=metal){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);gun.add(m);
 }

 part(1.5,.32,.35,0,0,0);
 part(1.8,.12,.12,.95,.04,0,dark);
 part(.7,.25,.3,-.9,-.05,0,dark);
 part(.35,.65,.3,.1,-.43,0,dark);
 part(.3,.45,.3,-.3,-.35,0,metal);
 part(.8,.09,.09,.1,.2,0,dark);
 scene.add(gun);
 gun.position.set(.25,-.25,0);

 function animate(){
  requestAnimationFrame(animate);
  recoil*=.78;
  kick*=.78;
  gun.position.y=-.25+recoil;
  gun.position.z=kick;
  gun.rotation.x=-.1-recoil*.5;
  renderer.render(scene,camera);
 }
 animate();
}

/* FIRE AND RECOIL */
document.getElementById("fire").onclick=async()=>{
 if(ammo<=0)return;
 ammo--;
 document.getElementById("fire").textContent=ammo;
 recoil=.4;
 kick=.25;

 // This prototype has no verified physical body hit detection.
 // It does not damage another online player.
};

document.getElementById("reload").onclick=()=>{
 ammo=30;
 document.getElementById("fire").textContent="FIRE";
};

document.getElementById("aim").onclick=()=>{
 const video=document.getElementById("camera");
 video.style.transform=video.style.transform==="scale(1.5)"?"scale(1)":"scale(1.5)";
};
