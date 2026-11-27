import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculate } from './api'
import { edit, expression, formatNumber, initial, validEntry } from './model'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('entrada', () => {
  it.each([
    ['1000', '1.000'],
    ['1234567.05', '1.234.567,05'],
    ['-1234567890.', '-1.234.567.890,'],
    ['1.25e+24', '1,25e+24'],
  ])('muestra %s como %s', (raw, formatted) => {
    expect(formatNumber(raw)).toBe(formatted)
  })

  it('agrupa los operandos tanto escritos como confirmados', () => {
    expect(expression({ operator: 'add', operands: ['1000000'], entry: '2500.50' })).toBe('1.000.000 + 2.500,50')
  })
  it('admite signo y un solo decimal', () => {
    const draft = ['±', '.', '5', '.'].reduce(edit, initial)
    expect(draft.entry).toBe('-0.5')
    expect(edit(draft, 'Backspace').entry).toBe('-0.')
    expect(validEntry(draft.entry)).toBe(true)
    expect(validEntry('-')).toBe(false)
  })

  it('muestra la cadena y empieza de nuevo al escribir tras un resultado', () => {
    expect(expression({ operator: 'divide', operands: ['24', '3'], entry: '2' })).toBe('24 ÷ 3 ÷ 2')
    expect(edit({ entry: '4', operands: [], completed: true }, '5').entry).toBe('5')
    expect(edit({ entry: '4', operands: [], completed: true }, '±').entry).toBe('-4')
  })
})

describe('cliente HTTP', () => {
  const signal = new AbortController().signal
  it.each(['add', 'subtract', 'multiply', 'divide'] as const)('envía los operandos a %s', async operation => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ operation, result: 4 }))
    vi.stubGlobal('fetch', fetch)
    await expect(calculate(operation, [24, 3, 2], signal)).resolves.toBe(4)
    expect(fetch).toHaveBeenCalledWith('/api/v1/operations/' + operation, expect.objectContaining({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"operands":[24,3,2]}',
    }))
  })

  it.each([
    [422, { error: { code: 'DIVISION_BY_ZERO' } }, 'No se puede dividir entre cero'],
    [400, {}, 'No se pudo procesar'],
    [404, {}, 'no está disponible en el servidor'],
    [502, {}, 'El servicio no está disponible'],
    [200, { result: 4 }, 'respuesta inesperada'],
  ] as const)('traduce la respuesta %s', async (status, payload, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(payload, { status })))
    await expect(calculate('divide', [1, 0], signal)).rejects.toThrow(message)
  })

  it('respeta Retry-After', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 429, headers: { 'Retry-After': '5' } })))
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-27T12:00:00Z'))
    await expect(calculate('add', [1, 2], signal)).rejects.toMatchObject({
      kind: 'retryable',
      retryAt: Date.parse('2026-11-27T12:00:05Z'),
    })
  })

  it('traduce un fallo de conexión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')))
    await expect(calculate('add', [1, 2], signal)).rejects.toMatchObject({ kind: 'retryable', message: expect.stringContaining('No pudimos conectar') })
  })

  it.each(['DIVISION_BY_ZERO', 'RESULT_NOT_FINITE'])('identifica %s como un error matemático', async code => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: { code } }, { status: 422 })))
    await expect(calculate('divide', [1, 0], signal)).rejects.toMatchObject({ kind: 'math' })
  })
})
