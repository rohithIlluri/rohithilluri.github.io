import React, { memo, useRef, useMemo } from 'react';
import { useContainerWidth, usePretextObstacleFlow } from '../../hooks/usePretext';
import { useCursor } from '../../contexts/CursorContext';
import { useDragon } from '../../contexts/DragonContext';
import PretextRenderer from './PretextRenderer';

const BLOB_SIZE = 80;
const DRAGON_SIZE = 100;

/**
 * Drop-in replacement for <p> that reflows text around
 * the cursor blob and dragon using pretext.
 */
const FlowingText = ({
  children,
  className = '',
  font = '14px Inter, sans-serif',
  lineHeight = 22,
}) => {
  const ref = useRef(null);
  const width = useContainerWidth(ref);
  const cursor = useCursor();
  const dragon = useDragon();

  const text = typeof children === 'string' ? children : '';

  const obstacles = useMemo(() => {
    const obs = [];
    if (cursor.isDesktop && cursor.isVisible && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const relX = cursor.x - rect.left - BLOB_SIZE / 2;
      const relY = cursor.y - rect.top - BLOB_SIZE / 2;
      if (relX > -BLOB_SIZE && relX < width + BLOB_SIZE &&
          relY > -BLOB_SIZE && relY < 200) {
        obs.push({
          x: Math.max(0, relX),
          y: Math.max(0, relY),
          width: BLOB_SIZE,
          height: BLOB_SIZE,
        });
      }
    }
    if (dragon && dragon.visible && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      const relX = dragon.x - rect.left - DRAGON_SIZE / 2;
      const relY = dragon.y - rect.top - DRAGON_SIZE / 2;
      if (relX > -DRAGON_SIZE && relX < width + DRAGON_SIZE &&
          relY > -DRAGON_SIZE && relY < 200) {
        obs.push({
          x: Math.max(0, relX),
          y: Math.max(0, relY),
          width: DRAGON_SIZE,
          height: DRAGON_SIZE,
        });
      }
    }
    return obs;
  }, [cursor, dragon, width]);

  const flowLines = usePretextObstacleFlow(text, font, obstacles, width, lineHeight);

  if (!text) {
    return <p ref={ref} className={className}>{children}</p>;
  }

  return (
    <div ref={ref} className={className} style={{ minHeight: lineHeight }}>
      {flowLines.length > 0 ? (
        <PretextRenderer
          lines={flowLines}
          lineHeight={lineHeight}
          textClassName="inline-block"
        />
      ) : (
        <p>{text}</p>
      )}
    </div>
  );
};

export default memo(FlowingText);
