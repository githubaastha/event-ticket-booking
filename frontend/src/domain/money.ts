const PRICE_PATTERN = /^(\d+)(?:\.(\d{1,2}))?$/

/** Converts a decimal string such as "199.99" to whole paise (19999), or null if invalid. */
function toPaise(value: string): number | null {
  const match = PRICE_PATTERN.exec(value.trim())
  if (!match) return null
  const rupees = Number(match[1])
  const paise = Number((match[2] ?? '').padEnd(2, '0'))
  return rupees * 100 + paise
}

function fromPaise(total: number): string {
  const rupees = Math.floor(total / 100)
  const paise = String(total % 100).padStart(2, '0')
  return `${rupees}.${paise}`
}

/** "1500" or "1500.00" becomes "₹1,500.00". Text that is not a price is returned unchanged. */
export function formatMoney(value: string): string {
  const total = toPaise(value)
  if (total === null) return value
  const rupees = new Intl.NumberFormat('en-IN').format(Math.floor(total / 100))
  return `₹${rupees}.${String(total % 100).padStart(2, '0')}`
}

/** price x tickets as a decimal string, computed in whole paise so floats never drift. */
export function multiplyMoney(price: string, tickets: number): string {
  const paise = toPaise(price)
  if (paise === null || !Number.isInteger(tickets) || tickets < 0) return '0.00'
  return fromPaise(paise * tickets)
}