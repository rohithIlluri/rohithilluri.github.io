import React, { memo } from 'react';
import FlowingText from './FlowingText';

const MediaCard = ({
  image,
  fallbackInitials,
  title,
  description,
  onClick,
  imageShape = 'rounded-lg'
}) => {
  const [imageError, setImageError] = React.useState(false);

  return (
    <div
      onClick={onClick}
      className="flex items-center space-x-6 p-6 rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-slate-700 transition-all cursor-pointer group min-h-[120px]"
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
    >
      {image && !imageError ? (
        <img
          src={image}
          alt={`${title}`}
          className={`w-24 h-24 ${imageShape} object-cover shadow-sm flex-shrink-0`}
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <div className={`w-24 h-24 bg-gray-200 dark:bg-slate-600 ${imageShape} flex items-center justify-center text-gray-700 dark:text-slate-200 text-3xl font-bold flex-shrink-0`}>
          {fallbackInitials}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <h3 className="font-bold text-black dark:text-white text-xl mb-2 truncate">{title}</h3>
        <FlowingText
          className="text-gray-600 dark:text-slate-400"
          font="16px Inter, sans-serif"
          lineHeight={24}
        >
          {description}
        </FlowingText>
      </div>
    </div>
  );
};

export default memo(MediaCard);
