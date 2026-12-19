import { useEffect, useMemo, useState } from 'react'
import { allNotes, putNote, delNote, shrink } from './notes.js'
import { pushNote, hasCloud } from './api.js'

const KINDS = {
  idea: ['💡', 'Idea', 'Problem:\nCustomer:\nSolution:\nWhy now:\nNext step (24h):\n'],
  meeting: ['🤝', 'Meeting', 'Who:\nAgenda:\nDecisions:\nAction items (owner, date):\n'],
  lead: ['👤', 'Lead / Client', 'Name / org:\nNeed:\nBudget:\nFollow-up date:\nStatus:\n'],
  learning: ['📚', 'Learning', 'Key lesson:\nHow I will use it:\nSource:\n'],
  link: ['🔗', 'Link', ''],
  win: ['🏆', 'Win', 'What happened:\nProof:\nNumbers:\n'],
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const tagsOf = n => [...new Set([...(n.tags || '').split(',').map(t => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean), ...((n.body || '').match(/#\w+/g) || []).map(t => t.slice(1).toLowerCase())])]
const domain = u => { try { return new URL(u).hostname.replace('www.', '') } catch { return u } }
const norm = l => { l = (l || '').trim(); return !l ? '' : /^https?:\/\//i.test(l) ? l : 'https://' + l }
const linkify = t => t.split(/(https?:\/\/[^\s]+)/g).map((p, i) => /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{domain(p)}</a> : p)
const blank = kind => ({ id: uid(), kind, title: '', body: KINDS[kind][2], link: '', tags: '', image: '', imageUrl: '', pinned: false, created: new Date().toISOString() })

export default function Notes() {
  const [notes, setNotes] = useState([]), [q, setQ] = useState(''), [kind, setKind] = useState(''), [tag, setTag] = useState('')
  const [ed, setEd] = useState(null), [box, setBox] = useState(null), [msg, setMsg] = useState(''), [quick, setQuick] = useState('')
  const load = () => allNotes().then(a => setNotes((a || []).sort((x, y) => (y.pinned ? 1 : 0) - (x.pinned ? 1 : 0) || y.updated.localeCompare(x.updated))))
  useEffect(() => { load() }, [])
  const persist = async n => { await putNote({ ...n, link: norm(n.link), updated: new Date().toISOString(), synced: false }); await load() }
  const quickAdd = async e => {
    e.preventDefault(); const t = quick.trim(); if (!t) return
    const isUrl = /^https?:\/\/\S+$/i.test(t)
    await persist(isUrl ? { ...blank('link'), title: domain(t), link: t, body: '' } : { ...blank('idea'), title: t.slice(0, 60), body: t })
    setQuick('')
  }
  const tags = useMemo(() => { const m = {}; notes.forEach(n => tagsOf(n).forEach(t => m[t] = (m[t] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12) }, [notes])
  const list = notes.filter(n => (!kind || n.kind === kind) && (!tag || tagsOf(n).includes(tag)) && JSON.stringify([n.title, n.body, n.link, n.tags]).toLowerCase().includes(q.toLowerCase()))
  const attach = async f => { if (f) setEd({ ...ed, image: await shrink(f), imageUrl: '' }) }
  const setK = k => setEd({ ...ed, kind: k, body: !ed.body.trim() || ed.body === KINDS[ed.kind][2] ? KINDS[k][2] : ed.body })
  const md = () => notes.map(n => `## ${KINDS[n.kind][0]} ${n.title || 'Untitled'}\n*${KINDS[n.kind][1]} · ${tagsOf(n).map(t => '#' + t).join(' ')} · ${n.updated.slice(0, 10)}*\n\n${n.body}\n${n.link ? `\n[${domain(n.link)}](${n.link})\n` : ''}`).join('\n---\n\n')
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md()], { type: 'text/markdown' })); a.download = 'founder-notes.md'; a.click() }
  const sync = async () => {
    const todo = notes.filter(n => !n.synced); let ok = 0; setMsg('Syncing ' + todo.length + '...')
    for (const n of todo) {
      try {
        const r = await pushNote({ note_id: n.id, kind: n.kind, title: n.title, body: n.body, tags: tagsOf(n).join(','), link: n.link, image_base64: n.image && !n.imageUrl ? n.image : undefined, image_url: n.imageUrl })
        if (!r.ok) throw new Error(r.error)
        await putNote({ ...n, synced: true, imageUrl: r.image_url || n.imageUrl }); ok++
      } catch (e) { setMsg('⚠ ' + e.message); break }
    }
    await load(); if (ok === todo.length) setMsg('✓ Synced ' + ok + ' notes')
  }
  const pending = notes.filter(n => !n.synced).length
  return (<>
    <form className="card quick" onSubmit={quickAdd}><input placeholder="Quick capture: type an idea or paste a link, press Enter" value={quick} onChange={e => setQuick(e.target.value)} />
      <button className="btn pri">Add</button><button type="button" className="btn" onClick={() => setEd(blank('idea'))}>+ Full note</button></form>
    <div className="chips">{Object.entries(KINDS).map(([k, v]) => <button key={k} className={'chip ' + (kind === k ? 'on' : '')} onClick={() => setKind(kind === k ? '' : k)}>{v[0]} {v[1]}</button>)}</div>
    <div className="row"><input className="search" placeholder="Search notes..." value={q} onChange={e => setQ(e.target.value)} />
      <button className="btn" onClick={download} disabled={!notes.length}>⬇ Markdown</button>
      {hasCloud && <button className="btn" onClick={sync} disabled={!pending}>☁ Sync ({pending})</button>}</div>
    {msg && <small className="muted">{msg}</small>}
    {tags.length > 0 && <div className="chips">{tags.map(([t, c]) => <button key={t} className={'chip sm ' + (tag === t ? 'on' : '')} onClick={() => setTag(tag === t ? '' : t)}>#{t} {c}</button>)}</div>}
    {!notes.length && <div className="card"><h3>Your founder notebook is empty</h3><p className="muted">Capture ideas, meetings, leads, lessons, links and photos in seconds. Use templates for structure and #tags to find things later. Everything stays on this device; sync to your Drive when you want a backup.</p></div>}
    <div className="notes">{list.map(n => (<article key={n.id} className={'note ' + (n.pinned ? 'pin' : '')} onClick={() => setEd({ ...n })}>
      {n.image && <img src={n.image} alt="" onClick={e => { e.stopPropagation(); setBox(n.image) }} />}
      <div className="nh"><span>{KINDS[n.kind][0]}</span><b>{n.title || 'Untitled'}</b>{n.pinned && <span>📌</span>}</div>
      {n.body && <p>{linkify(n.body.slice(0, 280))}</p>}
      {n.link && <a className="lk" href={n.link} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>🔗 {domain(n.link)}</a>}
      <div className="tg">{tagsOf(n).map(t => <em key={t}>#{t}</em>)}</div><small>{new Date(n.updated).toLocaleDateString()}{n.synced ? ' · ☁' : ''}</small></article>))}</div>
    {ed && <div className="modal" onClick={() => setEd(null)}><div className="sheet" onClick={e => e.stopPropagation()}>
      <div className="row between"><h3>{notes.find(n => n.id === ed.id) ? 'Edit note' : 'New note'}</h3><button className="btn x" onClick={() => setEd(null)} aria-label="Close">✕</button></div>
      <div className="chips">{Object.entries(KINDS).map(([k, v]) => <button type="button" key={k} className={'chip sm ' + (ed.kind === k ? 'on' : '')} onClick={() => setK(k)}>{v[0]} {v[1]}</button>)}</div>
      <input placeholder="Title" value={ed.title} onChange={e => setEd({ ...ed, title: e.target.value })} />
      <textarea rows={8} placeholder="Write here... use #tags" value={ed.body} onChange={e => setEd({ ...ed, body: e.target.value })} />
      <input placeholder="Link (https://...)" value={ed.link} onChange={e => setEd({ ...ed, link: e.target.value })} />
      <input placeholder="Tags: pricing, school, python" value={ed.tags} onChange={e => setEd({ ...ed, tags: e.target.value })} />
      {ed.image && <div className="prev"><img src={ed.image} alt="" /><button className="btn" onClick={() => setEd({ ...ed, image: '', imageUrl: '' })}>Remove image</button></div>}
      <div className="row"><label className="btn">🖼 Add image<input hidden type="file" accept="image/*" onChange={e => attach(e.target.files[0])} /></label>
        <label className="btn">📷 Camera<input hidden type="file" accept="image/*" capture="environment" onChange={e => attach(e.target.files[0])} /></label>
        <button className="btn" onClick={() => setEd({ ...ed, pinned: !ed.pinned })}>{ed.pinned ? '📌 Pinned' : 'Pin'}</button></div>
      <div className="row between"><div className="row"><button className="btn pri" onClick={async () => { await persist(ed); setEd(null) }}>Save note</button><button className="btn" onClick={() => setEd(null)}>Cancel</button></div>
        {notes.find(n => n.id === ed.id) && <button className="btn" onClick={async () => { if (confirm('Delete this note from this device?')) { await delNote(ed.id); await load(); setEd(null) } }}>🗑 Delete</button>}</div>
    </div></div>}
    {box && <div className="modal" onClick={() => setBox(null)}><button className="btn x lbx" onClick={() => setBox(null)}>✕ Close</button><img className="big" src={box} alt="" /></div>}
  </>)
}
