import { useEffect, useState } from 'react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export default function PwaInstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setPromptEvent(null)
      setShowHelp(false)
    }
    if (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone) {
      setInstalled(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const install = async () => {
    if (!promptEvent) {
      setShowHelp(true)
      return
    }
    await promptEvent.prompt()
    const choice = await promptEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setPromptEvent(null)
  }

  if (installed) return null

  return (
    <aside className="pwa-install" aria-label="Install Smart School ERP">
      <div className="pwa-install-mark" aria-hidden="true">▦</div>
      <div className="pwa-install-copy">
        <strong>Smart School ERP app</strong>
        <span>{showHelp ? 'Browser menu → Install app / Add to Home Screen' : 'Install for quick access from your device'}</span>
      </div>
      <button type="button" className="pwa-install-button" onClick={() => void install()}>
        {promptEvent ? 'Install' : 'How to install'}
      </button>
      <button type="button" className="pwa-install-close" aria-label="Dismiss install prompt" onClick={() => { setShowHelp(false); setPromptEvent(null) }}>×</button>
    </aside>
  )
}