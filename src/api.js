const URL = import.meta.env.VITE_API_URL
const KEY = import.meta.env.VITE_API_KEY
const LS = 'edp_records'
const local = () => { try { return JSON.parse(localStorage.getItem(LS)) || [] } catch { return [] } }
const put = r => localStorage.setItem(LS, JSON.stringify(r))

async function call(url, opt) {
  const t = await (await fetch(url, opt)).text()
  try { return JSON.parse(t) } catch {
    throw new Error('Apps Script sent a web page, not JSON. Redeploy: Deploy > Manage deployments > Edit > New version, Execute as Me, Access Anyone. Use the URL ending in /exec.')
  }
}
const post = (type, f) => call(URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: KEY, type, ...f }) })

export const hasCloud = !!URL
export const pushNote = n => post('note', n)

export async function loadAll() {
  const l = local()
  if (!URL) return { rows: l, status: 'local' }
  try {
    const d = await call(`${URL}?action=all`)
    const rows = [...(d.data || []), ...l.filter(x => x._pending)]
    put(rows); return { rows, status: 'cloud' }
  } catch (e) { return { rows: l, status: 'offline', error: e.message } }
}
export async function save(type, fields) {
  const rec = { timestamp: new Date().toISOString(), type, ...fields }
  if (!URL) { put([...local(), rec]); return { status: 'local' } }
  try {
    const r = await post(type, fields); if (!r.ok) throw new Error(r.error)
    put([...local(), rec]); return { status: 'cloud' }
  } catch (e) { put([...local(), { ...rec, _pending: true }]); return { status: 'pending', error: e.message } }
}
export async function syncPending() {
  const l = local(); let n = 0
  for (const r of l) if (r._pending) {
    try { const { _pending, timestamp, type, ...f } = r; const x = await post(type, f); if (x.ok) { delete r._pending; n++ } } catch { break }
  }
  put(l); return n
}
