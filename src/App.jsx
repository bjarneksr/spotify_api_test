import { useState, useEffect } from 'react'
import './App.css'

import TopArtists from './TopArtists'
import TopSongs from './TopSongs'

const SPOTIFY_CLIENT_ID = import.meta.env.VITE_SPOTIFY_CLIENT_ID;
const SPOTIFY_REDIRECT_URI = import.meta.env.VITE_SPOTIFY_REDIRECT_URI;
const LASTFM_API_KEY = import.meta.env.VITE_LASTFM_API_KEY;
const SCOPES = ['user-top-read'];
const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';


function generateRandomString(length) {
  const array = new Uint8Array(length);
  window.crypto.getRandomValues(array);
  return Array.from(array, byte => ('0' + byte.toString(16)).slice(-2)).join('');
}

function base64urlencode(str) {
  return btoa(String.fromCharCode.apply(null, new Uint8Array(str)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function sha256(plain) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return await window.crypto.subtle.digest('SHA-256', data);
}

function App() {
  const [token, setToken] = useState('');
  const [request, setRequest] = useState('');
  const [scopes, setScopes] = useState(10);
  const [loginTimer, setLoginTimer] = useState();

  // Authorization Redirect-Handler
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (code && !token) {
      const codeVerifier = localStorage.getItem('spotify_code_verifier');
      fetchAccessToken(code, codeVerifier);
    } else {
      const existingToken = localStorage.getItem('spotify_access_token');
      if (existingToken) setToken(existingToken);
    }
  }, []);

  // Token gegen Access Token tauschen
  const fetchAccessToken = async (code, codeVerifier) => {
    const params = new URLSearchParams();
    params.append('client_id', SPOTIFY_CLIENT_ID);
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', SPOTIFY_REDIRECT_URI);
    params.append('code_verifier', codeVerifier);

    try {
      const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params,
      });

      const data = await response.json();

      if (data.access_token) {
        setToken(data.access_token);
        localStorage.setItem('spotify_access_token', data.access_token);
        window.history.replaceState({}, document.title, '/');
      } else {
        console.error('Fehler beim Abrufen des Access Tokens:', data);
      }
    } catch (err) {
      console.error('Token-Abruf fehlgeschlagen:', err);
    }
  };

  // Check ob Token abgelaufen ist (1h) und ggf. neu einloggen
  useEffect(() => {
    if (!loginTimer) return;

    const interval = setInterval(() => {
      if (Date.now() - loginTimer > 3600000) {
        handleLogout();
        alert('Dein Login ist abgelaufen. Bitte melde dich erneut an.');
      }
    }, 60000); // Check alle 60 Sekunden

    return () => clearInterval(interval);
  }, [loginTimer]);

  // Login starten
  const handleLogin = async () => {
    const codeVerifier = generateRandomString(64);
    localStorage.setItem('spotify_code_verifier', codeVerifier);

    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64urlencode(hashed);

    const authUrl = `${SPOTIFY_AUTH_URL}?client_id=${SPOTIFY_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(
      SPOTIFY_REDIRECT_URI
    )}&scope=${encodeURIComponent(SCOPES.join(' '))}&code_challenge_method=S256&code_challenge=${codeChallenge}`;

    setLoginTimer(Date.now());
    window.location.href = authUrl;
  };

  // Logout
  const handleLogout = () => {
    setToken('');
    setRequest('');
    setScopes(10);
    localStorage.removeItem('spotify_access_token');
    localStorage.removeItem('spotify_code_verifier');
  };

  const handleRequestChange = (e) => {
    document.querySelectorAll('.navButton').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    setRequest(e.target.value);
    console.log(request);
  };

  const handleScopeChange = (e) => {
    document.querySelectorAll('.subNavButton').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    setScopes(e.target.value);
    console.log(scopes);
  }


  return (
    <>
      <h1>Spotify Stats</h1>
      {!token ? (
        <button onClick={handleLogin}>Mit Spotify verbinden</button>
      ) : (
        <>
          <div className='status'>
            <li className='buttonList'>
              <button className='navButton' value={'tracks'} onClick={handleRequestChange}>Top-Songs</button>
              <button className='navButton' value={'artists'} onClick={handleRequestChange}>Top-Artists</button>
            </li>
            {setRequest ? ( 
              <li className='subNav'>
                <button className='subNavButton' value={10} onClick={handleScopeChange}>Top 10</button>
                <button className='subNavButton' value={25} onClick={handleScopeChange}>Top 25</button>
              </li>) : (<> </>)}

          </div>
          {request != '' ? (
            request === 'tracks' ? <TopSongs accessToken={token} scopes={scopes} lastfm_api_key={LASTFM_API_KEY} /> : 
              <TopArtists accessToken={token} scopes={scopes} lastfm_api_key={LASTFM_API_KEY} />
          ) : (
            <> </>
          )}
          <button onClick={handleLogout}>Abmelden</button>
        </>
      )
    }
    </>
  )
}

export default App
