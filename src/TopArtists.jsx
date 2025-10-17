import React, { useState, useEffect } from "react";
import './css/TopEntries.css';

function TopArtists({ accessToken, scopes, timeScope, lastfm_api_key}) {
  const [topArtists, setTopArtists] = useState([]);
  const [artistsWithGenres, setArtistsWithGenres] = useState([]);

  useEffect(() => {
    if (!accessToken) return;

    const fetchTopArtists = async () => {
      try {
        const response = await fetch(`https://api.spotify.com/v1/me/top/artists?limit=${scopes}&time_range=${timeScope}`, {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        });

        if (!response.ok) {
          throw new Error('Fehler beim Abrufen der Top-Künstler');
        }

        const data = await response.json();
        setTopArtists(data.items);
      } catch (error) {
        console.error('Error fetching top artists:', error);
      }
    };

    fetchTopArtists();
  }, [accessToken, scopes, timeScope]);

  useEffect(() => {
    if (!lastfm_api_key) return;
    if (topArtists.length === 0) return;

    const fetchGenres = async () => {
      const updatedArtists = await Promise.all(topArtists.map(async (artist) => {
        try {
          const response = await fetch(`http://ws.audioscrobbler.com/2.0/?method=artist.getinfo&artist=${encodeURIComponent(artist.name)}&api_key=${lastfm_api_key}&format=json`);
          const data = await response.json();
          if (data && data.artist && data.artist.tags && data.artist.tags.tag) {
            const genres = data.artist.tags.tag.map(tag => tag.name);
            return { ...artist, genres };
          } else {
            return { ...artist, genres: [] };
          }
        } catch (error) {
          console.error('Error fetching genres from Last.fm:', error);
          return { ...artist, genres: [] };
        }
      }));
      setArtistsWithGenres(updatedArtists);
    };

    fetchGenres();
  }, [lastfm_api_key, topArtists]);

  return (
    <div>
      {artistsWithGenres.length === 0 ? (
        <p>Lade deine meistgehörten Künstler...</p>
      ) : (
        <>
            <h2>Deine Top-Artists:</h2>
            <ul className="artistList">
            {artistsWithGenres.map(artist => (
                <li key={artist.id} className="artistItem">
                  <img src={artist.images[0]?.url} alt={artist.name} width="64" height="64" className="artistImg"/>
                  <div className="artistInfo">
                    <p className="artistName">{artist.name}</p>
                    <p className="artistGenres">{artist.genres.join(', ')}</p>
                  </div>
                </li>
            ))}
            </ul>
        </>
      )}
    </div>
  );
}

export default TopArtists;