export const operations = {
  add: { symbol: '+', key: '+', label: 'Sumar' },
  subtract: { symbol: '−', key: '-', label: 'Restar' },
  multiply: { symbol: '×', key: '*', label: 'Multiplicar' },
  divide: { symbol: '÷', key: '/', label: 'Dividir' },
} as const

export type Operation = keyof typeof operations
