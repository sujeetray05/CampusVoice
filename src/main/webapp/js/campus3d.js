(function () {
  'use strict';

  const BUILDINGS = [
    { id: 'hostel', name: 'Hostel', category: 'Hostel', pos: [-9, 0, -4], size: [3.6, 5.2, 3.2], color: 0x22d3ee },
    { id: 'mess', name: 'Mess', category: 'Mess Food', pos: [-3.5, 0, -7], size: [4.2, 2.8, 3.4], color: 0x38bdf8 },
    { id: 'academics', name: 'Academics', category: 'Academics', pos: [0, 0, 0], size: [5.2, 6.4, 4.0], color: 0x60a5fa },
    { id: 'wifi', name: 'Wi-Fi', category: 'Wi-Fi', pos: [6.5, 0, -5], size: [2.4, 7.2, 2.4], color: 0xa855f7 },
    { id: 'facilities', name: 'Campus Facilities', category: 'Campus Facilities', pos: [8.5, 0, 3], size: [4.4, 3.6, 3.8], color: 0x8b5cf6 },
    { id: 'placement', name: 'Placement', category: 'Placement', pos: [-7.5, 0, 5.5], size: [3.8, 5.6, 3.4], color: 0x22d3ee }
  ];

  const state = {
    feedback: [],
    selectedBuilding: null,
    hoveredBuilding: null,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    cameraTarget: { x: 0, y: 2.2, z: 0 },
    cameraPos: { x: 0, y: 11, z: 22 }
  };

  function isWebGLAvailable() {
    try {
      const c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function timeAgo(iso) {
    if (!iso) return 'Just now';
    const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
    if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
    return Math.floor(diff / 86400) + 'd ago';
  }

  function normalizeCat(cat) {
    return String(cat || '').trim().toLowerCase();
  }

  async function loadFeedback() {
    try {
      const res = await fetch('api/feedback', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      if (Array.isArray(data)) {
        state.feedback = data.map(item => ({
          ...item,
          id: String(item.id),
          votes: item.votes ?? item.upvotes ?? 0
        }));
      }
    } catch (err) {
      state.feedback = [];
    }
    renderLiveFeed();
    renderFloatingBubbles();
  }

  function renderLiveFeed() {
    const list = document.getElementById('live-feed-list');
    if (!list) return;

    const items = state.selectedBuilding
      ? state.feedback.filter(f => normalizeCat(f.category) === normalizeCat(state.selectedBuilding.category))
      : state.feedback;

    if (!items.length) {
      list.innerHTML = '<div class="live-feed-item"><p class="lfi-title">No feedback yet for this area.</p><div class="lfi-bottom"><span>Be the first to speak up</span></div></div>';
      return;
    }

    list.innerHTML = items.slice(0, 8).map(item => `
      <article class="live-feed-item" data-id="${escapeHtml(item.id)}">
        <div class="lfi-top">
          <span>${escapeHtml(item.category)}</span>
          <span>${timeAgo(item.createdAt)}</span>
        </div>
        <h4 class="lfi-title">${escapeHtml(item.title)}</h4>
        <div class="lfi-bottom">
          <span>Anonymous Student</span>
          <span>▲ ${item.votes}</span>
        </div>
      </article>
    `).join('');

    list.querySelectorAll('.live-feed-item[data-id]').forEach(el => {
      el.addEventListener('click', () => {
        const found = state.feedback.find(f => f.id === el.dataset.id);
        if (found) openFeedbackModal(found);
      });
    });
  }

  function openFeedbackModal(item) {
    const modal = document.getElementById('feedback-detail-modal');
    if (!modal) return;
    document.getElementById('modal-cat').textContent = item.category;
    document.getElementById('modal-title').textContent = item.title;
    document.getElementById('modal-desc').textContent = item.description || '';
    document.getElementById('modal-votes').textContent = item.votes;

    const voteBtn = document.getElementById('modal-upvote-btn');
    voteBtn.onclick = async () => {
      voteBtn.disabled = true;
      try {
        const res = await fetch('api/vote', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedbackId: Number(item.id) })
        });
        const data = await res.json();
        if (res.ok && data.success) {
          item.votes = data.votes ?? data.newCount ?? (item.votes + 1);
          document.getElementById('modal-votes').textContent = item.votes;
          renderLiveFeed();
          renderFloatingBubbles();
        }
      } finally {
        voteBtn.disabled = false;
      }
    };

    modal.classList.add('open');
  }

  function initModal() {
    const modal = document.getElementById('feedback-detail-modal');
    const closeBtn = document.getElementById('modal-close-btn');
    if (!modal || !closeBtn) return;
    closeBtn.addEventListener('click', () => modal.classList.remove('open'));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }

  let bubbleElements = [];
  function renderFloatingBubbles() {
    const layer = document.getElementById('campus-labels-layer');
    if (!layer) return;
    layer.querySelectorAll('.floating-feedback-bubble').forEach(el => el.remove());
    bubbleElements = [];

    const source = state.selectedBuilding
      ? state.feedback.filter(f => normalizeCat(f.category) === normalizeCat(state.selectedBuilding.category))
      : state.feedback;

    source.slice(0, 4).forEach((item, idx) => {
      const bConfig = BUILDINGS.find(b => normalizeCat(b.category) === normalizeCat(item.category)) || BUILDINGS[idx % BUILDINGS.length];
      const el = document.createElement('div');
      el.className = 'floating-feedback-bubble';
      el.innerHTML = `
        <div class="ffb-meta"><span>${escapeHtml(item.category)}</span><span>▲ ${item.votes}</span></div>
        <p class="ffb-title">${escapeHtml(item.title)}</p>
        <div class="ffb-footer"><span>👤 Anonymous</span><span>Click to view</span></div>
      `;
      el.addEventListener('click', () => openFeedbackModal(item));
      layer.appendChild(el);
      bubbleElements.push({
        el,
        anchor: {
          x: bConfig.pos[0] + (idx % 2 === 0 ? 1.8 : -1.8),
          y: bConfig.size[1] + 2.2 + (idx * 0.4),
          z: bConfig.pos[2] + 1.2
        },
        phase: idx * 1.4
      });
    });
  }

  function initThreeScene() {
    const canvas = document.getElementById('campus3d-canvas');
    const fallback = document.getElementById('campus-webgl-fallback');
    if (!canvas || typeof THREE === 'undefined' || !isWebGLAvailable()) {
      if (fallback) fallback.style.display = 'block';
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040714, 0.022);

    const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 180);
    camera.position.set(0, 18, 36);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Lighting
    scene.add(new THREE.AmbientLight(0x334155, 1.3));
    const moonLight = new THREE.DirectionalLight(0x60a5fa, 1.4);
    moonLight.position.set(14, 24, 16);
    scene.add(moonLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, 2.2, 45);
    cyanLight.position.set(-10, 8, 6);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x8b5cf6, 2.2, 45);
    violetLight.position.set(10, 9, -6);
    scene.add(violetLight);

    // Ground & Neon Grid
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ color: 0x050918, roughness: 0.85, metalness: 0.25 })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    const grid = new THREE.GridHelper(64, 32, 0x22d3ee, 0x1e293b);
    grid.position.y = 0.02;
    grid.material.opacity = 0.35;
    grid.material.transparent = true;
    scene.add(grid);

    // Orbital Rings
    const rings = [];
    [14, 18.5].forEach((radius, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.06, 12, 120),
        new THREE.MeshBasicMaterial({ color: idx === 0 ? 0x22d3ee : 0x8b5cf6, transparent: true, opacity: 0.45 })
      );
      ring.rotation.x = Math.PI / 2 + (idx === 0 ? 0.14 : -0.1);
      ring.position.y = 2.5 + idx * 1.4;
      scene.add(ring);
      rings.push(ring);
    });

    // Particles
    const pCount = 260;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 52;
      pPos[i * 3 + 1] = Math.random() * 18 + 1;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 52;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.16, transparent: true, opacity: 0.75 })
    );
    scene.add(particles);

    // Realistic Multi-Part Campus Buildings
    const buildingMeshes = [];
    const labelsLayer = document.getElementById('campus-labels-layer');

    BUILDINGS.forEach((b) => {
      const group = new THREE.Group();
      group.position.set(b.pos[0], 0, b.pos[2]);

      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.35,
        metalness: 0.65,
        emissive: b.color,
        emissiveIntensity: 0.12
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.size[0], b.size[1], b.size[2]), bodyMat);
      body.position.y = b.size[1] / 2;
      body.userData.building = b;
      group.add(body);

      // Glowing roof trim
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(b.size[0] + 0.14, 0.16, b.size[2] + 0.14),
        new THREE.MeshBasicMaterial({ color: b.color })
      );
      trim.position.y = b.size[1] + 0.08;
      group.add(trim);

      // Window strips
      for (let h = 1; h < b.size[1] - 0.6; h += 1.1) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(b.size[0] + 0.04, 0.22, b.size[2] + 0.04),
          new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0.35 })
        );
        strip.position.y = h;
        group.add(strip);
      }

      scene.add(group);
      buildingMeshes.push({ config: b, group, body, bodyMat });

      if (labelsLayer) {
        const label = document.createElement('button');
        label.type = 'button';
        label.className = 'campus-3d-label';
        label.textContent = b.name;
        label.addEventListener('click', () => focusBuilding(b));
        labelsLayer.appendChild(label);
        b._labelEl = label;
      }
    });

    // Raycaster for hover/click
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(buildingMeshes.map(m => m.body));
      state.hoveredBuilding = hits.length ? hits[0].object.userData.building : null;
      canvas.style.cursor = state.hoveredBuilding ? 'pointer' : 'default';
    });

    canvas.addEventListener('click', () => {
      if (state.hoveredBuilding) focusBuilding(state.hoveredBuilding);
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Cinematic intro fly-in
    setTimeout(() => {
      const overlay = document.getElementById('intro-overlay');
      if (overlay) overlay.classList.add('is-done');
    }, state.reducedMotion ? 150 : 1200);

    const projVec = new THREE.Vector3();
    let t = 0;

    function animate() {
      requestAnimationFrame(animate);
      t += 0.012;

      if (!state.reducedMotion) {
        rings[0].rotation.z += 0.0022;
        rings[1].rotation.z -= 0.0018;
        particles.rotation.y += 0.0007;
      }

      // Smooth camera interpolation
      camera.position.x += (state.cameraPos.x - camera.position.x) * 0.045;
      camera.position.y += (state.cameraPos.y - camera.position.y) * 0.045;
      camera.position.z += (state.cameraPos.z - camera.position.z) * 0.045;
      camera.lookAt(state.cameraTarget.x, state.cameraTarget.y, state.cameraTarget.z);

      // Building emissive states & 3D->2D label projection
      buildingMeshes.forEach(({ config, bodyMat }) => {
        const isActive = state.selectedBuilding && state.selectedBuilding.id === config.id;
        const isHover = state.hoveredBuilding && state.hoveredBuilding.id === config.id;
        bodyMat.emissiveIntensity = isActive ? 0.55 : isHover ? 0.38 : 0.12;

        if (config._labelEl) {
          projVec.set(config.pos[0], config.size[1] + 1.0, config.pos[2]).project(camera);
          const x = (projVec.x * 0.5 + 0.5) * window.innerWidth;
          const y = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
          config._labelEl.style.left = x + 'px';
          config._labelEl.style.top = y + 'px';
          config._labelEl.style.display = projVec.z < 1 ? 'block' : 'none';
          config._labelEl.classList.toggle('active', !!isActive);
        }
      });

      // Project floating feedback bubbles
      bubbleElements.forEach((b) => {
        const bob = state.reducedMotion ? 0 : Math.sin(t * 2 + b.phase) * 0.35;
        projVec.set(b.anchor.x, b.anchor.y + bob, b.anchor.z).project(camera);
        const x = (projVec.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
        b.el.style.left = x + 'px';
        b.el.style.top = y + 'px';
        b.el.style.display = projVec.z < 1 ? 'block' : 'none';
      });

      renderer.render(scene, camera);
    }

    animate();
  }

  function focusBuilding(b) {
    if (!b) {
      state.selectedBuilding = null;
      state.cameraTarget = { x: 0, y: 2.2, z: 0 };
      state.cameraPos = { x: 0, y: 11, z: 22 };
    } else {
      state.selectedBuilding = b;
      state.cameraTarget = { x: b.pos[0], y: b.size[1] * 0.6, z: b.pos[2] };
      state.cameraPos = { x: b.pos[0] + 6, y: b.size[1] + 5.5, z: b.pos[2] + 10 };
    }
    document.querySelectorAll('.building-chip').forEach(chip => {
      chip.classList.toggle('active', (!b && chip.dataset.building === 'all') || (b && chip.dataset.building === b.id));
    });
    renderLiveFeed();
    renderFloatingBubbles();
  }

  function initHudChips() {
    document.querySelectorAll('.building-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const id = chip.dataset.building;
        if (id === 'all') return focusBuilding(null);
        const found = BUILDINGS.find(b => b.id === id);
        if (found) focusBuilding(found);
      });
    });
  }

  // Voice Pop 30-second Mini-Game
  function initVoicePop() {
    const arena = document.getElementById('voicepop-arena');
    const startBtn = document.getElementById('vp-start-btn');
    const scoreEl = document.getElementById('vp-score');
    const timeEl = document.getElementById('vp-time');
    const bestEl = document.getElementById('vp-best');
    if (!arena || !startBtn) return;

    let score = 0;
    let timeLeft = 30;
    let timerId = null;
    let spawnId = null;
    let best = Number(localStorage.getItem('cv_voicepop_best') || 0);
    bestEl.textContent = best;

    function spawnBubble() {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vp-bubble';
      const size = 34 + Math.random() * 26;
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = Math.random() * (arena.clientWidth - size) + 'px';
      b.style.top = Math.random() * (arena.clientHeight - size) + 'px';
      b.setAttribute('aria-label', 'Pop voice bubble');
      b.addEventListener('click', () => {
        score += 1;
        scoreEl.textContent = score;
        b.remove();
      });
      arena.appendChild(b);
      setTimeout(() => b.remove(), 1800);
    }

    startBtn.addEventListener('click', () => {
      clearInterval(timerId);
      clearInterval(spawnId);
      arena.querySelectorAll('.vp-bubble').forEach(el => el.remove());
      score = 0;
      timeLeft = 30;
      scoreEl.textContent = '0';
      timeEl.textContent = '30s';
      startBtn.textContent = 'Restart';

      spawnId = setInterval(spawnBubble, 550);
      timerId = setInterval(() => {
        timeLeft -= 1;
        timeEl.textContent = timeLeft + 's';
        if (timeLeft <= 0) {
          clearInterval(timerId);
          clearInterval(spawnId);
          arena.querySelectorAll('.vp-bubble').forEach(el => el.remove());
          if (score > best) {
            best = score;
            localStorage.setItem('cv_voicepop_best', String(best));
            bestEl.textContent = best;
          }
          startBtn.textContent = 'Play Again';
        }
      }, 1000);
    });
  }

  function initScrollAndMotion() {
    const toggle = document.getElementById('motion-toggle');
    if (toggle) {
      toggle.addEventListener('click', () => {
        state.reducedMotion = !state.reducedMotion;
        document.body.classList.toggle('reduce-motion', state.reducedMotion);
        toggle.setAttribute('aria-pressed', String(state.reducedMotion));
      });
    }

    window.addEventListener('scroll', () => {
      const nav = document.querySelector('.navbar');
      if (nav) nav.classList.toggle('scrolled', window.scrollY > 30);
    });

    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && !state.reducedMotion) {
      gsap.registerPlugin(ScrollTrigger);
      gsap.from('.story-card', {
        y: 30,
        opacity: 0,
        duration: 0.7,
        stagger: 0.15,
        scrollTrigger: { trigger: '.story-grid', start: 'top 82%' }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initModal();
    initHudChips();
    initThreeScene();
    initVoicePop();
    initScrollAndMotion();
    loadFeedback();
  });
})();
