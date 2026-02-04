import React, { memo, useState, useEffect } from 'react';
import { COMPONENT_STYLES } from '../../constants/theme';
import { MUSIC_ARTISTS } from '../../constants/spotify';
import { fetchArtistData, getArtistImageUrl } from '../../utils/spotify';
import MediaCard from '../ui/MediaCard';

const LOCAL_ARTIST_IMAGES = {
  '711MCceyCBcFnzjGY4Q7Un': '/artists/ac-dc.jpg',
  '3WrFJ7ztbogyGnTHbHJFl2': '/artists/the-beatles.jpg',
  '1mYsTxnqsietFxj1OgoGbG': '/artists/ar-rahman.jpg',
  '6XyY86QOPPrYVGvF9ch6wz': '/artists/linkin-park.jpg',
};

const Music = () => {
  const [artistsData, setArtistsData] = useState({});

  useEffect(() => {
    const fetchArtistsData = async () => {
      const data = {};
      for (const artist of MUSIC_ARTISTS) {
        data[artist.id] = await fetchArtistData(artist.id);
      }
      setArtistsData(data);
    };
    fetchArtistsData();
  }, []);

  const handleArtistClick = (spotifyUrl) => {
    window.open(spotifyUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="music" className={COMPONENT_STYLES.section.base} aria-label="Music section">
      <div className={COMPONENT_STYLES.section.container}>
        <h2 className={COMPONENT_STYLES.section.heading}>Music</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {MUSIC_ARTISTS.map((artist) => {
            const artistData = artistsData[artist.id];
            const imageUrl = artistData?.images?.length > 0
              ? getArtistImageUrl(artistData, 'small')
              : LOCAL_ARTIST_IMAGES[artist.id];

            return (
              <MediaCard
                key={artist.id}
                image={imageUrl}
                fallbackInitials={artist.initials}
                title={artist.name}
                description={artist.description}
                onClick={() => handleArtistClick(artist.spotifyUrl)}
                imageShape="rounded-full"
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default memo(Music);
