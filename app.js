/* ══════════════════════════════════════════════════════
   VS Parking Dashboard — app.js
   Prototype with localStorage (swap for real DB later)
══════════════════════════════════════════════════════ */

const ACCESS_CODE = '1234';
const STORAGE_KEY = 'vs_parking_data_v2';
const SVG_FILE    = 'parking_vs_1.svg';

// IDs that belong to structural SVG elements, not parking spots
const SKIP_IDS = new Set([
  'Frame 14','Mask group','Mask group_2','mask0_314_7',
  'Vector 9','pattern0_314_7','image0_314_7',
]);

// ─── State ───────────────────────────────────────────
let parkingData   = {};    // { spotId: SpotData }
let selectedId    = null;  // currently selected spot ID
let currentStatus = 'free';
let scale         = 1;
let panX          = 0;
let panY          = 0;
let isPanning     = false;
let startX        = 0;
let startY        = 0;
let svgReady      = false;
let activeFilters = new Set(['free','rent','sale','reservation']);

const STATUS_LABELS = {
  free:        'Вільне',
  rent:        'Оренда',
  sale:        'Продаж',
  reservation: 'Бронь',
};

const STATUS_FILL = {
  free:        'rgba(34, 197, 94, 0.45)',
  rent:        'rgba(59, 130, 246, 0.45)',
  sale:        'rgba(249, 115, 22, 0.45)',
  reservation: 'rgba(168, 85, 247, 0.45)',
};

const STATUS_STROKE = {
  free:        'rgba(34, 197, 94, 0.8)',
  rent:        'rgba(59, 130, 246, 0.8)',
  sale:        'rgba(249, 115, 22, 0.8)',
  reservation: 'rgba(168, 85, 247, 0.8)',
};

// ─── Login ───────────────────────────────────────────
function login() {
  const val = document.getElementById('code-input').value;
  if (val === ACCESS_CODE) {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('dashboard').style.display   = 'flex';
    initDashboard();
  } else {
    const err = document.getElementById('login-error');
    err.style.display = 'block';
    const inp = document.getElementById('code-input');
    inp.classList.add('shake');
    setTimeout(() => inp.classList.remove('shake'), 500);
  }
}

function logout() {
  document.getElementById('login-screen').style.display = 'flex';
  document.getElementById('dashboard').style.display   = 'none';
  document.getElementById('code-input').value = '';
  document.getElementById('login-error').style.display = 'none';
}

// ─── Dashboard init ───────────────────────────────────
async function initDashboard() {
  loadFromStorage();
  await loadSVG();
  updateStats();
}

// ─── Load & inject SVG ────────────────────────────────
async function loadSVG() {
  try {
    const resp = await fetch(SVG_FILE);
    const text = await resp.text();

    const container = document.getElementById('svg-content');
    container.innerHTML = text;

    const svg = container.querySelector('svg');
    if (!svg) return;

    // Make SVG responsive
    svg.removeAttribute('width');
    svg.removeAttribute('height');
    svg.style.width    = '100%';
    svg.style.height   = '100%';
    svg.style.maxWidth = '100%';
    svg.style.maxHeight = '100%';

    // Find all parking spot paths by their ID attributes
    const allPaths = svg.querySelectorAll('path[id]');

    allPaths.forEach(path => {
      const rawId = path.getAttribute('id') || '';
      const spotId = rawId.trim(); // handle leading/trailing spaces (e.g. " B20")

      // Skip structural / system elements
      if (!spotId) return;
      if (SKIP_IDS.has(rawId) || SKIP_IDS.has(spotId)) return;

      // Skip if the ID looks like a system element
      // (contains "Mask", "Vector", "Frame", "Знімок", "pattern", "image", "group")
      if (/mask|frame|vector|знімок|pattern|image|group/i.test(spotId)) return;

      const fill = path.getAttribute('fill') || '';
      if (fill.startsWith('url(') || fill === 'none') return;

      // Normalise the ID (trim spaces) and store on element
      path.setAttribute('data-spot-id', spotId);
      path.setAttribute('id', spotId);       // fix IDs with leading spaces
      path.classList.add('parking-spot');

      // Save original fill for free-state restoration
      path.dataset.origFill = fill;

      // Apply stored status color
      applySpotStyle(path, spotId);

      path.addEventListener('click', (e) => {
        e.stopPropagation();
        selectSpot(path, spotId);
      });
    });

    // Click on SVG background deselects
    svg.addEventListener('click', () => {
      deselectAll();
      closePanel();
    });

    // Pan & zoom
    setupPanZoom(container);

    svgReady = true;
    updateStats();
  } catch (err) {
    console.error('SVG load error:', err);
    document.getElementById('svg-content').innerHTML =
      '<p style="color:#f87171;padding:20px">Помилка завантаження SVG</p>';
  }
}

// ─── Spot style ───────────────────────────────────────
function applySpotStyle(path, spotId) {
  const data   = parkingData[spotId];
  const status = data ? data.status : 'free';

  if (status === 'free') {
    path.setAttribute('fill', path.dataset.origFill || '#D9D9D9');
    path.removeAttribute('stroke');
    path.removeAttribute('stroke-width');
  } else {
    path.setAttribute('fill', STATUS_FILL[status]);
    path.setAttribute('stroke', STATUS_STROKE[status]);
    path.setAttribute('stroke-width', '1.5');
  }

  // Filter visibility
  path.style.display = activeFilters.has(status) ? '' : 'none';
}

function refreshAllSpots() {
  document.querySelectorAll('#svg-content path.parking-spot').forEach(path => {
    const spotId = path.getAttribute('data-spot-id');
    applySpotStyle(path, spotId);
  });
}

// ─── Selection ────────────────────────────────────────
function selectSpot(path, spotId) {
  deselectAll();
  selectedId = spotId;
  path.classList.add('selected');

  const data = parkingData[spotId] || {};
  openPanel(spotId, data);
}

function deselectAll() {
  document.querySelectorAll('#svg-content path.parking-spot.selected')
    .forEach(p => p.classList.remove('selected'));
  selectedId = null;
}

// ─── Panel ───────────────────────────────────────────
function openPanel(spotId, data) {
  document.getElementById('panel-empty').style.display  = 'none';
  document.getElementById('panel-detail').style.display = 'flex';

  document.getElementById('panel-spot-id').textContent   = 'Паркомісце';
  document.getElementById('panel-spot-name').textContent = spotId;

  currentStatus = data.status || 'free';
  updateStatusButtons(currentStatus);

  // Prefill name with spotId if not set yet
  document.getElementById('f-name').value   = data.name   || spotId;
  document.getElementById('f-tenant').value = data.tenant || '';
  document.getElementById('f-phone').value  = data.phone  || '';
  document.getElementById('f-start').value  = data.start  || '';
  document.getElementById('f-end').value    = data.end    || '';
  document.getElementById('f-price').value  = data.price  || '';
  document.getElementById('f-notes').value  = data.notes  || '';
}

function closePanel() {
  document.getElementById('panel-empty').style.display  = 'flex';
  document.getElementById('panel-detail').style.display = 'none';
  deselectAll();
}

function updateStatusButtons(status) {
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.status === status);
  });
}

function setStatus(status) {
  currentStatus = status;
  updateStatusButtons(status);
}

// ─── Save spot ───────────────────────────────────────
function saveSpot(e) {
  e.preventDefault();
  if (!selectedId) return;

  parkingData[selectedId] = {
    status: currentStatus,
    name:   document.getElementById('f-name').value.trim()   || selectedId,
    tenant: document.getElementById('f-tenant').value.trim(),
    phone:  document.getElementById('f-phone').value.trim(),
    start:  document.getElementById('f-start').value,
    end:    document.getElementById('f-end').value,
    price:  document.getElementById('f-price').value,
    notes:  document.getElementById('f-notes').value.trim(),
  };

  // Update visual
  const path = document.querySelector(`#svg-content path[data-spot-id="${selectedId}"]`);
  if (path) applySpotStyle(path, selectedId);

  saveToStorage();
  updateStats();
  showToast('✓ Збережено');
}

// ─── Stats ────────────────────────────────────────────
function updateStats() {
  const counts     = { free: 0, rent: 0, sale: 0, reservation: 0 };
  const totalSpots = document.querySelectorAll('#svg-content path.parking-spot').length;

  Object.values(parkingData).forEach(d => {
    if (d.status && counts[d.status] !== undefined) counts[d.status]++;
  });

  counts.free = Math.max(0, totalSpots - counts.rent - counts.sale - counts.reservation);

  document.getElementById('stat-free').textContent        = counts.free;
  document.getElementById('stat-rent').textContent        = counts.rent;
  document.getElementById('stat-sale').textContent        = counts.sale;
  document.getElementById('stat-reservation').textContent = counts.reservation;
}

// ─── Filter ───────────────────────────────────────────
function toggleFilter() {
  const bar = document.getElementById('filter-bar');
  const btn = document.getElementById('filter-btn');
  const visible = bar.style.display !== 'none';
  bar.style.display = visible ? 'none' : 'flex';
  btn.classList.toggle('active', !visible);
}

function applyFilter() {
  activeFilters = new Set();
  document.querySelectorAll('#filter-bar input[type=checkbox]').forEach(cb => {
    if (cb.checked) activeFilters.add(cb.value);
  });
  refreshAllSpots();
}

// ─── Pan & Zoom ───────────────────────────────────────
function setupPanZoom(target) {
  const wrapper = document.getElementById('svg-wrapper');

  // Mouse wheel zoom
  wrapper.addEventListener('wheel', (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    scale = Math.min(Math.max(scale * delta, 0.3), 6);
    applyTransform(target);
  }, { passive: false });

  // Mouse pan
  wrapper.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    isPanning = true;
    startX = e.clientX - panX;
    startY = e.clientY - panY;
    wrapper.style.cursor = 'grabbing';
  });
  window.addEventListener('mousemove', (e) => {
    if (!isPanning) return;
    panX = e.clientX - startX;
    panY = e.clientY - startY;
    applyTransform(target);
  });
  window.addEventListener('mouseup', () => {
    isPanning = false;
    wrapper.style.cursor = 'grab';
  });

  // Touch pan
  let lastTouchDist = null;
  wrapper.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      isPanning = true;
      startX = e.touches[0].clientX - panX;
      startY = e.touches[0].clientY - panY;
    }
    if (e.touches.length === 2) {
      lastTouchDist = getTouchDist(e);
    }
  }, { passive: true });

  wrapper.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isPanning) {
      panX = e.touches[0].clientX - startX;
      panY = e.touches[0].clientY - startY;
      applyTransform(target);
    }
    if (e.touches.length === 2) {
      const dist = getTouchDist(e);
      if (lastTouchDist) {
        const delta = dist / lastTouchDist;
        scale = Math.min(Math.max(scale * delta, 0.3), 6);
        applyTransform(target);
      }
      lastTouchDist = dist;
    }
  }, { passive: true });

  wrapper.addEventListener('touchend', () => {
    isPanning = false;
    lastTouchDist = null;
  });
}

function getTouchDist(e) {
  const dx = e.touches[0].clientX - e.touches[1].clientX;
  const dy = e.touches[0].clientY - e.touches[1].clientY;
  return Math.hypot(dx, dy);
}

function applyTransform(target) {
  target.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
}

function zoomIn()    { scale = Math.min(scale * 1.2, 6); applyTransform(document.getElementById('svg-content')); }
function zoomOut()   { scale = Math.max(scale * 0.8, 0.3); applyTransform(document.getElementById('svg-content')); }
function resetZoom() { scale = 1; panX = 0; panY = 0; applyTransform(document.getElementById('svg-content')); }

// ─── localStorage ────────────────────────────────────
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(parkingData));
  } catch (_) {}
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) parkingData = JSON.parse(raw);
  } catch (_) {
    parkingData = {};
  }
}

// ─── Toast ───────────────────────────────────────────
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2000);
}
