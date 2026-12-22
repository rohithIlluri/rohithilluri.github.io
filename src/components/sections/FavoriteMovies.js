import React, { memo, useState, useEffect } from 'react';
import { COMPONENT_STYLES } from '../../constants/theme';
import { FAVORITE_MOVIES } from '../../constants/tmdb';
import { fetchMovieData, getMoviePosterUrl } from '../../utils/tmdb';
import MediaCard from '../ui/MediaCard';
import FlowingText from '../ui/FlowingText';

const FavoriteMovies = () => {
  const [moviesData, setMoviesData] = useState({});

  useEffect(() => {
    const fetchMoviesData = async () => {
      const data = {};
      for (const movie of FAVORITE_MOVIES) {
        data[movie.id] = await fetchMovieData(movie.id);
      }
      setMoviesData(data);
    };
    fetchMoviesData();
  }, []);

  const handleMovieClick = (tmdbUrl) => {
    window.open(tmdbUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="favorite-movies" className={COMPONENT_STYLES.section.base} aria-label="Favorite Movies section">
      <div className={COMPONENT_STYLES.section.container}>
        <h2 className={COMPONENT_STYLES.section.heading}>Favorite Movies</h2>
        <FlowingText className="text-black/70 dark:text-slate-400 text-sm mb-6" font="13px Inter, sans-serif" lineHeight={20}>
          Movies beyond the mainstream.
        </FlowingText>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {FAVORITE_MOVIES.map((movie) => {
            const movieData = moviesData[movie.id];
            const posterUrl = movieData ? getMoviePosterUrl(movieData, 'small') : null;

            return (
              <MediaCard
                key={movie.id}
                image={posterUrl}
                fallbackInitials={movie.initials}
                title={movie.name}
                description={movie.description}
                onClick={() => handleMovieClick(movie.tmdbUrl)}
                imageShape="rounded-lg"
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default memo(FavoriteMovies);
