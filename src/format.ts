export function today(): string {
  const d = new Date()
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')
}

export function monthStart() { return today().slice(0, 7) + '-01' }

export function dateLabel(date: string): string {
  const [y, m, d] = date.slice(0, 10).split('-')
  return y && m && d ? d + '.' + m + '.' + y : date
}

export function money(value: string | bigint): string {
  if (typeof value === 'bigint') {
    const negative = value < 0n
    const absolute = negative ? -value : value
    return (negative ? '−' : '') + (absolute / 100n).toLocaleString('ru-RU') + ',' + String(absolute % 100n).padStart(2, '0') + ' ₽'
  }
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value)
  if (!match) return value + ' ₽'
  return (match[1] ? '−' : '') + BigInt(match[2]).toLocaleString('ru-RU') + ',' + (match[3] || '').padEnd(2, '0') + ' ₽'
}

export function cents(value: string): bigint {
  const match = /^(-?)(\d+)(?:\.(\d{1,2}))?$/.exec(value)
  if (!match) return 0n
  const result = BigInt(match[2]) * 100n + BigInt((match[3] || '').padEnd(2, '0'))
  return match[1] ? -result : result
}

export function inputMoney(value: string, positive = true): string {
  const normalized = value.trim().replace(',', '.')
  if (!/^\d{1,12}(?:\.\d{1,2})?$/.test(normalized) || (positive && cents(normalized) <= 0n)) {
    throw new Error(positive ? 'Укажите сумму больше нуля с точностью до копейки.' : 'Укажите неотрицательную сумму с точностью до копейки.')
  }
  const [integer, fractional = ''] = normalized.split('.')
  return BigInt(integer).toString() + '.' + fractional.padEnd(2, '0')
}

export function initials(name: string) { return name.trim().split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase()).join('') || 'Н' }

/** ISO dates stay in the API; the input always uses Russian day-month-year order. */
export function parseRussianDate(text: string): string | null {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text)
  if (!match) return null
  const [, dd, mm, yyyy] = match
  const day = Number(dd), month = Number(mm), year = Number(yyyy)
  if (year < 1 || month < 1 || month > 12 || day < 1) return null
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  return day <= days[month - 1] ? yyyy+'-'+mm+'-'+dd : null
}


export function monthLabel(month: string) {
  const [year, value] = month.split('-').map(Number)
  const date = new Date(2000, value-1, 1)
  date.setFullYear(year)
  return new Intl.DateTimeFormat('ru-RU',{year:'numeric', month:'long'}).format(date)
}

export function shiftMonth(month: string, offset: number): string {
  const [year, value] = month.split('-').map(Number)
  const total = year*12+value-1+offset
  const nextYear = Math.floor(total/12)
  if (nextYear<1 || nextYear>9999) return month
  const nextMonth = ((total%12)+12)%12+1
  return String(nextYear).padStart(4,'0')+'-'+String(nextMonth).padStart(2,'0')
}

export function percentOf(amount: string, total: string): number {
  const a = cents(amount), t = cents(total)
  if(t <= 0n) return a > 0n ? 100 : 0
  return Math.max(0, Math.min(100, Number(a*10000n/t)/100))
}
