import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Importamos tus variables de Hardware Industrial y los estilos globales
import './styles/variables.css';
import './styles/global.css';
import App from './App.tsx';

// Monta la aplicación React dentro del div #root de index.html
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);