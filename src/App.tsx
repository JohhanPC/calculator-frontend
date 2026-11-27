import { useEffect, useRef, useState } from 'react'
import { calculate, CalculationError } from './api'
import { operations, type Operation } from './operations'
import { edit, expression, formatNumber, initial, validEntry, type Draft } from './model'
import './style.css'

const operatorKeys = Object.keys(operations) as Operation[]
const keys = ['AC', '±', 'Backspace', 'divide', '7', '8', '9', 'multiply', '4', '5', '6', 'subtract', '1', '2', '3', 'add', '0', '.', '=']
const labels: Record<string, string> = { AC: 'Limpiar', '±': 'Cambiar signo', Backspace: 'Borrar último carácter', '.': 'Separador decimal', '=': 'Calcular' }

export function App() {
  const [draft, setDraft] = useState<Draft>(initial)
  const [history, setHistory] = useState('')
  const [error, setError] = useState('')
  const [mathError, setMathError] = useState(false)
  const [busy, setBusy] = useState(false)
  const [retryAt, setRetryAt] = useState(0)
  const [pressed, setPressed] = useState('')
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem('calculator-theme') ?? 'system' } catch { return 'system' }
  })
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  const active = useRef<AbortController | null>(null)
  const snackbar = useRef<HTMLDivElement>(null)
  const [retry, setRetry] = useState<{ next?: Operation } | null>(null)
  const keyboardTimer = useRef<number | undefined>(undefined)
  const keypadFocusFromKeyboard = useRef(true)

  useEffect(() => () => { active.current?.abort(); window.clearTimeout(keyboardTimer.current) }, [])
  useEffect(() => {
    if (error) snackbar.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [error])
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => setSystemDark(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    if (!retryAt) return
    let timer: number
    function schedule() {
      const remaining = retryAt - Date.now()
      if (remaining <= 0) setRetryAt(0)
      else timer = window.setTimeout(schedule, Math.min(2147483647, remaining))
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [retryAt])
  useEffect(() => {
    document.documentElement.dataset.theme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme
  }, [systemDark, theme])
  useEffect(() => {
    try {
      localStorage.setItem('calculator-theme', theme)
    } catch {
      return
    }
  }, [theme])

  async function submit(next?: Operation) {
    const { operator, operands, entry } = draft
    if (!operator || active.current || retryAt > Date.now()) return
    if (!validEntry(entry)) { setError('Introduce un número para completar la operación.'); return }
    const request = new AbortController()
    active.current = request
    setRetry(null)
    setBusy(true)
    setError('')
    setMathError(false)
    try {
      const result = await calculate(operator, [...operands, entry].map(Number), request.signal)
      if (active.current !== request) return
      setHistory(expression(draft) + ' =')
      setDraft(next ? { operator: next, operands: [String(result)], entry: '' } : { operands: [], entry: String(result), completed: true })
    } catch (issue) {
      if (active.current !== request) return
      const message = issue instanceof Error ? issue.message : 'No se pudo calcular.'
      setError(message)
      if (issue instanceof CalculationError && issue.kind === 'math') setMathError(true)
      if (issue instanceof CalculationError && issue.kind === 'retryable') {
        setRetry({ next })
        if (issue.retryAt) setRetryAt(issue.retryAt)
      }
    } finally {
      if (active.current === request) { active.current = null; setBusy(false) }
    }
  }

  function action(key: string) {
    if (key === 'AC') {
      active.current?.abort()
      active.current = null
      setRetry(null)
      setBusy(false)
      setError('')
      setMathError(false)
      setHistory('')
      setDraft(initial)
      return
    }
    if (active.current) return
    if (key === '=') { void submit(); return }
    if (retryAt > Date.now() && draft.operator && validEntry(draft.entry) &&
        key !== draft.operator && operatorKeys.includes(key as Operation)) return
    setError('')
    setMathError(false)
    setRetry(null)
    if (!operatorKeys.includes(key as Operation)) {
      if (draft.completed) setHistory('')
      setDraft(edit(draft, key))
      return
    }
    const operator = key as Operation
    if (!draft.operator) {
      if (!validEntry(draft.entry)) {
        if (operator === 'subtract' && draft.entry === '') setDraft({ ...draft, entry: '-' })
        else setError('Introduce el primer número.')
        return
      }
      setDraft({ operator, operands: [draft.entry], entry: '' })
    } else if (draft.entry === '') {
      if (draft.operands.length === 1) setDraft({ ...draft, operator })
      else setError('Introduce el siguiente número antes de cambiar de operador.')
    } else if (operator !== draft.operator) {
      void submit(operator)
    } else if (!validEntry(draft.entry)) {
      setError('Completa el número antes de continuar.')
    } else if (draft.operands.length >= 99) {
      setError('Pulsa igual para calcular con los 100 números.')
    } else {
      setDraft({ operator, operands: [...draft.operands, draft.entry], entry: '' })
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Tab') keypadFocusFromKeyboard.current = true
      if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement &&
          (!event.target.closest('.keypad') || keypadFocusFromKeyboard.current)) return
      const match = operatorKeys.find(key => operations[key].key === event.key)
      const key = match ?? ({ Enter: '=', Escape: 'AC', Delete: 'AC', ',': '.' } as Record<string, string>)[event.key] ?? event.key
      if (!keys.includes(key)) return
      event.preventDefault()
      setPressed(key)
      window.clearTimeout(keyboardTimer.current)
      keyboardTimer.current = window.setTimeout(() => setPressed(''), 140)
      action(key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const displayValue = formatNumber(draft.entry) || '0'
  return (
    <main className="shell">
      <header className="top">
        <span className="mark" aria-hidden="true">÷</span>
        <h1>Calculadora</h1>
        <label className="theme">Tema <select value={theme} onChange={event => setTheme(event.target.value)}>
          <option value="system">Sistema ({systemDark ? 'oscuro' : 'claro'})</option><option value="light">Claro</option><option value="dark">Oscuro</option>
        </select></label>
      </header>
      <section className="instrument" aria-label="Calculadora">
        <div className="display">
          <div className="expression" tabIndex={0} aria-label="Expresión">{expression(draft) || history || 'Resultado'}</div>
          <div className="display-result">
            {mathError
              ? <div className="math-error">Error matemático</div>
              : <output className="value" tabIndex={0} aria-label="Valor actual" style={{ fontSize: displayValue.length > 15 ? '1.55rem' : undefined }}>{displayValue}</output>}
          </div>
          <div className="status" role="status">{busy ? 'Calculando…' : ''}</div>
        </div>
        <div className="keypad" onPointerDown={() => { keypadFocusFromKeyboard.current = false }}>
          {keys.map(key => {
            const operation = operatorKeys.includes(key as Operation) ? operations[key as Operation] : undefined
            return <button key={key} type="button" data-key={key} data-kind={operation ? 'operator' : key === '=' ? 'equals' : labels[key] && key !== '.' ? 'utility' : 'digit'}
              data-pressed={pressed === key || undefined} aria-pressed={operation ? draft.operator === key : undefined}
              aria-label={operation?.label ?? labels[key]} disabled={key !== 'AC' && (busy || (key === '=' && retryAt > 0))} onClick={() => action(key)}>
              {operation?.symbol ?? (key === 'Backspace' ? '⌫' : key === '.' ? ',' : key)}
            </button>
          })}
        </div>
      </section>
      {error && <div className="snackbar" ref={snackbar}>
        <span role="alert">{error}</span>
        <button className="snackbar-close" type="button" aria-label="Cerrar aviso" onClick={() => { setRetry(null); setError('') }}>×</button>
        {retry && <button className="snackbar-retry" type="button" disabled={busy || retryAt > 0} onClick={() => void submit(retry.next)}>Reintentar</button>}
      </div>}
      <footer><span><kbd>Enter</kbd> calcular <span aria-hidden="true">·</span> <kbd>Esc</kbd> limpiar</span><a href="/docs/">Documentación API</a></footer>
    </main>
  )
}
