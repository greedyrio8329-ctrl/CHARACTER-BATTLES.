import '@fontsource/press-start-2p/400.css';
import '@fontsource/silkscreen/400.css';
import '@fontsource/silkscreen/700.css';
import '@fontsource/vt323/400.css';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { preloadAllArenas } from './engine/arenaRenderer';
import { preloadAllHdSprites } from './engine/hdSprites';
import './index.css';

preloadAllHdSprites();
preloadAllArenas();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
