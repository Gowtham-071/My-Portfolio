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
  
  counters.forEach(counter => {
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
  });
  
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
    const target = document.querySelector(this.getAttribute('href'));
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

// ==================== SCROLLABLE CERTIFICATIONS CAROUSEL ====================
document.addEventListener('DOMContentLoaded', function() {
  const certWrapper = document.querySelector('.cert-carousel-wrapper');
  const certCarousel = document.querySelector('.cert-carousel');
  
  if (!certWrapper || !certCarousel) return;
  
  let scrollPosition = 0;
  let isScrolling = false;
  let scrollTimeout;
  
  // Handle mouse wheel scroll
  certWrapper.addEventListener('wheel', (e) => {
    e.preventDefault();
    
    // Mark as scrolling
    isScrolling = true;
    certCarousel.classList.add('scrolling');
    
    // Scroll horizontally
    const scrollSpeed = 2;
    scrollPosition -= e.deltaY * scrollSpeed;
    
    // Get carousel width and wrapper width
    const carouselWidth = certCarousel.scrollWidth;
    const wrapperWidth = certWrapper.offsetWidth;
    const maxScroll = -(carouselWidth - wrapperWidth);
    
    // Clamp scroll position
    scrollPosition = Math.max(maxScroll, Math.min(0, scrollPosition));
    
    // Apply transform
    certCarousel.style.transform = `translateX(${scrollPosition}px)`;
    
    // Clear previous timeout
    clearTimeout(scrollTimeout);
    
    // Resume auto-scroll after 2 seconds of no scrolling
    scrollTimeout = setTimeout(() => {
      isScrolling = false;
      certCarousel.classList.remove('scrolling');
      certCarousel.style.transform = '';
      scrollPosition = 0;
    }, 2000);
  });
  
  // Pause animation on hover
  certWrapper.addEventListener('mouseenter', () => {
    if (!isScrolling) {
      certCarousel.style.animationPlayState = 'paused';
    }
  });
  
  // Resume animation on leave (if not scrolling)
  certWrapper.addEventListener('mouseleave', () => {
    if (!isScrolling) {
      certCarousel.style.animationPlayState = 'running';
      certCarousel.style.transform = '';
      scrollPosition = 0;
    }
  });
});

console.log('🚀 Portfolio fully loaded!');
console.log('✨ Features: 3D Globe, CGPA Animation, Accordion Timeline, Scrollable Certifications');
console.log('📧 Contact form emails sent to: saigowtham712@gmail.com via FormSubmit');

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

// ==================== CONTACT QUICK TOPICS & COPY EMAIL ====================
function selectContactTopic(chip, subjectText) {
  const subjectInput = document.getElementById('contactSubject');
  if (subjectInput) {
    subjectInput.value = subjectText;
    subjectInput.focus();
  }
  document.querySelectorAll('.topic-chip').forEach(btn => {
    btn.classList.toggle('active', btn === chip);
  });
}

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