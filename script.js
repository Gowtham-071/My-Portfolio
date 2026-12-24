// ==================== 3D CANVAS GLOBE - FIXED ====================
document.addEventListener('DOMContentLoaded', function() {
  
  const canvas = document.getElementById('skillGlobe');
  if (!canvas) {
    console.error('❌ Canvas element not found');
    return;
  }
  
  const ctx = canvas.getContext('2d');
  const size = 500;
  canvas.width = size;
  canvas.height = size;
  
  console.log('✅ Canvas initialized:', size, 'x', size);
  
  // Technology & infrastructure badges for 3D globe
  const badges = [
    { name: 'Python', url: 'https://img.shields.io/badge/python-3670A0?style=for-the-badge&logo=python&logoColor=ffdd54' },
    { name: 'Linux', url: 'https://img.shields.io/badge/Linux-FCC624?style=for-the-badge&logo=linux&logoColor=black' },
    { name: 'Playwright', url: 'https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white' },
    { name: 'SQL', url: 'https://img.shields.io/badge/SQL-4479A1.svg?style=for-the-badge&logo=mysql&logoColor=white' },
    { name: 'Git', url: 'https://img.shields.io/badge/git-%23F05033.svg?style=for-the-badge&logo=git&logoColor=white' },
    { name: 'Docker', url: 'https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white' },
    { name: 'GCP', url: 'https://img.shields.io/badge/GoogleCloud-4285F4.svg?style=for-the-badge&logo=google-cloud&logoColor=white' },
    { name: 'Pandas', url: 'https://img.shields.io/badge/pandas-150458.svg?style=for-the-badge&logo=pandas&logoColor=white' },
    { name: 'NumPy', url: 'https://img.shields.io/badge/numpy-013243.svg?style=for-the-badge&logo=numpy&logoColor=white' },
    { name: 'TensorFlow', url: 'https://img.shields.io/badge/TensorFlow-FF6F00.svg?style=for-the-badge&logo=TensorFlow&logoColor=white' },
    { name: 'PyTorch', url: 'https://img.shields.io/badge/PyTorch-%23EE4C2C.svg?style=for-the-badge&logo=PyTorch&logoColor=white' },
    { name: 'Flask', url: 'https://img.shields.io/badge/flask-000.svg?style=for-the-badge&logo=flask&logoColor=white' },
    { name: 'JavaScript', url: 'https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E' },
    { name: 'HTML5', url: 'https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white' },
    { name: 'CSS3', url: 'https://img.shields.io/badge/css3-%231572B6.svg?style=for-the-badge&logo=css3&logoColor=white' }
  ];
  
  const icons = [];
  const loadedImages = [];
  const radius = 180;
  let rotationX = 0.1;
  let rotationY = 0;
  let autoRotate = true;
  let imagesLoaded = 0;
  
  // Load badge images
  badges.forEach((badge, index) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImages[index] = img;
      imagesLoaded++;
      console.log(`✅ Image loaded: ${badge.name} (${imagesLoaded}/${badges.length})`);
    };
    img.onerror = () => {
      console.error(`❌ Failed to load: ${badge.name}`);
    };
    img.src = badge.url;
    
    // Calculate 3D position using Fibonacci sphere
    const offset = 2 / badges.length;
    const increment = Math.PI * (3 - Math.sqrt(5));
    
    const y = index * offset - 1 + offset / 2;
    const r = Math.sqrt(1 - y * y);
    const phi = index * increment;
    
    const x = Math.cos(phi) * r;
    const z = Math.sin(phi) * r;
    
    icons.push({
      x: x * radius,
      y: y * radius,
      z: z * radius,
      index: index
    });
  });
  
  // Animation loop
  function animate() {
    ctx.clearRect(0, 0, size, size);
    
    if (autoRotate) {
      rotationY += 0.005;
    }
    
    // Sort by Z for proper layering
    const sorted = icons.map((icon, i) => {
      const cosX = Math.cos(rotationX);
      const sinX = Math.sin(rotationX);
      const cosY = Math.cos(rotationY);
      const sinY = Math.sin(rotationY);
      
      // Rotate around Y axis
      const rotatedX = icon.x * cosY - icon.z * sinY;
      const rotatedZ = icon.x * sinY + icon.z * cosY;
      
      // Rotate around X axis
      const rotatedY = icon.y * cosX - rotatedZ * sinX;
      const finalZ = icon.y * sinX + rotatedZ * cosX;
      
      return { ...icon, rotatedX, rotatedY, finalZ };
    }).sort((a, b) => a.finalZ - b.finalZ);
    
    // Render icons
    sorted.forEach(icon => {
      const img = loadedImages[icon.index];
      if (!img) return;
      
      const scale = 500 / (500 + icon.finalZ);
      const x2d = icon.rotatedX * scale + size / 2;
      const y2d = icon.rotatedY * scale + size / 2;
      
      const iconSize = 60 * scale;
      const opacity = Math.max(0.3, Math.min(1, (icon.finalZ + radius * 1.5) / (radius * 2)));
      
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.drawImage(img, x2d - iconSize / 2, y2d - iconSize / 2, iconSize, iconSize);
      ctx.restore();
    });
    
    requestAnimationFrame(animate);
  }
  
  // Start animation after small delay to ensure images load
  setTimeout(() => {
    console.log('🎬 Starting animation...');
    animate();
  }, 500);
  
  // Interaction
  canvas.addEventListener('mouseenter', () => {
    autoRotate = false;
  });
  
  canvas.addEventListener('mouseleave', () => {
    autoRotate = true;
  });
  
  let isDragging = false;
  let lastX, lastY;
  
  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    autoRotate = false;
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - lastX;
    const deltaY = e.clientY - lastY;
    
    rotationY += deltaX * 0.01;
    rotationX += deltaY * 0.01;
    
    lastX = e.clientX;
    lastY = e.clientY;
  });
  
  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      setTimeout(() => {
        autoRotate = true;
      }, 1000);
    }
  });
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
  'graduation-cmru': { current: 0, total: 2, interval: null, duration: 3000 },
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