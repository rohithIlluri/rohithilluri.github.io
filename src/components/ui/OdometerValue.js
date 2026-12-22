import React, { memo, useRef, useEffect, useState } from 'react';
import { prepare, layout } from '@chenglou/pretext';

const DIGITS = '0123456789';
const ANIMATION_DURATION = 1200; // ms

/**
 * Canvas-based odometer that scrolls digits into place.
 * Non-digit characters render statically.
 */
const OdometerValue = ({ value, font = '14px "JetBrains Mono", ui-monospace, monospace', dark = false }) => {
  const canvasRef = useRef(null);
  const [prefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Wait for font
    document.fonts.ready.then(() => {
      ctx.font = font;
      const dpr = window.devicePixelRatio || 1;

      // Measure each character width
      const chars = [...value];
      const charWidths = chars.map(c => ctx.measureText(c).width);
      const totalWidth = charWidths.reduce((a, b) => a + b, 0);
      const charHeight = parseInt(font, 10) || 14;
      const padding = 4;
      const canvasHeight = charHeight + padding * 2;

      canvas.width = Math.ceil(totalWidth * dpr) + 2;
      canvas.height = Math.ceil(canvasHeight * dpr);
      canvas.style.width = `${Math.ceil(totalWidth) + 1}px`;
      canvas.style.height = `${canvasHeight}px`;

      ctx.scale(dpr, dpr);
      ctx.font = font;
      ctx.textBaseline = 'middle';

      const textColor = dark ? '#e2e8f0' : '#000000'; // slate-200 / black

      if (prefersReducedMotion) {
        // Static render
        ctx.fillStyle = textColor;
        let x = 0;
        for (let i = 0; i < chars.length; i++) {
          ctx.fillText(chars[i], x, canvasHeight / 2);
          x += charWidths[i];
        }
        return;
      }

      // Animate digits
      const startTime = performance.now();

      const animate = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
        // Ease out cubic
        const eased = 1 - Math.pow(1 - progress, 3);

        ctx.clearRect(0, 0, canvas.width / dpr + 1, canvasHeight);
        ctx.font = font;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = textColor;

        let x = 0;
        for (let i = 0; i < chars.length; i++) {
          const ch = chars[i];
          const digitIndex = DIGITS.indexOf(ch);

          if (digitIndex >= 0) {
            // Animate this digit — scroll through digits before landing
            const totalScroll = digitIndex + 10; // scroll through full set + target
            const currentScroll = eased * totalScroll;
            const currentDigit = Math.floor(currentScroll) % 10;
            const fraction = currentScroll - Math.floor(currentScroll);

            // Save clip region for this character cell
            ctx.save();
            ctx.beginPath();
            ctx.rect(x - 1, 0, charWidths[i] + 2, canvasHeight);
            ctx.clip();

            if (progress >= 1) {
              // Final state — render exact digit
              ctx.fillText(ch, x, canvasHeight / 2);
            } else {
              // Scrolling — show current and next digit
              const yOffset = fraction * charHeight;
              ctx.fillText(DIGITS[currentDigit], x, canvasHeight / 2 - yOffset);
              ctx.fillText(DIGITS[(currentDigit + 1) % 10], x, canvasHeight / 2 - yOffset + charHeight);
            }

            ctx.restore();
          } else {
            // Static character (space, letters, etc.)
            ctx.globalAlpha = eased;
            ctx.fillText(ch, x, canvasHeight / 2);
            ctx.globalAlpha = 1;
          }

          x += charWidths[i];
        }

        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };

      requestAnimationFrame(animate);
    });
  }, [value, font, dark, prefersReducedMotion]);

  // Fallback text for before canvas renders
  return (
    <canvas
      ref={canvasRef}
      aria-label={value}
      role="img"
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    />
  );
};

export default memo(OdometerValue);
