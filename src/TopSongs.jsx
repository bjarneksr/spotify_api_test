import react, { use, useEffect, useState } from 'react';
import './TopSongs.css';

function TopSongs({ accessToken, scopes}) {
    const [topSongs, setTopSongs] = useState([]);
    const [genres, setGenres] = useState([]);


    useEffect(() => {
        if(! accessToken) return;

        const fetchTopSongs = async () => {
            try {
                const response = await fetch(`https://api.spotify.com/v1/me/top/tracks?limit=${scopes}`, {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                });

                if (!response.ok) {
                    throw new Error('Fehler beim Abrufen der Top-Songs');
                }

                const data = await response.json();
                setTopSongs(data.items);
            } catch (error) {
                console.error('Error fetching top songs:', error);
            }
        };

        fetchTopSongs();
    }, [accessToken, scopes])

    useEffect(() => {
        if (topSongs.length === 0) return;

        const fetchGenres = async () => {
            try {
                const artistIds = topSongs.map(song => song.artists[0].id).join(',');
                const response = await fetch(`https://api.spotify.com/v1/artists?ids=${artistIds}`, {
                    headers: {
                        Authorization: `Bearer ${accessToken}`
                    }
                });
                console.log(artistIds);
                
                if (!response.ok) {
                    throw new Error('Fehler beim Abrufen der Künstler-Genres');
                }

                const data = await response.json();
                const allGenres = data.artists.flatMap(artist => artist.genres);
                const uniqueGenres = [...new Set(allGenres)];
                setGenres(uniqueGenres);
                console.log('Genres:', uniqueGenres);
                
            } catch (error) {
                console.error('Error fetching genres:', error);
            }
        };

        fetchGenres();
    }, [topSongs, accessToken]);

    let getFormatedDuration = (song) => {
        let durationInS = song.duration_ms / 1000;
        let minutes = String(Math.floor( durationInS / 60)).padStart(2, '0');
        let seconds = String(Math.floor(durationInS % 60)).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    return (
        <div>
            {topSongs.length === 0 ? (
                <p>Lade deine Top Songs...</p>
            ) : (
                <>
                    <h2>Deine Top-Songs:</h2>
                    <ul className="songList">
                        {topSongs.map(song => (
                            <li key={song.id} className="songItem">
                                <img src={song.album.images[0]?.url} alt={song.name} width="64" height="64" className="songImg"/>
                                <div className='songInfo'>
                                    <p className="songName">{song.name}</p>
                                    <p className='songArtists'>{song.artists.map(artist => artist.name).join(', ')}</p>
                                </div>
                                <p className='songDuration'>{getFormatedDuration(song)}</p>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );  
}

export default TopSongs;