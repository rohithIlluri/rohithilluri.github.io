import React, { memo, useRef, useEffect, useState, useCallback } from 'react';

const SPRING_STIFFNESS = 0.08;
const SPRING_DAMPING = 0.7;
const SCATTER_FORCE = 200;
const ASSEMBLE_DELAY = 300; // ms before particles start converging

/**
 * Canvas-based text that assembles from scattered particles.
 * On hover, particles scatter and reassemble.
 */
const TextParticles = ({ text, font = '32px "JetBrains Mono", ui-monospace, monospace', className = '', dark = false }) => {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const isHoveredRef = useRef(false);
  const animFrameRef = useRef(null);
  const [prefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const handleMouseEnter = useCallback(() => {
    isHoveredRef.current = true;
    // Apply scatter force
    for (const p of particlesRef.current) {
      const angle = Math.random() * Math.PI * 2;
      p.vx += Math.cos(angle) * SCATTER_FORCE;
      p.vy += Math.sin(angle) * SCATTER_FORCE;
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    isHoveredRef.current = false;
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    document.fonts.ready.then(() => {
      const dpr = window.devicePixelRatio || 1;
      ctx.font = font;

      // Measure each character and compute target positions
      const chars = [...text];
      const fontSize = parseInt(font, 10) || 32;
      const padding = 8;
      let totalWidth = 0;
      const targets = [];

      for (const ch of chars) {
        const w = ctx.measureText(ch).width;
        targets.push({
          char: ch,
          targetX: totalWidth,
          targetY: padding + fontSize,
          width: w,
        });
        totalWidth += w;
      }

      const canvasWidth = totalWidth + padding * 2;
      const canvasHeight = fontSize + padding * 2 + 8;

      canvas.width = Math.ceil(canvasWidth * dpr);
      canvas.height = Math.ceil(canvasHeight * dpr);
      canvas.style.width = `${Math.ceil(canvasWidth)}px`;
      canvas.style.height = `${canvasHeight}px`;
      ctx.scale(dpr, dpr);

      // Initialize particles at random positions
      particlesRef.current = targets.map(t => ({
        ...t,
        x: t.targetX + (Math.random() - 0.5) * canvasWidth * 2,
        y: t.targetY + (Math.random() - 0.5) * canvasHeight * 3,
        vx: 0,
        vy: 0,
        opacity: 0,
      }));

      const startTime = performance.now();
      const textColor = dark ? '#ffffff' : '#000000';

      const animate = (now) => {
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        ctx.font = font;
        ctx.textBaseline = 'alphabetic';

        let allSettled = true;

        for (const p of particlesRef.current) {
          // Fade in
          if (elapsed > ASSEMBLE_DELAY) {
            p.opacity = Math.min(p.opacity + 0.05, 1);
          }

          // Spring toward target
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const ax = dx * SPRING_STIFFNESS;
          const ay = dy * SPRING_STIFFNESS;

          p.vx = (p.vx + ax) * SPRING_DAMPING;
          p.vy = (p.vy + ay) * SPRING_DAMPING;
          p.x += p.vx;
          p.y += p.vy;

          // Check if particle has settled
          if (Math.abs(p.vx) > 0.1 || Math.abs(p.vy) > 0.1 ||
              Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5 ||
              p.opacity < 1) {
            allSettled = false;
          }

          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = textColor;
          ctx.fillText(p.char, p.x, p.y);
        }

        ctx.globalAlpha = 1;

        // Keep animating if not settled or if hovered
        if (!allSettled || isHoveredRef.current) {
          animFrameRef.current = requestAnimationFrame(animate);
        } else {
          // Final clean render at target positions
          ctx.clearRect(0, 0, canvasWidth, canvasHeight);
          ctx.font = font;
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = textColor;
          for (const p of particlesRef.current) {
            ctx.fillText(p.char, p.targetX, p.targetY);
            p.x = p.targetX;
            p.y = p.targetY;
          }
          animFrameRef.current = null;
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    });

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [text, font, dark, prefersReducedMotion]);

  // Restart animation on hover scatter
  useEffect(() => {
    if (prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onEnter = () => {
      handleMouseEnter();
      // Restart animation loop if it stopped
      if (!animFrameRef.current) {
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const canvasWidth = canvas.width / dpr;
        const canvasHeight = canvas.height / dpr;
        const textColor = dark ? '#ffffff' : '#000000';

        const animate = () => {
          ctx.clearRect(0, 0, canvasWidth, canvasHeight);
          ctx.font = font;
          ctx.textBaseline = 'alphabetic';

          let allSettled = true;
          for (const p of particlesRef.current) {
            const dx = p.targetX - p.x;
            const dy = p.targetY - p.y;
            p.vx = (p.vx + dx * SPRING_STIFFNESS) * SPRING_DAMPING;
            p.vy = (p.vy + dy * SPRING_STIFFNESS) * SPRING_DAMPING;
            p.x += p.vx;
            p.y += p.vy;

            if (Math.abs(p.vx) > 0.1 || Math.abs(p.vy) > 0.1 ||
                Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
              allSettled = false;
            }

            ctx.fillStyle = textColor;
            ctx.fillText(p.char, p.x, p.y);
          }

          if (!allSettled || isHoveredRef.current) {
            animFrameRef.current = requestAnimationFrame(animate);
          } else {
            ctx.clearRect(0, 0, canvasWidth, canvasHeight);
            ctx.fillStyle = textColor;
            for (const p of particlesRef.current) {
              ctx.fillText(p.char, p.targetX, p.targetY);
              p.x = p.targetX;
              p.y = p.targetY;
            }
            animFrameRef.current = null;
          }
        };

        animFrameRef.current = requestAnimationFrame(animate);
      }
    };

    canvas.addEventListener('mouseenter', onEnter);
    canvas.addEventListener('mouseleave', handleMouseLeave);
    return () => {
      canvas.removeEventListener('mouseenter', onEnter);
      canvas.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [font, dark, prefersReducedMotion, handleMouseEnter, handleMouseLeave]);

  if (prefersReducedMotion) {
    return (
      <span className={className}>{text}</span>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={`cursor-pointer ${className}`}
      aria-label={text}
      role="img"
    />
  );
};

export default memo(TextParticles);
