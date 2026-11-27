// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'

let media: EventTarget & { matches: boolean }
beforeEach(() => {
  localStorage.clear()
  media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => media)
  vi.stubGlobal('fetch', vi.fn())
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function click(...names: string[]) {
  for (const name of names) fireEvent.click(screen.getByRole('button', { name }))
}

function press(...keys: string[]) {
  for (const key of keys) fireEvent.keyDown(window, { key })
}

const response = (operation: string, result: number) => Response.json({ operation, result })

it('calcula con los botones y permite cambiar el signo del resultado', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(response('add', 1002))
  render(<App />)
  click('1', '0', '0', '0', 'Sumar', '2', 'Calcular')
  expect(await screen.findByText('1.002')).toBeTruthy()
  expect(screen.getByLabelText('Expresión').textContent).toBe('1.000 + 2 =')
  click('Cambiar signo')
  expect(screen.getByLabelText('Valor actual').textContent).toBe('-1.002')
})

it('conserva el aviso de 429 y no reintenta antes del plazo del servidor', async () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-11-27T12:00:00Z'))
  vi.mocked(fetch)
    .mockResolvedValueOnce(new Response(null, { status: 429, headers: { 'Retry-After': '5' } }))
    .mockResolvedValueOnce(response('add', 3))
  render(<App />)
  click('1', 'Sumar', '2')
  await act(async () => click('Calcular'))
  click('Multiplicar')
  expect(screen.getByRole('alert').textContent).toContain('Demasiadas solicitudes')
  const retry = screen.getByRole<HTMLButtonElement>('button', { name: 'Reintentar' })
  expect(retry.disabled).toBe(true)
  act(() => vi.advanceTimersByTime(4999))
  press('Enter')
  expect(retry.disabled).toBe(true)
  expect(fetch).toHaveBeenCalledTimes(1)
  act(() => vi.advanceTimersByTime(1))
  expect(retry.disabled).toBe(false)
  await act(async () => click('Reintentar'))
  expect(screen.getByLabelText('Valor actual').textContent).toBe('3')
  expect(fetch).toHaveBeenCalledTimes(2)
})

it('acumula operandos y encadena un operador distinto usando el resultado de la API', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(response('multiply', 24)).mockResolvedValueOnce(response('subtract', 20))
  render(<App />)
  press('2', '*', '3', '*', '4', '-')
  expect(await screen.findByText('24 −')).toBeTruthy()
  press('4', 'Enter')
  expect(await screen.findByText('20')).toBeTruthy()
  const bodies = vi.mocked(fetch).mock.calls.map(([, options]) => JSON.parse(String(options?.body)))
  expect(bodies).toEqual([{ operands: [2, 3, 4] }, { operands: [24, 4] }])
})

it('muestra el error matemático y conserva la expresión para corregirla', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ error: { code: 'DIVISION_BY_ZERO' } }, { status: 422 }))
    .mockResolvedValueOnce(response('divide', 4))
  render(<App />)
  click('8', 'Dividir', '0', 'Calcular')
  expect((await screen.findByRole('alert')).textContent).toContain('No se puede dividir entre cero')
  expect(screen.getByText('Error matemático')).toBeTruthy()
  expect(screen.getByLabelText('Expresión').textContent).toBe('8 ÷ 0')
  expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull()
  click('Cerrar aviso', 'Borrar último carácter', '2', 'Calcular')
  expect(await screen.findByText('4', { selector: 'output' })).toBeTruthy()
})

it('ofrece reintentar tras un fallo transitorio', async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new TypeError('offline')).mockResolvedValueOnce(response('add', 3))
  render(<App />)
  click('1', 'Sumar', '2', 'Calcular')
  expect((await screen.findByRole('alert')).textContent).toContain('No pudimos conectar')
  expect(screen.getByLabelText('Expresión').textContent).toBe('1 + 2')
  click('Reintentar')
  expect(await screen.findByText('3', { selector: 'output' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('cancela una solicitud activa al limpiar e ignora su respuesta tardía', async () => {
  let resolve!: (value: Response) => void
  vi.mocked(fetch).mockImplementationOnce(() => new Promise(done => { resolve = done }))
  render(<App />)
  press('8', '/', '2', 'Enter')
  expect(screen.getByText('Calculando…')).toBeTruthy()
  expect((screen.getByRole('button', { name: 'Calcular' }) as HTMLButtonElement).disabled).toBe(true)
  press('Enter')
  expect(fetch).toHaveBeenCalledTimes(1)
  click('Limpiar')
  expect(vi.mocked(fetch).mock.calls[0][1]?.signal?.aborted).toBe(true)
  await act(async () => resolve(response('divide', 4)))
  expect(screen.getByLabelText('Valor actual').textContent).toBe('0')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('pide los operandos necesarios y admite signo, coma decimal y borrar con el teclado', () => {
  render(<App />)
  click('Sumar')
  expect(screen.getByRole('alert').textContent).toContain('primer número')
  press('-', '1', ',', '5', 'Backspace')
  expect(screen.getByLabelText('Valor actual').textContent).toBe('-1,')
  click('Sumar', 'Restar', 'Calcular')
  expect(screen.getByRole('alert').textContent).toContain('completar la operación')
  press('Escape')
  expect(screen.getByLabelText('Valor actual').textContent).toBe('0')
  expect(fetch).not.toHaveBeenCalled()
})

it('sigue el tema del sistema y conserva un tema manual', () => {
  const first = render(<App />)
  expect(document.documentElement.dataset.theme).toBe('light')
  act(() => {
    media.matches = true
    media.dispatchEvent(new Event('change'))
  })
  expect(document.documentElement.dataset.theme).toBe('dark')
  fireEvent.change(screen.getByRole('combobox', { name: 'Tema' }), { target: { value: 'light' } })
  expect(document.documentElement.dataset.theme).toBe('light')
  first.unmount()
  render(<App />)
  expect((screen.getByRole('combobox', { name: 'Tema' }) as HTMLSelectElement).value).toBe('light')
})
