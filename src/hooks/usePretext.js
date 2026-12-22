import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  prepare,
  prepareWithSegments,
  layout,
  layoutWithLines,
  layoutNextLine,
} from '@chenglou/pretext';

/**
 * Track a container's width via ResizeObserver.
 * Returns the current content width (debounced to one frame).
 */
export function useContainerWidth(ref) {
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let rafId = null;
    const observer = new ResizeObserver((entries) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const entry = entries[0];
        if (entry) {
          setWidth(entry.contentRect.width);
        }
      });
    });

    observer.observe(el);
    // Set initial width
    setWidth(el.getBoundingClientRect().width);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [ref]);

  return width;
}

/**
 * Hook to wait for a font to be loaded before calling prepare().
 * Returns true once the font is ready.
 */
function useFontReady(font) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; };
  }, [font]);

  return ready;
}

/**
 * Simple height/lineCount measurement.
 * Memoizes prepare() by [text, font], runs layout() on width/lineHeight changes.
 */
export function usePretextMeasure(text, font, maxWidth, lineHeight) {
  const fontReady = useFontReady(font);

  const prepared = useMemo(() => {
    if (!fontReady || !text) return null;
    return prepare(text, font);
  }, [text, font, fontReady]);

  const result = useMemo(() => {
    if (!prepared || maxWidth <= 0) return { height: 0, lineCount: 0 };
    return layout(prepared, maxWidth, lineHeight);
  }, [prepared, maxWidth, lineHeight]);

  return result;
}

/**
 * Get individual lines with text and width.
 * Memoizes prepareWithSegments() by [text, font].
 */
export function usePretextLines(text, font, maxWidth, lineHeight) {
  const fontReady = useFontReady(font);

  const prepared = useMemo(() => {
    if (!fontReady || !text) return null;
    return prepareWithSegments(text, font);
  }, [text, font, fontReady]);

  const result = useMemo(() => {
    if (!prepared || maxWidth <= 0) return { lines: [], height: 0, lineCount: 0 };
    return layoutWithLines(prepared, maxWidth, lineHeight);
  }, [prepared, maxWidth, lineHeight]);

  return result;
}

/**
 * Flow text around rectangular obstacles.
 * Uses layoutNextLine() in a loop, adjusting available width per line.
 *
 * @param {string} text
 * @param {string} font
 * @param {Array<{x: number, y: number, width: number, height: number}>} obstacles
 * @param {number} columnWidth - full container width
 * @param {number} lineHeight
 * @returns {Array<{text: string, x: number, y: number, width: number}>}
 */
export function usePretextObstacleFlow(text, font, obstacles, columnWidth, lineHeight) {
  const fontReady = useFontReady(font);

  const prepared = useMemo(() => {
    if (!fontReady || !text) return null;
    return prepareWithSegments(text, font);
  }, [text, font, fontReady]);

  const lines = useMemo(() => {
    if (!prepared || columnWidth <= 0) return [];

    const result = [];
    let cursor = { segmentIndex: 0, graphemeIndex: 0 };
    let y = 0;
    const maxIterations = 200; // safety limit

    for (let i = 0; i < maxIterations; i++) {
      // Calculate available width at this y position by subtracting obstacles
      let availableWidth = columnWidth;
      let xOffset = 0;

      for (const obs of obstacles) {
        // Check if this line vertically overlaps the obstacle
        if (y + lineHeight > obs.y && y < obs.y + obs.height) {
          // Obstacle is on the left side — text shifts right
          if (obs.x <= columnWidth / 2) {
            const obstacleRight = obs.x + obs.width;
            if (obstacleRight > xOffset) {
              availableWidth -= (obstacleRight - xOffset);
              xOffset = obstacleRight;
            }
          } else {
            // Obstacle on the right — reduce available width
            availableWidth = Math.min(availableWidth, obs.x - xOffset);
          }
        }
      }

      // Ensure minimum width to avoid infinite loops
      availableWidth = Math.max(availableWidth, 40);

      const line = layoutNextLine(prepared, cursor, availableWidth);
      if (line === null) break;

      result.push({
        text: line.text,
        x: xOffset,
        y,
        width: line.width,
      });

      cursor = line.end;
      y += lineHeight;
    }

    return result;
  }, [prepared, obstacles, columnWidth, lineHeight]);

  return lines;
}

/**
 * Helper to get an element's rect relative to a parent container.
 */
export function useElementRect(ref, containerRef) {
  const [rect, setRect] = useState(null);

  const updateRect = useCallback(() => {
    const el = ref.current;
    const container = containerRef?.current;
    if (!el) return;

    const elRect = el.getBoundingClientRect();
    if (container) {
      const containerRect = container.getBoundingClientRect();
      setRect({
        x: elRect.left - containerRect.left,
        y: elRect.top - containerRect.top,
        width: elRect.width,
        height: elRect.height,
      });
    } else {
      setRect({
        x: elRect.left,
        y: elRect.top,
        width: elRect.width,
        height: elRect.height,
      });
    }
  }, [ref, containerRef]);

  useEffect(() => {
    updateRect();
    const observer = new ResizeObserver(updateRect);
    if (ref.current) observer.observe(ref.current);
    if (containerRef?.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [ref, containerRef, updateRect]);

  return rect;
}
