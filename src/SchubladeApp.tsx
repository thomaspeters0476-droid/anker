import {
  lazy,
  startTransition,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type SetStateAction,
} from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { afterPaint } from './afterPaint'
import { setAppLocale } from './i18n'
import { normalizeLocale } from './i18n/locales'
import type { DayState, Spark, Task } from './types'
import { lifeTemplateLabel } from './i18n/lifeLabels'
import {
  emptyDay,
  loadDay,
  loadDrawer,
  loadPrefs,
  savePrefs,
} from './storage'
import {
  bindPersistFlush,
  scheduleSaveDay,
  scheduleSaveDrawer,
} from './persist'
import type { DrawerState } from './drawer/types'
import { HealthDataConsent } from './components/HealthDataConsent'
import { ProductNav } from './components/ProductNav'
import { PwaGuide } from './components/PwaGuide'
import { SettingsGear } from './components/SettingsGear'
import { RegulateButton } from './components/RegulateDown'
import { isSyncConfigured, loadSync, schedulePushLazy } from './sync/load'
import type { SyncConflict } from './sync/sync'
import { useOnline } from './online'
import { PaywallGate } from './components/PaywallGate'
import { SignInSheet } from './components/SignInSheet'
import { SyncConflictBanner } from './components/SyncConflictBanner'
import {
  SchubladeIntro,
  hasSeenSchubladeIntro,
} from './components/SchubladeIntro'
import { BridgeTip } from './components/BridgeTip'
import { hasSeenBridgeTip } from './bridge/bridgeTip'
import {
  clearEntitlementsCache,
  getCachedEntitlements,
  type EntitlementsState,
} from './billing/entitlementsCache'
import './App.css'

const DrawerWorkspace = lazy(() =>
  import('./components/DrawerWorkspace').then((m) => ({
    default: m.DrawerWorkspace,
  })),
)
const SyncSettings = lazy(() =>
  import('./components/SyncSettings').then((m) => ({
    default: m.SyncSettings,
  })),
)
const ChopAiPackBuy = lazy(() =>
  import('./components/ChopAiPackBuy').then((m) => ({
    default: m.ChopAiPackBuy,
  })),
)
const SparkCapture = lazy(() =>
  import('./components/SparkCapture').then((m) => ({
    default: m.SparkCapture,
  })),
)
const RegulateDown = lazy(() =>
  import('./components/RegulateDown').then((m) => ({
    default: m.RegulateDown,
  })),
)

/**
 * Eigenständige Schublade-App (/schublade).
 * Gleicher Deploy/Code wie Tagesanker, eigener Einstieg — fühlt sich wie App 2 an.
 */
export function SchubladeApp() {
  const { t } = useTranslation()
  const [day, setDay] = useState<DayState>(() => loadDay() ?? emptyDay())
  const [drawer, setDrawer] = useState<DrawerState>(() => loadDrawer())
  const [syncEmail, setSyncEmail] = useState<string | null>(null)
  const [syncNotice, setSyncNotice] = useState<string | null>(null)
  const [syncConflict, setSyncConflict] = useState<SyncConflict | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [forceOpenSync, setForceOpenSync] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [showIntro, setShowIntro] = useState(() => !hasSeenSchubladeIntro())
  const [introKey, setIntroKey] = useState(0)
  const [showBridgeTip, setShowBridgeTip] = useState(false)
  const [regulateOpen, setRegulateOpen] = useState(false)
  const [aiChopOptIn, setAiChopOptIn] = useState(
    () => loadPrefs().drawerAiChopOptIn,
  )
  const [readyCap, setReadyCap] = useState(
    () => loadPrefs().drawerReadyCap,
  )
  const [drawerAdvanced, setDrawerAdvanced] = useState(
    () => loadPrefs().drawerAdvanced,
  )
  const [captureOpen, setCaptureOpen] = useState(false)
  const [sparkFlash, setSparkFlash] = useState<string | null>(null)
  const [entitlements, setEntitlements] = useState<EntitlementsState>(() =>
    getCachedEntitlements(),
  )
  const online = useOnline()
  const skipPersistRef = useRef(false)
  const syncingRef = useRef(false)
  const paywallBlocked =
    entitlements.enforced && !entitlements.canUseSchublade

  useEffect(() => {
    if (!sparkFlash) return
    const id = window.setTimeout(() => setSparkFlash(null), 4000)
    return () => window.clearTimeout(id)
  }, [sparkFlash])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const checkout = params.get('chop_checkout')
    if (!checkout) return
    if (checkout === 'success') {
      void import('./drawer/chopAiQuota').then(({ refreshChopWallet }) =>
        refreshChopWallet().then(() => {
          setSparkFlash(t('drawer.chopAiPackSuccess'))
        }),
      )
    } else if (checkout === 'cancel') {
      setSparkFlash(t('drawer.chopAiPackCancel'))
    }
    params.delete('chop_checkout')
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ''}`
    window.history.replaceState({}, '', next)
  }, [t])

  function saveSpark(partial: Omit<Spark, 'id' | 'createdAt'>) {
    const spark: Spark = {
      ...partial,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    }
    setDay((d) => ({ ...d, sparks: [...d.sparks, spark] }))
    setSparkFlash(t('drawer.sparkParked'))
    if (isSyncConfigured()) {
      void loadSync().then((m) => m.pushSparkNow(spark))
    }
  }

  const nowTasks = day.tasks.filter(
    (task) => task.status === 'planned' || task.status === 'active',
  )

  function completeTodayTask(task: Task) {
    setDay((d) => ({
      ...d,
      tasks: d.tasks.map((item) =>
        item.id === task.id ? { ...item, status: 'done' as const } : item,
      ),
    }))
    setSparkFlash(t('drawer.todayDoneFlash', { title: task.title }))
  }

  const applySyncedDay = useCallback((next: DayState) => {
    skipPersistRef.current = true
    startTransition(() => {
      setDay(next)
      setDrawer(loadDrawer())
    })
  }, [])

  const runSync = useCallback(async () => {
    if (!isSyncConfigured() || syncingRef.current) return
    syncingRef.current = true
    try {
      const sync = await loadSync()
      const pendingBefore = await sync.flushSyncOutbox()
      const result = await sync.syncNow()
      if (result.status === 'applied_remote') {
        applySyncedDay(result.day)
        setSyncConflict(null)
        void setAppLocale(normalizeLocale(loadPrefs().locale))
        setSyncNotice(t('app.syncNotice.appliedRemote'))
      } else if (result.status === 'pushed_local') {
        setSyncConflict(null)
      } else if (result.status === 'conflict') {
        setSyncConflict(result.conflict)
      } else if (result.status === 'vault_locked') {
        setSyncNotice(t('sync.errors.vaultLocked'))
      } else if (result.status === 'vault_setup_required') {
        setSyncNotice(t('sync.errors.vaultSetupRequired'))
      } else if (result.status === 'error') {
        setSyncNotice(result.message)
      }
      const pending = sync.outboxPendingCount()
      if (pending > 0 && pendingBefore > 0) {
        setSyncNotice(t('app.syncNotice.pending', { count: pending }))
      }
    } finally {
      syncingRef.current = false
    }
  }, [applySyncedDay, t])

  useEffect(() => {
    // Besuch der Schublade = Modul aktiv → Brücke im Tagesanker
    const prefs = loadPrefs()
    if (!prefs.drawerEnabled) {
      savePrefs({ ...prefs, drawerEnabled: true })
    }
  }, [])

  function maybeShowSchubladeBridgeTip() {
    if (!hasSeenBridgeTip('schublade')) {
      setShowBridgeTip(true)
    }
  }

  useEffect(() => bindPersistFlush(), [])

  useEffect(() => {
    if (skipPersistRef.current) {
      skipPersistRef.current = false
      return
    }
    scheduleSaveDay(day)
    if (syncEmail) schedulePushLazy()
  }, [day, syncEmail])

  useEffect(() => {
    if (!isSyncConfigured()) return
    let unsubAuth = () => {}
    const cancel = afterPaint(() => {
      void Promise.all([
        loadSync(),
        import('./billing/entitlements'),
      ]).then(([sync, billing]) => {
        void billing.refreshEntitlements().then(setEntitlements)
        void sync.getSession().then((s) => {
          setSyncEmail(s?.user?.email ?? null)
        })
        unsubAuth = sync.onAuthChange((session) => {
          setSyncEmail(session?.user?.email ?? null)
          if (session) {
            void runSync()
            void billing.refreshEntitlements().then(setEntitlements)
          } else {
            setSyncConflict(null)
            clearEntitlementsCache()
            void billing.refreshEntitlements().then(setEntitlements)
          }
        })
      })
    })
    return () => {
      cancel()
      unsubAuth()
    }
  }, [runSync])

  useEffect(() => {
    if (!isSyncConfigured() || !syncEmail) return
    let unsubRt = () => {}
    const onVis = () => {
      if (document.visibilityState === 'visible') void runSync()
    }
    const onOnline = () => void runSync()
    const cancel = afterPaint(() => {
      document.addEventListener('visibilitychange', onVis)
      window.addEventListener('online', onOnline)
      void loadSync().then((sync) => {
        unsubRt = sync.subscribeUserState(() => {
          void runSync()
        })
      })
    })
    return () => {
      cancel()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('online', onOnline)
      unsubRt()
    }
  }, [syncEmail, runSync])

  function updateDrawer(next: SetStateAction<DrawerState>) {
    setDrawer((prev) => {
      const value = typeof next === 'function' ? next(prev) : next
      scheduleSaveDrawer(value)
      if (syncEmail) schedulePushLazy()
      return value
    })
  }

  async function keepLocalConflict() {
    if (!syncConflict) return
    const sync = await loadSync()
    const result = await sync.resolveKeepLocal(syncConflict)
    setSyncConflict(null)
    if (result.status === 'error') setSyncNotice(result.message)
    else setSyncNotice(t('app.syncNotice.keptLocal'))
  }

  async function applyCloudConflict() {
    if (!syncConflict) return
    const sync = await loadSync()
    const result = await sync.resolveUseCloud(syncConflict)
    setSyncConflict(null)
    if (result.status === 'applied_remote') {
      applySyncedDay(result.day)
      setSyncNotice(t('app.syncNotice.usedCloud'))
    } else if (result.status === 'error') {
      setSyncNotice(result.message)
    }
  }

  function openIntro() {
    setIntroKey((k) => k + 1)
    setShowIntro(true)
    setSettingsOpen(false)
  }

  function finishIntro() {
    setShowIntro(false)
    maybeShowSchubladeBridgeTip()
  }

  // Nach erster Session ohne Intro-Tour: Brücken-Hinweis einmalig
  useEffect(() => {
    if (showIntro || paywallBlocked) return
    maybeShowSchubladeBridgeTip()
    // nur beim ersten Mount nach Intro-Skip/bereits gesehen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="app-shell schublade-shell">
      <header className="topbar">
        <div className="topbar-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden />
            <span className="brand-name">{t('drawer.title')}</span>
          </div>
          {!showIntro && !regulateOpen && (
            <div className="topbar-actions">
              <SettingsGear
                open={settingsOpen}
                onClick={() => setSettingsOpen((v) => !v)}
              />
              <RegulateButton onClick={() => setRegulateOpen(true)} />
            </div>
          )}
        </div>
        <p className="brand-tag">{t('drawer.appTag')}</p>
        {!online && (
          <p className="offline-banner" role="status">
            {t('app.offlineBanner')}
          </p>
        )}
        {!showIntro && (
          <SyncConflictBanner
            conflict={syncConflict}
            notice={
              syncConflict
                ? null
                : syncNotice === t('sync.errors.vaultLocked') ||
                    syncNotice === t('sync.errors.vaultSetupRequired')
                  ? syncNotice
                  : null
            }
            onKeepLocal={() => void keepLocalConflict()}
            onUseCloud={() => void applyCloudConflict()}
            onOpenSync={() => {
              setForceOpenSync(true)
              setSettingsOpen(true)
            }}
            onDismissNotice={() => setSyncNotice(null)}
          />
        )}
        {!showIntro && !regulateOpen && <ProductNav active="schublade" />}
        {!showIntro && !regulateOpen && showBridgeTip && (
          <BridgeTip
            side="schublade"
            onDismiss={() => setShowBridgeTip(false)}
          />
        )}
      </header>

      <main className="main">
        {showIntro ? (
          <SchubladeIntro key={introKey} onDone={finishIntro} />
        ) : paywallBlocked ? (
          <PaywallGate
            product="schublade"
            signedIn={Boolean(syncEmail)}
            onSignIn={() => setSignInOpen(true)}
          />
        ) : (
        <section className="block drawer-app-block">
          {sparkFlash && (
            <div className="buddy-card drawer-flash" role="status">
              <span className="buddy-label">{t('common.buddy')}</span>
              <p>{sparkFlash}</p>
            </div>
          )}

          <div className="drawer-today">
            <h2 className="drawer-today-title">{t('drawer.todayTitle')}</h2>
            <p className="block-hint">{t('drawer.todayLead')}</p>
            {day.introButtonOnSurface && (
              <div className="intro-surface">
                <button
                  type="button"
                  className="secondary lg"
                  onClick={openIntro}
                >
                  {t('drawer.intro.surfaceButton')}
                </button>
                <label className="intro-hide-check">
                  <input
                    type="checkbox"
                    checked={false}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setDay((d) => ({
                          ...d,
                          introButtonOnSurface: false,
                        }))
                      }
                    }}
                  />
                  {t('drawer.intro.hideSurfaceButton')}
                </label>
              </div>
            )}
            {nowTasks.length === 0 ? (
              <p className="block-hint">{t('drawer.todayEmptyHint')}</p>
            ) : (
              <ul className="drawer-today-list">
                {nowTasks.map((task) => (
                  <li key={task.id} className="drawer-today-item">
                    <div className="drawer-today-main">
                      <strong>
                        {lifeTemplateLabel(task.title, t)}
                      </strong>
                      {task.parentTitle && (
                        <p className="task-parent-line">
                          {t('drawer.parentLine', { title: task.parentTitle })}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className="primary sm"
                      onClick={() => completeTodayTask(task)}
                    >
                      {t('drawer.markDone')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <Suspense fallback={<div className="app-route-fallback" aria-busy />}>
            <DrawerWorkspace
              variant="page"
              advanced={drawerAdvanced}
              drawer={drawer}
              setDrawer={updateDrawer}
              day={day}
              setDay={setDay}
              aiChopOptIn={aiChopOptIn}
              readyCap={readyCap}
            />
          </Suspense>
        </section>
        )}

        {!showIntro && !paywallBlocked && !regulateOpen && (
          <button
            type="button"
            className="spark-btn drawer-spark-fab"
            onClick={() => setCaptureOpen(true)}
          >
            {t('focus.sparkBar.capture')}
          </button>
        )}

        {!showIntro && !paywallBlocked && captureOpen && (
          <Suspense fallback={null}>
            <SparkCapture
              open={captureOpen}
              onClose={() => setCaptureOpen(false)}
              onSave={saveSpark}
            />
          </Suspense>
        )}

        {!showIntro && (
        <div className="plan-footer">
          <details
            className="settings-panel settings-panel--from-gear"
            open={settingsOpen}
            onToggle={(e) => {
              // Nested <details> fire bubbling toggle — only react to this panel.
              if (e.target !== e.currentTarget) return
              setSettingsOpen(e.currentTarget.open)
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setSettingsOpen(false)
            }}
          >
            <summary className="settings-panel-summary">
              {t('settings.summary')}
            </summary>
            <div className="settings-panel-sheet">
              <div className="drawer-panel-head settings-panel-head">
                <h2>{t('settings.summary')}</h2>
                <button
                  type="button"
                  className="ghost sm"
                  onClick={() => setSettingsOpen(false)}
                >
                  {t('common.ok')}
                </button>
              </div>
              <p className="block-hint">{t('drawer.appBridgeHint')}</p>
              <p>
                <Link to="/app" className="secondary sm">
                  {t('productNav.openAnker')}
                </Link>
              </p>

              <details className="settings-section">
                <summary>{t('settings.help.summary')}</summary>
                <label className="intro-hide-check settings-check">
                  <input
                    type="checkbox"
                    checked={day.introButtonOnSurface}
                    onChange={(e) =>
                      setDay((d) => ({
                        ...d,
                        introButtonOnSurface: e.target.checked,
                      }))
                    }
                  />
                  {t('settings.help.introButton')}
                </label>
                <button
                  type="button"
                  className="secondary sm"
                  onClick={openIntro}
                >
                  {t('drawer.intro.showAgain')}
                </button>
              </details>

              <label className="intro-hide-check settings-check">
                <input
                  type="checkbox"
                  checked={drawerAdvanced}
                  onChange={(e) => {
                    const on = e.target.checked
                    setDrawerAdvanced(on)
                    savePrefs({ ...loadPrefs(), drawerAdvanced: on })
                  }}
                />
                {t('settings.drawerAdvanced')}
              </label>
              <p className="block-hint">{t('settings.drawerAdvancedHint')}</p>
              <label className="intro-hide-check settings-check">
                <input
                  type="checkbox"
                  checked={aiChopOptIn}
                  onChange={(e) => {
                    const on = e.target.checked
                    setAiChopOptIn(on)
                    savePrefs({ ...loadPrefs(), drawerAiChopOptIn: on })
                  }}
                />
                {t('settings.drawerAiChop')}
              </label>
              <p className="block-hint">{t('settings.drawerAiChopHint')}</p>
              {aiChopOptIn && (
                <div className="settings-section chop-pack-settings">
                  <p className="block-hint">{t('drawer.chopAiPackSettingsLead')}</p>
                  <Suspense fallback={null}>
                    <ChopAiPackBuy />
                  </Suspense>
                </div>
              )}
              <div className="settings-row">
                <span>{t('settings.drawerReadyCap', { n: readyCap })}</span>
                <button
                  type="button"
                  className="ghost sm"
                  disabled={readyCap <= 15}
                  onClick={() => {
                    const n = Math.max(15, readyCap - 1)
                    setReadyCap(n)
                    savePrefs({ ...loadPrefs(), drawerReadyCap: n })
                  }}
                >
                  −
                </button>
                <button
                  type="button"
                  className="ghost sm"
                  disabled={readyCap >= 40}
                  onClick={() => {
                    const n = Math.min(40, readyCap + 1)
                    setReadyCap(n)
                    savePrefs({ ...loadPrefs(), drawerReadyCap: n })
                  }}
                >
                  +
                </button>
              </div>
              <p className="block-hint">{t('settings.drawerReadyCapHint')}</p>
              <details className="settings-section">
                <summary>{t('drawer.installSummary')}</summary>
                <PwaGuide product="schublade" compact />
              </details>
              <HealthDataConsent />
              <details
                className="settings-section"
                open={Boolean(syncEmail) || forceOpenSync}
                onToggle={(e) => {
                  if (e.target !== e.currentTarget) return
                  if (!e.currentTarget.open) setForceOpenSync(false)
                }}
              >
                <summary>
                  {t('settings.sync.summary')}
                  <span className="settings-section-meta">
                    {syncEmail
                      ? t('settings.sync.metaConnected')
                      : t('settings.sync.metaLocalOnly')}
                  </span>
                </summary>
                {settingsOpen && (
                  <Suspense fallback={null}>
                    <SyncSettings
                      email={syncEmail}
                      notice={syncNotice}
                      conflict={syncConflict}
                      onNotice={setSyncNotice}
                      onKeepLocal={() => void keepLocalConflict()}
                      onUseCloud={() => void applyCloudConflict()}
                      onSignedOut={() => {
                        setSyncEmail(null)
                        setSyncConflict(null)
                      }}
                      onVaultReady={() => void runSync()}
                      embedded
                    />
                  </Suspense>
                )}
              </details>
              {syncEmail ? (
                <p className="sync-status-bar" role="status">
                  {t('settings.syncStatusBar', { email: syncEmail })}
                </p>
              ) : null}
            </div>
          </details>
        </div>
        )}
      </main>

      {regulateOpen && (
        <Suspense fallback={null}>
          <RegulateDown onClose={() => setRegulateOpen(false)} />
        </Suspense>
      )}
      {signInOpen && !showIntro && (
        <Suspense fallback={null}>
          <SignInSheet
            onClose={() => setSignInOpen(false)}
            syncEmail={syncEmail}
            syncNotice={syncNotice}
            syncConflict={syncConflict}
            onSyncNotice={setSyncNotice}
            onSyncKeepLocal={() => void keepLocalConflict()}
            onSyncUseCloud={() => void applyCloudConflict()}
            onSyncSignedOut={() => {
              setSyncEmail(null)
              setSyncConflict(null)
            }}
            onSyncVaultReady={() => void runSync()}
          />
        </Suspense>
      )}
    </div>
  )
}

export default SchubladeApp
