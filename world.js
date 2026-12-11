const WORLD_SIZE = 24;
const BLOCK_TYPES = [
  { id: 1, name: 'Pasto', top: '#4caf50', side: '#5d8a3c', bottom: '#795548' },
  { id: 2, name: 'Tierra', top: '#795548', side: '#6d4c41', bottom: '#5d4037' },
  { id: 3, name: 'Piedra', top: '#9e9e9e', side: '#757575', bottom: '#616161' },
  { id: 4, name: 'Madera', top: '#a1887f', side: '#5d4037', bottom: '#a1887f' },
  { id: 5, name: 'Hojas', top: '#2e7d32', side: '#388e3c', bottom: '#1b5e20' },
  { id: 6, name: 'Arena', top: '#f4e09b', side: '#e6cf85', bottom: '#d4bc72' }
];

let selectedBlock = 1;
const worldMap = new Map();
const blockMeshes = new Map();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7cc4ff);
scene.fog = new THREE.Fog(0x7cc4ff, 14, 32);

const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 60);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.72));
const dirLight = new THREE.DirectionalLight(0xffffff, 0.58);
dirLight.position.set(15, 25, 12);
scene.add(dirLight);

function makeTex(hex) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hex; ctx.fillRect(0, 0, 16, 16);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) {
    const s = (Math.random() - 0.5) * 26;
    ctx.fillStyle = s > 0 ? `rgba(255,255,255,${s/255})` : `rgba(0,0,0,${-s/255})`;
    ctx.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  return t;
}

const mats = {};
BLOCK_TYPES.forEach(b => {
  const top = new THREE.MeshLambertMaterial({ map: makeTex(b.top) });
  const side = new THREE.MeshLambertMaterial({ map: makeTex(b.side) });
  const bot = new THREE.MeshLambertMaterial({ map: makeTex(b.bottom) });
  mats[b.id] = [side, side, top, bot, side, side];
});

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const keyOf = (x, y, z) => `${x},${y},${z}`;

function addBlock(x, y, z, id) {
  const k = keyOf(x, y, z);
  if (worldMap.has(k)) return;
  worldMap.set(k, id);
  const m = new THREE.Mesh(boxGeo, mats[id]);
  m.position.set(x, y, z);
  m.userData = { x, y, z };
  scene.add(m);
  blockMeshes.set(k, m);
}

function removeBlock(x, y, z) {
  const k = keyOf(x, y, z);
  if (!worldMap.has(k)) return;
  worldMap.delete(k);
  scene.remove(blockMeshes.get(k));
  blockMeshes.delete(k);
}

const half = Math.floor(WORLD_SIZE / 2);
for (let x = -half; x < half; x++) {
  for (let z = -half; z < half; z++) {
    const h = Math.floor(Math.sin(x * 0.22) * 2 + Math.cos(z * 0.22) * 2 + 3);
    for (let y = 0; y <= h; y++) addBlock(x, y, z, y === h ? (h <= 1 ? 6 : 1) : (y >= h - 1 ? 2 : 3));
    if (h > 2 && Math.random() < 0.03 && Math.abs(x) > 2 && Math.abs(z) > 2) {
      for (let ty = 1; ty <= 3; ty++) addBlock(x, h + ty, z, 4);
      for (let lx = -1; lx <= 1; lx++) for (let lz = -1; lz <= 1; lz++) {
        addBlock(x + lx, h + 3, z + lz, 5);
        addBlock(x + lx, h + 4, z + lz, 5);
      }
    }
  }
}

function renderHotbar() {
  const hb = document.getElementById('hotbar');
  hb.innerHTML = '';
  BLOCK_TYPES.forEach(b => {
    const d = document.createElement('div');
    d.className = 'slot' + (selectedBlock === b.id ? ' active' : '');
    d.innerHTML = `<div class="slot-preview" style="background:${b.top};"></div><div class="slot-label">${b.name}</div>`;
    d.ontouchstart = e => { e.preventDefault(); selectedBlock = b.id; renderHotbar(); };
    d.onclick = () => { selectedBlock = b.id; renderHotbar(); };
    hb.appendChild(d);
  });
}
renderHotbar();
