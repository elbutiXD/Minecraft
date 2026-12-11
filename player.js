const player = { x: 0, y: 8, z: 0, vy: 0, yaw: 0, pitch: 0, h: 1.65, r: 0.3, ground: false };
const ray = new THREE.Raycaster();
ray.far = 5.5;

function interact(mode) {
  ray.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = ray.intersectObjects(Array.from(blockMeshes.values()), false);
  if (!hits.length) return;
  const { x, y, z } = hits[0].object.userData;
  if (mode === 'break' && y > 0) removeBlock(x, y, z);
  if (mode === 'place') {
    const nx = x + Math.round(hits[0].face.normal.x);
    const ny = y + Math.round(hits[0].face.normal.y);
    const nz = z + Math.round(hits[0].face.normal.z);
    if (Math.abs(nx - player.x) < 0.7 && Math.abs(nz - player.z) < 0.7 && Math.abs(ny - (player.y - 0.8)) < 0.9) return;
    addBlock(nx, ny, nz, selectedBlock);
  }
}

document.getElementById('btn-break').ontouchstart = e => { e.preventDefault(); interact('break'); };
document.getElementById('btn-place').ontouchstart = e => { e.preventDefault(); interact('place'); };

const jZone = document.getElementById('joy-zone'), jStick = document.getElementById('joy-stick');
let joy = { x: 0, y: 0 }, jId = null;

jZone.ontouchstart = e => { e.preventDefault(); jId = e.changedTouches[0].identifier; moveJoy(e.changedTouches[0]); };
jZone.ontouchmove = e => { e.preventDefault(); for (let t of e.changedTouches) if (t.identifier === jId) moveJoy(t); };
jZone.ontouchend = e => { for (let t of e.changedTouches) if (t.identifier === jId) { jId = null; joy = { x: 0, y: 0 }; jStick.style.transform = 'translate(0,0)'; } };

function moveJoy(t) {
  const r = jZone.getBoundingClientRect();
  let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > 32) { dx = (dx / d) * 32; dy = (dy / d) * 32; }
  jStick.style.transform = `translate(${dx}px, ${dy}px)`;
  joy = { x: dx / 32, y: dy / 32 };
}

let lId = null, lx = 0, ly = 0;
renderer.domElement.ontouchstart = e => {
  e.preventDefault();
  if (lId === null) { lId = e.changedTouches[0].identifier; lx = e.changedTouches[0].clientX; ly = e.changedTouches[0].clientY; }
};
renderer.domElement.ontouchmove = e => {
  e.preventDefault();
  for (let t of e.changedTouches) if (t.identifier === lId) {
    player.yaw -= (t.clientX - lx) * 0.0065;
    player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch - (t.clientY - ly) * 0.0065));
    lx = t.clientX; ly = t.clientY;
  }
};
renderer.domElement.ontouchend = e => { for (let t of e.changedTouches) if (t.identifier === lId) lId = null; };

let jump = false;
document.getElementById('btn-jump').ontouchstart = e => { e.preventDefault(); jump = true; };
document.getElementById('btn-jump').ontouchend = () => { jump = false; };

function hitBox(px, py, pz) {
  for (let x = Math.floor(px - player.r + 0.5); x <= Math.floor(px + player.r + 0.5); x++)
    for (let y = Math.floor(py - player.h + 0.5); y <= Math.floor(py + 0.65); y++)
      for (let z = Math.floor(pz - player.r + 0.5); z <= Math.floor(pz + player.r + 0.5); z++)
        if (worldMap.has(keyOf(x, y, z))) return true;
  return false;
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const sY = Math.sin(player.yaw), cY = Math.cos(player.yaw);
  const nx = player.x + (joy.x * cY + joy.y * sY) * 5.2 * dt;
  const nz = player.z + (joy.y * cY - joy.x * sY) * 5.2 * dt;
  if (!hitBox(nx, player.y, player.z)) player.x = nx;
  if (!hitBox(player.x, player.y, nz)) player.z = nz;

  if (jump && player.ground) { player.vy = 8.6; player.ground = false; }
  player.vy -= 24 * dt;
  const ny = player.y + player.vy * dt;
  if (hitBox(player.x, ny, player.z)) { if (player.vy < 0) player.ground = true; player.vy = 0; }
  else { player.y = ny; player.ground = false; }

  if (player.y < -10) { player.x = 0; player.y = 12; player.z = 0; player.vy = 0; }
  camera.position.set(player.x, player.y, player.z);
  camera.quaternion.setFromEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
  document.getElementById('coords').textContent = `XYZ: ${Math.round(player.x)}, ${Math.round(player.y)}, ${Math.round(player.z)}`;
  renderer.render(scene, camera);
}
window.onresize = () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); };
loop(performance.now());
