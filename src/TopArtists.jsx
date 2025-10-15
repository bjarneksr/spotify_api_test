import React, { useState, useEffect} from "react";
import './TopSongs.css';

function TopArtists({ accessToken, scopes, lastfm_api_key: LASTFM_API_KEY }) {
  const [topArtists, setTopArtists] = useState([]);
  const [genres, setGenres] = useState(new Map());

  useEffect(() => {
    if (!accessToken) return;

    const fetchTopArtists = async () => {
      try {
        const response = await fetch(`https://api.spotify.com/v1/me/top/artists?limit=${scopes}`, {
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
  }, [accessToken, scopes]);

  useEffect(() => {
        let genreMap = new Map();
        if (topArtists.length === 0) return;

        const fetchGenres = async () => {
            try {
                const artistNames = topArtists.map(artist => artist.name);
                for(let artist of artistNames){
                    let response = await fetch(`http://ws.audioscrobbler.com/2.0/?method=artist.getinfo&artist=${encodeURIComponent(artist)}&api_key=${LASTFM_API_KEY}&format=json`);
                    let data = await response.json();
                    console.log(data.artist.name, data.artist.tags.tag[0]);
                    if(data?.artist?.tags?.tag[0]){
                        genreMap.set(data.artist.name, data.artist.tags.tag[0].name);
                    }
                    setGenres(new Map(genreMap));
                    console.log(genreMap);
                    /*setGenres(prevGenres => {
                        prevGenres.push(data.artist.tags.tag[0]);
                        return prevGenres;
                    });
                    console.log(genres);
                    */
                }
            } catch (error) {
                console.error('Error fetching genres:', error);
            } 
        };

        fetchGenres();
    }, [topArtists, accessToken]);

  return (
    <div>
      {topArtists.length === 0 ? (
        <p>Lade deine Top-Artists...</p>
      ) : (
        <>
            <h2>Deine Top-Artists:</h2>
            <ul className="artistList">
            {topArtists.map(artist => (
                <li key={artist.id} className="artistItem">
                <img src={artist.images[0]?.url} alt={artist.name} width="64" height="64" className="artistImg"/>
                <p className="artistName">{artist.name}</p>
                </li>
            ))}
            </ul>
        </>
      )}
    </div>
  );
}

export default TopArtists;