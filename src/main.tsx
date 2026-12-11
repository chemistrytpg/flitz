import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
const savedTheme = localStorage.getItem('flitz-theme');
const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.dataset.theme = savedTheme === 'dark' || (savedTheme !== 'light' && systemDark) ? 'dark' : 'light';
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
