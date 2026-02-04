import React, { memo } from 'react';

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
      className="flex items-center space-x-6 p-8 bg-gray-100 dark:bg-slate-700 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-600 transition-all cursor-pointer group min-h-[140px]"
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
        <p className="text-gray-600 dark:text-slate-400 text-lg leading-relaxed line-clamp-2">{description}</p>
      </div>
    </div>
  );
};

export default memo(MediaCard);
