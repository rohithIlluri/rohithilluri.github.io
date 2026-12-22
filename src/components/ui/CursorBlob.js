import { useCursor } from '../../contexts/CursorContext';

const CursorBlob = () => {
  const { x, y, isDesktop, isVisible } = useCursor();

  if (!isDesktop || !isVisible) return null;

  return (
    <div
      className="fixed pointer-events-none z-0 transition-opacity duration-300"
      style={{
        left: x - 75,
        top: y - 75,
        width: 150,
        height: 150,
        opacity: isVisible ? 1 : 0,
      }}
      aria-hidden="true"
    >
      <div
        className="w-full h-full rounded-full blur-xl"
        style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.3), rgba(139, 92, 246, 0.3), rgba(236, 72, 153, 0.25))',
        }}
      />
    </div>
  );
};

export default CursorBlob;
