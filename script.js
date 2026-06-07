/* =====================================================
   KAZU — TIME & SPACE PORTAL
   script.js — Full Interactive JavaScript
   ===================================================== */

'use strict';

/* ====================== UTILITY ====================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));

/* ====================== LOADING SCREEN ====================== */
(function initLoading() {
  const screen   = $('#loadingScreen');
  const bar      = $('#loadingBar');
  const text     = $('#loadingText');
  const canvas   = $('#loadingCanvas');
  const ctx      = canvas.getContext('2d');

  const messages = [
    'INITIALIZING TIME-SPACE PORTAL...',
    'CALIBRATING DIMENSIONAL MATRIX...',
    'SYNCING GALACTIC COORDINATES...',
    'LOADING NEBULA DATABASE...',
    'ESTABLISHING ANIME CONNECTION...',
    'PORTAL READY — ENTERING DIMENSION...'
  ];
  let msgIdx = 0;
  let progress = 0;

  // Resize canvas
  function resizeLoadCanvas() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeLoadCanvas();
  window.addEventListener('resize', resizeLoadCanvas);

  // Particle stars for loading
  const particles = Array.from({length: 200}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.3,
    vx: (Math.random() - 0.5) * 0.3,
    vy: (Math.random() - 0.5) * 0.3,
    alpha: Math.random()
  }));

  function drawLoading() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw subtle stars
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      p.alpha += (Math.random() - 0.5) * 0.03;
      p.alpha = Math.max(0.1, Math.min(1, p.alpha));
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 212, 255, ${p.alpha * 0.4})`;
      ctx.fill();
    });

    // Central glow
    const grd = ctx.createRadialGradient(
      canvas.width/2, canvas.height/2, 0,
      canvas.width/2, canvas.height/2, 300
    );
    grd.addColorStop(0, 'rgba(180, 79, 255, 0.04)');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  let loadingRaf;
  function animateLoading() {
    drawLoading();
    loadingRaf = requestAnimationFrame(animateLoading);
  }
  animateLoading();

  // Progress
  const interval = setInterval(() => {
    progress += Math.random() * 4 + 1;
    if (progress > 100) progress = 100;
    bar.style.width = progress + '%';

    const idx = Math.floor((progress / 100) * messages.length);
    if (idx < messages.length && idx !== msgIdx) {
      msgIdx = idx;
      text.textContent = messages[msgIdx];
    }

    if (progress >= 100) {
      clearInterval(interval);
      setTimeout(() => {
        screen.classList.add('hidden');
        cancelAnimationFrame(loadingRaf);
        initIntro();
      }, 600);
    }
  }, 60);
})();

/* ====================== INTRO CINEMATIC ====================== */
function initIntro() {
  const intro      = $('#introScreen');
  const canvas     = $('#introCanvas');
  const ctx        = canvas.getContext('2d');
  const headline   = $('#introHeadline');
  const sub        = $('#introSub');
  const skip       = $('#introSkip');
  const glitch     = $('#glitchOverlay');

  intro.classList.add('active');

  // Resize
  function resizeIntroCanvas() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeIntroCanvas();
  window.addEventListener('resize', resizeIntroCanvas);

  /* --- Starfield for intro --- */
  const stars = Array.from({length: 350}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.8 + 0.2,
    speed: Math.random() * 0.5 + 0.1,
    alpha: Math.random() * 0.7 + 0.3,
    twinkle: Math.random() * Math.PI * 2
  }));

  /* --- Shooting stars --- */
  const shooters = [];
  function spawnShooter() {
    shooters.push({
      x: Math.random() * canvas.width * 0.7,
      y: Math.random() * canvas.height * 0.4,
      len: rand(80, 180),
      speed: rand(10, 20),
      angle: Math.PI / 5 + (Math.random() - 0.5) * 0.4,
      life: 0,
      maxLife: rand(30, 60),
      alpha: 1
    });
  }
  setInterval(spawnShooter, 1500);

  /* --- Nebula clouds --- */
  const nebulaClouds = [
    { x: canvas.width * 0.2,  y: canvas.height * 0.3,  r: 250, col: '0,212,255', a: 0.04 },
    { x: canvas.width * 0.8,  y: canvas.height * 0.7,  r: 300, col: '180,79,255', a: 0.04 },
    { x: canvas.width * 0.5,  y: canvas.height * 0.5,  r: 200, col: '255,68,204', a: 0.03 }
  ];

  let introRaf;
  let time = 0;

  function drawIntro() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Deep space bg
    const bgGrad = ctx.createRadialGradient(
      canvas.width/2, canvas.height/2, 0,
      canvas.width/2, canvas.height/2, Math.max(canvas.width, canvas.height)
    );
    bgGrad.addColorStop(0, '#040a18');
    bgGrad.addColorStop(1, '#010308');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Nebula
    nebulaClouds.forEach(n => {
      const grd = ctx.createRadialGradient(
        n.x + Math.sin(time * 0.001) * 20,
        n.y + Math.cos(time * 0.0007) * 15,
        0,
        n.x, n.y, n.r
      );
      grd.addColorStop(0, `rgba(${n.col},${n.a})`);
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    });

    // Stars
    stars.forEach(s => {
      s.twinkle += 0.02;
      const a = s.alpha * (0.7 + 0.3 * Math.sin(s.twinkle));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,230,255,${a})`;
      ctx.fill();
    });

    // Shooting stars
    for (let i = shooters.length - 1; i >= 0; i--) {
      const s = shooters[i];
      s.x += Math.cos(s.angle) * s.speed;
      s.y += Math.sin(s.angle) * s.speed;
      s.life++;
      s.alpha = 1 - s.life / s.maxLife;

      const tailX = s.x - Math.cos(s.angle) * s.len;
      const tailY = s.y - Math.sin(s.angle) * s.len;
      const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, `rgba(0,212,255,${s.alpha})`);
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(s.x, s.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glow at tip
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,220,255,${s.alpha})`;
      ctx.fill();

      if (s.life >= s.maxLife || s.x > canvas.width || s.y > canvas.height) {
        shooters.splice(i, 1);
      }
    }

    // Portal center vortex
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const portalR = Math.min(canvas.width, canvas.height) * 0.22;

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, portalR * (0.5 + i * 0.25), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,212,255,${0.05 - i * 0.01})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    time++;
    introRaf = requestAnimationFrame(drawIntro);
  }
  drawIntro();

  /* --- Text sequence --- */
  let phase = 0; // 0 = show "WELCOME TO MY NEBULA", 1 = show "KAZU"

  function triggerGlitch() {
    glitch.classList.add('active');
    setTimeout(() => glitch.classList.remove('active'), 120);
  }

  // Phase 0: welcome message
  setTimeout(() => {
    headline.textContent = '';
    const msg0 = 'WELCOME TO MY NEBULA';
    typeText(headline, msg0, 80, () => {
      // hold for 2.5s then fade to KAZU
      setTimeout(() => {
        triggerGlitch();
        setTimeout(() => {
          headline.style.transition = 'opacity 0.5s';
          headline.style.opacity = '0';
          sub.style.transition = 'opacity 0.5s';
          sub.style.opacity = '0';
          setTimeout(() => {
            // Phase 1: KAZU
            headline.textContent = 'KAZU';
            headline.style.opacity = '1';
            triggerGlitch();

            sub.textContent = 'TIME & SPACE DIMENSIONAL TRAVELER';
            sub.style.opacity = '1';

            // Auto exit after 3s
            setTimeout(exitIntro, 3000);
          }, 600);
        }, 300);
      }, 2500);
    });
    sub.textContent = '✦ DIMENSION X-7 ∙ PORTAL UNLOCKED ✦';
  }, 800);

  function typeText(el, text, speed, callback) {
    el.textContent = '';
    let i = 0;
    const interval = setInterval(() => {
      el.textContent += text[i];
      i++;
      if (i >= text.length) {
        clearInterval(interval);
        if (callback) callback();
      }
    }, speed);
  }

  function exitIntro() {
    cancelAnimationFrame(introRaf);
    intro.classList.add('exit');
    setTimeout(() => {
      intro.classList.remove('active', 'exit');
      enterMainSite();
    }, 900);
  }

  skip.addEventListener('click', exitIntro);
}

/* ====================== ENTER MAIN SITE ====================== */
function enterMainSite() {
  const site = $('#siteWrap');
  site.classList.add('active');
  initBackground();
  initClock();
  initNavbar();
  initScrollProgress();
  initCustomCursor();
  initMouseTrail();
  initTypingAnimation();
  initScrollReveal();
  initTiltCards();
  initGalleryCanvas();
  initMotivationParticles();
  initMusicVisualizer();
  initHamburger();
  initFavBars();
  initQuoteReveal();
  initClickSound();
}

/* ====================== BACKGROUND CANVAS ====================== */
function initBackground() {
  const canvas = $('#bgCanvas');
  const ctx    = canvas.getContext('2d');

  function resize() {
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  /* Stars */
  const stars = Array.from({length: 400}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.6 + 0.2,
    alpha: Math.random() * 0.7 + 0.2,
    twinkle: Math.random() * Math.PI * 2,
    twinkleSpeed: rand(0.005, 0.03),
    hue: randInt(0, 360)
  }));

  /* Meteors */
  const meteors = [];
  function spawnMeteor() {
    meteors.push({
      x: Math.random() * canvas.width,
      y: rand(-50, canvas.height * 0.4),
      len: rand(60, 160),
      speed: rand(6, 14),
      angle: Math.PI / 4 + (Math.random() - 0.5) * 0.5,
      life: 0,
      maxLife: rand(40, 80),
      col: Math.random() > 0.5 ? '0,212,255' : '180,79,255'
    });
  }
  setInterval(spawnMeteor, 3000);

  /* Cosmic particles */
  const cosmicParticles = Array.from({length: 60}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: rand(1, 3),
    vx: (Math.random() - 0.5) * 0.2,
    vy: (Math.random() - 0.5) * 0.2,
    alpha: rand(0.1, 0.5),
    col: Math.random() > 0.5 ? '0,212,255' : '180,79,255'
  }));

  let time = 0;
  function drawBg() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Stars
    stars.forEach(s => {
      s.twinkle += s.twinkleSpeed;
      const a = s.alpha * (0.6 + 0.4 * Math.sin(s.twinkle));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${s.hue},60%,90%,${a})`;
      ctx.fill();
    });

    // Cosmic particles drift
    cosmicParticles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.col},${p.alpha})`;
      ctx.fill();
    });

    // Meteors
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += Math.cos(m.angle) * m.speed;
      m.y += Math.sin(m.angle) * m.speed;
      m.life++;
      const alpha = 1 - m.life / m.maxLife;

      const tx = m.x - Math.cos(m.angle) * m.len;
      const ty = m.y - Math.sin(m.angle) * m.len;
      const grad = ctx.createLinearGradient(tx, ty, m.x, m.y);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(1, `rgba(${m.col},${alpha * 0.8})`);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(m.x, m.y);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(m.x, m.y, 2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${m.col},${alpha})`;
      ctx.fill();

      if (m.life >= m.maxLife || m.x > canvas.width || m.y > canvas.height) {
        meteors.splice(i, 1);
      }
    }

    time++;
    requestAnimationFrame(drawBg);
  }
  drawBg();
}

/* ====================== DIGITAL CLOCK ====================== */
function initClock() {
  const timeEl = $('#clockTime');
  const dateEl = $('#clockDate');

  function updateClock() {
    const now  = new Date();
    const h    = String(now.getHours()).padStart(2, '0');
    const m    = String(now.getMinutes()).padStart(2, '0');
    const s    = String(now.getSeconds()).padStart(2, '0');
    const days = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    const months = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    timeEl.textContent = `${h}:${m}:${s}`;
    dateEl.textContent = `${days[now.getDay()]} ${String(now.getDate()).padStart(2,'0')} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }
  updateClock();
  setInterval(updateClock, 1000);
}

/* ====================== NAVBAR ====================== */
function initNavbar() {
  const navbar  = $('#navbar');
  const links   = $$('.nav-link');
  const sections = $$('.section');
  let lastScroll = 0;
  let ticking = false;

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(() => {
        const cur = window.scrollY;

        // Hide/show
        if (cur > lastScroll && cur > 100) {
          navbar.classList.add('hidden');
        } else {
          navbar.classList.remove('hidden');
        }
        lastScroll = cur;

        // Scrolled style
        navbar.classList.toggle('scrolled', cur > 50);

        // Active link by section visibility
        let current = '';
        sections.forEach(sec => {
          const top = sec.offsetTop - 120;
          if (cur >= top) current = sec.id;
        });
        links.forEach(l => {
          l.classList.toggle('active', l.dataset.section === current);
        });

        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  // Smooth scroll on click
  links.forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = $(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        // Close mobile menu if open
        $('#navLinks').classList.remove('open');
        $('#hamburger').classList.remove('open');
      }
    });
  });
}

/* ====================== HAMBURGER MENU ====================== */
function initHamburger() {
  const btn   = $('#hamburger');
  const menu  = $('#navLinks');

  btn.addEventListener('click', () => {
    btn.classList.toggle('open');
    menu.classList.toggle('open');
  });

  // Close on outside click
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !btn.contains(e.target)) {
      btn.classList.remove('open');
      menu.classList.remove('open');
    }
  });
}

/* ====================== SCROLL PROGRESS ====================== */
function initScrollProgress() {
  const bar = $('#scrollProgress');
  window.addEventListener('scroll', () => {
    const docH   = document.documentElement.scrollHeight - window.innerHeight;
    const pct    = (window.scrollY / docH) * 100;
    bar.style.width = pct + '%';
  }, { passive: true });
}

/* ====================== CUSTOM CURSOR ====================== */
function initCustomCursor() {
  const dot  = $('#cursorDot');
  const ring = $('#cursorRing');
  let rx = 0, ry = 0;
  let dx = 0, dy = 0;

  document.addEventListener('mousemove', e => {
    dx = e.clientX;
    dy = e.clientY;
    dot.style.left  = dx + 'px';
    dot.style.top   = dy + 'px';
  });

  // Lag ring
  function animateRing() {
    rx += (dx - rx) * 0.12;
    ry += (dy - ry) * 0.12;
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
    requestAnimationFrame(animateRing);
  }
  animateRing();

  // Hover effect on interactive elements
  const interactables = 'a, button, .tilt-card, .char-card, .gallery-item, .contact-card, .bio-info-card, .space-fact-card';
  document.addEventListener('mouseover', e => {
    if (e.target.closest(interactables)) {
      dot.classList.add('hovered');
      ring.classList.add('hovered');
    }
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest(interactables)) {
      dot.classList.remove('hovered');
      ring.classList.remove('hovered');
    }
  });
}

/* ====================== MOUSE TRAIL ====================== */
function initMouseTrail() {
  const container = $('#mouseTrail');
  let lastX = 0, lastY = 0;
  let count = 0;

  document.addEventListener('mousemove', e => {
    // Throttle - only every few px
    const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
    if (dist < 12) return;
    lastX = e.clientX;
    lastY = e.clientY;
    count++;

    const dot = document.createElement('div');
    dot.className = 'trail-dot';
    dot.style.left   = e.clientX + 'px';
    dot.style.top    = e.clientY + 'px';
    dot.style.width  = (Math.random() * 4 + 2) + 'px';
    dot.style.height = dot.style.width;
    dot.style.background = count % 3 === 0 ? '#b44fff' : count % 3 === 1 ? '#00d4ff' : '#ff44cc';
    container.appendChild(dot);

    setTimeout(() => dot.remove(), 650);
  });
}

/* ====================== TYPING ANIMATION ====================== */
function initTypingAnimation() {
  const el = $('#heroTyping');
  const lines = [
    'Time Traveler · Space Explorer',
    'Anime Enthusiast · Manga Reader',
    'Galaxy Wanderer · Universe Dreamer',
    'Dimensional Being from Year ∞'
  ];
  let lineIdx = 0;
  let charIdx = 0;
  let deleting = false;
  let waiting = false;

  const cursor = document.createElement('span');
  cursor.className = 'typing-cursor';

  function type() {
    const current = lines[lineIdx];

    if (!deleting) {
      el.textContent = current.slice(0, charIdx + 1);
      el.appendChild(cursor);
      charIdx++;
      if (charIdx >= current.length) {
        waiting = true;
        setTimeout(() => { waiting = false; deleting = true; }, 2500);
      }
    } else {
      el.textContent = current.slice(0, charIdx);
      el.appendChild(cursor);
      charIdx--;
      if (charIdx <= 0) {
        deleting = false;
        lineIdx = (lineIdx + 1) % lines.length;
      }
    }

    if (!waiting) {
      setTimeout(type, deleting ? 40 : 80);
    } else {
      // waiting, already scheduled above
    }
  }

  type();
}

/* ====================== SCROLL REVEAL ====================== */
function initScrollReveal() {
  const elements = $$('.reveal');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // Stagger delay based on index within parent
        const siblings = $$('.reveal', entry.target.parentElement);
        const idx = siblings.indexOf(entry.target);
        setTimeout(() => {
          entry.target.classList.add('visible');
          // Trigger fav bars if inside bio-favorites
          if (entry.target.classList.contains('bio-favorites') || entry.target.closest('.bio-favorites')) {
            triggerFavBars();
          }
        }, Math.min(idx * 100, 400));
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

  elements.forEach(el => observer.observe(el));

  // Quote reveal
  const quoteLines = $$('.quote-line');
  const quoteObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        quoteLines.forEach((line, i) => {
          setTimeout(() => line.classList.add('visible'), i * 300);
        });
        quoteObserver.disconnect();
      }
    });
  }, { threshold: 0.3 });
  const motivContent = $('.motivation-content');
  if (motivContent) quoteObserver.observe(motivContent);

  // Fav bars observer
  const favSection = $('.bio-favorites');
  if (favSection) {
    const favObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        triggerFavBars();
        favObs.disconnect();
      }
    }, { threshold: 0.3 });
    favObs.observe(favSection);
  }
}

/* ====================== FAVORITE BARS ====================== */
function initFavBars() {} // placeholder, actual trigger below
function triggerFavBars() {
  $$('.fav-fill').forEach(fill => {
    const w = fill.style.width;
    fill.style.width = '0%';
    setTimeout(() => { fill.style.width = w; }, 100);
  });
}

/* ====================== QUOTE REVEAL ====================== */
function initQuoteReveal() {} // handled in scroll reveal

/* ====================== TILT CARDS ====================== */
function initTiltCards() {
  const cards = $$('.tilt-card');

  cards.forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect   = card.getBoundingClientRect();
      const cx     = rect.left + rect.width / 2;
      const cy     = rect.top  + rect.height / 2;
      const dx     = (e.clientX - cx) / (rect.width / 2);
      const dy     = (e.clientY - cy) / (rect.height / 2);
      const rotX   = -dy * 7;
      const rotY   =  dx * 7;

      card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(10px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ====================== GALLERY CANVAS ART ====================== */
function initGalleryCanvas() {
  // Each canvas gets a procedurally generated scene
  function drawNebula(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    // Deep background
    ctx.fillStyle = '#030610';
    ctx.fillRect(0, 0, w, h);

    // Nebula blobs
    const colors = [
      ['0,212,255','180,79,255'],
      ['255,68,204','0,212,255'],
      ['0,255,200','0,100,255'],
    ];
    const pair = colors[Math.floor(Math.random() * colors.length)];

    for (let i = 0; i < 5; i++) {
      const grd = ctx.createRadialGradient(
        rand(0, w), rand(0, h), 0,
        rand(0, w), rand(0, h), rand(50, 120)
      );
      grd.addColorStop(0, `rgba(${pair[i%2]},${rand(0.15, 0.35)})`);
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    }

    // Stars
    for (let i = 0; i < 80; i++) {
      const x = rand(0, w), y = rand(0, h), r = rand(0.3, 1.5);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${rand(0.3, 0.9)})`;
      ctx.fill();
    }
  }

  function drawCyberpunk(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    // Dark bg
    ctx.fillStyle = '#020510';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(0,212,255,0.08)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < w; x += 20) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Neon buildings silhouette
    ctx.fillStyle = '#050d20';
    for (let i = 0; i < 8; i++) {
      const bw = rand(20, 50);
      const bh = rand(40, h * 0.7);
      const bx = (w / 8) * i + rand(-10, 10);
      ctx.fillRect(bx, h - bh, bw, bh);
    }

    // Neon glow lines
    const glowColors = ['0,212,255','180,79,255','255,68,204'];
    for (let i = 0; i < 5; i++) {
      const col = glowColors[i % 3];
      const y   = rand(h * 0.2, h * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y + rand(-5, 5));
      ctx.strokeStyle = `rgba(${col},${rand(0.2, 0.6)})`;
      ctx.lineWidth = rand(0.5, 2);
      ctx.stroke();
    }

    // Stars
    for (let i = 0; i < 50; i++) {
      ctx.beginPath();
      ctx.arc(rand(0,w), rand(0,h*0.5), rand(0.2,1.2), 0, Math.PI*2);
      ctx.fillStyle = `rgba(255,255,255,${rand(0.2,0.6)})`;
      ctx.fill();
    }
  }

  function drawAnimeHorizon(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#010612');
    sky.addColorStop(0.5, '#0d0530');
    sky.addColorStop(1, '#1a0530');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Moon
    const mx = w * 0.75, my = h * 0.22, mr = 28;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = '#e8e0ff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + mr * 0.3, my - mr * 0.1, mr * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = '#0d0530';
    ctx.fill();

    // Horizon glow
    const hg = ctx.createLinearGradient(0, h * 0.6, 0, h);
    hg.addColorStop(0, 'rgba(180,79,255,0.15)');
    hg.addColorStop(1, 'rgba(0,212,255,0.08)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, h * 0.6, w, h * 0.4);

    // Mountain silhouettes
    ctx.fillStyle = '#06030f';
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 20) {
      const y = h - (Math.sin(x * 0.02) * 40 + Math.sin(x * 0.05) * 25 + 30);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Stars
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(rand(0,w), rand(0,h*0.55), rand(0.2,1.3), 0, Math.PI*2);
      ctx.fillStyle = `rgba(255,255,255,${rand(0.3,0.8)})`;
      ctx.fill();
    }
  }

  function drawGalaxyPortal(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    ctx.fillStyle = '#020408';
    ctx.fillRect(0, 0, w, h);

    // Spiral arms (simplified)
    const cx = w / 2, cy = h / 2;
    for (let arm = 0; arm < 3; arm++) {
      const offset = (arm / 3) * Math.PI * 2;
      for (let i = 0; i < 200; i++) {
        const t     = i * 0.05;
        const angle = t + offset;
        const radius= t * 15;
        const x     = cx + Math.cos(angle) * radius + rand(-5, 5);
        const y     = cy + Math.sin(angle) * radius + rand(-3, 3);
        const col   = arm === 0 ? '0,212,255' : arm === 1 ? '180,79,255' : '255,68,204';
        ctx.beginPath();
        ctx.arc(x, y, rand(0.3, 1.5), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${col},${rand(0.1, 0.5)})`;
        ctx.fill();
      }
    }

    // Center glow
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 40);
    grd.addColorStop(0, 'rgba(255,255,255,0.8)');
    grd.addColorStop(0.3, 'rgba(0,212,255,0.3)');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  }

  function drawSpaceDrift(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    ctx.fillStyle = '#010409';
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 120; i++) {
      const r = rand(0.2, 2);
      ctx.beginPath();
      ctx.arc(rand(0,w), rand(0,h), r, 0, Math.PI*2);
      ctx.fillStyle = `rgba(255,255,255,${rand(0.2,0.8)})`;
      ctx.fill();
    }

    // Nebula swirl
    for (let i = 0; i < 6; i++) {
      const x = rand(0, w), y = rand(0, h);
      const col = Math.random() > 0.5 ? '0,212,255' : '180,79,255';
      const grd = ctx.createRadialGradient(x, y, 0, x, y, rand(30, 80));
      grd.addColorStop(0, `rgba(${col},0.25)`);
      grd.addColorStop(1, 'transparent');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);
    }

    // Shooting star
    ctx.beginPath();
    ctx.moveTo(0, rand(0, h * 0.5));
    ctx.lineTo(w * rand(0.5, 0.8), rand(h * 0.3, h * 0.7));
    ctx.strokeStyle = 'rgba(0,212,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawTimeRift(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;

    ctx.fillStyle = '#020312';
    ctx.fillRect(0, 0, w, h);

    // Rift rings
    const cx = w / 2, cy = h / 2;
    for (let i = 15; i > 0; i--) {
      const r  = i * 10;
      const a  = (15 - i) / 15;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * 0.4, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0,212,255,${a * 0.5})`;
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Rift crack
    ctx.beginPath();
    ctx.moveTo(cx, cy - 60);
    ctx.bezierCurveTo(cx + 20, cy - 20, cx - 20, cy + 20, cx + 10, cy + 70);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.5;
    ctx.shadowColor = '#00d4ff';
    ctx.shadowBlur = 15;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Glow
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 60);
    grd.addColorStop(0, 'rgba(0,212,255,0.15)');
    grd.addColorStop(0.5, 'rgba(180,79,255,0.06)');
    grd.addColorStop(1, 'transparent');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);

    // Stars
    for (let i = 0; i < 60; i++) {
      ctx.beginPath();
      ctx.arc(rand(0,w), rand(0,h), rand(0.3,1.5), 0, Math.PI*2);
      ctx.fillStyle = `rgba(255,255,255,${rand(0.2,0.7)})`;
      ctx.shadowBlur = 0;
      ctx.fill();
    }
  }

  // Assign drawers
  const canvases = [
    { id: 'gc1', fn: drawNebula      },
    { id: 'gc2', fn: drawCyberpunk   },
    { id: 'gc3', fn: drawAnimeHorizon},
    { id: 'gc4', fn: drawGalaxyPortal},
    { id: 'gc5', fn: drawSpaceDrift  },
    { id: 'gc6', fn: drawTimeRift    }
  ];

  canvases.forEach(({ id, fn }) => {
    const c = document.getElementById(id);
    if (c) {
      c.width  = 300;
      c.height = 200;
      fn(c);
    }
  });
}

/* ====================== MOTIVATION PARTICLES ====================== */
function initMotivationParticles() {
  const container = $('#motivParticles');
  if (!container) return;

  function spawnParticle() {
    const dot = document.createElement('div');
    dot.className = 'motiv-particle';
    dot.style.left   = rand(10, 90) + '%';
    dot.style.bottom = '0';
    dot.style.width  = dot.style.height = rand(2, 5) + 'px';
    dot.style.background = Math.random() > 0.5 ? '#00d4ff' : '#b44fff';
    dot.style.animationDuration = rand(3, 6) + 's';
    dot.style.animationDelay    = rand(0, 2) + 's';
    container.appendChild(dot);
    setTimeout(() => dot.remove(), 8000);
  }

  const particleInterval = setInterval(spawnParticle, 500);

  // Only run when section visible
  const observer = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) clearInterval(particleInterval);
  });
  const motiv = $('#motivation');
  if (motiv) observer.observe(motiv);
}

/* ====================== MUSIC VISUALIZER ====================== */
function initMusicVisualizer() {
  const btn       = $('#musicBtn');
  const visualizer= $('#musicVisualizer');
  const bars      = $$('.viz-bars span');
  let isPlaying   = false;

  btn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    btn.classList.toggle('playing', isPlaying);
    visualizer.classList.toggle('active', isPlaying);

    // Randomize bar animations when toggling
    if (isPlaying) {
      bars.forEach(b => {
        b.style.animationDuration = rand(0.3, 0.9) + 's';
      });
    }
  });

  // Dynamic bar animation even when not "playing" — subtle
  setInterval(() => {
    if (!isPlaying) return;
    bars.forEach(b => {
      b.style.animationDuration = rand(0.2, 0.8) + 's';
    });
  }, 800);
}

/* ====================== CLICK SOUND (visual effect) ====================== */
function initClickSound() {
  // Visual ripple effect on click
  document.addEventListener('click', e => {
    const ripple = document.createElement('div');
    ripple.style.cssText = `
      position: fixed;
      left: ${e.clientX}px;
      top: ${e.clientY}px;
      width: 20px;
      height: 20px;
      border: 1.5px solid rgba(0,212,255,0.8);
      border-radius: 50%;
      transform: translate(-50%, -50%) scale(0);
      pointer-events: none;
      z-index: 99999;
      animation: clickRipple 0.5s ease-out forwards;
    `;
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 550);
  });

  // Inject keyframe
  if (!document.querySelector('#clickRippleStyle')) {
    const style = document.createElement('style');
    style.id = 'clickRippleStyle';
    style.textContent = `
      @keyframes clickRipple {
        to { transform: translate(-50%,-50%) scale(4); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

/* ====================== ACTIVE NAV ON SCROLL ====================== */
// (handled inside initNavbar)

/* ====================== INIT WHEN DOM READY ====================== */
// Everything kicks off from loading screen → intro → enterMainSite()
// So no DOMContentLoaded wrapper needed; loading starts immediately.

/* ====================== RESPONSIVE RESIZE HANDLERS ====================== */
window.addEventListener('resize', () => {
  // Re-check tilt cards on resize
  $$('.tilt-card').forEach(card => { card.style.transform = ''; });
});

/* ====================== PREVENT CONTEXT MENU ON CANVAS (optional aesthetic) ====================== */
$$('canvas').forEach(c => c.addEventListener('contextmenu', e => e.preventDefault()));