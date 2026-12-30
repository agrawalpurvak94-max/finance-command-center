import { useEffect, useState } from 'react'

/**
 * The browser's own install prompt, where one exists.
 *
 * Chromium (Chrome, Edge, Brave) fires `beforeinstallprompt`, which we hold
 * on to so a button can trigger a real one-click install. Safari does NOT
 * implement it — Apple exposes no programmatic install at all, so Safari can
 * only be given instructions. That asymmetry is the whole reason this hook
 * reports a `platform` rather than just a boolean.
 */
export type InstallPlatform =
  | 'prompt'
  /** This browser can install, but the one-shot event has been used up. */
  | 'prompt-spent'
  | 'safari'
  | 'installed'
  | 'unsupported'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // Safari's own flag; it does not report the standalone display-mode.
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isSafari(): boolean {
  const ua = window.navigator.userAgent
  return /Safari/.test(ua) && !/Chrome|Chromium|Edg|OPR/.test(ua)
}

export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(isStandalone)
  /**
   * Sticky: `beforeinstallprompt` fires once and the event cannot be re-used,
   * so after a prompt is shown `deferred` goes null. Without remembering that
   * this browser *can* install, a Chrome user who cancelled would drop to the
   * "open this in Safari or Chrome" branch — advice to use the browser they
   * are already in.
   */
  const [everPrompted, setEverPrompted] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      // Chromium shows its own mini-infobar unless this is cancelled.
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
      setEverPrompted(true)
    }
    const onInstalled = () => {
      setInstalled(true)
      setDeferred(null)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const platform: InstallPlatform = installed
    ? 'installed'
    : deferred
      ? 'prompt'
      : everPrompted
        ? 'prompt-spent'
        : isSafari()
          ? 'safari'
          : 'unsupported'

  /** Resolves to true only when the user actually accepted. */
  async function install(): Promise<boolean> {
    if (!deferred) return false
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    // The event is single-use: a dismissed prompt cannot be re-fired.
    setDeferred(null)
    if (outcome === 'accepted') {
      // Set optimistically rather than waiting for `appinstalled`, which can
      // lag or (in some Chromium builds) not fire at all. Showing "open this
      // in Safari or Chrome" to someone who just installed is worse than
      // showing success a moment early.
      setInstalled(true)
    }
    return outcome === 'accepted'
  }

  return { platform, install }
}
