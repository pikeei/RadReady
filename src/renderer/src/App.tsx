import { useEffect, useState } from 'react'
import type { AppInfo, ExamSummary, ExamView } from '../../shared/api'
import { ExamRunner } from './ExamRunner'
import { MockExamRunner } from './MockExamRunner'
import { Results } from './Results'
import { Study } from './Study'

/** Starts the same exam again (same questions, same order) from its seed. */
type Restart = (seed: number) => Promise<ExamView>

type Screen =
  | { name: 'study' }
  | { name: 'exam'; exam: ExamView; restart: Restart }
  | { name: 'results'; summary: ExamSummary; restart: Restart }

export function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'study' })
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [backendError, setBackendError] = useState<string | null>(null)

  useEffect(() => {
    window.api
      .getAppInfo()
      .then(setInfo)
      .catch((err: unknown) => setBackendError(String(err)))
  }, [])

  async function run(start: Restart, seed?: number) {
    const exam = await start(seed ?? Math.floor(Math.random() * 2 ** 31))
    setScreen({ name: 'exam', exam, restart: start })
  }

  const study: Screen = { name: 'study' }
  const inExam = screen.name === 'exam'

  return (
    <div className="flex min-h-screen flex-col bg-paper font-sans text-ink">
      <header className="border-b border-rule">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-10 gap-y-1 px-4 sm:px-8">
          <h1 className="font-serif text-[26px] font-semibold tracking-tight">
            {/* The name goes home to Study, except mid-exam, where leaving goes through "Quit exam". */}
            {inExam ? (
              'RadReady'
            ) : (
              <button
                type="button"
                className="hover:text-muted"
                aria-label="RadReady, go to Study"
                onClick={() => setScreen(study)}
              >
                RadReady
              </button>
            )}
          </h1>
          {!inExam && <span className="label hidden md:inline">Radiography board review</span>}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        {backendError && (
          <p role="alert" className="mb-6 rounded-md bg-red-50 p-3 text-sm text-red-800">
            Could not reach the app backend: {backendError}
          </p>
        )}
        {info && !info.persistent && (
          <p role="status" className="mb-6 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            RadReady can&rsquo;t save in this tab: it may already be open in another tab, or this is a private window.
            You can still practise, but anything you do here will be gone when you close this tab.
          </p>
        )}

        {screen.name === 'study' && (
          <Study onStart={(settings) => run((seed) => window.api.startStudyExam({ ...settings, seed }))} />
        )}

        {screen.name === 'exam' && screen.exam.mode === 'mock' && (
          <MockExamRunner
            key={screen.exam.examId}
            exam={screen.exam}
            onFinish={async () => {
              const summary = await window.api.finishExam(screen.exam.examId)
              setScreen({ name: 'results', summary, restart: screen.restart })
            }}
            onQuit={() => setScreen(study)}
          />
        )}

        {screen.name === 'exam' && screen.exam.mode === 'practice' && (
          <ExamRunner
            key={screen.exam.examId}
            exam={screen.exam}
            onFinish={async () => {
              const summary = await window.api.finishExam(screen.exam.examId)
              setScreen({ name: 'results', summary, restart: screen.restart })
            }}
            onQuit={() => setScreen(study)}
          />
        )}

        {screen.name === 'results' && (
          <Results
            summary={screen.summary}
            onRetake={() => void run(screen.restart, screen.summary.seed)}
            onDone={() => setScreen(study)}
          />
        )}
      </main>

      <footer className="border-t border-rule py-2 text-center text-xs text-muted">
        {info && (
          <>
            RadReady <span data-testid="app-version">{info.appVersion}</span> · {info.platform} · SQLite{' '}
            <span data-testid="sqlite-version">{info.sqlite}</span> · your progress stays on this device
          </>
        )}
      </footer>
    </div>
  )
}
