import { createRoot } from 'react-dom/client';
import { App } from './App.jsx';
import './marca/marca.css'; // sale de marca.json
import './estilos.css';

createRoot(/** @type {HTMLElement} */ (document.getElementById('app'))).render(<App />);
