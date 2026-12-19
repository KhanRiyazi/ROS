// Notes live in IndexedDB on the device (room for images); sync to Drive + Sheet is optional.
const DB = 'founder_notes', ST = 'notes'
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' })
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error)
})
const tx = async (mode, fn) => {
  const db = await open()
  return new Promise((res, rej) => { const t = db.transaction(ST, mode); const r = fn(t.objectStore(ST)); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error) })
}
export const allNotes = () => tx('readonly', s => s.getAll())
export const putNote = n => tx('readwrite', s => s.put(n))
export const delNote = id => tx('readwrite', s => s.delete(id))
export const shrink = (file, max = 1280) => new Promise((res, rej) => {
  const im = new Image(), u = URL.createObjectURL(file)
  im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas')
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', 0.8)) }
  im.onerror = rej; im.src = u
})
