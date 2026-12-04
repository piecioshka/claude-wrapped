import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anybody/wdth.css';
import { App } from './App.tsx';
import './styles/tokens.css';
import './styles/base.css';
import './styles/topbar.css';
import './styles/story.css';
import './styles/slides.css';
import './styles/screens.css';

// The posters measure their type, so the typeface has to be there first. The
// sample text covers both the Latin file and the one with Polish letters.
const typeface = document.fonts.load('900 1em "Anybody Variable"', 'Aż');

const container = document.querySelector('.root');
if (container) {
  const root = createRoot(container);
  void typeface
    .catch(() => undefined)
    .then(() => {
      root.render(
        <StrictMode>
          <App />
        </StrictMode>,
      );
    });
}
