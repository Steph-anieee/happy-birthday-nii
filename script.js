    // ============================= Audio & Launch =============================
    const startScreen = document.getElementById('start-screen');
    const audio = document.getElementById('audio');
    audio.preload = 'auto';
    audio.load();

    let experienceStarted = false;
    function unlockAudioAndStart() {
      if (experienceStarted) return;
      experienceStarted = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(err => console.log("Audio autoplay issue:", err));
      }
      startScreen.classList.add('hidden');
    }
    startScreen.addEventListener('touchend', (e) => {
      e.preventDefault();
      unlockAudioAndStart();
    }, { passive: false });
    startScreen.addEventListener('click', unlockAudioAndStart);

    const isMobile = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || window.innerWidth <= 820;

    // ============================= Message Popup =============================
    const letterOverlay = document.getElementById('love-letter-overlay');
    const letterClose = document.getElementById('love-letter-close');
    function openLetter() { letterOverlay.classList.add('visible'); }
    function closeLetter() { letterOverlay.classList.remove('visible'); }
    letterClose.addEventListener('click', closeLetter);
    letterOverlay.addEventListener('click', (e) => { if (e.target === letterOverlay) closeLetter(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLetter(); });

    // ============================= Three.js Setup =============================
    const canvas = document.getElementById('c');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(innerWidth, innerHeight);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 5000);

    let rotX = 0.2;
    let rotY = 0;
    let targetDist = 400, currentDist = 400;

    function makeDotTexture() {
      const size = 64;
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const ctx = c.getContext('2d');
      const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      grad.addColorStop(0.0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.55, 'rgba(255,255,255,1)');
      grad.addColorStop(0.85, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1.0, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      return new THREE.CanvasTexture(c);
    }
    const dotTexture = makeDotTexture();

    // Background Stars
    (function makeStars(count = isMobile ? 1400 : 2200, spread = 3000) {
      const g = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const r = spread * (0.3 + Math.random() * 0.7);
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(2 * Math.random() - 1);
        pos[i * 3 + 0] = r * Math.sin(ph) * Math.cos(th);
        pos[i * 3 + 1] = r * Math.cos(ph);
        pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({
        size: 2.2,
        sizeAttenuation: false,
        map: dotTexture,
        transparent: true,
        alphaTest: 0.01,
        depthWrite: false,
        opacity: 0.9,
        color: 0xe6f2ff
      })));
    })();

    // Main Interactive Group
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // ============================= Heart Particles =============================
    function heartCurve(t) {
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return { x, y };
    }

    const HEART_SCALE = 3.2;
    const HEART_THICKNESS = 3.4;
    const HEART_DEPTH = 8.5;
    const HEART_Y_OFFSET = 6;

    const heartPoints = [];
    const HEART_COUNT = isMobile ? 4400 : 5800;
    for (let i = 0; i < HEART_COUNT; i++) {
      const t = Math.random() * Math.PI * 2;
      const p0 = heartCurve(t);
      const p1 = heartCurve(t + 0.001);
      const tx = p1.x - p0.x, ty = p1.y - p0.y;
      const tLen = Math.hypot(tx, ty) || 1;
      const nx = -ty / tLen, ny = tx / tLen;
      const offset = (Math.random() - 0.5) * HEART_THICKNESS;

      const rawX = p0.x + nx * offset;
      const rawY = p0.y + ny * offset + HEART_Y_OFFSET;

      heartPoints.push(new THREE.Vector3(
        rawX * HEART_SCALE,
        rawY * HEART_SCALE,
        (Math.random() - 0.5) * HEART_DEPTH
      ));
    }
    const heartGeom = new THREE.BufferGeometry().setFromPoints(heartPoints);
    const heartMat = new THREE.PointsMaterial({
      color: 0x00aaff,
      size: 1.2,
      map: dotTexture,
      transparent: true,
      alphaTest: 0.01,
      depthWrite: false,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    const heart = new THREE.Points(heartGeom, heartMat);
    mainGroup.add(heart);

    // ============================= Galaxy Spiral =============================
    const spiralPoints = [];
    const arms = 4;
    const SPIRAL_COUNT = isMobile ? 3400 : 5200;
    for (let i = 0; i < SPIRAL_COUNT; i++) {
      const r = Math.random() * 250;
      const armIndex = Math.floor(Math.random() * arms);
      const theta = (armIndex * Math.PI * 2 / arms) + (r * 0.02) + (Math.random() * 0.4 - 0.2);
      const sx = Math.cos(theta) * r;
      const sz = Math.sin(theta) * r;
      const sy = -35 - (r * 0.4) + (Math.random() * 8 - 4);
      spiralPoints.push(new THREE.Vector3(sx, sy, sz));
    }
    const spiralGeom = new THREE.BufferGeometry().setFromPoints(spiralPoints);
    const spiralMat = new THREE.PointsMaterial({
      color: 0x0088ff,
      size: 1.2,
      map: dotTexture,
      transparent: true,
      alphaTest: 0.01,
      depthWrite: false,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    const spiral = new THREE.Points(spiralGeom, spiralMat);
    mainGroup.add(spiral);

    // 3D Floating Text Sprites
    const DUST_INNER_R = 150;
    const DUST_OUTER_R = 380;
    const WORDS = [];
    const baseWords = [
      'Happy Birthday, Nii! 🎉',
      'Best Brother Ever 🔥',
      'Keep Shining Bright ✨',
      'Always Got Your Back 🤜🤛',
      'To Big Dreams & Success 🚀',
      'Level Up Year! 🎮',
      'Stay Awesome, Yorsin 🌟',
      'Cheers to You! 🥂',
      'The Ultimate Sidekick 🦸',
      'Best Little Bro Ever ✨',
      'Chief Annoyance Officer 👑',
      'Partner in Crime 🤜🤛'
    ]
    const PHRASE_REPEAT = isMobile ? 11 : 16;
    for (let i = 0; i < PHRASE_REPEAT; i++) { WORDS.push(...baseWords); }

    function makeTextTexture(text, color) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
      const ctx = c.getContext('2d'); ctx.clearRect(0, 0, c.width, c.height);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let fontSize = 50;
      ctx.font = `700 ${fontSize}px "Playfair Display", serif`;
      while (ctx.measureText(text).width > c.width - 50 && fontSize > 26) {
        fontSize -= 2;
        ctx.font = `700 ${fontSize}px "Playfair Display", serif`;
      }
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = color; ctx.shadowBlur = 25;
      ctx.fillText(text, c.width / 2, c.height / 2);
      return new THREE.CanvasTexture(c);
    }
    const COLORS = ['#3399ff', '#00ffff', '#99ccff', '#00aaff', '#66b2ff', '#80e5ff', '#b3e0ff', '#0088ff', '#4da6ff'];
    const textGroup = new THREE.Group(); mainGroup.add(textGroup);

    document.fonts.ready.then(() => {
      for (let i = 0; i < WORDS.length; i++) {
        const tex = makeTextTexture(WORDS[i], COLORS[i % COLORS.length]);
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.01 });
        const sp = new THREE.Sprite(mat);
        sp.scale.set(98, 12.25, 1);
        const phi = Math.acos(2 * Math.random() - 1); const theta = Math.random() * Math.PI * 2;
        const r = DUST_INNER_R + Math.random() * (DUST_OUTER_R - DUST_INNER_R - 30);
        sp.position.set(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
        sp.userData = { phi: phi, theta: theta, radius: r, speed: 0.001 + Math.random() * 0.001 };
        textGroup.add(sp);
      }
    });

    // ============================= 3D Clickable Letter Mesh =============================
    function makeScrollTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      ctx.font = '76px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#00ffff';
      ctx.fillText('📜', 64, 64);
      return new THREE.CanvasTexture(c);
    }

    const letterGeo = new THREE.PlaneGeometry(16, 16);
    const letterMat = new THREE.MeshBasicMaterial({
      map: makeScrollTexture(),
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide
    });
    const letterMesh = new THREE.Mesh(letterGeo, letterMat);
    letterMesh.position.set(0, HEART_Y_OFFSET * HEART_SCALE * 0.55, 0);
    mainGroup.add(letterMesh);

    class LetterNode {
      constructor(mesh) {
        this.mesh = mesh;
        this.screenPos = { x: 0, y: 0, scale: 1 };
      }

      update(camera) {
        const worldPos = new THREE.Vector3();
        this.mesh.getWorldPosition(worldPos);
        const vector = worldPos.project(camera);

        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        this.screenPos.x = (vector.x * cx) + cx;
        this.screenPos.y = -(vector.y * cy) + cy;

        const distance = camera.position.distanceTo(worldPos);
        this.screenPos.scale = Math.max(0.4, 400 / distance);
      }

      isClicked(mx, my) {
        const dist = Math.hypot(mx - this.screenPos.x, my - this.screenPos.y);
        return dist < (16 * this.screenPos.scale * 1.5);
      }
    }

    const letterNode = new LetterNode(letterMesh);

    // ============================= Controls (Cursor & Touch) =============================
    let isDragging = false, prevX = 0, prevY = 0;
    let pointerDownTime = 0;
    let pointerDownX = 0, pointerDownY = 0;

    function onPointerDown(clientX, clientY) {
      isDragging = true;
      prevX = clientX;
      prevY = clientY;
      pointerDownTime = Date.now();
      pointerDownX = clientX;
      pointerDownY = clientY;
    }

    function onPointerMove(clientX, clientY) {
      if (!isDragging) return;
      const dx = clientX - prevX;
      const dy = clientY - prevY;
      rotY += dx * 0.005;
      rotX += dy * 0.005;
      rotX = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, rotX));
      prevX = clientX;
      prevY = clientY;
    }

    function onPointerUp(clientX, clientY) {
      isDragging = false;
      const distMoved = Math.hypot(clientX - pointerDownX, clientY - pointerDownY);
      const timeElapsed = Date.now() - pointerDownTime;
      if (timeElapsed < 300 && distMoved < 10) {
        if (letterNode.isClicked(clientX, clientY)) {
          openLetter();
        }
      }
    }

    window.addEventListener('mousedown', e => onPointerDown(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => onPointerMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', e => onPointerUp(e.clientX, e.clientY));

    window.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    window.addEventListener('touchmove', e => {
      if (e.touches.length === 1) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
    window.addEventListener('touchend', e => {
      if (e.changedTouches.length === 1) {
        onPointerUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    });

    window.addEventListener('wheel', e => {
      targetDist += e.deltaY * 0.2;
      targetDist = Math.max(150, Math.min(1000, targetDist));
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    camera.position.z = 400;

    // ============================= Animation Loop =============================
    function animate() {
      requestAnimationFrame(animate);

      if (!isDragging) {
        rotY += 0.003;
      }

      mainGroup.rotation.y = rotY;
      mainGroup.rotation.x = rotX;

      heart.rotation.y += 0.003;
      spiral.rotation.y += 0.002;

      letterMesh.quaternion.copy(camera.quaternion);

      currentDist += (targetDist - currentDist) * 0.05;
      camera.position.z = currentDist;

      textGroup.children.forEach(sp => {
        sp.userData.theta += sp.userData.speed;
        const r = sp.userData.radius;
        const phi = sp.userData.phi;
        sp.position.set(
          r * Math.sin(phi) * Math.cos(sp.userData.theta),
          r * Math.cos(phi),
          r * Math.sin(phi) * Math.sin(sp.userData.theta)
        );
      });

      renderer.render(scene, camera);
      letterNode.update(camera);
    }

    animate();
