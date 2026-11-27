import type { Operation } from './operations'
export class CalculationError extends Error {
  constructor(
    message: string,
    readonly kind: 'math' | 'request' | 'retryable' = 'request',
    readonly retryAt?: number,
  ) { super(message) }
}

const messages: Record<string, string> = {
  DIVISION_BY_ZERO: 'No se puede dividir entre cero. Cambia el divisor.',
  INVALID_OPERAND_COUNT: 'Introduce entre 2 y 100 números.',
  INVALID_OPERAND: 'Introduce números válidos.',
  RESULT_NOT_FINITE: 'El resultado supera el rango admitido.',
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}
}

export async function calculate(operation: Operation, operands: number[], signal: AbortSignal): Promise<number> {
  const timeout = AbortSignal.timeout(8000)
  try {
    const response = await fetch('/api/v1/operations/' + operation, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operands }),
      signal: AbortSignal.any([signal, timeout]),
    })
    const body: unknown = await response.json().catch(() => null)
    if (signal.aborted || timeout.aborted) throw new Error('Request aborted')
    if (response.status === 429) {
      const retry = response.headers.get('Retry-After')
      const now = Date.now()
      const time = retry && /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry ?? '')
      throw new CalculationError('Demasiadas solicitudes. Espera antes de reintentar.', 'retryable', Number.isFinite(time) ? time : now + 3000)
    }
    if (response.status >= 500) throw new CalculationError('El servicio no está disponible. Puedes reintentar.', 'retryable')
    if (response.status === 404) throw new CalculationError('La operación no está disponible en el servidor.')
    if (!response.ok) {
      const code = record(record(body).error).code
      const message = typeof code === 'string' && Object.hasOwn(messages, code) ? messages[code] : undefined
      const kind = response.status === 422 && (code === 'DIVISION_BY_ZERO' || code === 'RESULT_NOT_FINITE') ? 'math' : 'request'
      throw new CalculationError(message ?? 'No se pudo procesar la solicitud. Revisa los datos.', kind)
    }
    const data = record(body)
    if (data.operation !== operation || typeof data.result !== 'number' || !Number.isFinite(data.result)) {
      throw new CalculationError('El servidor devolvió una respuesta inesperada.', 'retryable')
    }
    return data.result
  } catch (error) {
    if (signal.aborted || error instanceof CalculationError) throw error
    if (timeout.aborted) throw new CalculationError('El servidor tardó demasiado. Puedes reintentar.', 'retryable')
    throw new CalculationError('No pudimos conectar con el servidor. Revisa la conexión y reintenta.', 'retryable')
  }
}
