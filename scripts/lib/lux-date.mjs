const TZ = 'Europe/Luxembourg'

/** Calendar YYYY-MM-DD in Europe/Luxembourg. */
export function luxDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** mon|tue|wed|thu|fri|sat|sun in Europe/Luxembourg. */
export function luxWeekday(now = new Date()) {
  const day = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ,
    weekday: 'short',
  })
    .format(now)
    .toLowerCase()
  const map = {
    mon: 'mon',
    tue: 'tue',
    wed: 'wed',
    thu: 'thu',
    fri: 'fri',
    sat: 'sat',
    sun: 'sun',
  }
  return map[day] ?? day.slice(0, 3)
}

export function luxNowIso(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZoneName: 'shortOffset',
  }).formatToParts(now)

  const get = (type) => parts.find((p) => p.type === type)?.value
  const offsetRaw = (get('timeZoneName') || 'GMT').replace('GMT', '').replace('UTC', '')
  let normalized = '+00:00'
  if (offsetRaw) {
    const m = offsetRaw.match(/^([+-]?)(\d{1,2})(?::?(\d{2}))?$/)
    if (m) {
      const sign = m[1] === '-' ? '-' : '+'
      const hh = m[2].padStart(2, '0')
      const mm = (m[3] || '00').padStart(2, '0')
      normalized = `${sign}${hh}:${mm}`
    }
  }

  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}${normalized}`
}

export { TZ }
