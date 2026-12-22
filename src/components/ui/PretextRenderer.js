import React, { memo } from 'react';

/**
 * Renders pretext line data as absolutely-positioned spans.
 * Each line is positioned at its computed {x, y} coordinates.
 *
 * @param {Array<{text: string, x: number, y: number, width: number}>} lines
 * @param {number} lineHeight
 * @param {string} className - container className
 * @param {string} textClassName - per-line span className
 * @param {function} renderLine - optional render prop (line, index) => ReactNode
 */
const PretextRenderer = ({ lines, lineHeight, className = '', textClassName = '', renderLine }) => {
  if (!lines || lines.length === 0) return null;

  // Calculate container height from the last line
  const lastLine = lines[lines.length - 1];
  const containerHeight = lastLine.y + lineHeight;

  return (
    <div
      className={className}
      style={{ position: 'relative', height: containerHeight }}
    >
      {lines.map((line, i) => {
        if (renderLine) {
          return renderLine(line, i);
        }
        return (
          <span
            key={i}
            className={textClassName}
            style={{
              position: 'absolute',
              left: line.x,
              top: line.y,
              whiteSpace: 'nowrap',
            }}
          >
            {line.text}
          </span>
        );
      })}
    </div>
  );
};

export default memo(PretextRenderer);
