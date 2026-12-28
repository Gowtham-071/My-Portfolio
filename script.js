// ==================== TECH GLOBE: EARTH + GLOWING NEURAL NETWORK ====================
// The nodes are read from the skill tiles in index.html, so the globe always matches the page.
document.addEventListener('DOMContentLoaded', function () {
  const stage = document.getElementById('skillGlobe');
  if (!stage) return;
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  const NODE_LIFT = 1.12;   // tech nodes float just above the surface
  const CAMERA = 3.4;       // camera distance, in globe radii
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Simplified continent outlines as [lon, lat]
  const LAND = [
    [[-168,66],[-156,71],[-128,70],[-110,68],[-95,69],[-82,68],[-82,62],[-94,59],[-88,56],[-80,52],[-78,60],[-70,61],[-64,58],[-56,52],[-66,49],[-65,44],[-70,42],[-76,36],[-81,31],[-80,25],[-83,29],[-90,30],[-97,27],[-97,21],[-90,21],[-88,16],[-83,14],[-82,9],[-78,8],[-86,12],[-95,16],[-105,20],[-110,24],[-114,31],[-118,34],[-124,41],[-124,48],[-132,55],[-145,60],[-155,58],[-164,55],[-158,60],[-165,63]],
    [[-54,82],[-25,83],[-18,76],[-23,70],[-40,65],[-44,60],[-51,64],[-55,70],[-68,76]],
    [[-78,8],[-72,12],[-62,10],[-51,4],[-44,-2],[-35,-6],[-39,-14],[-41,-22],[-48,-26],[-54,-34],[-58,-38],[-65,-42],[-68,-50],[-69,-55],[-74,-52],[-74,-42],[-71,-30],[-70,-18],[-77,-12],[-81,-5],[-79,1]],
    [[-6,36],[10,37],[11,33],[20,31],[32,31],[35,27],[39,18],[43,12],[51,12],[47,4],[40,-4],[40,-14],[35,-22],[32,-28],[26,-34],[18,-34],[14,-24],[12,-15],[13,-6],[9,1],[8,4],[-3,5],[-9,5],[-14,10],[-17,15],[-16,22],[-10,30]],
    [[44,-16],[50,-15],[47,-25],[44,-23]],
    [[-9,43],[-9,37],[-2,37],[3,43],[9,44],[15,38],[18,40],[13,45],[19,42],[23,37],[27,40],[36,37],[35,31],[43,13],[52,16],[59,22],[56,26],[50,30],[57,26],[67,25],[73,20],[77,8],[80,14],[87,21],[92,22],[95,16],[98,9],[103,1],[103,9],[105,9],[109,13],[107,20],[114,22],[121,28],[119,36],[122,39],[126,34],[129,37],[128,41],[140,50],[137,54],[150,59],[162,59],[157,51],[163,57],[178,63],[179,69],[160,70],[140,73],[110,76],[80,73],[68,68],[55,68],[42,66],[30,70],[18,69],[6,62],[6,58],[12,56],[18,60],[22,65],[24,60],[20,55],[9,54],[2,50],[-4,48],[-1,44]],
    [[-5,50],[1,51],[-2,56],[-3,59],[-6,57],[-3,54]], [[-10,52],[-6,52],[-6,55],[-10,54]],
    [[-24,65],[-14,65],[-18,63],[-22,64]], [[130,31],[135,34],[140,35],[142,40],[145,44],[141,45],[139,38],[132,35]],
    [[80,9],[82,7],[80,6]], [[95,5],[104,-2],[106,-6],[101,-2]], [[105,-6],[114,-7],[114,-9],[107,-8]],
    [[109,1],[117,7],[119,5],[116,-4],[110,-3]], [[119,1],[125,1],[121,-1],[123,-5],[120,-5]],
    [[120,18],[122,18],[126,8],[122,7]], [[131,-1],[141,-3],[150,-10],[143,-9],[138,-8]],
    [[114,-22],[122,-18],[130,-12],[136,-12],[140,-17],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[136,-34],[130,-32],[116,-35]],
    [[145,-41],[148,-41],[147,-43]], [[173,-35],[178,-38],[174,-41],[167,-46],[172,-41]]
  ];

  function isLand(lon, lat) {
    if (lat < -72) return true;
    // Caspian and Black Sea
    if ((lon > 48 && lon < 53 && lat > 37 && lat < 46) || (lon > 29 && lon < 40 && lat > 42 && lat < 46)) return false;
    return LAND.some(poly => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i], [xj, yj] = poly[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    });
  }

  function sphere(n) {
    const golden = Math.PI * (3 - Math.sqrt(5));
    return Array.from({ length: n }, (_, i) => {
      const y = 1 - (2 * i + 1) / n;
      const r = Math.sqrt(1 - y * y);
      return [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r];
    });
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // x = east at lon 0 facing the viewer, y = north, z = towards the viewer
  const land = sphere(5200).filter(p =>
    isLand(Math.atan2(p[0], p[2]) * 180 / Math.PI, Math.asin(p[1]) * 180 / Math.PI));

  // ---- Nodes: one per skill tile, plus small unlabelled neurons between them ----
  const tiles = [...document.querySelectorAll('.skills-section .skill-icon')];
  const nodes = sphere(tiles.length).map((pos, i) => {
    const el = document.createElement('div');
    el.className = 'globe-node';
    const img = tiles[i].querySelector('img').cloneNode();
    img.alt = '';
    img.draggable = false;
    const label = document.createElement('span');
    label.textContent = tiles[i].title;
    el.append(img, label);
    stage.appendChild(el);
    return { pos, el };
  });
  const techCount = nodes.length;
  sphere(52).forEach(pos => {
    if (nodes.slice(0, techCount).every(n => dot(n.pos, pos) < 0.96)) nodes.push({ pos });
  });

  // ---- Edges: each node links to its nearest neighbours along the globe's curve ----
  const edges = [];
  const seen = new Set();
  function link(a, b) {
    const key = Math.min(a, b) + '-' + Math.max(a, b);
    if (a === b || seen.has(key)) return;
    seen.add(key);
    const A = nodes[a].pos, B = nodes[b].pos;
    const angle = Math.acos(Math.max(-1, Math.min(1, dot(A, B))));
    const steps = Math.max(5, Math.ceil(angle * 14));
    const points = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const k1 = Math.sin((1 - t) * angle) / Math.sin(angle), k2 = Math.sin(t * angle) / Math.sin(angle);
      const lift = NODE_LIFT + Math.sin(Math.PI * t) * angle * 0.05;
      points.push(A.map((v, i) => (v * k1 + B[i] * k2) * lift));
    }
    edges.push({ a, b, points, main: a < techCount && b < techCount });
  }
  function linkNearest(from, limit, count) {
    nodes.slice(0, limit).map((n, i) => [i, dot(n.pos, nodes[from].pos)])
      .filter(([i]) => i !== from).sort((p, q) => q[1] - p[1])
      .slice(0, count).forEach(([i]) => link(from, i));
  }
  for (let i = 0; i < techCount; i++) linkNearest(i, techCount, 4);
  for (let i = techCount; i < nodes.length; i++) linkNearest(i, nodes.length, 3);

  const pulses = Array.from({ length: 20 }, () => ({ edge: 0, t: 1, speed: 0, forward: true }));
  function resetPulse(p) {
    p.edge = Math.floor(Math.random() * edges.length);
    p.speed = 0.35 + Math.random() * 0.45;
    p.forward = Math.random() > 0.5;
  }
  pulses.forEach(p => { resetPulse(p); p.t = Math.random(); });

  // ---- View ----
  let size = 0, cx = 0, R = 0;
  let spin = -78 * Math.PI / 180;   // start with India facing the viewer
  let tilt = 0.32;
  let velocity = 0;
  let active = -1;
  let drag = null;
  let visible = false, frame = 0, last = 0;
  let cosS, sinS, cosT, sinT;

  function project(p) {
    const x = p[0] * cosS + p[2] * sinS;
    const z0 = p[2] * cosS - p[0] * sinS;
    const y = p[1] * cosT - z0 * sinT;
    const z = p[1] * sinT + z0 * cosT;
    const k = CAMERA / (CAMERA - z);
    return { x: cx + x * R * k, y: cx - y * R * k, z, k };
  }

  function glow(x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawEdges(front) {
    edges.forEach(e => {
      const lit = active >= 0 && (e.a === active || e.b === active);
      const pts = e.projected;
      const depth = (pts[0].z + pts[pts.length - 1].z) / 2;
      if ((depth >= 0) !== front) return;
      const strength = (front ? 0.3 + 0.7 * Math.min(1, depth) : 0.13) * (e.main ? 1 : 0.5) * (lit ? 1.7 : 1);
      ctx.beginPath();
      pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
      if (front) {
        // Wide faint strokes under a thin bright one read as glow, far cheaper than shadowBlur
        ctx.strokeStyle = `rgba(14,165,233,${0.13 * strength})`;
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = `rgba(56,189,248,${0.3 * strength})`;
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(165,228,255,${Math.min(1, 0.85 * strength)})`;
      ctx.lineWidth = lit ? 1.8 : 1.1;
      ctx.stroke();
    });
  }

  function draw() {
    cosS = Math.cos(spin); sinS = Math.sin(spin); cosT = Math.cos(tilt); sinT = Math.sin(tilt);
    ctx.clearRect(0, 0, size, size);
    edges.forEach(e => { e.projected = e.points.map(project); });

    ctx.globalCompositeOperation = 'lighter';
    drawEdges(false);
    ctx.globalCompositeOperation = 'source-over';

    // Planet body, with a lit upper-left and an atmosphere rim
    const edgeR = R * CAMERA / Math.sqrt(CAMERA * CAMERA - 1);
    const halo = ctx.createRadialGradient(cx, cx, edgeR * 0.96, cx, cx, edgeR * 1.24);
    halo.addColorStop(0, 'rgba(14,165,233,0.42)');
    halo.addColorStop(0.35, 'rgba(14,165,233,0.12)');
    halo.addColorStop(1, 'rgba(14,165,233,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cx, edgeR * 1.24, 0, TAU); ctx.fill();

    const body = ctx.createRadialGradient(cx - R * 0.4, cx - R * 0.45, R * 0.1, cx, cx, edgeR);
    body.addColorStop(0, 'rgba(16,62,98,0.90)');
    body.addColorStop(0.6, 'rgba(7,26,46,0.90)');
    body.addColorStop(1, 'rgba(4,16,31,0.88)');
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.arc(cx, cx, edgeR, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(125,211,252,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Continents, facing side only
    const dotSize = R * 0.0125;
    for (const p of land) {
      const q = project(p);
      if (q.z < 1 / CAMERA) continue;
      ctx.fillStyle = `rgba(56,189,248,${0.16 + 0.5 * q.z})`;
      ctx.fillRect(q.x - dotSize / 2, q.y - dotSize / 2, dotSize, dotSize);
    }

    ctx.globalCompositeOperation = 'lighter';
    drawEdges(true);

    nodes.forEach((n, i) => {
      const q = project(n.pos.map(v => v * NODE_LIFT));
      const front = Math.max(0, Math.min(1, (q.z + 0.25) / 0.8));
      if (!n.el) {
        if (q.z > 0) {
          glow(q.x, q.y, 9 * q.k, '56,189,248', 0.65 * front);
          ctx.fillStyle = `rgba(224,247,255,${front})`;
          ctx.beginPath(); ctx.arc(q.x, q.y, 1.7 * q.k, 0, TAU); ctx.fill();
        }
        return;
      }
      if (q.z > 0) glow(q.x, q.y, R * 0.24 * q.k, '14,165,233', (i === active ? 0.9 : 0.5) * front);
      const scale = q.k * (0.62 + 0.3 * front) * (i === active ? 1.15 : 1);
      n.el.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%) scale(${scale})`;
      n.el.style.opacity = 0.12 + 0.88 * front;
      n.el.style.zIndex = Math.round((q.z + 2) * 100);
      n.el.style.setProperty('--label', Math.max(0, Math.min(1, (q.z - 0.15) / 0.3)));
      n.el.classList.toggle('active', i === active);
    });

    pulses.forEach(p => {
      const pts = edges[p.edge].projected;
      for (let tail = 0; tail < 5; tail++) {
        const t = p.t - tail * 0.045;
        if (t < 0) break;
        const f = Math.min((p.forward ? t : 1 - t) * (pts.length - 1), pts.length - 1.001);
        const i = Math.floor(f), m = f - i, a = pts[i], b = pts[i + 1];
        if (a.z < 0.05) continue;
        glow(a.x + (b.x - a.x) * m, a.y + (b.y - a.y) * m, tail ? 4 : 8, '150,225,255', 0.75 * (1 - tail / 5));
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!drag) {
      spin += ((active >= 0 ? 0.03 : 0.16) + velocity) * dt;
      velocity *= Math.exp(-2.5 * dt);
      tilt += (0.32 - tilt) * Math.min(1, dt * 0.8);
    }
    pulses.forEach(p => {
      p.t += p.speed * dt;
      if (p.t > 1) { resetPulse(p); p.t = 0; }
    });
    draw();
    frame = requestAnimationFrame(tick);
  }

  function update() {
    cancelAnimationFrame(frame);
    if (!size) return;
    if (visible && !reduceMotion) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      draw();
    }
  }

  new ResizeObserver(() => {
    size = stage.clientWidth;
    if (!size) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = size / 2;
    R = size * 0.335;
    update();
  }).observe(stage);

  // Only animate while the globe is on screen
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(stage);

  // ---- Interaction: drag to spin, hover a node or a skill tile to light its links ----
  function setActive(i) {
    active = i;
    if (reduceMotion && size) draw();
  }
  nodes.slice(0, techCount).forEach((n, i) => {
    [n.el, tiles[i]].forEach(el => {
      el.addEventListener('pointerenter', () => setActive(i));
      el.addEventListener('pointerleave', () => setActive(-1));
    });
  });

  stage.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    velocity = 0;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / R;
    velocity = dx / Math.max(0.008, (e.timeStamp - drag.time) / 1000);
    velocity = Math.max(-4, Math.min(4, velocity));
    spin += dx;
    tilt = Math.max(-1.2, Math.min(1.2, tilt + (e.clientY - drag.y) / R));
    drag = { x: e.clientX, y: e.clientY, time: e.timeStamp };
    if (reduceMotion) draw();
  });
  const endDrag = () => { drag = null; };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
});

// ==================== CGPA COUNTER ANIMATION - FIXED ====================
window.addEventListener('load', function() {
  console.log('🎯 Initializing counter animations...');
  
  const counters = document.querySelectorAll('.count-up');
  
  // Count up only once a number is on screen, so the effect is seen next to its label
  const observer = new IntersectionObserver(entries => {
    entries.filter(entry => entry.isIntersecting).forEach(entry => {
      observer.unobserve(entry.target);
      startCounter(entry.target);
    });
  }, { threshold: 1 });
  counters.forEach(counter => observer.observe(counter));
  
  function startCounter(counter) {
    const target = parseFloat(counter.dataset.target);
    const suffix = counter.dataset.suffix || '';
    const isDecimal = !Number.isInteger(target);
    let current = 0;
    const duration = 2000; // 2 seconds
    const startTime = performance.now();
    
    function updateCounter(timestamp) {
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function
      const easeProgress = progress * (2 - progress);
      current = target * easeProgress;
      
      if (isDecimal) {
        counter.textContent = current.toFixed(2);
      } else {
        counter.textContent = Math.floor(current) + suffix;
      }
      
      if (progress < 1) {
        requestAnimationFrame(updateCounter);
      } else {
        // Final value
        if (isDecimal) {
          counter.textContent = target.toFixed(2);
        } else {
          counter.textContent = target + suffix;
        }
      }
    }
    
    requestAnimationFrame(updateCounter);
  }
  
  console.log('✅ Counter animations started!');
});

// ==================== ACCORDION TIMELINE - FIXED ====================
function toggleTimeline(header) {
  const item = header.parentElement;
  const wasActive = item.classList.contains('active');
  
  // Close all
  document.querySelectorAll('.timeline-item').forEach(el => {
    el.classList.remove('active');
  });
  
  // Open clicked one if it wasn't active
  if (!wasActive) {
    item.classList.add('active');
  }
  
  console.log('🔄 Timeline toggled');
}

// ==================== SMOOTH SCROLLING ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const id = this.getAttribute('href');
    if (id === '#') return window.scrollTo({ top: 0, behavior: 'smooth' });
    const target = document.querySelector(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ==================== NAVBAR SCROLL EFFECT ====================
window.addEventListener('scroll', () => {
  const navbar = document.querySelector('.navbar');
  if (window.scrollY > 50) {
    navbar.style.background = 'rgba(10, 10, 10, 1)';
    navbar.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.5)';
  } else {
    navbar.style.background = 'rgba(10, 10, 10, 0.95)';
    navbar.style.boxShadow = 'none';
  }
});

// ==================== CAROUSEL AUTO-ROTATOR WITH SYNCHRONIZED TIMING ====================
const carouselState = {
  'kyndryl-townhall': { current: 0, total: 4, interval: null, duration: 3000 },
  'kyndryl-join': { current: 0, total: 3, interval: null, duration: 3000 },
  'graduation-cmru': { current: 0, total: 3, interval: null, duration: 3000 },
  'cause-2025': { current: 0, total: 2, interval: null, duration: 3000 },
  'sit-event': { current: 0, total: 3, interval: null, duration: 3000 },
  'social-service': { current: 0, total: 6, interval: null, duration: 3000 }
};

function switchCarousel(carouselName, imageIndex) {
  const card = document.querySelector(`[data-carousel="${carouselName}"]`);
  if (!card) return;

  // Update state
  carouselState[carouselName].current = imageIndex;

  // Hide all images and dots
  const images = card.querySelectorAll('.carousel-image');
  const dots = card.querySelectorAll('.dot');
  
  images.forEach((img, i) => {
    img.classList.toggle('active', i === imageIndex);
  });
  
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === imageIndex);
  });

  // Photos with their own data-link override the card's default link while they are showing
  const link = card.querySelector('.moment-link');
  if (link) {
    link.dataset.href = link.dataset.href || link.getAttribute('href');
    link.dataset.label = link.dataset.label || link.getAttribute('aria-label');
    link.href = images[imageIndex].dataset.link || link.dataset.href;
    link.setAttribute('aria-label', images[imageIndex].dataset.linkLabel || link.dataset.label);
  }

  // Reset auto-rotation interval with proper timing
  clearInterval(carouselState[carouselName].interval);
  carouselState[carouselName].interval = setInterval(() => {
    const nextIndex = (carouselState[carouselName].current + 1) % carouselState[carouselName].total;
    switchCarousel(carouselName, nextIndex);
  }, carouselState[carouselName].duration);
}

// Initialize auto-rotation for all carousels with synchronized timing
function initializeCarousels() {
  Object.keys(carouselState).forEach(carouselName => {
    const state = carouselState[carouselName];
    state.interval = setInterval(() => {
      const nextIndex = (state.current + 1) % state.total;
      switchCarousel(carouselName, nextIndex);
    }, state.duration);
  });
}

// Start carousels when page loads
document.addEventListener('DOMContentLoaded', initializeCarousels);

// ==================== CERTIFICATIONS CAROUSEL ====================
// The strip slides (and pauses on hover) in CSS. Load all its images shortly before it
// comes into view, so none of them slide in blank.
document.addEventListener('DOMContentLoaded', function () {
  const strip = document.querySelector('.cert-carousel');
  if (!strip) return;
  new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    strip.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
  }, { rootMargin: '1000px' }).observe(strip);
});

console.log('🚀 Portfolio fully loaded!');
console.log('✨ Features: 3D Globe, CGPA Animation, Accordion Timeline, Scrollable Certifications');
console.log('📧 Contact form emails sent to: saigowtham712@gmail.com via Web3Forms');

// ==================== INTERACTIVE QA SAMPLE PREVIEW MODAL ====================
const qaSampleData = {
  dawa: {
    summary: 'Dawa — E-Pharmacy, CRM Assign Queue, RBAC, Supervisor Session Audit, Rewards & Apache JMeter Load Tests (10 Sample Cases)',
    headers: ['TC ID', 'Module / Type', 'Scenario', 'Expected vs. Actual Result', 'Status', 'Severity'],
    rows: [
      ['DW-CRM-01', 'Assign Queue · Functional', 'Summary cards display live order counts', 'Counts matched underlying queue DB records accurately.', 'Pass', 'High'],
      ['DW-CRM-02', 'Assign Queue · Functional', 'Channel filter isolates Web, Cart & RX orders', 'Isolated RX leads cleanly; Reset restored full unfiltered queue.', 'Pass', 'High'],
      ['DW-RBAC-03', 'Permissions · Security', 'Unauthenticated direct URL access redirects to login', 'Blocked access in incognito and redirected to /login with zero data exposure.', 'Pass', 'Critical'],
      ['DW-SUP-04', 'Supervisor · Data Integrity', 'Inactive Agents = Total minus Active', 'Verified arithmetic consistency (Total=10, Active=1, Inactive=9).', 'Pass', 'High'],
      ['DW-SUP-05', 'Supervisor · Telemetry', 'Client IP logs actual user IP instead of proxy IP', 'Defect: Logged internal GCP proxy IP (169.254.169.126) instead of X-Forwarded-For.', 'Fail', 'Critical'],
      ['DW-SUP-06', 'Supervisor · Telemetry', 'Agent search queries increment Searches counter', 'Defect: Counter remained 0; search API lacked session event logging.', 'Fail', 'Critical'],
      ['DW-REW-07', 'Rewards · Boundary', 'Reject Flash Sale when discount > 100%', 'Form blocked 120% discount and showed 1–100% range error.', 'Pass', 'High'],
      ['DW-TKT-09', 'Ticketing · E2E', 'Customer raises order ticket visible in CRM', 'Ticket created cleanly and synced to CRM queue with linked Order ID.', 'Pass', 'Critical'],
      ['DW-PERF-10', 'Web & ERP · JMeter Load', 'Concurrent load across browse & auth endpoints', 'Captured baseline throughput & latency CSV; zero 5xx server crashes.', 'Pass', 'Medium']
    ]
  },
  mangalmai: {
    summary: 'Mangalmai — Storefront Auth, Admin Discounts Rules, Boundary Checks & Blog CMS (10 Sample Cases)',
    headers: ['TC ID', 'Module / Type', 'Scenario', 'Expected vs. Actual Result', 'Status', 'Severity'],
    rows: [
      ['MG-AUTH-01', 'Authentication · UI', 'Password visibility toggle (Show / Hide)', 'Input toggled cleanly between masked password and plain text.', 'Pass', 'Medium'],
      ['MG-AUTH-02', 'Authentication · Functional', 'Forgot Password link routes to recovery workflow', 'Navigated cleanly to /account/forgot-password with valid reset controls.', 'Pass', 'High'],
      ['MG-DSC-03', 'Admin Discounts · Functional', 'Status tabs show dynamic badge counts & filter rows', 'Counts matched rows (All: 1, Active: 1, Scheduled: 0) with clean empty states.', 'Pass', 'Medium'],
      ['MG-DSC-04', 'Admin Discounts · Validation', 'Submitting discount with End Date < Start Date', 'Defect: Unhandled backend exception returned HTTP 500 instead of validation message.', 'Fail', 'Critical'],
      ['MG-DSC-05', 'Admin Discounts · Boundary', 'Percentage (>100%) and negative max discount bounds', 'Fields allowed entering 101111% and -111 without inline bounds.', 'Minor Issue', 'High'],
      ['MG-DSC-06', 'Admin Discounts · Layout', 'Sticky Save/Discard bar clears bottom form inputs', 'Sticky footer bar partially obscured bottom fields due to missing padding.', 'Minor Issue', 'Medium'],
      ['MG-BLG-08', 'Blog CMS · Functional', 'Category and Featured filters isolate matching posts', 'Both dropdown filters combined cleanly to show matching posts.', 'Pass', 'Medium'],
      ['MG-ADM-10', 'Admin Security · Session', 'Idle session timeout redirects with notice', 'Blocked by extended idle-wait requirement during sprint window.', 'Blocked', 'Medium']
    ]
  },
  mcube: {
    summary: 'Mcube — Playwright E2E Automation, India vs. Dubai Regional Parity & Technical SEO/GEO Audit (10 Sample Cases)',
    headers: ['TC ID', 'Module / Type', 'Scenario', 'Expected vs. Actual Result', 'Status', 'Severity'],
    rows: [
      ['MC-AUT-01', 'Signup · Playwright E2E', 'Empty signup form renders 4 inline validation errors', 'Verified automatically in signup-login.spec.ts.', 'Pass', 'High'],
      ['MC-AUT-02', 'Signup · Playwright E2E', 'Invalid email format blocks form submission', 'Browser native validationMessage triggered; submission blocked.', 'Pass', 'High'],
      ['MC-AUT-03', 'Search · Playwright E2E', 'Header search bar filters catalog by keyword', 'Navigated to /shop?q=Spider-Man with matching titles (home.spec.ts).', 'Pass', 'High'],
      ['MC-CMP-04', 'India vs Dubai · Parity', 'Navigation mega-menus (PS5, PS4, Switch) parity', 'Dubai storefront mega-menu triggers and sub-links matched India reference.', 'Pass', 'Medium'],
      ['MC-CMP-05', 'India vs Dubai · Parity', 'Header brand logo & loyalty coins icon in Dubai store', 'Defect: Brand logo and Coins icon were missing in Dubai (AE) header.', 'Fail', 'Medium'],
      ['MC-SEO-06', 'Blog · SSR Audit', 'Article HTML is Server-Side Rendered for crawlers', 'Defect (DEF-001): Raw server HTML had 0 chars of blog body (client-JS only).', 'Fail', 'Critical'],
      ['MC-SEO-07', 'Blog · Slug Routing', 'Posts resolve via keyword slugs (/blog/<slug>)', 'Defect (DEF-002): Router forced numeric IDs and crashed on slug URLs.', 'Fail', 'Critical'],
      ['MC-SEO-08', 'Blog · JSON-LD / GEO', 'HTML head includes BlogPosting, Breadcrumb & FAQPage', 'Defect (DEF-003): Zero JSON-LD structured data blocks rendered.', 'Fail', 'Critical'],
      ['MC-SEO-09', 'Blog · Canonicals & Sitemap', 'Self-referencing canonical tag & /sitemap-blog.xml', 'Defect: Canonical hardcoded to homepage; /sitemap-blog.xml returned 404.', 'Fail', 'High'],
      ['MC-SEO-10', 'Blog · HTTP Status', 'Disabled/draft blog post returns true HTTP 404', 'Defect (DEF-012): Returned HTTP 200 OK soft-404 instead of 404.', 'Fail', 'High']
    ]
  },
  quedash: {
    summary: 'Quedash — Sales Analytics Views, Filter Synchronization & 3-Way Financial KPI Reconciliation (10 Sample Cases)',
    headers: ['TC ID', 'Module / Type', 'Scenario', 'Expected vs. Actual Result', 'Status', 'Severity'],
    rows: [
      ['QD-PSV-01', 'Primary Sales · Navigation', 'Page initializes with active route & MTD default range', 'Sidebar route highlighted cleanly with Monthly MTD filter active.', 'Pass', 'High'],
      ['QD-PSV-02', 'Primary Sales · Filtering', 'Single Brand filter updates KPIs, panel & tables', 'All dashboard widgets filtered dynamically to the selected brand.', 'Pass', 'High'],
      ['QD-PSV-04', 'Primary Sales · Reconciliation', 'Brand table sum reconciles with top Net Sales KPI', 'Sum (2.8869 Cr eq.) matched Net Sales KPI (2.89 Cr) within rounding tolerance.', 'Pass', 'Critical'],
      ['QD-PSV-05', 'Primary Sales · Reconciliation', 'Monthly chart & KPI cards stay synced under Brand filter', 'Filtered KPIs and chart bars matched 100%; reset restored aggregate totals.', 'Pass', 'Critical'],
      ['QD-PSV-06', 'Primary Sales · UI Audit', 'Platform panel labels render without truncation', 'Minor Issue: Label truncated ("Swigg...") without hover tooltip or click-filter.', 'Minor Issue', 'Medium'],
      ['QD-TSCW-07', 'Tertiary City · Filtering', 'Platform dropdown updates Source & Region tables', 'Both tables filtered accurately; "All Platforms" restored totals.', 'Pass', 'High'],
      ['QD-TSCW-08', 'Tertiary City · Metrics', 'Metric dropdown switches Revenue, Units & Litres', 'All numeric columns and unit formatting updated accurately.', 'Pass', 'High'],
      ['QD-TSV-09', 'Tertiary Sales · Modal', 'Target/Budget modal validates dropdowns & inputs', 'Modal controls and structured numeric entry verified.', 'Pass', 'Medium']
    ]
  },
  defects: {
    summary: 'Cross-Project Sample Defect Log — High-Impact Root Cause & Fix Recommendations (8 Logged Bugs)',
    headers: ['Defect ID', 'Project · Module', 'Summary', 'Root Cause & Fix Recommendation', 'Impact', 'Severity'],
    rows: [
      ['BUG-DAWA-01', 'Dawa · Supervisor', 'Logs GCP proxy IP (169.254.169.126) instead of client IP', 'Reads socket peer IP. Fix: Read X-Forwarded-For header server-side.', 'Defect', 'Critical'],
      ['BUG-DAWA-02', 'Dawa · Telemetry', 'Searches counter permanently stays at 0', 'Search endpoint lacks event logging. Fix: Emit SEARCH_EXECUTED events.', 'Defect', 'Critical'],
      ['BUG-MG-03', 'Mangalmai · Discounts', 'End Date < Start Date causes HTTP 500 server crash', 'Missing date-order guard. Fix: Validate EndDate > StartDate in schema & API.', 'Defect', 'Critical'],
      ['BUG-MG-04', 'Mangalmai · Discounts', 'Sticky footer overlaps inputs; % allows >100%', 'Missing bottom padding & input bounds. Fix: Add clearance + min/max validation.', 'UX Bug', 'Minor Issue'],
      ['BUG-MC-05', 'Mcube · Blog SEO', 'Client-side rendering leaves raw HTML empty for crawlers', 'No SSR/SSG template. Fix: Server-render blog HTML for bots & AI crawlers.', 'Defect', 'Critical'],
      ['BUG-MC-06', 'Mcube · Blog Routing', 'Rejects URL slugs; lacks JSON-LD & dynamic canonical', 'Forces numeric ID & static head. Fix: Resolve by slug + inject schema tags.', 'Defect', 'Critical'],
      ['BUG-MC-07', 'Mcube · Regional Parity', 'Dubai header missing brand logo & coins icon', 'Template divergence on AE build. Fix: Sync AE header partial with IN.', 'Parity Bug', 'Medium'],
      ['BUG-QD-08', 'Quedash · Sales View', 'Platform label truncates without tooltip or click-filter', 'Fixed label width & no handler. Fix: Add title tooltip & row cross-filter.', 'UX Bug', 'Medium']
    ]
  }
};

function statusBadgeClass(status) {
  const s = status.toLowerCase();
  if (s.includes('pass')) return 'qa-pill-pass';
  if (s.includes('fail') || s.includes('defect')) return 'qa-pill-fail';
  if (s.includes('minor') || s.includes('ux') || s.includes('parity')) return 'qa-pill-minor';
  return 'qa-pill-blocked';
}

function severityBadgeClass(sev) {
  const s = sev.toLowerCase();
  if (s === 'critical') return 'qa-sev-critical';
  if (s === 'high') return 'qa-sev-high';
  if (s === 'medium') return 'qa-sev-medium';
  return 'qa-sev-low';
}

function renderQaTab(tabKey) {
  const data = qaSampleData[tabKey] || qaSampleData.dawa;
  const summaryEl = document.getElementById('qaModalSummary');
  const theadEl = document.getElementById('qaModalThead');
  const tbodyEl = document.getElementById('qaModalTbody');
  if (!summaryEl || !theadEl || !tbodyEl) return;

  document.querySelectorAll('.qa-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabKey);
  });

  summaryEl.textContent = data.summary;
  theadEl.innerHTML = '<tr>' + data.headers.map(h => `<th>${h}</th>`).join('') + '</tr>';
  tbodyEl.innerHTML = data.rows.map(r => {
    return '<tr>' + r.map((cell, i) => {
      if (i === 4) return `<td><span class="qa-pill ${statusBadgeClass(cell)}">${cell}</span></td>`;
      if (i === 5) return `<td><span class="qa-pill ${severityBadgeClass(cell)}">${cell}</span></td>`;
      if (i === 0) return `<td><strong>${cell}</strong></td>`;
      return `<td>${cell}</td>`;
    }).join('') + '</tr>';
  }).join('');

  const bodyEl = document.querySelector('.qa-modal-body');
  if (bodyEl) bodyEl.scrollTop = 0;
}

// Education: the CGPA ring fills and the numbers count up once, when they scroll into view.
// The real values stay in index.html, so they still show if this never runs.
(function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) return;
  const items = [...document.querySelectorAll('.edu-ring, .rank-card')].map(box => {
    const num = box.querySelector('strong');
    const text = num.textContent.trim();
    return { box, num, text, end: parseFloat(text), decimals: (text.split('.')[1] || '').length, ring: box.querySelector('.edu-ring-fill') };
  });
  const FULL = 80.7; // the ring at 8.07 out of 10
  function draw(it, part) {
    it.num.textContent = part >= 1 ? it.text : (it.end * part).toFixed(it.decimals);
    if (it.ring) {
      it.ring.style.strokeDasharray = part >= 1 ? '' : (FULL * part) + ' 100';
      it.ring.style.opacity = part > 0 ? '' : 0;
    }
  }
  function run(it) {
    const start = performance.now(), time = 1800;
    (function step(now) {
      const t = it.done ? 1 : Math.min(Math.max((now - start) / time, 0), 1);
      draw(it, 1 - Math.pow(1 - t, 3));
      if (t < 1) requestAnimationFrame(step);
    })(start);
  }
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    run(items.find(it => it.box === e.target));
  }), { threshold: 0.6 });
  items.forEach(it => { draw(it, 0); seen.observe(it.box); });
  window.addEventListener('beforeprint', () => items.forEach(it => { it.done = true; draw(it, 1); }));
})();

// Projects: open or close the full description and tools of one card
function toggleProject(btn) {
  const open = btn.getAttribute('aria-expanded') !== 'true';
  btn.setAttribute('aria-expanded', open);
  btn.textContent = open ? 'Hide details' : 'More details';
  document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
}

function openQaModal(defaultTab = 'dawa') {
  const modal = document.getElementById('qaPreviewModal');
  if (!modal) return;
  renderQaTab(defaultTab);
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeQaModal() {
  const modal = document.getElementById('qaPreviewModal');
  if (!modal) return;
  modal.classList.remove('open');
  document.body.style.overflow = '';
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeQaModal();
    closeMobileMenu();
  }
});

// ==================== MOBILE NAVIGATION MENU ====================
function toggleMobileMenu() {
  const navLinks = document.getElementById('navLinks');
  const btn = document.querySelector('.mobile-menu-btn');
  if (!navLinks || !btn) return;
  const isOpen = navLinks.classList.toggle('mobile-open');
  btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
}

function closeMobileMenu() {
  const navLinks = document.getElementById('navLinks');
  const btn = document.querySelector('.mobile-menu-btn');
  if (!navLinks || !btn) return;
  navLinks.classList.remove('mobile-open');
  btn.setAttribute('aria-expanded', 'false');
}

// ==================== CONTACT: TABLET CHAT ====================
// Asks for a name first, then what the message is about, one question at a time, then an email.
// Nothing is sent until the visitor confirms; Web3Forms then emails it.
document.addEventListener('DOMContentLoaded', function () {
  const EMAIL = 'saigowtham712@gmail.com';
  const ACCESS_KEY = '7e84cbf5-613f-45e9-84d3-dda02d3f7823';   // public by design: it can only send mail to my inbox
  const log = document.getElementById('chatLog');
  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const chips = document.getElementById('chatChips');
  if (!log || !form || !input || !chips) return;

  const sendButton = form.querySelector('button');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visitor = { name: '', email: '' };
  let draft = newDraft();
  let step = 'name';       // name -> message -> about -> detail -> email -> confirm
  let busy = false;
  let nameTries = 0;
  let shown = [];          // the buttons on screen, so typing one works like tapping it

  function newDraft() {
    return { topic: 'Message', about: '', intro: '', lines: [], questions: [], current: null, nudged: false, extending: false };
  }

  // Each question is asked on its own. A label marks the answer in the email I receive.
  const intents = {
    hi: {
      starter: '👋 Just saying hi',
      topic: 'Hello',
      ask: "It's good to have you here{name}. What brought you by?",
      options: ['Found you on LinkedIn', 'Looking at your projects', 'Hiring or work', 'Just exploring'],
      questions: [{ ask: "Enjoy looking around! Is there anything you'd like to tell me or ask?", skip: 'No, just hi' }],
      byOption: {
        'Found you on LinkedIn': [{ ask: "Thanks for clicking through! Is there anything you'd like to ask me?", skip: 'No, just hi' }],
        'Looking at your projects': [
          { ask: "I'm glad to hear that. Which one caught your eye?", label: 'Project', short: true, skip: 'Just browsing' },
          { ask: 'Good pick. What would you like to know about it?', skip: 'Nothing for now' }
        ]
      },
      next: { 'Hiring or work': 'work' }
    },
    question: {
      starter: 'Ask a question',
      topic: 'Question',
      ask: "Of course{name}. What's it about?",
      options: ['Your projects', 'Infrastructure or cloud', 'Software testing', 'Career or studies', 'Something else'],
      questions: [{ ask: 'Got it. What would you like to know?' }]
    },
    idea: {
      starter: 'Share an idea',
      topic: 'Idea',
      ask: "I'd love to hear it{name}. What kind of idea is it?",
      options: ['Something to build together', 'An improvement to a project', 'Something else'],
      questions: [
        { ask: "Sounds interesting. What's the idea?" },
        { ask: 'I see. What problem would it solve?', label: 'Problem it solves', skip: 'Not sure yet' }
      ]
    },
    feedback: {
      starter: 'Feedback on this site',
      topic: 'Site feedback',
      ask: 'Thank you{name}, that really helps. What is it about?',
      options: ["Something isn't working", 'Design', 'Content', 'Something I liked'],
      questions: [{ ask: 'Okay. What did you notice?' }],
      byOption: {
        "Something isn't working": [
          { ask: 'Sorry about that. What went wrong?' },
          { ask: 'Thanks, noted. Were you on a phone or a computer?', label: 'Device', short: true, options: ['Phone', 'Computer'] }
        ],
        'Something I liked': [{ ask: "That's great to hear! What did you like?", short: true }]
      }
    },
    work: {
      topic: 'Hiring or work',
      ask: "Great{name}, I'd like to hear about it. What kind of work is it?",
      options: ['Full-time role', 'Freelance or contract', 'Collaboration'],
      questions: [
        { ask: 'Sounds good. Could you tell me what the work involves?' },
        { ask: 'Thanks, that helps. Which company or team is it for?', label: 'Company or team', short: true, skip: "I'd rather say later" }
      ]
    }
  };
  let intent = null;

  const prompts = {
    name: { placeholder: 'Your name', inputmode: 'text', autocomplete: 'name' },
    message: { placeholder: 'Type a message', inputmode: 'text', autocomplete: 'off' },
    about: { placeholder: 'Pick one or type your own', inputmode: 'text', autocomplete: 'off' },
    detail: { placeholder: 'Type your answer', inputmode: 'text', autocomplete: 'off' },
    email: { placeholder: 'you@example.com', inputmode: 'email', autocomplete: 'email' },
    confirm: { placeholder: 'Add something else', inputmode: 'text', autocomplete: 'off' }
  };

  // Compare what people type without caring about capitals, punctuation or emoji
  const plain = text => text.toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
  const words = text => text.split(/\s+/).filter(Boolean).length;
  const isYes = text => /^(y|yes|yeah|yep|yup|ok|okay|sure|correct|looks good|go ahead|send|retry)( (yes|please|send|it|sure|go ahead))*$/.test(plain(text));
  const isNo = text => /^(no|nope|nah|none|nothing|skip|not now|not really|thats all|thats it)( (no|it|this|thanks|thank you|else|for now))*$/.test(plain(text));
  const isThanks = text => /^(thanks|thank you|thankyou|thx|bye|goodbye)( (so much|a lot|sai|bye))*$/.test(plain(text));
  const isGreeting = text => /^((hi+|hey+|hello+|hola|namaste|namaskaram|vanakkam|yo|greetings|good (morning|afternoon|evening|day))( (there|sai|gowtham|sai gowtham))?( how are you( doing)?( today)?)?|how are you( doing)?( today)?)$/.test(plain(text));
  const isBrief = text => text.length < 25 && words(text) < 4;
  const isTopic = text => text.length < 50 && words(text) < 5;
  const isUnclear = text => isBrief(text) || /([\p{L}])\1{4,}/iu.test(text);
  const withName = text => text.replace('{name}', () => visitor.name ? `, ${visitor.name}` : '');

  // "I have a question" says which starter they want, but isn't the message itself
  function namedIntent(text) {
    const [, word] = plain(text).match(/^(?:i have |ive got |ive |got |a |an |one |quick |some )*(question|doubt|idea|suggestion|feedback|hiring|job|work|internship)s?(?: for you)?$/) || [];
    return { question: intents.question, doubt: intents.question, idea: intents.idea, suggestion: intents.idea, feedback: intents.feedback }[word] || (word && intents.work);
  }

  // Finds the address inside "my email is ram@example.com, thanks"
  function findEmail(text) {
    const [found = ''] = text.match(/[^\s@<>(),;:"]+@[^\s@<>(),;:"]+/) || [];
    const email = found.replace(/[.!?'’]+$/, '');
    return /^[^\s@]+@([\p{L}\p{N}]+(-+[\p{L}\p{N}]+)*\.)+\p{L}{2,}$/u.test(email) ? email : '';
  }

  // Common slips such as gmial.com or .con; returns '' when the address looks fine
  function fixEmail(email) {
    const [user, domain] = email.split('@');
    const fixed = domain.toLowerCase()
      .replace(/\.(con|cmo|vom)$/, '.com')
      .replace(/^(gmial|gmai|gamil|gmal|gnail|gmil|gmaill)\.com$/, 'gmail.com')
      .replace(/^gmail\.(co|cm|om)$/, 'gmail.com')
      .replace(/^(hotmial|hotmai|hotmal)\.com$/, 'hotmail.com')
      .replace(/^(outlok|outloo|outlokk)\.com$/, 'outlook.com')
      .replace(/^(yaho|yahooo|yhaoo)\.com$/, 'yahoo.com');
    return fixed === domain.toLowerCase() ? '' : `${user}@${fixed}`;
  }

  // "hi, I'm ram" -> "Ram"; returns name '' when the text reads like a message instead of a name.
  // extra is true when they said more than their name, so the rest can be kept.
  function parseName(text) {
    const none = { name: '', extra: false };
    const start = text.replace(/\s+/g, ' ').trim().replace(/^(hi+|hey+|hello+)\b[\s,!.]*/i, '');
    let name = start.replace(/^(i am|i['’]?m|(my )?name(['’]?s| is)?:?|this is|it['’]?s|call me|you can call me)\s+/i, '');
    const introduced = name !== start;
    name = name.replace(/\s+here[\s.,!]*$/i, '');
    const whole = name;
    if (introduced) name = name.split(/[,;!?]|\.\s+(?=(?:i|we|my)\b)|\s+(?:and|from|at)\s/i)[0];
    const extra = name !== whole && /\p{L}/u.test(whole.slice(name.length));
    name = name.replace(/[\s.,!]+$/, '');
    if (!/\p{L}/u.test(name) || /[?@]|https?:/.test(name) || name.length > 40 || words(name) > 4) return none;
    const list = plain(name).split(' ');
    const sentence = /^(the|is|are|am|was|what|whats|how|why|when|where|could|would|should|does|you|your|we|about|for|from|in|to|need|want|looking|interested|trying|working|hiring|just|not|help)$/;
    const filler = /^(good|great|fine|cool|nice|ok|okay|yes|yeah|no|thanks|thank|test|testing|morning|afternoon|evening|sure|nothing|none|anonymous|asdf|qwerty)$/;
    if (/^a\s/.test(name) || list.some(word => sentence.test(word)) || list.every(word => filler.test(word))) return none;
    return { name: name === name.toLowerCase() ? name.replace(/(^|\s)\p{L}/gu, letter => letter.toUpperCase()) : name, extra };
  }

  function setStep(next) {
    step = next;
    const p = prompts[next];
    input.placeholder = p.placeholder;
    input.setAttribute('aria-label', p.placeholder);
    input.setAttribute('inputmode', p.inputmode);
    input.setAttribute('autocomplete', p.autocomplete);
    input.setAttribute('autocapitalize', next === 'email' ? 'none' : 'sentences');
  }

  function setBusy(value) {
    busy = value;
    sendButton.disabled = value;
  }

  function add(className, text) {
    const el = document.createElement('p');
    el.className = className;
    el.textContent = text;   // textContent keeps anything a visitor types as plain text
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  async function reply(text) {
    const dots = add('chat-bubble from-sai chat-typing', '');
    dots.setAttribute('aria-hidden', 'true');
    dots.append(...[0, 1, 2].map(() => document.createElement('i')));
    log.scrollTop = log.scrollHeight;
    await new Promise(done => setTimeout(done, calm ? 0 : 450 + Math.min(500, text.length * 8)));
    dots.remove();
    add('chat-bubble from-sai', text);
  }

  // yes / skip mark the button that a typed "yes" or "no" stands for
  function showChips(options) {
    shown = options;
    chips.replaceChildren(...options.map(({ label, action, primary }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      if (primary) button.className = 'primary';
      button.addEventListener('click', () => { if (!busy) action(); });
      return button;
    }));
    log.scrollTop = log.scrollHeight;
  }

  function resize() {
    input.style.height = 'auto';
    input.style.height = input.scrollHeight + 2 + 'px';
  }

  // Run one turn of the conversation with the composer locked while Sai "types"
  async function turn(visitorText, next) {
    if (busy) return;
    setBusy(true);
    showChips([]);
    if (visitorText) add('chat-bubble from-visitor', visitorText);
    await next();
    setBusy(false);
  }

  function starters() {
    showChips(Object.values(intents).filter(item => item.starter).map(item => ({
      label: item.starter,
      action: () => turn(item.starter, () => begin(item))
    })));
  }

  async function begin(item) {
    intent = item;
    draft.topic = item.topic;
    setStep('about');
    await reply(withName(item.ask));
    showChips(item.options.map(option => ({
      label: option,
      action: () => turn(option, () => {
        const next = item.next && item.next[option];
        return next ? begin(intents[next]) : startQuestions(option);
      })
    })));
  }

  async function startQuestions(about) {
    draft.about = about;
    draft.questions = [...((intent.byOption && intent.byOption[about]) || intent.questions)];
    await askNext();
  }

  async function askNext() {
    draft.current = draft.questions.shift() || null;
    if (!draft.current) return askEmail();
    const { ask, options = [], skip } = draft.current;
    setStep('detail');
    await reply(ask);
    showChips([
      ...options.map(option => ({ label: option, action: () => turn(option, () => takeDetail(option)) })),
      // Skipping one question skips the ones that depend on it
      ...(skip ? [{ label: skip, skip: true, action: () => turn(skip, askEmail) }] : [])
    ]);
    input.focus({ preventScroll: true });
  }

  async function takeDetail(text) {
    const question = draft.current || {};
    if (draft.extending) draft.lines.push(`${draft.lines.pop()}\n${text}`);
    else draft.lines.push(question.label ? `${question.label}: ${text}` : text);
    draft.extending = false;
    if (!question.short && isUnclear(text) && !draft.nudged) {
      // Ask once for more, but never trap anyone who has nothing to add
      draft.nudged = draft.extending = true;
      setStep('detail');
      await reply(withName('I want to understand this properly{name}. Could you add a line or two?'));
      showChips([{ label: "That's everything", skip: true, action: () => turn("That's everything", askEmail) }]);
      return;
    }
    await askNext();
  }

  async function askEmail() {
    draft.extending = false;
    if (visitor.email) {
      await askToConfirm();
    } else {
      setStep('email');
      await reply(withName('Got it{name}. What email should I reply to?'));
      input.focus({ preventScroll: true });
    }
  }

  function useEmail(email) {
    visitor.email = email;
    return askToConfirm();
  }

  async function takeEmail(email) {
    const fixed = fixEmail(email);
    if (!fixed) return useEmail(email);
    setStep('email');
    await reply(`Just checking, did you mean ${fixed}?`);
    showChips([
      { label: 'Yes, use that', primary: true, yes: true, action: () => turn('Yes, use that', () => useEmail(fixed)) },
      { label: 'No, keep mine', skip: true, action: () => turn('No, keep mine', () => useEmail(email)) }
    ]);
  }

  async function offerNoEmail(text) {
    await reply(text);
    showChips([{ label: 'Send without email', skip: true, action: () => turn('Send without email', () => useEmail('')) }]);
  }

  async function takeName(text) {
    const { name, extra } = isGreeting(text) ? { name: '' } : parseName(text);
    if (name) {
      visitor.name = name;
      if (extra) draft.intro = text;
      return welcome();
    }
    if (!isGreeting(text) && !isBrief(text)) {
      // They went straight to their message: keep it and ask for the name once
      const alreadyAsked = draft.lines.length > 0;
      draft.lines.push(text);
      if (alreadyAsked) return askEmail();
      await reply("Thanks, I've noted that down. What should I call you?");
      return offerSkipName();
    }
    if (++nameTries > 2) return welcome();
    await reply(isGreeting(text) ? "Hey! And what's your name?" : "I didn't quite catch your name. What should I call you?");
    offerSkipName();
  }

  function offerSkipName() {
    showChips([{ label: 'Skip for now', skip: true, action: () => turn('Skip for now', welcome) }]);
  }

  async function welcome() {
    if (draft.lines.length) {
      if (visitor.name) await reply(`Nice to meet you, ${visitor.name}!`);
      return askEmail();
    }
    setStep('message');
    await reply(visitor.name ? `Nice to meet you, ${visitor.name}! What's on your mind?` : "No problem. What's on your mind?");
    starters();
  }

  const messageText = () => [draft.intro && `Introduction: ${draft.intro}`, draft.lines.join('\n\n') || 'Just saying hi'].filter(Boolean).join('\n\n');

  function summary() {
    const text = messageText();
    const letters = Array.from(text);   // whole characters, so an emoji is never cut in half
    return [
      `Topic: ${draft.topic}`,
      draft.about && `About: ${draft.about}`,
      `Message: ${letters.length > 240 ? letters.slice(0, 240).join('') + '…' : text}`,
      `Reply to: ${visitor.email || 'no email given'}`
    ].filter(Boolean).join('\n');
  }

  async function askToConfirm() {
    setStep('confirm');
    await reply(`Here's what I'll get:\n\n${summary()}\n\nShall I send it, or would you like to add anything?`);
    confirmChips();
  }

  function confirmChips() {
    const emailLabel = visitor.email ? 'Change email' : 'Add email';
    showChips([
      { label: 'Send it', primary: true, yes: true, silent: true, action: send },
      { label: emailLabel, action: () => turn(emailLabel, async () => {
        setStep('email');
        await reply('No problem. What email should I use?');
        input.focus({ preventScroll: true });
      }) },
      { label: 'Start over', action: () => turn('Start over', async () => {
        draft = newDraft();
        setStep('message');
        await reply("No problem, I've cleared that. What's on your mind?");
        starters();
      }) }
    ]);
  }

  function receive(text) {
    const button = shown.find(item => plain(item.label) === plain(text))
      || shown.find(item => (item.yes && isYes(text)) || (item.skip && isNo(text)));
    if (button && plain(text)) {
      if (button.silent) add('chat-bubble from-visitor', text);
      return button.action();
    }
    return turn(text, async () => {
      const email = findEmail(text);
      if (step === 'name') {
        await takeName(text);
      } else if (step === 'message') {
        const named = namedIntent(text);
        if (isGreeting(text)) await begin(intents.hi);
        else if (named) await begin(named);
        else if (isNo(text) || isThanks(text)) {
          await reply(withName(isNo(text) ? "All good{name}. I'm here if you think of anything." : "You're welcome{name}! I'm here if you think of anything else."));
          starters();
        } else await takeDetail(text);
      } else if (step === 'about') {
        // A full answer here is already the brief, so don't ask for it again
        if (isNo(text)) await startQuestions('');
        else if (isTopic(text)) await startQuestions(text);
        else await takeDetail(text);
      } else if (step === 'detail') {
        await takeDetail(text);
      } else if (step === 'email') {
        if (email) await takeEmail(email);
        else if (isNo(text)) await offerNoEmail("That's fine. I just won't be able to reply without one. You can still type it, or send your message as it is.");
        else await offerNoEmail("That email doesn't look complete. It should be something like name@example.com.");
      } else if (email && words(text) <= 5) {
        // At the confirm step, a short line with an address is a correction, not part of the message
        await takeEmail(email);
      } else if (isNo(text)) {
        await reply("Okay, I haven't sent it. You can add something, change the email or start over.");
        confirmChips();
      } else {
        draft.lines.push(text);
        await askToConfirm();
      }
    });
  }

  async function send() {
    setBusy(true);
    showChips([]);
    const status = add('chat-status', 'Sending…');
    try {
      // Sent as a normal form, so the browser needs no extra check before it
      const body = new FormData();
      const fields = {
        access_key: ACCESS_KEY,
        subject: `Portfolio: ${draft.topic} from ${visitor.name || 'a visitor'}`,
        from_name: 'Portfolio Chat',
        name: visitor.name || 'Not given',
        email: visitor.email,
        topic: draft.topic,
        about: draft.about || 'Not specified',
        message: messageText(),
        botcheck: form.elements.botcheck.value   // hidden field that only bots fill in
      };
      Object.entries(fields).forEach(([key, value]) => { if (value) body.append(key, value); });
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined,   // don't leave "Sending…" up forever
        body
      });
      const result = await response.json();
      if (!response.ok || String(result.success) !== 'true') throw new Error(result.message);
      status.textContent = 'Sent ✓';
      draft = newDraft();
      setStep('message');
      await reply(withName(`Thank you{name}! ${visitor.email ? `I'll get back to you at ${visitor.email}.` : "I'll read it soon."} Anything else on your mind?`));
      starters();
    } catch (error) {
      console.warn('Contact message not sent:', error.message);
      const slow = error.name === 'TimeoutError' || error.name === 'AbortError';
      status.textContent = slow ? 'Not confirmed' : 'Not sent';
      await reply(slow
        ? "This is taking longer than usual. It may have reached me already. To be sure, you can send it from your email app or try again."
        : "Sorry, that didn't go through. Your message is still here, so you can try again or send it from your email app.");
      showChips([
        { label: 'Try again', primary: true, yes: true, silent: true, action: send },
        { label: 'Open email app', silent: true, action: () => {
          window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`Portfolio: ${draft.topic}`)}&body=${encodeURIComponent(messageText())}`;
        } }
      ]);
    }
    setBusy(false);
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text || busy) return;
    input.value = '';
    resize();
    receive(text);
    input.focus();
  });
  input.addEventListener('input', resize);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });

  // Greet when the tablet scrolls into view
  setStep('name');
  new IntersectionObserver(async ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    setBusy(true);
    await reply("Hey, I'm Gowtham 👋");
    await reply("What should I call you?");
    offerSkipName();
    setBusy(false);
  }, { threshold: 0.3 }).observe(log);
});

function copyContactEmail(btn) {
  const email = 'saigowtham712@gmail.com';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(email).then(() => {
      btn.textContent = 'Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = 'Copy Email';
        btn.classList.remove('copied');
      }, 2000);
    });
  }
}