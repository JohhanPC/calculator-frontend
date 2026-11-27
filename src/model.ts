import { operations, type Operation } from './operations'

export type Draft = { entry: string; operator?: Operation; operands: string[]; completed?: boolean }
export const initial: Draft = { entry: '', operands: [] }

export function formatNumber(value: string): string {
  const [mantissa, exponent] = value.split('e')
  const [integer, fraction] = mantissa.split('.')
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return grouped + (fraction === undefined ? '' : ',' + fraction) + (exponent === undefined ? '' : 'e' + exponent)
}

export function edit(draft: Draft, key: string): Draft {
  const current = draft.completed ? { ...initial, entry: key === 'Backspace' || key === '±' ? draft.entry : '' } : draft
  if (key === 'Backspace') return { ...current, entry: current.entry.slice(0, -1) }
  if (key === '±') return { ...current, entry: current.entry.startsWith('-') ? current.entry.slice(1) : '-' + current.entry }
  if (key === '.' && current.entry.includes('.')) return current
  if (current.entry.length >= 24) return current
  const entry = key === '.' && ['', '-'].includes(current.entry) ? current.entry + '0.' : current.entry + key
  return { ...current, entry }
}

export function expression(draft: Draft): string {
  if (!draft.operator) return ''
  const symbol = operations[draft.operator].symbol
  const separator = ' ' + symbol + ' '
  return draft.operands.map(formatNumber).join(separator) + separator.trimEnd() + (draft.entry ? ' ' + formatNumber(draft.entry) : '')
}

export function validEntry(entry: string): boolean {
  return entry !== '' && entry !== '-' && Number.isFinite(Number(entry))
}
