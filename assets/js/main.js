gsap.registerPlugin(ScrollTrigger);

/* ================= NAV SCROLL STATE ================= */
const ribbon = document.getElementById('ribbon');
window.addEventListener('scroll', ()=>{
  ribbon.classList.toggle('scrolled', window.scrollY > 60);
});

/* ================= HERO INTRO TIMELINE ================= */
gsap.timeline({delay:.3})
  .to('#eyebrow',{opacity:1,duration:.6})
  .to('#heroTitle',{opacity:1,y:0,duration:1,ease:'power3.out'},'-=.2')
  .to('#heroSub',{opacity:1,duration:1},'-=.6');
gsap.set('#heroTitle',{y:30});

/* ================= 3D FUTURISTIC ROBOT ================= */
const canvas = document.getElementById('robot-canvas');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
renderer.domElement.style.width = '100%';
renderer.domElement.style.height = '100%';
renderer.autoClear = true;
if(statusDiv) statusDiv.textContent = 'Renderer: OK • Composer: pending';

// Post-processing composer for bloom (created later after scene & camera exist)
let composer = null;

// small on-screen status widget for debugging visibility
const statusDiv = document.createElement('div');
statusDiv.style.position = 'fixed';
statusDiv.style.left = '14px';
statusDiv.style.bottom = '14px';
statusDiv.style.padding = '8px 10px';
statusDiv.style.background = 'rgba(0,0,0,0.6)';
statusDiv.style.color = '#fff';
statusDiv.style.fontFamily = 'JetBrains Mono, monospace';
statusDiv.style.fontSize = '12px';
statusDiv.style.zIndex = 2000;
statusDiv.style.borderRadius = '6px';
statusDiv.textContent = 'Renderer: init...';
document.body.appendChild(statusDiv);

// capture runtime errors and show in statusDiv for quick debugging
window.addEventListener('error', (ev)=>{
  console.error('Runtime error:', ev.error || ev.message);
  if(statusDiv) statusDiv.textContent = 'ERROR: ' + (ev.message || ev.error && ev.error.message || 'Unknown');
});
window.addEventListener('unhandledrejection', (ev)=>{
  console.error('Unhandled rejection:', ev.reason);
  if(statusDiv) statusDiv.textContent = 'Promise Rejection: ' + (ev.reason && ev.reason.message || String(ev.reason));
});

const scene = new THREE.Scene();
// keep robot canvas transparent so the code-canvas shows through where shader allows
scene.background = null;
const camera = new THREE.PerspectiveCamera(45, window.innerWidth/window.innerHeight, 0.1, 100);
camera.position.set(0,0.4,7.5);
let controls = null;
// try to enable orbit controls for manual inspection
try{
  if(THREE.OrbitControls){ controls = new THREE.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.minDistance = 2; controls.maxDistance = 20; }
}catch(e){ /* not available */ }

// lights (more cinematic) - added hemisphere + stronger key to reveal details
scene.add(new THREE.AmbientLight(0x111111, 0.6));
const hemi = new THREE.HemisphereLight(0x404050, 0x080808, 0.6);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffffff, 1.1);
key.position.set(-3.5,5,4);
key.castShadow = false;
scene.add(key);
const rimL = new THREE.PointLight(0xff3a3a, 16, 30);
rimL.position.set(-5,2,4);
scene.add(rimL);
const rimR = new THREE.PointLight(0x15d69a, 12, 30);
rimR.position.set(4,-2,3);
scene.add(rimR);

// keep references for theme toggling
const ambientRef = scene.children.find(c=>c.type==='AmbientLight');
const hemiRef = hemi;
const keyRef = key;

// materials
// create a subtle bump map from canvas noise
function makeNormalLikeTexture(size=512){
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080'; ctx.fillRect(0,0,size,size);
  for(let y=0;y<size;y+=4){
    for(let x=0;x<size;x+=4){
      const v = Math.floor(120 + Math.random()*20);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x,y,4,4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2,2);
  return tex;
}
const microNormal = makeNormalLikeTexture(256);

const chromeMat = new THREE.MeshStandardMaterial({color:0x2b3136, metalness:0.98, roughness:0.12, bumpMap:microNormal, bumpScale:0.02});
const darkMat = new THREE.MeshStandardMaterial({color:0x0e0f11, metalness:0.9, roughness:0.18, bumpMap:microNormal, bumpScale:0.02});
const visorMat = new THREE.MeshStandardMaterial({color:0x070000, emissive:0xff2b2b, emissiveIntensity:1.9, metalness:0.2, roughness:0.02});
const stripeMat = new THREE.MeshStandardMaterial({color:0x00ff66, emissive:0x00ff66, emissiveIntensity:1.6});

const robot = new THREE.Group();

// advanced helmet: dome + faceplate + segmented cheeks (less boxy)
const head = new THREE.Group();
const dome = new THREE.Mesh(new THREE.SphereGeometry(0.68, 64, 64), chromeMat);
dome.scale.set(1,0.92,1);
dome.position.y = 2.25;
head.add(dome);

// cheek plates and jaw armor
const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.28,0.5,0.6), chromeMat);
cheekL.position.set(-0.45,2.05,0.18);
cheekL.rotation.set(-0.08,0.12,0.04);
head.add(cheekL);
const cheekR = cheekL.clone();
cheekR.position.x = 0.45; cheekR.rotation.y = -0.12;
head.add(cheekR);

// face ridge and armored plates (curved look via multiple thin plates)
for(let i=0;i<5;i++){
  const w = 0.9 - i*0.06;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.78 - i*0.02), chromeMat);
  plate.position.set(0, 2.18 - i*0.04, 0.08 + i*0.01);
  plate.rotation.x = -0.03 - i*0.002;
  head.add(plate);
}

// sleek narrow visor (red) — primary eye slit
const visorStrip = new THREE.Mesh(new THREE.BoxGeometry(0.78,0.12,0.12), visorMat);
visorStrip.position.set(0,2.16,0.56);
visorStrip.rotation.x = -0.02;
head.add(visorStrip);

// forehead emblem / camera
const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.04,12), stripeMat);
cam.rotation.x = Math.PI/2; cam.position.set(0,2.32,0.3);
head.add(cam);

robot.add(head);

// neck
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.28,0.36,16), darkMat);
neck.position.y = 1.6;
robot.add(neck);

// torso — layered curved panels for a sleek futuristic chest
// torso with segmented plates, vents, and central spine
const torso = new THREE.Group();
const torsoBase = new THREE.Mesh(new THREE.CylinderGeometry(0.78,0.92,1.6,40), chromeMat);
torsoBase.position.y = 0.22; torso.add(torsoBase);

// central spine plates
for(let i=0;i<4;i++){
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,0.16), darkMat);
  spine.position.set(0, 0.9 - i*0.28, 0.92 - i*0.02);
  spine.rotation.x = 0.02;
  torso.add(spine);
}

// angled shoulder chest plates
const chestL = new THREE.Mesh(new THREE.BoxGeometry(0.46,0.6,0.36), chromeMat);
chestL.position.set(-0.42,0.68,0.8); chestL.rotation.set(0.02,0.02,-0.05);
torso.add(chestL);
const chestR = chestL.clone(); chestR.position.x = 0.42; chestR.rotation.z = 0.05; torso.add(chestR);

// luminescent strips (green)
const lum = [];
for(let i=0;i<3;i++){
  const acc = new THREE.Mesh(new THREE.BoxGeometry(0.62,0.04,0.02), stripeMat);
  acc.position.set(0, 0.9 - i*0.22, 0.86);
  acc.rotation.x = 0.01; torso.add(acc); lum.push(acc);
}

robot.add(torso);

// arms: modular segments with layered panels
function makeArm(side){
  const arm = new THREE.Group();
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.38,20,20), chromeMat);
  shoulder.position.set(side*1.05,1.18,0);
  shoulder.scale.set(1,0.8,1);
  arm.add(shoulder);

  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.2,0.95,14), darkMat);
  upper.position.set(side*1.13,0.45,0);
  upper.rotation.z = side*0.12;
  arm.add(upper);

  const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.16,0.95,14), chromeMat);
  fore.position.set(side*1.25,-0.55,0.12);
  fore.rotation.z = side*0.18;
  arm.add(fore);

  // simple articulated hand / weapon mount
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.16,0.06,0.18), darkMat);
  palm.position.set(side*1.28,-1.05,0.06);
  hand.add(palm);
  // fingers (simplified)
  for(let f=0; f<3; f++){
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.04,0.12), chromeMat);
    finger.position.set(side*(1.2 + f*0.03), -1.12, 0.08 + f*0.01);
    finger.rotation.x = 0.06;
    hand.add(finger);
  }
  arm.add(hand);

  // add a basic gun on right side
  if(side>0){
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.12,0.08,0.9), darkMat);
    gun.position.set(side*1.45, -0.9, 0.04);
    gun.rotation.set(0.06, 0, side*0.02);
    arm.add(gun);
  }

  // glowing ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28,0.03,16,48), new THREE.MeshStandardMaterial({color:0x00ff66, emissive:0x00ff66, emissiveIntensity:0.9}));
  ring.position.set(side*1.15,0.05,0);
  ring.rotation.x = Math.PI/2;
  arm.add(ring);

  return arm;
}

robot.add(makeArm(-1));
robot.add(makeArm(1));

// waist / hips
const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.64,0.56,0.56,16), darkMat);
waist.position.y = -0.75;
robot.add(waist);
const waistTrim = new THREE.Mesh(new THREE.TorusGeometry(0.68,0.03,8,24), stripeMat);
waistTrim.position.y = -0.5;
waistTrim.rotation.x = Math.PI/2;
robot.add(waistTrim);

robot.scale.set(1.12,1.12,1.12);
robot.position.y = -0.3;
scene.add(robot);

// add visible helpers and an extra fallback mesh so user can tell rendering is working
const axes = new THREE.AxesHelper(1.4); axes.position.set(0,-0.2,0); scene.add(axes);
const fallbackVisible = new THREE.Mesh(new THREE.SphereGeometry(0.5,16,16), new THREE.MeshStandardMaterial({color:0xff00aa, emissive:0xff5599, emissiveIntensity:0.7}));
fallbackVisible.position.set(0,0.6,2.2); scene.add(fallbackVisible);

// create composer now that `scene` and `camera` are defined
try{
  composer = new THREE.EffectComposer(renderer);
  const renderPass = new THREE.RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.9, 0.8, 0.1);
  bloomPass.strength = 1.0;
  bloomPass.radius = 0.6;
  bloomPass.threshold = 0.08;
  composer.addPass(bloomPass);
  if(statusDiv) statusDiv.textContent = 'Renderer: OK • Composer: available';
}catch(e){ console.warn('Postprocessing not available', e); composer = null; }
if(composer===null && statusDiv) statusDiv.textContent = 'Renderer: OK • Composer: unavailable';

// dynamic data shards
const particleGeo = new THREE.BufferGeometry();
const particleCount = 320;
const positions = new Float32Array(particleCount*3);
for(let i=0;i<particleCount;i++){
  positions[i*3] = (Math.random()-0.5)*18;
  positions[i*3+1] = (Math.random()-0.5)*14;
  positions[i*3+2] = (Math.random()-0.5)*10 - 2;
}
particleGeo.setAttribute('position', new THREE.BufferAttribute(positions,3));
const particleMat = new THREE.PointsMaterial({color:0xff7a1a, size:0.04, transparent:true, opacity:0.6});
const particles = new THREE.Points(particleGeo, particleMat);
scene.add(particles);

function onResize(){
  camera.aspect = window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if(composer) composer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

// mouse parallax
let mouseX=0, mouseY=0;
window.addEventListener('mousemove',(e)=>{
  mouseX = (e.clientX/window.innerWidth - 0.5);
  mouseY = (e.clientY/window.innerHeight - 0.5);
});

// scroll-driven rotation across hero-wrap
ScrollTrigger.create({
  trigger:'#hero',
  start:'top top',
  end:'bottom bottom',
  scrub:0.6,
  onUpdate(self){
    const p = self.progress;
    robot.rotation.y = p * Math.PI * 2.2;
    robot.position.x = Math.sin(p*Math.PI)*0.55;
    camera.position.z = 7.5 - p*1.6;
    document.getElementById('scrollPct').innerHTML = '<span>SCROLL</span> // '+String(Math.round(p*100)).padStart(3,'0')+'%';
  }
});

// fade robot canvas out once hero fully passed
ScrollTrigger.create({
  trigger:'#hero',
  start:'bottom 90%',
  end:'bottom top',
  scrub:0.4,
  onUpdate(self){
    canvas.style.opacity = 1 - self.progress;
  }
});

let clock = new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  robot.rotation.x = Math.sin(t*0.38)*0.03;
  robot.rotation.y += mouseX*0.002;
  camera.position.x += (mouseX*0.6 - camera.position.x)*0.03;
  camera.position.y += (-mouseY*0.4 + 0.4 - camera.position.y)*0.03;
  camera.lookAt(0,0.5,0);
  rimL.intensity = 12 + Math.sin(t*2)*2.5;
  rimR.intensity = 7 + Math.cos(t*1.6)*2.2;
  particles.rotation.y = t*0.02;
  // slightly pulse visor and luminescent lines when reveal active
  const revealVal = (typeof codeUniforms !== 'undefined') ? codeUniforms.uReveal.value : 0;
  if(visorStrip && visorStrip.material){ visorStrip.material.emissiveIntensity = 1.9 + revealVal*2.2; }
  if(lum && lum.length){ for(let i=0;i<lum.length;i++) lum[i].material.emissiveIntensity = 0.6 + revealVal*1.2; }

  if(controls) controls.update();
  if(composer){ composer.render(); } else { renderer.render(scene, camera); }
}
animate();

// DEBUG: small visible marker to ensure renderer is drawing
const _debugSphere = new THREE.Mesh(new THREE.SphereGeometry(0.18,18,18), new THREE.MeshStandardMaterial({color:0xff6600, emissive:0xff4400, emissiveIntensity:1.4}));
_debugSphere.position.set(1.2,1.2,2.5);
scene.add(_debugSphere);
// larger debug box near center to guarantee visibility
const _debugBox = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.6,0.6), new THREE.MeshStandardMaterial({color:0x44ff88, emissive:0x44ff88, emissiveIntensity:0.9}));
_debugBox.position.set(0,0.6,1.8);
scene.add(_debugBox);

/* ================= WAVE HOVER REVEAL (shader) ================= */
const waveStage = document.getElementById('waveStage');
const waveCanvas = document.getElementById('waveCanvas');
const waveRenderer = new THREE.WebGLRenderer({canvas:waveCanvas, antialias:true, alpha:true});
waveRenderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
waveRenderer.setClearColor(0x000000, 0);

function sizeWaveCanvas(){
  const w = waveStage.clientWidth, h = waveStage.clientHeight;
  waveRenderer.setSize(w,h);
}
sizeWaveCanvas();
window.addEventListener('resize', sizeWaveCanvas);

const waveScene = new THREE.Scene();
const waveCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);

function makeTexture(drawFn){
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  drawFn(ctx,c);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

const texA = makeTexture((ctx,c)=>{
  ctx.fillStyle = '#050505'; ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle = 'rgba(255,43,43,0.35)'; ctx.lineWidth = 1;
  for(let i=0;i<c.width;i+=32){
    ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,c.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(c.width,i); ctx.stroke();
  }
  for(let i=0;i<40;i++){
    ctx.fillStyle = Math.random()>0.5 ? 'rgba(255,122,26,0.8)' : 'rgba(255,43,43,0.8)';
    const x = Math.floor(Math.random()*16)*32, y = Math.floor(Math.random()*16)*32;
    ctx.fillRect(x-2,y-2,4,4);
  }
  ctx.strokeStyle = 'rgba(255,122,26,0.6)';
  for(let i=0;i<12;i++){
    ctx.beginPath();
    const x1=Math.random()*c.width, y1=Math.random()*c.height;
    ctx.moveTo(x1,y1);
    ctx.lineTo(x1+ (Math.random()-0.5)*140, y1+(Math.random()-0.5)*140);
    ctx.stroke();
  }
});

const texB = makeTexture((ctx,c)=>{
  const grad = ctx.createRadialGradient(256,256,20,256,256,300);
  grad.addColorStop(0,'#2a0a0a');
  grad.addColorStop(1,'#050505');
  ctx.fillStyle = grad; ctx.fillRect(0,0,c.width,c.height);
  ctx.font = '14px monospace';
  const lines = ['const build = () => ship();','model.fit(X_train, y_train)','forecast.next(90).days','> compiling neural pathways...','graph.rag.query(context)','while(learning){ build(); }','status: operational_'];
  ctx.fillStyle = 'rgba(255,150,90,0.85)';
  for(let i=0;i<26;i++){
    const txt = lines[i%lines.length];
    ctx.fillText(txt, (i*47)%460+10, (i*93)%512+20);
  }
  ctx.strokeStyle = 'rgba(255,43,43,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256,256,140,0,Math.PI*2);
  ctx.stroke();
});

const waveUniforms = {
  uTexA:{value:texA},
  uTexB:{value:texB},
  uMouse:{value:new THREE.Vector2(0.5,0.5)},
  uHover:{value:0},
  uTime:{value:0}
};

const waveMat = new THREE.ShaderMaterial({
  uniforms:waveUniforms,
  vertexShader:`
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = vec4(position,1.0);
    }
  `,
  fragmentShader:`
    uniform sampler2D uTexA;
    uniform sampler2D uTexB;
    uniform vec2 uMouse;
    uniform float uHover;
    uniform float uTime;
    varying vec2 vUv;
    void main(){
      vec2 uv = vUv;
      float dist = distance(uv, uMouse);
      float wave = sin(dist*28.0 - uTime*3.0) * 0.02 * uHover;
      vec2 distortedUV = uv + wave * normalize(uv - uMouse + 0.0001);
      float mask = smoothstep(0.45,0.0, dist) * uHover;
      vec4 colA = texture2D(uTexA, distortedUV);
      vec4 colB = texture2D(uTexB, distortedUV);
      vec4 finalCol = mix(colA, colB, mask);
      float ring = smoothstep(0.44,0.4,dist) - smoothstep(0.4,0.36,dist);
      finalCol.rgb += ring * vec3(1.0,0.4,0.1) * uHover;
      gl_FragColor = finalCol;
    }
  `
});

const waveQuad = new THREE.Mesh(new THREE.PlaneGeometry(2,2), waveMat);
waveScene.add(waveQuad);

waveStage.addEventListener('mousemove',(e)=>{
  const rect = waveStage.getBoundingClientRect();
  const x = (e.clientX - rect.left)/rect.width;
  const y = 1.0 - (e.clientY - rect.top)/rect.height;
  gsap.to(waveUniforms.uMouse.value, {x:x, y:y, duration:0.3});
});
waveStage.addEventListener('mouseenter', ()=> gsap.to(waveUniforms.uHover,{value:1,duration:0.4}));
waveStage.addEventListener('mouseleave', ()=> gsap.to(waveUniforms.uHover,{value:0,duration:0.5}));

function animateWave(){
  requestAnimationFrame(animateWave);
  waveUniforms.uTime.value += 0.016;
  waveRenderer.render(waveScene, waveCam);
}
animateWave();
// ================= FULLSCREEN GREEN CODE LAYER =================
// this renders behind the robot and is revealed on hover
const codeCanvas = document.getElementById('code-canvas');
const codeRenderer = new THREE.WebGLRenderer({canvas:codeCanvas, antialias:true, alpha:true});
codeRenderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
codeRenderer.setClearColor(0x000000, 0);

function sizeCodeCanvas(){
  const w = window.innerWidth, h = window.innerHeight;
  codeRenderer.setSize(w,h);
}
sizeCodeCanvas();
window.addEventListener('resize', sizeCodeCanvas);

const codeScene = new THREE.Scene();
const codeCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1);

// animated green code canvas texture
const codeAnimCanvas = document.createElement('canvas');
codeAnimCanvas.width = 512; codeAnimCanvas.height = 512;
const codeAnimCtx = codeAnimCanvas.getContext('2d');
const codeTex = new THREE.CanvasTexture(codeAnimCanvas);
codeTex.wrapS = codeTex.wrapT = THREE.RepeatWrapping;
codeTex.repeat.set(1,1);
const snippets = ['init.sys();','db.connect()','for(i=0;i<n;i++)','predictBatch()','stream.ingest()','auth.verify()','eval(metrics)'];
let codeOffset = 0;
let codeColor = 'rgba(30,255,120,0.95)';
function drawCodeFrame(){
  const ctx = codeAnimCtx, c = codeAnimCanvas;
  ctx.fillStyle = '#030304'; ctx.fillRect(0,0,c.width,c.height);
  ctx.font = '12px monospace'; ctx.fillStyle = codeColor;
  for(let y=0;y<24;y++){
    let line='';
    for(let x=0;x<64;x++) line += Math.random()>0.86 ? snippets[Math.floor(Math.random()*snippets.length)] + ' ' : String(Math.floor(Math.random()*2));
    const yPos = 14 + ((y*18 + codeOffset) % (c.height+40)) - 40;
    ctx.fillText(line, 6, yPos);
  }
  codeTex.needsUpdate = true;
}

const codeUniforms = {
  uTex:{value:codeTex},
  uReveal:{value:0},
  uTime:{value:0},
  uMouse:{value:new THREE.Vector2(0.5,0.5)}
};

const codeMat = new THREE.ShaderMaterial({
  uniforms:codeUniforms,
  transparent:true,
  vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position,1.0);}`,
  fragmentShader:`
    uniform sampler2D uTex;uniform float uReveal;uniform float uTime;uniform vec2 uMouse;varying vec2 vUv;
    float rand(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);} 
    void main(){
      vec2 uv = vUv;
      // create three small window centers orbiting around the mouse
      float ang = uTime * 0.9;
      vec2 off1 = vec2(cos(ang)*0.03, sin(ang)*0.03);
      vec2 off2 = vec2(cos(ang+1.9)*0.05, sin(ang+1.9)*0.04);
      vec2 off3 = vec2(cos(ang+3.2)*0.04, sin(ang+3.2)*0.05);
      vec2 c1 = uMouse + off1; vec2 c2 = uMouse + off2; vec2 c3 = uMouse + off3;
      float d1 = distance(uv,c1); float d2 = distance(uv,c2); float d3 = distance(uv,c3);
      float r1 = smoothstep(0.12,0.08,d1);
      float r2 = smoothstep(0.14,0.09,d2);
      float r3 = smoothstep(0.11,0.07,d3);
      float mask = max(max(r1,r2), r3) * uReveal;

      // jitter sampling based on time for subtle motion
      vec2 jitter = vec2(rand(uv + uTime*0.12), rand(uv*1.7 - uTime*0.07))*0.012 - 0.006;
      vec4 col = texture2D(uTex, uv + jitter);
      // apply brightening and scanline inside windows
      float scan = 0.5 + 0.5*sin((uv.y + uTime*0.7)*600.0);
      col.rgb *= mix(0.6, 1.25, mask*scan);
      col *= vec4(1.0, 1.05, 0.8, 1.0);
      col.a *= mask;
      gl_FragColor = vec4(col.rgb, col.a);
    }
  `
});

const codeQuad = new THREE.Mesh(new THREE.PlaneGeometry(2,2), codeMat);
codeScene.add(codeQuad);

// hover triggers on robot canvas
canvas.addEventListener('mouseenter', (e)=>{
  const rect = canvas.getBoundingClientRect();
  gsap.to(codeUniforms.uReveal, {value:1, duration:0.45, ease:'power2.out'});
});
canvas.addEventListener('mouseleave', ()=>{
  gsap.to(codeUniforms.uReveal, {value:0, duration:0.5, ease:'power2.inOut'});
});
canvas.addEventListener('mousemove', (e)=>{
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left)/rect.width;
  const y = 1.0 - (e.clientY - rect.top)/rect.height;
  gsap.to(codeUniforms.uMouse.value, {x:x, y:y, duration:0.15});
});

// render order: codeScene first, then robot scene
function animateCode(){
  requestAnimationFrame(animateCode);
  codeUniforms.uTime.value += 0.017;
  codeOffset = (codeOffset + 1) % 540;
  drawCodeFrame();
  codeRenderer.render(codeScene, codeCam);
}
animateCode();

// THEME TOGGLE: update CSS variables and Three.js materials
const themeBtn = document.getElementById('themeToggle');
let themeAlt = false;
function applyTheme(isLight){
  // isLight = true => light theme
  themeAlt = !!isLight;
  document.body.classList.toggle('theme-light', themeAlt);
  document.body.classList.toggle('theme-alt', !themeAlt);
  if(themeAlt){
    // Light theme: brighter ambient, neutral chrome, dark visor
    ambientRef.intensity = 1.4;
    hemiRef.intensity = 0.9;
    keyRef.intensity = 1.2;
    rimL.intensity = 6; rimR.intensity = 6;
    chromeMat.color.set(0xf2f4f6);
    darkMat.color.set(0x9aa3ab);
    visorMat.emissive.set(0x222222); visorMat.emissiveIntensity = 0.6;
    stripeMat.color.set(0x2b3136); stripeMat.emissive.set(0x2b3136); stripeMat.emissiveIntensity = 0.4;
    renderer.setClearColor(0xf7f9fb, 1);
    codeColor = 'rgba(60,60,60,0.95)';
    if(themeBtn) themeBtn.textContent = 'DARK';
    // nudge camera forward to show robot clearly
    gsap.to(camera.position, {x:0, y:0.6, z:5.0, duration:0.9, ease:'power2.out'});
  }else{
    // Dark theme: original cinematic settings
    ambientRef.intensity = 0.6;
    hemiRef.intensity = 0.6;
    keyRef.intensity = 1.1;
    rimL.intensity = 12; rimR.intensity = 7;
    chromeMat.color.set(0x2b3136);
    darkMat.color.set(0x0e0f11);
    visorMat.emissive.set(0xff2b2b); visorMat.emissiveIntensity = 1.9;
    stripeMat.color.set(0x00ff66); stripeMat.emissive.set(0x00ff66); stripeMat.emissiveIntensity = 1.6;
    renderer.setClearColor(0x000000, 0);
    codeColor = 'rgba(30,255,120,0.95)';
    if(themeBtn) themeBtn.textContent = 'LIGHT';
    gsap.to(camera.position, {x:0, y:0.4, z:7.5, duration:0.9, ease:'power2.out'});
  }
  drawCodeFrame();
  if(themeBtn) themeBtn.setAttribute('aria-pressed', themeAlt ? 'true' : 'false');
  if(statusDiv) statusDiv.textContent = `Renderer: OK • Composer: ${composer? 'available' : 'unavailable'} • Theme: ${themeAlt? 'LIGHT' : 'DARK'}`;
}
if(themeBtn){
  themeBtn.addEventListener('click', ()=> applyTheme(!themeAlt));
}
// initialize theme to dark
applyTheme(false);

/* ================= PROJECT CARD GLOW FOLLOW ================= */
document.querySelectorAll('.proj-card').forEach(card=>{
  card.addEventListener('mousemove', e=>{
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', (e.clientX-r.left)+'px');
    card.style.setProperty('--my', (e.clientY-r.top)+'px');
  });
});

/* ================= SKILL BARS ON SCROLL ================= */
document.querySelectorAll('.skill-row').forEach(row=>{
  const fill = row.querySelector('.skill-fill');
  const pct = row.dataset.pct;
  ScrollTrigger.create({
    trigger: row,
    start:'top 85%',
    once:true,
    onEnter:()=>{ fill.style.width = pct+'%'; }
  });
});

/* ================= SECTION REVEALS ================= */
gsap.utils.toArray('.block').forEach(sec=>{
  gsap.from(sec.querySelectorAll('.section-head, .proj-card, .reveal-copy, .contact-title, .contact-sub, .contact-links'),{
    opacity:0, y:40, duration:0.9, stagger:0.08, ease:'power2.out',
    scrollTrigger:{trigger:sec, start:'top 78%'}
  });
});
