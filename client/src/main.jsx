import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { IS_DEMO } from './api.js';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import './styles/app.css';

// Site photos as CSS variables (BASE_URL keeps them working on the GitHub Pages demo path too)
// full address: a relative url() inside a CSS variable would resolve against the stylesheet folder
const photo = (name) => `url("${new URL(`${import.meta.env.BASE_URL}stock/${name}.jpg`, window.location.href).href}")`;
for (const [k, v] of Object.entries({ lights: 'site-lights', couple: 'site-couple', heart: 'site-heart', party: 'site-party', venue: 'royal-venue', hands: 'royal-hands' })) {
  document.documentElement.style.setProperty(`--photo-${k}`, photo(v));
}

// GitHub Pages has no server to answer deep links, so the demo build routes with #/path
const Router = IS_DEMO ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <AuthProvider>
        <App />
      </AuthProvider>
    </Router>
  </React.StrictMode>,
);
