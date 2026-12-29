import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import PwaInstallPrompt from './PwaInstallPrompt'
import './style.css'
import './premium-ui.css'
import './phase2-ui.css'
import './design-system.css'
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch((error) => console.error('PWA service worker registration failed', error))
  })
}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><><App /><PwaInstallPrompt /></></React.StrictMode>)