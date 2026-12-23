
const SUPABASE_URL = "https://fsaqbvqpahlizpmzkkvk.supabase.co";
const SUPABASE_KEY = "sb_publishable_eGDapwen3moVtOmJDvT4zg_JdL2urr9";

document.body.innerHTML = `
<style>
*{box-sizing:border-box}
body{margin:0;background:#080b10;color:white;font-family:Arial;overflow:hidden}
#game{position:fixed;inset:0;background:#111}
#camera{position:absolute;width:100%;height:100%;object-fit:cover}
#hud{position:absolute;inset:0;pointer-events:none}
#hp{position:absolute;top:25px;left:15px;width:150px;height:13px;background:#555;border:1px solid white}
#hpFill{height:100%;width:100%;background:#22dd55}
#gunStage{position:absolute;right:0;bottom:95px;width:240px;height:230px;z-index:4}
#gunStage canvas{width:100%;height:100%}
#joy{position:absolute;bottom:35px;left:25px;width:130px;height:130px;border-radius:50%;border:3px solid #ffffff88;background:#ffffff22;pointer-events:auto;touch-action:none}
#knob{position:absolute;width:55px;height:55px;border-radius:50%;background:#ddd9;left:35px;top:35px}
.controls{position:absolute;right:20px;bottom:35px;display:flex;gap:10px;pointer-events:auto}
button{border:1px solid #ffffff88;border-radius:50%;background:#222b;color:white;width:65px;height:65px;font-weight:bold;touch-action:manipulation}
#fire{background:#a21c1c;width:80px;height:80px}
#sprint{position:absolute;left:40px;bottom:180px;pointer-events:auto;border-radius:12px;width:85px;height:45px}
#status{position:absolute;top:50px;right:15px;font-size:12px}
</style>

<div id="game">
<video id="camera" autoplay playsinline muted></video>
<div id="hud">
<div id="hp"><div id="hpFill"></div></div>
<div id="status">REAL WAR AR</div>
<div id="gunStage"></div>
<div id="joy"><div id="knob"></div></div>
<button id="sprint">SPRINT</button>
<div class="controls">
<button id="aim">AIM</button>
<button id="reload">RELOAD</button>
<button id="fire">FIRE</button>
</div>
</div>
</div>`;

let hp=100, ammo=30, sprinting=false;
let joyX=0, joyY=0, moving=false;
const joy=document.getElementById("joy");
const knob=document.getElementById("knob");

async function startCamera(){
 try{
  const stream=await navigator.mediaDevices.getUserMedia({
   video:{facingMode:"environment"},audio:false
  });
  document.getElementById("camera").srcObject=stream;
 }catch(e){console.log("Camera permission required",e)}
}
startCamera();

function updateJoystick(e){
 const r=joy.getBoundingClientRect();
 const cx=r.left+r.width/2, cy=r.top+r.height/2;
 let dx=e.clientX-cx,dy=e.clientY-cy;
 const max=42,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max}
 joyX=dx/max;joyY=dy/max;
 knob.style.transform=`translate(${dx}px,${dy}px)`;
 moving=Math.hypot(joyX,joyY)>.15;
}
joy.addEventListener("pointerdown",e=>{
 joy.setPointerCapture(e.pointerId);
 updateJoystick(e);
});
joy.addEventListener("pointermove",e=>{
 if(e.buttons)updateJoystick(e);
});
function stopMove(){
 joyX=0;joyY=0;moving=false;
 knob.style.transform="translate(0,0)";
}
joy.addEventListener("pointerup",stopMove);
joy.addEventListener("pointercancel",stopMove);

document.getElementById("sprint").onclick=()=>{
 sprinting=!sprinting;
 document.getElementById("sprint").style.background=
 sprinting?"#167b35":"#222b";
};

document.getElementById("fire").onclick=()=>{
 if(ammo<=0)return;
 ammo--;
 document.getElementById("fire").textContent=ammo;
};
document.getElementById("reload").onclick=()=>{
 ammo=30;
 document.getElementById("fire").textContent="FIRE";
};
document.getElementById("aim").onclick=()=>{
 const video=document.getElementById("camera");
 video.style.transform=video.style.transform==="scale(1.5)"?"scale(1)":"scale(1.5)";
};

// 3D gun
async function create3Dgun(){
 const THREE=await import(
  "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"
 );
 const stage=document.getElementById("gunStage");
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(45,1,.1,100);
 camera.position.set(0,0,5);
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.setSize(stage.clientWidth,stage.clientHeight);
 stage.innerHTML="";
 stage.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xffffff,0x333333,2));

 const gun=new THREE.Group();
 const black=new THREE.MeshStandardMaterial({color:0x20252b,metalness:.7,roughness:.3});
 const dark=new THREE.MeshStandardMaterial({color:0x090b0e,metalness:.4,roughness:.5});
 function part(w,h,d,x,y,z,mat=black){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);gun.add(mesh);
 }
 part(1.5,.32,.35,0,0,0);
 part(1.7,.12,.12,.95,.04,0,dark);
 part(.7,.25,.3,-.9,-.05,0,dark);
 part(.35,.65,.3,.1,-.43,0,dark);
 part(.3,.45,.3,-.3,-.35,0,black);
 part(.8,.09,.09,.1,.2,0,dark);
 part(.12,.2,.12,.3,.35,0,dark);
 part(.12,.2,.12,-.3,.35,0,dark);
 scene.add(gun);
 gun.rotation.set(-.1,-.18,-.12);
 gun.position.set(.25,-.25,0);
 function animate(){
  requestAnimationFrame(animate);
  gun.position.y=-.25+(moving?Math.sin(Date.now()*.012)*.025:0);
  renderer.render(scene,camera);
 }
 animate();
}
create3Dgun().catch(console.error);

window.addEventListener("resize",()=>{
 const stage=document.getElementById("gunStage");
 const canvas=stage.querySelector("canvas");
 if(canvas)canvas.style.width="100%";
});
