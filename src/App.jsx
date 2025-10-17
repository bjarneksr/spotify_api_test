import { useState, useEffect } from 'react'
import './css/App.css'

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
  const [timeScope, setTimeScope] = useState('medium_term');
  const [logoutMessage, setLogoutMessage] = useState('');
  const [userInfo, setUserInfo] = useState();

  // Authorization Redirect-Handler
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');

    if (code && !token) {
      window.history.replaceState({}, document.title, '/')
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
    console.log('test1');
    console.log(localStorage.getItem('spotify_login_timer'));
    
    const savedTimer = localStorage.getItem('spotify_login_timer');
    if (!savedTimer) return;
    console.log('test2');
    
    const interval = setInterval(() => {
      console.log('login token tester');
      
      if (Date.now() - savedTimer > 3600000) {
        handleLogout();
        setLogoutMessage('Dein Login ist abgelaufen. Bitte melde dich erneut an.');
      }
    }, 60000); // Check alle 60 Sekunden

    return () => clearInterval(interval);
  }, []);


  useEffect(() => {
    if (!token) return;

    const fetchUserInfo = async () => {
      try {
        const response = await fetch('https://api.spotify.com/v1/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Fehler beim Abrufen der Benutzerinformationen');
        }

        const data = await response.json();
        setUserInfo(data);
      } catch (error) {
        console.error('Error fetching user info:', error);
      }
    };

    fetchUserInfo();
  }, [token]);

  // Login starten
  const handleLogin = async () => {
    localStorage.setItem('spotify_login_timer', Date.now());
    const codeVerifier = generateRandomString(64);
    localStorage.setItem('spotify_code_verifier', codeVerifier);

    const hashed = await sha256(codeVerifier);
    const codeChallenge = base64urlencode(hashed);

    const authUrl = `${SPOTIFY_AUTH_URL}?client_id=${SPOTIFY_CLIENT_ID}&response_type=code&redirect_uri=${encodeURIComponent(
      SPOTIFY_REDIRECT_URI
    )}&scope=${encodeURIComponent(SCOPES.join(' '))}&code_challenge_method=S256&code_challenge=${codeChallenge}`;
    
    window.location.href = authUrl;
  };

  // Logout
  const handleLogout = () => {
    setToken('');
    setRequest('');
    setScopes(10);
    setUserInfo();
    localStorage.removeItem('spotify_access_token');
    localStorage.removeItem('spotify_code_verifier');
  };

  const handleRequestChange = (e) => {
    document.querySelectorAll('.navButton').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    setRequest(e.target.value);
  };

  const handleScopeChange = (e) => {
    document.querySelectorAll('.scopeNav').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    setScopes(e.target.value);
  }

  const handleTimeScopeChange = (e) => {
    document.querySelectorAll('.timeNav').forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    setTimeScope(e.target.value);
  }


  return (
    <>
      <h1>Spotify Stats</h1>
      {!token ? (
        <>
          {logoutMessage ? (
            <p>{logoutMessage}</p>
          ) : (
            <></>
          )}
          <button onClick={handleLogin} className='logInOut'>Mit Spotify verbinden</button>
        </>

      ) : (
        <>
        <p>{userInfo.display_name}</p>
          <div className='navBar'>
            <li className='topNav'>
              <button className='navButton' value={'tracks'} onClick={handleRequestChange}>Top-Songs</button>
              <button className='navButton' value={'artists'} onClick={handleRequestChange}>Top-Artists</button>
            </li>
            {request ? ( 
              <li className='subNav'>
                <div className="numberScope">     
                  <button className='scopeNav active' value={10} onClick={handleScopeChange}>Top 10</button>
                  <button className='scopeNav' value={25} onClick={handleScopeChange}>Top 25</button>
                </div>
                <div className="timeScope">
                  <button className='timeNav' value={'short_term'} onClick={handleTimeScopeChange}>Letzter Monat</button>
                  <button className='timeNav active' value={'medium_term'} onClick={handleTimeScopeChange}>Letzte 6 Monate</button>
                  <button className='timeNav' value={'long_term'} onClick={handleTimeScopeChange}>Letztes Jahr</button>
                </div>
              </li>) : (<> </>)}
          </div>
          {request != '' ? (
            request === 'tracks' ? <TopSongs accessToken={token} scopes={scopes} timeScope={timeScope} lastfm_api_key={LASTFM_API_KEY} /> : 
              <TopArtists accessToken={token} scopes={scopes} timeScope={timeScope} lastfm_api_key={LASTFM_API_KEY} />
          ) : (
            <> </>
          )}
          <button onClick={handleLogout} className='logInOut'>Abmelden</button>
        </>
      )
    }
    </>
  )
}

export default App
