import { useState } from 'react'
import { Check, Download, MonitorDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useInstallPrompt } from '@/hooks/useInstallPrompt'

/**
 * Standalone install page, deliberately outside AppShell: it is a link sent
 * to someone who does not have the app yet, so a sidebar full of financial
 * navigation would be noise.
 *
 * Chromium gets a genuine one-click install via `beforeinstallprompt`.
 * Safari cannot — Apple exposes no programmatic install — so it gets the
 * exact menu path instead. A packaged `.app` was rejected: a free Apple
 * developer account cannot notarize, so a downloaded bundle is
 * Gatekeeper-blocked on first launch, which is worse than two clicks.
 */
function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-md">
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-label-caps font-semibold text-foreground"
      >
        {n}
      </span>
      <span className="pt-[2px] text-body-sm text-muted-foreground">{children}</span>
    </li>
  )
}

export default function Install() {
  const { platform, install } = useInstallPrompt()
  const [busy, setBusy] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  async function onInstall() {
    setBusy(true)
    const accepted = await install()
    setBusy(false)
    if (!accepted) setDismissed(true)
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-md py-xl">
      <div className="w-full max-w-112 rounded-2xl border border-border bg-card p-xl">
        <div className="flex items-center gap-md">
          <img src="/icons/icon-192.png" alt="" className="size-12 rounded-xl" />
          <div className="min-w-0">
            <h1 className="truncate text-heading-sm font-semibold text-foreground">
              Finance Command Center
            </h1>
            <p className="text-body-sm text-muted-foreground">Install it to your Dock</p>
          </div>
        </div>

        {platform === 'installed' && (
          <div className="mt-lg flex items-center gap-sm rounded-xl border border-border bg-muted/40 p-md">
            <Check className="size-4 shrink-0 text-secondary" aria-hidden="true" />
            <p className="text-body-sm text-foreground">
              Already installed — you can open it from the Dock.
            </p>
          </div>
        )}

        {platform === 'prompt' && (
          <div className="mt-lg">
            <Button onClick={onInstall} disabled={busy} className="w-full gap-sm" size="lg">
              <Download className="size-4" aria-hidden="true" />
              {busy ? 'Installing…' : 'Install'}
            </Button>
            <p className="mt-sm text-body-sm text-muted-foreground">
              Then right-click its Dock icon → Options → Keep in Dock.
            </p>
          </div>
        )}

        {platform === 'prompt-spent' && (
          <div className="mt-lg flex gap-sm rounded-xl border border-border bg-muted/40 p-md">
            <MonitorDown
              className="mt-[2px] size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-body-sm text-muted-foreground">
              {dismissed ? 'Installation was cancelled. ' : ''}
              Reload this page to show the install button again, or use your browser menu →{' '}
              <strong className="text-foreground">Install page as app…</strong>
            </p>
          </div>
        )}

        {platform === 'safari' && (
          <div className="mt-lg">
            <p className="text-body-sm text-foreground">Two steps in Safari:</p>
            <ol className="mt-md flex flex-col gap-md">
              <Step n={1}>
                In the menu bar, choose <strong className="text-foreground">File</strong> →{' '}
                <strong className="text-foreground">Add to Dock…</strong>
              </Step>
              <Step n={2}>
                Click <strong className="text-foreground">Add</strong>. It appears in the Dock
                straight away.
              </Step>
            </ol>
            <p className="mt-lg text-body-sm text-muted-foreground">
              Safari does not let a website install itself, so this one cannot be a single button.
              Needs macOS Sonoma or later.
            </p>
          </div>
        )}

        {platform === 'unsupported' && (
          <div className="mt-lg flex gap-sm rounded-xl border border-border bg-muted/40 p-md">
            <MonitorDown
              className="mt-[2px] size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="text-body-sm text-muted-foreground">
              Open this page in <strong className="text-foreground">Safari</strong> or{' '}
              <strong className="text-foreground">Chrome</strong> on your Mac to install it.
            </p>
          </div>
        )}

        <p className="mt-lg border-t border-border pt-md text-body-sm text-muted-foreground">
          It opens in its own window with no address bar. It needs an internet connection — your
          figures are always read live, never from a cached copy.
        </p>
      </div>
    </main>
  )
}
