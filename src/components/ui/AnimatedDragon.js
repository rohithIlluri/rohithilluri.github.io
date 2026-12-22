import { useEffect, useRef, useState, memo } from 'react';
import { useDragon } from '../../contexts/DragonContext';

// ── Dragon geometry ──
const SEGMENTS = 36;
const HEAD_SIZE = 22;
const BODY_SPACING = 10;
const WING_SPAN = 38;

// ── Timing ──
const FLIGHT_INTERVAL = 14000;
const FLIGHT_DURATION = 7000;
const FIRE_BREATH_START = 0.15;
const FIRE_BREATH_END = 0.85;

// ── Particle pool ──
const MAX_EMBERS = 120;
const MAX_SMOKE = 40;

const AnimatedDragon = () => {
  const canvasRef = useRef(null);
  const [prefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const { updateDragon } = useDragon();
  const updateRef = useRef(updateDragon);
  updateRef.current = updateDragon;
  const animRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // ── Resize ──
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // ── State ──
    const trail = Array.from({ length: SEGMENTS }, () => ({ x: -200, y: -200 }));
    const embers = [];
    const smoke = [];

    // ── Color helpers ──
    const darkMode = () => document.documentElement.classList.contains('dark');

    const dragonRed = (alpha = 1) => `rgba(180, 30, 20, ${alpha})`;
    const dragonDarkRed = (alpha = 1) => `rgba(120, 15, 10, ${alpha})`;
    const dragonBelly = (alpha = 1) => `rgba(220, 160, 50, ${alpha})`;
    const scaleHighlight = (alpha = 1) => `rgba(230, 60, 30, ${alpha})`;

    // ── Spawn ember ──
    const spawnEmber = (x, y, vx, vy) => {
      if (embers.length >= MAX_EMBERS) embers.shift();
      embers.push({
        x, y, vx, vy,
        life: 1,
        decay: 0.008 + Math.random() * 0.015,
        size: 1.5 + Math.random() * 3,
        hue: 20 + Math.random() * 30, // orange-yellow range
      });
    };

    // ── Spawn smoke ──
    const spawnSmoke = (x, y) => {
      if (smoke.length >= MAX_SMOKE) smoke.shift();
      smoke.push({
        x, y,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.5 - Math.random() * 1,
        life: 1,
        decay: 0.006 + Math.random() * 0.008,
        size: 8 + Math.random() * 12,
      });
    };

    // ── Draw particles ──
    const drawParticles = () => {
      // Embers
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.x += e.vx;
        e.y += e.vy;
        e.vy += 0.02; // slight gravity
        e.vx *= 0.99;
        e.life -= e.decay;
        if (e.life <= 0) { embers.splice(i, 1); continue; }

        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * e.life, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${e.hue}, 100%, ${50 + (1 - e.life) * 30}%, ${e.life * 0.8})`;
        ctx.fill();

        // Glow
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size * e.life * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${e.hue}, 100%, 60%, ${e.life * 0.15})`;
        ctx.fill();
      }

      // Smoke
      for (let i = smoke.length - 1; i >= 0; i--) {
        const s = smoke[i];
        s.x += s.vx;
        s.y += s.vy;
        s.life -= s.decay;
        if (s.life <= 0) { smoke.splice(i, 1); continue; }

        const dark = darkMode();
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - s.life * 0.3), 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? `rgba(100, 80, 60, ${s.life * 0.12})`
          : `rgba(60, 40, 30, ${s.life * 0.08})`;
        ctx.fill();
      }
    };

    // ── Draw scales along body ──
    const drawScales = (x, y, radius, angle, progress, t) => {
      const scaleCount = Math.max(2, Math.floor(radius * 1.2));
      for (let s = 0; s < scaleCount; s++) {
        const scaleAngle = angle + Math.PI / 2 + (s / scaleCount) * Math.PI - Math.PI / 2;
        const sx = x + Math.cos(scaleAngle) * radius * 0.75;
        const sy = y + Math.sin(scaleAngle) * radius * 0.75;
        const scaleSize = radius * 0.35;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(scaleAngle + Math.PI);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-scaleSize * 0.5, -scaleSize, 0, -scaleSize * 1.4);
        ctx.quadraticCurveTo(scaleSize * 0.5, -scaleSize, 0, 0);
        ctx.fillStyle = scaleHighlight(0.3 + progress * 0.3);
        ctx.fill();
        ctx.restore();
      }
    };

    // ── Draw wing membrane ──
    const drawWing = (x, y, angle, wingFlap, size, mirror) => {
      const dark = darkMode();
      ctx.save();
      ctx.translate(x, y);
      const wingAngle = angle + (mirror ? -1 : 1) * (Math.PI / 2 + wingFlap);
      ctx.rotate(wingAngle);

      // Main wing membrane
      ctx.beginPath();
      ctx.moveTo(0, 0);
      // Leading edge
      ctx.lineTo(size * 0.15, -size * 0.3);
      ctx.quadraticCurveTo(size * 0.5, -size * 1.1, size * 0.8, -size * 1.6);
      // Tip
      ctx.quadraticCurveTo(size * 0.9, -size * 1.7, size * 0.7, -size * 1.5);
      // Scalloped trailing edge (bat-wing shape)
      ctx.quadraticCurveTo(size * 0.55, -size * 1.0, size * 0.45, -size * 1.2);
      ctx.quadraticCurveTo(size * 0.35, -size * 0.7, size * 0.25, -size * 0.9);
      ctx.quadraticCurveTo(size * 0.15, -size * 0.4, 0, 0);
      ctx.closePath();

      // Membrane gradient
      const grad = ctx.createLinearGradient(0, 0, size * 0.4, -size * 1.4);
      grad.addColorStop(0, dark ? 'rgba(180, 40, 30, 0.6)' : 'rgba(160, 30, 20, 0.45)');
      grad.addColorStop(0.5, dark ? 'rgba(200, 60, 40, 0.35)' : 'rgba(180, 40, 25, 0.25)');
      grad.addColorStop(1, dark ? 'rgba(150, 30, 20, 0.2)' : 'rgba(140, 25, 15, 0.15)');
      ctx.fillStyle = grad;
      ctx.fill();

      // Wing bone/veins
      ctx.strokeStyle = dark ? 'rgba(120, 20, 15, 0.5)' : 'rgba(100, 15, 10, 0.4)';
      ctx.lineWidth = 1.5;

      // Main spar
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(size * 0.4, -size * 0.8, size * 0.8, -size * 1.6);
      ctx.stroke();

      // Secondary veins
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(size * 0.1, -size * 0.15);
      ctx.quadraticCurveTo(size * 0.25, -size * 0.5, size * 0.45, -size * 1.2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size * 0.05, -size * 0.1);
      ctx.quadraticCurveTo(size * 0.15, -size * 0.35, size * 0.25, -size * 0.9);
      ctx.stroke();

      // Wing claw at tip
      ctx.beginPath();
      ctx.arc(size * 0.8, -size * 1.6, 2, 0, Math.PI * 2);
      ctx.fillStyle = dragonDarkRed(0.8);
      ctx.fill();

      ctx.restore();
    };

    // ── Draw head ──
    const drawHead = (x, y, angle, t, flightProgress) => {
      const dark = darkMode();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Neck transition
      ctx.beginPath();
      ctx.ellipse(-HEAD_SIZE * 0.3, 0, HEAD_SIZE * 0.65, HEAD_SIZE * 0.6, 0, 0, Math.PI * 2);
      ctx.fillStyle = dragonRed();
      ctx.fill();

      // Main skull
      ctx.beginPath();
      ctx.ellipse(0, 0, HEAD_SIZE * 0.9, HEAD_SIZE * 0.65, 0, 0, Math.PI * 2);
      ctx.fillStyle = dragonRed();
      ctx.fill();

      // Upper jaw / snout
      ctx.beginPath();
      ctx.moveTo(HEAD_SIZE * 0.4, -HEAD_SIZE * 0.15);
      ctx.quadraticCurveTo(HEAD_SIZE * 1.3, -HEAD_SIZE * 0.25, HEAD_SIZE * 1.5, -HEAD_SIZE * 0.05);
      ctx.quadraticCurveTo(HEAD_SIZE * 1.3, HEAD_SIZE * 0.05, HEAD_SIZE * 0.4, HEAD_SIZE * 0.05);
      ctx.closePath();
      ctx.fillStyle = dragonRed(0.95);
      ctx.fill();

      // Lower jaw (slightly open)
      const jawOpen = Math.sin(t * 3) * 0.08 + 0.08;
      ctx.beginPath();
      ctx.moveTo(HEAD_SIZE * 0.4, HEAD_SIZE * 0.1);
      ctx.quadraticCurveTo(HEAD_SIZE * 1.1, HEAD_SIZE * (0.15 + jawOpen * 2), HEAD_SIZE * 1.35, HEAD_SIZE * (0.1 + jawOpen));
      ctx.quadraticCurveTo(HEAD_SIZE * 1.1, HEAD_SIZE * 0.0, HEAD_SIZE * 0.4, HEAD_SIZE * 0.05);
      ctx.closePath();
      ctx.fillStyle = dragonDarkRed();
      ctx.fill();

      // Teeth
      const teethCount = 5;
      for (let i = 0; i < teethCount; i++) {
        const tx = HEAD_SIZE * (0.5 + i * 0.18);
        const toothSize = 3 - i * 0.3;
        // Upper teeth
        ctx.beginPath();
        ctx.moveTo(tx - 1.5, HEAD_SIZE * 0.0);
        ctx.lineTo(tx, HEAD_SIZE * 0.0 + toothSize + jawOpen * 8);
        ctx.lineTo(tx + 1.5, HEAD_SIZE * 0.0);
        ctx.fillStyle = dark ? '#f5f0e0' : '#e8e0d0';
        ctx.fill();
      }

      // Belly/chin highlight
      ctx.beginPath();
      ctx.ellipse(HEAD_SIZE * 0.1, HEAD_SIZE * 0.2, HEAD_SIZE * 0.5, HEAD_SIZE * 0.2, 0.1, 0, Math.PI * 2);
      ctx.fillStyle = dragonBelly(0.3);
      ctx.fill();

      // Eye socket
      ctx.beginPath();
      ctx.ellipse(-HEAD_SIZE * 0.05, -HEAD_SIZE * 0.3, HEAD_SIZE * 0.22, HEAD_SIZE * 0.18, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = dragonDarkRed(0.6);
      ctx.fill();

      // Eye
      ctx.beginPath();
      ctx.ellipse(-HEAD_SIZE * 0.05, -HEAD_SIZE * 0.3, HEAD_SIZE * 0.16, HEAD_SIZE * 0.14, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = dark ? '#fbbf24' : '#f59e0b';
      ctx.fill();

      // Slit pupil
      ctx.beginPath();
      ctx.ellipse(-HEAD_SIZE * 0.05, -HEAD_SIZE * 0.3, HEAD_SIZE * 0.04, HEAD_SIZE * 0.12, -0.2, 0, Math.PI * 2);
      ctx.fillStyle = '#000';
      ctx.fill();

      // Eye highlight
      ctx.beginPath();
      ctx.arc(-HEAD_SIZE * 0.1, -HEAD_SIZE * 0.35, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fill();

      // Brow ridge
      ctx.beginPath();
      ctx.moveTo(-HEAD_SIZE * 0.3, -HEAD_SIZE * 0.45);
      ctx.quadraticCurveTo(HEAD_SIZE * 0.0, -HEAD_SIZE * 0.55, HEAD_SIZE * 0.3, -HEAD_SIZE * 0.35);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = dragonDarkRed(0.7);
      ctx.stroke();

      // Horns - curved back
      const hornCurve = (startX, startY, length, curvature, thickness) => {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(
          startX - length * 0.5, startY - length * 0.8,
          startX - length * curvature, startY - length
        );
        ctx.quadraticCurveTo(
          startX - length * 0.3, startY - length * 0.7,
          startX + thickness, startY
        );
        ctx.closePath();
      };

      // Right horn (larger)
      hornCurve(-HEAD_SIZE * 0.25, -HEAD_SIZE * 0.5, HEAD_SIZE * 1.0, 0.7, 4);
      ctx.fillStyle = dark ? '#4a2020' : '#3a1515';
      ctx.fill();
      // Horn highlight
      hornCurve(-HEAD_SIZE * 0.23, -HEAD_SIZE * 0.5, HEAD_SIZE * 0.85, 0.65, 2);
      ctx.fillStyle = dark ? '#6a3030' : '#5a2525';
      ctx.fill();

      // Left horn (smaller, behind)
      hornCurve(-HEAD_SIZE * 0.35, -HEAD_SIZE * 0.4, HEAD_SIZE * 0.75, 0.8, 3);
      ctx.fillStyle = dark ? '#3a1818' : '#2a1010';
      ctx.fill();

      // Nostrils
      ctx.beginPath();
      ctx.ellipse(HEAD_SIZE * 1.3, -HEAD_SIZE * 0.12, 2.5, 1.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = dragonDarkRed(0.8);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(HEAD_SIZE * 1.25, HEAD_SIZE * 0.0, 2, 1.2, 0, 0, Math.PI * 2);
      ctx.fillStyle = dragonDarkRed(0.6);
      ctx.fill();

      // Fire breath from mouth
      if (flightProgress > FIRE_BREATH_START && flightProgress < FIRE_BREATH_END) {
        const breathIntensity = Math.sin((flightProgress - FIRE_BREATH_START) / (FIRE_BREATH_END - FIRE_BREATH_START) * Math.PI);
        const flicker = Math.sin(t * 15) * 0.3 + 0.7;
        const breathLen = 25 + breathIntensity * 35 * flicker;

        // Outer flame
        const fireGrad = ctx.createRadialGradient(
          HEAD_SIZE * 1.5, HEAD_SIZE * 0.05, 2,
          HEAD_SIZE * 1.5 + breathLen * 0.5, HEAD_SIZE * 0.05, breathLen
        );
        fireGrad.addColorStop(0, `rgba(255, 200, 50, ${0.7 * breathIntensity})`);
        fireGrad.addColorStop(0.3, `rgba(255, 100, 20, ${0.5 * breathIntensity})`);
        fireGrad.addColorStop(0.7, `rgba(200, 30, 10, ${0.3 * breathIntensity})`);
        fireGrad.addColorStop(1, `rgba(100, 10, 5, 0)`);

        ctx.beginPath();
        ctx.moveTo(HEAD_SIZE * 1.4, -HEAD_SIZE * 0.05);
        ctx.quadraticCurveTo(
          HEAD_SIZE * 1.5 + breathLen * 0.3, -breathLen * 0.2 * Math.sin(t * 8),
          HEAD_SIZE * 1.5 + breathLen, Math.sin(t * 6) * breathLen * 0.15
        );
        ctx.quadraticCurveTo(
          HEAD_SIZE * 1.5 + breathLen * 0.3, breathLen * 0.2 * Math.sin(t * 7),
          HEAD_SIZE * 1.4, HEAD_SIZE * 0.15
        );
        ctx.closePath();
        ctx.fillStyle = fireGrad;
        ctx.fill();

        // Inner bright core
        ctx.beginPath();
        ctx.moveTo(HEAD_SIZE * 1.45, 0);
        ctx.quadraticCurveTo(
          HEAD_SIZE * 1.5 + breathLen * 0.15, -breathLen * 0.05,
          HEAD_SIZE * 1.5 + breathLen * 0.5, Math.sin(t * 10) * 3
        );
        ctx.quadraticCurveTo(
          HEAD_SIZE * 1.5 + breathLen * 0.15, breathLen * 0.05,
          HEAD_SIZE * 1.45, HEAD_SIZE * 0.05
        );
        ctx.fillStyle = `rgba(255, 255, 200, ${0.4 * breathIntensity * flicker})`;
        ctx.fill();
      }

      ctx.restore();
    };

    // ── Draw body ──
    const drawBody = (segments, t, flightProgress) => {
      // Draw from tail to head so head is on top
      for (let i = segments.length - 1; i >= 1; i--) {
        const seg = segments[i];
        const prev = segments[i - 1];
        const progress = 1 - i / segments.length;
        const radius = (HEAD_SIZE * 0.55) * progress + 2.5;
        const angle = Math.atan2(seg.y - prev.y, seg.x - prev.x);

        // Main body segment
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, radius, 0, Math.PI * 2);

        // Color gradient: deep red (head) -> darker red (tail)
        const r = 180 - (1 - progress) * 60;
        const g = 30 - (1 - progress) * 15;
        const b = 20 - (1 - progress) * 10;
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();

        // Belly stripe (lighter underside)
        ctx.beginPath();
        ctx.ellipse(seg.x, seg.y + radius * 0.3, radius * 0.6, radius * 0.35, angle, 0, Math.PI);
        ctx.fillStyle = dragonBelly(0.25 + progress * 0.15);
        ctx.fill();

        // Scales
        if (i % 2 === 0 && radius > 4) {
          drawScales(seg.x, seg.y, radius, angle, progress, t);
        }

        // Dorsal spines
        if (i % 3 === 0 && i < segments.length - 5 && i > 2) {
          const spineHeight = radius * (0.6 + Math.sin(t * 3 + i * 0.4) * 0.2);
          ctx.save();
          ctx.translate(seg.x, seg.y);
          ctx.rotate(angle);

          // Spine base
          ctx.beginPath();
          ctx.moveTo(-radius * 0.15, -radius * 0.9);
          ctx.lineTo(0, -radius - spineHeight);
          ctx.lineTo(radius * 0.15, -radius * 0.9);
          ctx.closePath();
          ctx.fillStyle = dragonDarkRed(0.8);
          ctx.fill();

          // Spine highlight edge
          ctx.beginPath();
          ctx.moveTo(0, -radius - spineHeight);
          ctx.lineTo(radius * 0.08, -radius * 0.95);
          ctx.lineWidth = 0.5;
          ctx.strokeStyle = scaleHighlight(0.4);
          ctx.stroke();

          ctx.restore();
        }

        // Wings at segments 5-6
        if (i === 5 || i === 6) {
          const wingFlap = Math.sin(t * 5 + i * 0.3) * 0.5;
          const wingSize = WING_SPAN * (0.6 + progress * 0.4);
          drawWing(seg.x, seg.y, angle, wingFlap, wingSize, i === 6);
        }

        // Emit embers from body near head
        if (i < 6 && Math.random() < 0.08 && flightProgress > 0.05 && flightProgress < 0.95) {
          spawnEmber(
            seg.x + (Math.random() - 0.5) * radius * 2,
            seg.y + (Math.random() - 0.5) * radius * 2,
            (Math.random() - 0.5) * 2,
            -Math.random() * 2 - 0.5
          );
        }
      }

      // Tail tip with barb
      const tail1 = segments[segments.length - 1];
      const tail2 = segments[segments.length - 2];
      if (tail1 && tail2) {
        const tailAngle = Math.atan2(tail1.y - tail2.y, tail1.x - tail2.x);
        ctx.save();
        ctx.translate(tail1.x, tail1.y);
        ctx.rotate(tailAngle);

        // Arrow/spade tail tip
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -7);
        ctx.quadraticCurveTo(2, 0, -4, 7);
        ctx.closePath();
        ctx.fillStyle = dragonDarkRed();
        ctx.fill();

        ctx.restore();
      }
    };

    // ── Generate flight path ──
    const generatePath = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const fromLeft = Math.random() > 0.5;
      return {
        startX: fromLeft ? -100 : w + 100,
        endX: fromLeft ? w + 100 : -100,
        centerY: h * (0.15 + Math.random() * 0.55),
        amplitude: 40 + Math.random() * 120,
        frequency: 1.2 + Math.random() * 1.8,
      };
    };

    // ── Flight animation ──
    const startFlight = () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      const path = generatePath();
      const startTime = performance.now();

      for (const seg of trail) {
        seg.x = path.startX;
        seg.y = path.centerY;
      }

      const animate = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / FLIGHT_DURATION, 1);
        const eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const t = elapsed / 1000;

        const headX = path.startX + (path.endX - path.startX) * eased;
        const headY = path.centerY + Math.sin(progress * Math.PI * path.frequency) * path.amplitude;

        // Update trail with smooth following
        trail[0].x = headX;
        trail[0].y = headY;
        for (let i = 1; i < trail.length; i++) {
          const dx = trail[i].x - trail[i - 1].x;
          const dy = trail[i].y - trail[i - 1].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > BODY_SPACING) {
            const ratio = BODY_SPACING / dist;
            trail[i].x = trail[i - 1].x + dx * ratio;
            trail[i].y = trail[i - 1].y + dy * ratio;
          }
        }

        // Report position for pretext obstacle
        const visible = progress > 0.02 && progress < 0.98;
        if (updateRef.current) {
          updateRef.current(headX, headY, visible);
        }

        // Fire breath embers
        if (progress > FIRE_BREATH_START && progress < FIRE_BREATH_END && Math.random() < 0.4) {
          const headAngle = Math.atan2(trail[0].y - trail[1].y, trail[0].x - trail[1].x);
          const fireX = headX + Math.cos(headAngle) * HEAD_SIZE * 1.8;
          const fireY = headY + Math.sin(headAngle) * HEAD_SIZE * 1.8;
          spawnEmber(
            fireX, fireY,
            Math.cos(headAngle) * (3 + Math.random() * 4),
            Math.sin(headAngle) * (3 + Math.random() * 4) + (Math.random() - 0.5) * 3
          );
          if (Math.random() < 0.15) {
            spawnSmoke(fireX + (Math.random() - 0.5) * 15, fireY + (Math.random() - 0.5) * 15);
          }
        }

        // Smoke from body
        if (visible && Math.random() < 0.05) {
          const smokeIdx = 3 + Math.floor(Math.random() * 5);
          if (trail[smokeIdx]) {
            spawnSmoke(trail[smokeIdx].x, trail[smokeIdx].y - 10);
          }
        }

        // ── Render ──
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

        // Always draw particles (they linger after dragon passes)
        drawParticles();

        if (visible) {
          // Ambient glow under dragon
          ctx.save();
          const glowGrad = ctx.createRadialGradient(headX, headY, 5, headX, headY, 60);
          glowGrad.addColorStop(0, 'rgba(255, 60, 20, 0.08)');
          glowGrad.addColorStop(1, 'rgba(255, 60, 20, 0)');
          ctx.fillStyle = glowGrad;
          ctx.beginPath();
          ctx.arc(headX, headY, 60, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          const headAngle = Math.atan2(trail[0].y - trail[1].y, trail[0].x - trail[1].x);
          drawBody(trail, t, progress);
          drawHead(trail[0].x, trail[0].y, headAngle, t, progress);
        }

        if (progress < 1 || embers.length > 0 || smoke.length > 0) {
          animRef.current = requestAnimationFrame(animate);
        } else {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          if (updateRef.current) updateRef.current(0, 0, false);
          animRef.current = null;
        }
      };

      animRef.current = requestAnimationFrame(animate);
    };

    // Start flights
    const initialTimeout = setTimeout(() => {
      startFlight();
      timerRef.current = setInterval(startFlight, FLIGHT_INTERVAL);
    }, 2500);

    return () => {
      clearTimeout(initialTimeout);
      if (timerRef.current) clearInterval(timerRef.current);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 50 }}
      aria-hidden="true"
    />
  );
};

export default memo(AnimatedDragon);
