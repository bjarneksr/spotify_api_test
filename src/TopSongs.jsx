import react, { use, useEffect, useState } from 'react';
import './css/TopEntries.css';

function TopSongs({ accessToken, scopes, timeScope}) {
    const [topSongs, setTopSongs] = useState([]);


    useEffect(() => {
        if(! accessToken) return;

        const fetchTopSongs = async () => {
            console.log(timeScope);
            try {
                const response = await fetch(`https://api.spotify.com/v1/me/top/tracks?limit=${scopes}&time_range=${timeScope}`, {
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
    }, [accessToken, scopes, timeScope])

    let getFormatedDuration = (song) => {
        let durationInS = song.duration_ms / 1000;
        let minutes = String(Math.floor( durationInS / 60)).padStart(2, '0');
        let seconds = String(Math.floor(durationInS % 60)).padStart(2, '0');
        return `${minutes}:${seconds}`;
    }

    return (
        <div>
            {topSongs.length === 0 ? (
                <p>Lade deine meistgehörten Songs...</p>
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