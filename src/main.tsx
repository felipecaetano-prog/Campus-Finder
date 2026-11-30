import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { iniciarBanco } from './data/db';

const raiz = createRoot(document.getElementById('root')!);

raiz.render(
  <div className="grid min-h-dvh place-items-center text-sm text-slate-500">
    <div className="flex flex-col items-center gap-3">
      <div className="size-8 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
      Preparando o Campus Finder…
    </div>
  </div>,
);

iniciarBanco().then(() => {
  raiz.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
