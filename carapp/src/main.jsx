import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Suppress all console methods for known non-critical messages
const suppressPatterns = [
  'Download the React DevTools',
  'react-devtools',
  'google.maps.Marker is deprecated',
  'google.maps.marker.AdvancedMarkerElement',
  'WebSocket',
  'socket.io',
  'apple-touch-icon',
  'favicon'
];

const shouldSuppress = (msg) => {
  const msgStr = String(msg || '');
  return suppressPatterns.some(pattern => msgStr.includes(pattern));
};

['warn', 'error', 'info', 'log'].forEach(method => {
  const original = console[method];
  console[method] = (...args) => {
    if (shouldSuppress(args[0])) return;
    original.apply(console, args);
  };
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
