import { useEffect, useMemo, useRef, useState } from 'react'
import { loadAll, save, syncPending } from './api.js'
import Notes from './Notes.jsx'
import { answer } from './assistant.js'
import { ROADMAP } from './roadmap.js'
import { allNotes } from './notes.js'
import { loadCfg, saveCfg } from './config.js'
import { ghRepos, hfList } from './integrations.js'
import './app.css'

const TYPES = {
  skill: { icon: '🧠', label: 'Skills', fields: ['name', 'level', 'evidence_url'], title: 'name', sub: 'level' },
  experience: { icon: '💼', label: 'Experience', fields: ['role', 'organization', 'years', 'impact'], title: 'role', sub: 'organization' },
  achievement: { icon: '🏆', label: 'Achievements', fields: ['title', 'date', 'students_reached', 'proof_url'], title: 'title', sub: 'students_reached' },
  testimonial: { icon: '💬', label: 'Testimonials', fields: ['from_name', 'quote', 'rating', 'role'], title: 'from_name', sub: 'quote' },
}
const WEIGHT = { skill: 5, experience: 10, achievement: 15, testimonial: 10 }
const num = v => Number(v) || 0
const STAGES = [
  ['Collect', '📝', 'Data starts at the form. Good UX means fewer fields, clear labels, instant feedback.', 'Add 3 skills in your Asset Vault and notice what slowed you down.', 'https://www.kaggle.com/learn/intro-to-programming'],
  ['Clean', '🧹', 'Remove duplicates, fix types, handle missing values. Dirty data breaks every chart.', 'Export your CSV in Pipeline and spot one empty or inconsistent column.', 'https://pandas.pydata.org/docs/getting_started/index.html'],
  ['Explore', '🔎', 'Count, group, compare. Ask one question per chart: what is bigger, what changed, what is related?', 'Find which record type you have the most of, and why.', 'https://www.kaggle.com/learn/pandas'],
  ['Visualize', '📊', 'UI turns numbers into decisions. One message per chart, labelled axes, no decoration.', 'Redraw your Asset Monitor bars with one headline sentence above them.', 'https://www.kaggle.com/learn/data-visualization'],
  ['Model', '🤖', 'Pick a simple model first. Train, test on unseen data, explain the result in plain words.', 'Open a Hugging Face course lesson and run one notebook.', 'https://huggingface.co/learn'],
  ['Deploy', '🚀', 'CI/CD ships code and data automatically: GitHub Actions to Kaggle to Hugging Face.', 'Push a README edit and watch your Actions tab run.', 'https://docs.github.com/actions'],
]
const ext = (href, children, cls = 'btn') => <a className={cls} href={href} target="_blank" rel="noopener noreferrer">{children}</a>

function useAsync(fn, deps) {
  const [s, set] = useState({ d: null, e: '', l: true })
  useEffect(() => {
    let ok = true; set({ d: null, e: '', l: true })
    Promise.resolve().then(fn).then(d => ok && set({ d, e: '', l: false })).catch(e => ok && set({ d: null, e: e.message, l: false }))
    return () => { ok = false }
  }, deps)
  return s
}
const Async = ({ s, empty, children }) => s.l ? <div className="skel" /> : s.e ? <p className="err">{s.e}</p> : !s.d || !s.d.length ? <p className="muted">{empty}</p> : children(s.d)

function useStats(rows) {
  return useMemo(() => {
    const c = t => rows.filter(r => r.type === t)
    const reach = c('achievement').reduce((s, r) => s + num(r.students_reached), 0)
    const rated = c('testimonial').filter(r => r.rating)
    const avg = rated.length ? rated.reduce((s, r) => s + num(r.rating), 0) / rated.length : 0
    const index = Object.keys(WEIGHT).reduce((s, t) => s + c(t).length * WEIGHT[t], 0) + Math.round(reach / 10)
    return { c, reach, avg, index, level: index < 100 ? 'Seed' : index < 400 ? 'Builder' : index < 1000 ? 'Founder-ready' : 'Visionary', pct: Math.min(100, index / 10) }
  }, [rows])
}

function Academy({ prog, setProg }) {
  const done = STAGES.filter(x => prog[x[0]]).length
  return (<>
    <div className="card"><h2>Data Academy: from UI to UX of data</h2><p className="muted">Six stages. Do the task, tick it, earn 100 XP. Each stage links to an official course.</p>
      <div className="track"><u style={{ width: done / STAGES.length * 100 + '%' }} /></div><small>{done} of {STAGES.length} stages complete</small></div>
    <div className="grid">{STAGES.map(([n, ic, concept, task, link], i) => (
      <div className={'card stage ' + (prog[n] ? 'ok' : '')} key={n}><span className="num">{i + 1}</span><h3>{ic} {n}</h3>
        <p>{concept}</p><p className="task"><b>Your task:</b> {task}</p>
        <div className="row">{ext(link, 'Official lesson ↗')}<button className={'btn ' + (prog[n] ? '' : 'pri')} onClick={() => setProg({ ...prog, [n]: !prog[n] })}>{prog[n] ? 'Undo' : 'Mark done'}</button></div></div>))}</div>
  </>)
}

function Vault({ rows, onSave, s }) {
  const [t, setT] = useState('skill'), [f, setF] = useState({}), [msg, setMsg] = useState(''), m = TYPES[t]
  const go = async e => {
    e.preventDefault(); const r = await onSave(t, f); setF({})
    setMsg(r.status === 'cloud' ? '✓ Saved to your Sheet' : r.status === 'local' ? '✓ Saved on this device' : '⚠ Saved on device, will sync. ' + r.error)
  }
  return (<>
    <div className="tabs">{Object.entries(TYPES).map(([k, v]) => <button key={k} className={k === t ? 'on' : ''} onClick={() => { setT(k); setF({}); setMsg('') }}>{v.icon} {v.label} <em>{s.c(k).length}</em></button>)}</div>
    <div className="split"><form className="card form" onSubmit={go}><h3>Add {m.label.toLowerCase()}</h3>
      {m.fields.map(k => <label key={k}>{k.replace(/_/g, ' ')}<input value={f[k] || ''} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>)}
      <button className="btn pri">Save to vault</button><small>{msg}</small></form>
      <div className="card"><h3>{m.label} ({s.c(t).length})</h3>
        {s.c(t).length ? s.c(t).slice().reverse().map((r, i) => <div className="item" key={i}><b>{r[m.title]}</b><small>{r[m.sub]}</small></div>) : <p className="muted">Nothing yet. Your first record starts your asset base.</p>}</div></div>
  </>)
}

function Code({ cfg }) {
  const s = useAsync(() => cfg.github ? ghRepos(cfg.github) : null, [cfg.github])
  const [q, setQ] = useState(''), [lang, setLang] = useState(''), [n, setN] = useState(30)
  const repos = s.d || [], langs = useMemo(() => { const m = {}; repos.forEach(r => r.language && (m[r.language] = (m[r.language] || 0) + 1)); return Object.entries(m).sort((a, b) => b[1] - a[1]) }, [repos])
  const list = repos.filter(r => (!lang || r.language === lang) && (r.name + (r.description || '')).toLowerCase().includes(q.toLowerCase()))
  return (<>
    <div className="card"><div className="row between"><h2>💻 {cfg.github || 'GitHub'}: {repos.length} public repos</h2>{ext(`https://github.com/${cfg.github}?tab=repositories`, 'Open on GitHub ↗', 'btn pri')}</div>
      {langs.slice(0, 6).map(([l, c]) => <div className="bar" key={l}><span>{l}</span><i><u style={{ width: c / langs[0][1] * 100 + '%' }} /></i><em>{c}</em></div>)}</div>
    <div className="row"><input className="search" placeholder="Search repos..." value={q} onChange={e => setQ(e.target.value)} />
      <select value={lang} onChange={e => setLang(e.target.value)}><option value="">All languages</option>{langs.map(([l]) => <option key={l}>{l}</option>)}</select></div>
    <Async s={s} empty="Set your GitHub username in Connections.">{() => (<><div className="grid">{list.slice(0, n).map(r => (
      <a className="card repo" key={r.url} href={r.url} target="_blank" rel="noopener noreferrer"><b>{r.name}</b><p>{r.description || 'No description yet'}</p>
        <small>{r.language || 'n/a'} · ★ {r.stars}{r.fork ? ' · fork' : ''}</small></a>))}</div>
      {n < list.length && <button className="btn" onClick={() => setN(n + 30)}>Show more ({list.length - n} left)</button>}</>)}</Async>
  </>)
}

function AI({ cfg }) {
  const hd = useAsync(() => cfg.huggingface ? hfList('datasets', cfg.huggingface) : null, [cfg.huggingface])
  const hm = useAsync(() => cfg.huggingface ? hfList('models', cfg.huggingface) : null, [cfg.huggingface])
  const hs = useAsync(() => cfg.huggingface ? hfList('spaces', cfg.huggingface) : null, [cfg.huggingface])
  const gr = useAsync(() => hfList('models', 'ibm-granite', 6), [])
  const kd = cfg.kaggle_datasets.split(',').map(x => x.trim()).filter(Boolean)
  const hfCards = (s, e) => <Async s={s} empty={e}>{d => <div className="grid">{d.map(x => <a className="card repo" key={x.id} href={x.url} target="_blank" rel="noopener noreferrer"><b>{x.id.split('/').pop()}</b><small>⬇ {x.downloads ?? 0} · ♥ {x.likes ?? 0}</small></a>)}</div>}</Async>
  return (<>
    <div className="card"><div className="row between"><h2>📊 Kaggle</h2>{cfg.kaggle && ext(`https://www.kaggle.com/${cfg.kaggle}`, 'Open profile ↗', 'btn pri')}</div>
      <p className="muted">Kaggle has no public browser API, so datasets are listed from your Connections (owner/dataset-slug, comma separated). The Pipeline keeps them updated.</p>
      <div className="grid">{kd.map(k => <a className="card repo" key={k} href={`https://www.kaggle.com/datasets/${k}`} target="_blank" rel="noopener noreferrer"><b>{k.split('/').pop()}</b><small>Kaggle dataset ↗</small></a>)}</div>
      {!kd.length && <p className="muted">Add your dataset slugs in Connections.</p>}</div>
    <div className="card"><div className="row between"><h2>🤗 Hugging Face</h2>{cfg.huggingface && ext(`https://huggingface.co/${cfg.huggingface}`, 'Open profile ↗', 'btn pri')}</div>
      <h4>Datasets</h4>{hfCards(hd, 'No datasets yet. Run the Pipeline sync or set your username.')}
      <h4>Models</h4>{hfCards(hm, 'No models yet.')}<h4>Spaces</h4>{hfCards(hs, 'No spaces yet.')}</div>
    <div className="card"><h2>🔷 Train AI/ML with IBM</h2><div className="row">
      {ext('https://skillsbuild.org', 'IBM SkillsBuild (free courses)')}{ext('https://www.ibm.com/products/watsonx-ai', 'watsonx.ai')}
      {ext('https://developer.ibm.com', 'IBM Developer')}{ext('https://www.ibm.com/granite', 'Granite models')}</div>
      <h4>Open IBM Granite models on Hugging Face</h4>{hfCards(gr, 'Could not load models.')}</div>
  </>)
}

function Media({ cfg }) {
  const vids = cfg.youtube_videos.split(',').map(x => x.trim()).filter(Boolean), [cur, setCur] = useState(0)
  const src = vids.length ? `https://www.youtube-nocookie.com/embed/${vids[cur] || vids[0]}` : cfg.youtube_channel_id ? `https://www.youtube-nocookie.com/embed/videoseries?list=UU${cfg.youtube_channel_id.replace(/^UC/, '')}` : ''
  const u = encodeURIComponent(cfg.site), t = encodeURIComponent(`${cfg.name}: ${cfg.tagline}`)
  const soc = [['LinkedIn', '💼', cfg.linkedin && `https://www.linkedin.com/in/${cfg.linkedin}`, `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ['X / Twitter', '🐦', cfg.twitter && `https://x.com/${cfg.twitter}`, `https://twitter.com/intent/tweet?text=${t}&url=${u}`],
    ['Facebook', '📘', cfg.facebook && `https://www.facebook.com/${cfg.facebook}`, `https://www.facebook.com/sharer/sharer.php?u=${u}`]]
  return (<>
    <div className="card"><div className="row between"><h2>🎬 YouTube</h2>{cfg.youtube_handle && ext(`https://www.youtube.com/@${cfg.youtube_handle}`, 'Open channel ↗', 'btn pri')}</div>
      {src ? <div className="video"><iframe src={src} title="YouTube" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" /></div>
        : <p className="muted">To embed videos, add your Channel ID (starts with UC, from YouTube Studio > Settings > Channel > Advanced) or video IDs in Connections.</p>}
      {vids.length > 1 && <div className="row">{vids.map((v, i) => <button key={v} className={'btn ' + (i === cur ? 'pri' : '')} onClick={() => setCur(i)}>Video {i + 1}</button>)}</div>}</div>
    <div className="grid">{soc.map(([n, ic, href, share]) => <div className="card" key={n}><h3>{ic} {n}</h3>
      <div className="row">{href ? ext(href, 'Visit profile ↗', 'btn pri') : <small className="muted">Add your handle in Connections</small>}{ext(share, 'Share my site ↗')}</div></div>)}</div>
  </>)
}

function Pipe({ rows, status, err, refresh }) {
  const dl = (name, text, mime) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click() }
  const csv = () => { const k = [...new Set(rows.flatMap(Object.keys))]; return [k.join(','), ...rows.map(r => k.map(x => JSON.stringify(r[x] ?? '')).join(','))].join('\n') }
  return (<div className="card"><h2>🔗 Data pipeline</h2><div className="flow">{['Asset Vault', 'Apps Script + Sheet', 'GitHub Actions', 'Kaggle dataset', 'Hugging Face'].map(x => <span key={x}>{x}</span>)}</div>
    <p>Backend: <b className={'st ' + status}>{status}</b></p>{err && <p className="err">{err}</p>}
    <div className="row"><button className="btn pri" onClick={async () => { await syncPending(); refresh() }}>Sync pending</button>
      <button className="btn" onClick={() => dl('records.json', JSON.stringify(rows, null, 2), 'application/json')}>Export JSON</button>
      <button className="btn" onClick={() => dl('records.csv', csv(), 'text/csv')}>Export CSV</button></div>
    <p className="muted">Every record is also cached on this device, so your data is never locked in.</p></div>)
}

function Settings({ cfg, setCfg }) {
  const L = { name: 'Your name', tagline: 'Tagline', bio: 'Short bio (home page)', email: 'Contact email', resume: 'Resume link (URL)', photo: 'Photo file or URL', site: 'Main website URL', github: 'GitHub username', kaggle: 'Kaggle username', kaggle_datasets: 'Kaggle datasets (owner/slug, comma separated)',
    huggingface: 'Hugging Face username', youtube_handle: 'YouTube handle (no @)', youtube_channel_id: 'YouTube channel ID (UC...)', youtube_videos: 'YouTube video IDs (comma separated)',
    linkedin: 'LinkedIn handle (/in/...)', twitter: 'X / Twitter handle', facebook: 'Facebook page name' }
  return (<div className="card form"><h2>⚙️ Connections</h2><p className="muted">Saved on this device. Only public usernames go here, never passwords or tokens.</p>
    <div className="grid">{Object.entries(L).map(([k, l]) => <label key={k}>{l}<input value={cfg[k]} onChange={e => setCfg({ ...cfg, [k]: e.target.value.trim() })} /></label>)}</div></div>)
}

const dev = n => `https://cdn.jsdelivr.net/gh/devicons/devicon@2.16.0/icons/${n}/${n}-original.svg`
const hide = e => { e.currentTarget.style.display = 'none' }
const ld = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
const today = () => ld(new Date())
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
const NAV = [['chat', '💬', 'Chat'], ['dash', '🧩', 'Dashboard'], ['tasks', '✅', 'Tasks'], ['cal', '📅', 'Calendar'], ['notes', '📝', 'Notes'], ['int', '🔌', 'Integrations'], ['set', '⚙️', 'Settings']]
const PROMPTS = ['Create a content plan for this month', 'Summarize my data and progress', 'What should I do next?', 'Help me write an email to a school']
const CHIPS = [['🎓 Trainer Path', 'my trainer path'], ['🔍 Smart Search', 'search: '], ['🗓 Content Plan', 'content plan'], ['💡 Brainstorm', 'brainstorm'], ['🎯 My Pitch', 'pitch']]
const TILE = { github: { img: 'github', bg: '#fff' }, kaggle: { t: 'K', bg: '#20beff' }, hf: { t: '🤗', bg: '#ffd21e' }, ibm: { t: 'IBM', bg: '#1f70c1' },
  youtube: { t: '▶', bg: '#ff0000' }, linkedin: { img: 'linkedin', bg: '#fff' }, x: { img: 'twitter', bg: '#fff' }, facebook: { t: 'f', bg: '#1877f2' } }
const INTEG = [['github', 'GitHub', c => c.github, 'gh'], ['kaggle', 'Kaggle', c => c.kaggle, 'ai'], ['hf', 'Hugging Face', c => c.huggingface, 'ai'], ['ibm', 'IBM', () => true, 'ai'],
  ['youtube', 'YouTube', c => c.youtube_handle, 'media'], ['linkedin', 'LinkedIn', c => c.linkedin, 'media'], ['x', 'X', c => c.twitter, 'media'], ['facebook', 'Facebook', c => c.facebook, 'media']]

const Tabs = ({ tabs, cur, set }) => <div className="tabs">{tabs.map(([k, l]) => <button key={k} className={k === cur ? 'on' : ''} onClick={() => set(k)}>{l}</button>)}</div>
const Ring = ({ p, label, sub }) => <div className="ring" style={{ '--p': p }}><div><b>{label}</b>{sub && <small>{sub}</small>}</div></div>

function Bot() {
  return (<svg viewBox="0 0 220 250" className="bot" aria-hidden="true"><defs>
    <radialGradient id="bg1" cx=".45" cy=".3" r=".9"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#aebcea" /></radialGradient>
    <radialGradient id="be" cx=".5" cy=".5" r=".6"><stop offset="0" stopColor="#bff0ff" /><stop offset="1" stopColor="#1d6bff" /></radialGradient></defs>
    <rect x="30" y="66" width="20" height="46" rx="10" fill="#8ea2dc" /><rect x="170" y="66" width="20" height="46" rx="10" fill="#8ea2dc" />
    <path d="M44 250 Q40 168 110 160 Q180 168 176 250Z" fill="url(#bg1)" /><rect x="90" y="138" width="40" height="22" rx="8" fill="#7186c4" />
    <rect x="46" y="30" width="128" height="116" rx="52" fill="url(#bg1)" /><rect x="60" y="52" width="100" height="70" rx="32" fill="#08102b" />
    <circle cx="88" cy="84" r="11" fill="url(#be)" /><circle cx="132" cy="84" r="11" fill="url(#be)" />
    <path d="M98 104 Q110 113 122 104" stroke="#3ea0ff" strokeWidth="3" fill="none" strokeLinecap="round" />
    <circle cx="110" cy="206" r="20" fill="#0c2a6b" stroke="#4aa3ff" strokeWidth="3" /><path d="M110 194 L120 206 L110 218 L100 206Z" fill="#4aa3ff" /></svg>)
}

function TaskList({ items, tasks, setTasks, mini }) {
  const up = (id, p) => setTasks(tasks.map(x => x.id === id ? { ...x, ...p } : x))
  return items.length ? items.map(x => (<div className="trow" key={x.id}>
    <button className={'ck ' + (x.done ? 'on' : '')} onClick={() => up(x.id, { done: !x.done })} aria-label="Toggle task">{x.done ? '✓' : ''}</button>
    <span className={x.done ? 'dn' : ''}>{x.t}</span><small>{x.time || x.date.slice(5)}</small>
    {!mini && <button className="del" onClick={() => setTasks(tasks.filter(y => y.id !== x.id))} aria-label="Delete task">✕</button>}</div>)) : <p className="muted">No tasks here yet.</p>
}
function AddTask({ tasks, setTasks, date }) {
  const [t, setT] = useState(''), [d, setD] = useState(date || today()), [tm, setTm] = useState('')
  useEffect(() => { if (date) setD(date) }, [date])
  return (<form className="row addt" onSubmit={e => { e.preventDefault(); if (!t.trim()) return; setTasks([...tasks, { id: uid(), t: t.trim(), date: d, time: tm, done: false }]); setT('') }}>
    <input placeholder="New task..." value={t} onChange={e => setT(e.target.value)} /><input type="date" value={d} onChange={e => setD(e.target.value)} />
    <input type="time" value={tm} onChange={e => setTm(e.target.value)} /><button className="btn pri">Add</button></form>)
}
function Tasks({ tasks, setTasks }) {
  const [f, setF] = useState('open')
  const list = tasks.filter(x => f === 'all' || (f === 'done') === x.done).sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))
  return (<><h1 className="h1">Tasks</h1><AddTask tasks={tasks} setTasks={setTasks} /><Tabs tabs={[['open', 'Open'], ['done', 'Done'], ['all', 'All']]} cur={f} set={setF} />
    <div className="card"><TaskList items={list} tasks={tasks} setTasks={setTasks} /></div></>)
}
function Cal({ tasks, setTasks }) {
  const n = new Date(), [y, setY] = useState(n.getFullYear()), [m, setM] = useState(n.getMonth()), [sel, setSel] = useState(today())
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), key = d => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const move = k => { const d = new Date(y, m + k, 1); setY(d.getFullYear()); setM(d.getMonth()) }
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  return (<><h1 className="h1">Calendar</h1><div className="card">
    <div className="row between"><button className="btn" onClick={() => move(-1)} aria-label="Previous month">‹</button><b>{new Date(y, m, 1).toLocaleString('en', { month: 'long', year: 'numeric' })}</b><button className="btn" onClick={() => move(1)} aria-label="Next month">›</button></div>
    <div className="cal">{'SMTWTFS'.split('').map((d, i) => <em key={i}>{d}</em>)}{cells.map((d, i) => d ? <button key={i} className={'day ' + (key(d) === sel ? 'sel ' : '') + (key(d) === today() ? 'td' : '')} onClick={() => setSel(key(d))}>{d}{tasks.some(t => t.date === key(d)) && <i />}</button> : <span key={i} />)}</div></div>
    <div className="card"><h3>Tasks on {sel}</h3><AddTask tasks={tasks} setTasks={setTasks} date={sel} /><TaskList items={tasks.filter(t => t.date === sel)} tasks={tasks} setTasks={setTasks} /></div></>)
}

function Tile({ k, label, on, onClick }) {
  const v = TILE[k]
  return <button className="tile" onClick={onClick}><span className="ti" style={{ background: v.bg }}>{v.img ? <img src={dev(v.img)} alt="" onError={hide} /> : v.t}</span><small>{label}</small>{on && <i className="live" />}</button>
}

function Chat({ cfg, msgs, send, clear }) {
  const [v, setV] = useState(''), [hint, setHint] = useState(''), end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [msgs])
  const go = t => { const x = (t ?? v).trim(); if (!x) return; setV(''); send(x) }
  const mic = () => {
    const R = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!R) { setHint('Voice input is not supported in this browser.'); return }
    const r = new R(); r.lang = 'en-IN'; r.onresult = e => setV(e.results[0][0].transcript); r.onerror = () => setHint('Could not hear you. Try again.'); r.start(); setHint('Listening...')
  }
  return (<div className="chat">
    {!msgs.length ? (<>
      <h1 className="greet">Hello, <span>{cfg.name.split(' ')[0]}!</span> 👋<br />How can I help you today?</h1>
      <div className="stage"><div className="bubs l">{PROMPTS.slice(0, 2).map(p => <button key={p} className="bub" onClick={() => go(p)}>{p}</button>)}</div>
        <div className="botwrap"><Bot /></div><div className="bubs r">{PROMPTS.slice(2).map(p => <button key={p} className="bub" onClick={() => go(p)}>{p}</button>)}</div></div></>)
      : (<div className="msgs"><div className="row between"><b>Founder Assistant</b><button className="btn" onClick={clear}>New chat</button></div>
        {msgs.map((m, i) => <div className={'msg ' + m.r} key={i}>{m.r === 'a' && <span className="av">🤖</span>}<div className="mb">{m.t}</div></div>)}<div ref={end} /></div>)}
    <form className="cin" onSubmit={e => { e.preventDefault(); go() }}>
      <button type="button" className="mic" onClick={mic} aria-label="Voice input">🎤</button>
      <input value={v} onChange={e => setV(e.target.value)} placeholder="Type your message here..." aria-label="Message" />
      <button className="send" aria-label="Send">➤</button></form>
    {hint && <small className="muted center">{hint}</small>}
    <div className="qchips">{CHIPS.map(([l, t]) => <button key={l} className="chip" onClick={() => t.endsWith(': ') ? setV(t) : go(t)}>{l}</button>)}</div>
  </div>)
}

function Road({ road, setRoad }) {
  const done = ROADMAP.filter((_, i) => road[i]).length, cur = ROADMAP.findIndex((_, i) => !road[i])
  const [open, setOpen] = useState(cur < 0 ? 0 : cur)
  return (<><div className="card"><h3>12-week path: STEM + AI Trainer</h3><p className="muted">One focus per week. Finish the deliverable, tick the week, move on.</p>
    <div className="track"><u style={{ width: done / 12 * 100 + '%' }} /></div><small>{done} of 12 weeks done</small></div>
    {ROADMAP.map((w, i) => (<div className={'card wk ' + (road[i] ? 'ok ' : '') + (i === cur ? 'cur' : '')} key={i}>
      <button className="wkt" onClick={() => setOpen(open === i ? -1 : i)}><b>Week {i + 1}: {w.t}</b><small>{road[i] ? '✓ done' : i === cur ? 'you are here' : ''}</small></button>
      {open === i && <div><p>{w.focus}</p><ul>{w.tasks.map(t => <li key={t}>{t}</li>)}</ul><p className="task"><b>Deliverable:</b> {w.out}</p>
        <div className="row">{w.link && ext(w.link, 'Official resource ↗')}<button className={'btn ' + (road[i] ? '' : 'pri')} onClick={() => setRoad({ ...road, [i]: !road[i] })}>{road[i] ? 'Undo' : 'Mark week done'}</button></div></div>}</div>))}</>)
}

function Dash({ rows, s, prog, setProg, road, setRoad, onSave, status, err, refresh }) {
  const [t, setT] = useState('add')
  return (<><h1 className="h1">Dashboard</h1><div className="card dtop"><Ring p={s.pct} label={s.index} sub={s.level} />
    <div className="kpis">{[[s.reach.toLocaleString(), 'minds trained'], [s.avg ? s.avg.toFixed(1) : '-', 'avg rating'], [rows.length, 'records']].map(([v, l]) => <div className="kpi" key={l}><b>{v}</b><small>{l}</small></div>)}</div></div>
    <Tabs tabs={[['add', 'Add records'], ['road', 'Trainer Path'], ['learn', 'Data Academy'], ['bk', 'Backup']]} cur={t} set={setT} />
    {t === 'add' ? <Vault rows={rows} onSave={onSave} s={s} /> : t === 'road' ? <Road road={road} setRoad={setRoad} /> : t === 'learn' ? <Academy prog={prog} setProg={setProg} /> : <Pipe rows={rows} status={status} err={err} refresh={refresh} />}</>)
}

function Integrations({ cfg, tab, setTab }) {
  return (<><h1 className="h1">Integrations</h1><Tabs tabs={[['over', 'Overview'], ['gh', 'GitHub'], ['ai', 'Kaggle · Hugging Face · IBM'], ['media', 'YouTube & Social']]} cur={tab} set={setTab} />
    {tab === 'over' ? <div className="grid">{INTEG.map(([k, l, f, to]) => <div className="card ic" key={k}><Tile k={k} label={l} on={!!f(cfg)} onClick={() => setTab(to)} />
      <small className="muted">{f(cfg) ? 'Connected. Tap to open.' : 'Not connected. Add it in Settings.'}</small></div>)}</div>
      : tab === 'gh' ? <Code cfg={cfg} /> : tab === 'ai' ? <AI cfg={cfg} /> : <Media cfg={cfg} />}</>)
}

export default function App() {
  const [view, setView] = useState('chat'), [itab, setItab] = useState('over'), [stab, setStab] = useState('con'), [cfg, setCfg] = useState(loadCfg), [rows, setRows] = useState([]), [status, setStatus] = useState('local'), [err, setErr] = useState('')
  const [prog, setProg] = useState(() => { try { return JSON.parse(localStorage.getItem('edp_prog')) || {} } catch { return {} } })
  const [tasks, setTasks] = useState(() => { try { return JSON.parse(localStorage.getItem('edp_tasks')) || [] } catch { return [] } })
  const [road, setRoad] = useState(() => { try { return JSON.parse(localStorage.getItem('edp_road')) || {} } catch { return {} } })
  const [dark, setDark] = useState(() => localStorage.getItem('edp_dark') !== '0'), [msgs, setMsgs] = useState([]), [noteN, setNoteN] = useState(0)
  const s = useStats(rows), clean = a => a.filter(x => x.type !== 'note')
  const refresh = () => loadAll().then(r => { setRows(clean(r.rows)); setStatus(r.status); setErr(r.error || '') })
  useEffect(() => { refresh() }, [])
  useEffect(() => saveCfg(cfg), [cfg])
  useEffect(() => localStorage.setItem('edp_prog', JSON.stringify(prog)), [prog])
  useEffect(() => localStorage.setItem('edp_road', JSON.stringify(road)), [road])
  useEffect(() => localStorage.setItem('edp_tasks', JSON.stringify(tasks)), [tasks])
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; localStorage.setItem('edp_dark', dark ? '1' : '0') }, [dark])
  useEffect(() => { allNotes().then(a => setNoteN((a || []).length)).catch(() => {}) }, [view, msgs])
  const onSave = async (t, f) => { const r = await save(t, f); setRows(clean((await loadAll()).rows)); return r }
  const addTask = t => setTasks(p => [...p, { id: uid(), t, date: today(), time: '', done: false }])
  const send = async t => { setMsgs(m => [...m, { r: 'u', t }]); const a = await answer(t, { cfg, s, rows, tasks, addTask, road }); setMsgs(m => [...m, { r: 'a', t: a }]) }
  const go = v => { setView(v); window.scrollTo(0, 0) }
  const openInt = t => { setItab(t); go('int') }
  const next = [...tasks].sort((a, b) => (a.done - b.done) || a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || '')).slice(0, 4)
  const page = { chat: <Chat cfg={cfg} msgs={msgs} send={send} clear={() => setMsgs([])} />,
    dash: <Dash rows={rows} s={s} prog={prog} setProg={setProg} road={road} setRoad={setRoad} onSave={onSave} status={status} err={err} refresh={refresh} />, tasks: <Tasks tasks={tasks} setTasks={setTasks} />,
    cal: <Cal tasks={tasks} setTasks={setTasks} />, notes: <><h1 className="h1">Notes</h1><Notes /></>, int: <Integrations cfg={cfg} tab={itab} setTab={setItab} />,
    set: <><h1 className="h1">Settings</h1><Tabs tabs={[['con', 'Connections'], ['bk', 'Backup & Pipeline']]} cur={stab} set={setStab} />
      {stab === 'con' ? <Settings cfg={cfg} setCfg={setCfg} /> : <Pipe rows={rows} status={status} err={err} refresh={refresh} />}</> }[view]
  const Toggle = <button className={'sw ' + (dark ? 'on' : '')} onClick={() => setDark(!dark)} aria-label="Toggle dark mode"><u /></button>
  return (<div className={'app v-' + view}>
    <header className="mtop"><span className="lg">🤖</span><b>Founder AI</b><i className={'pulse ' + status} /><span className="grow" />{Toggle}<img src={cfg.photo} alt="" onError={hide} /></header>
    <aside className="side"><div className="logo"><span className="lg">🤖</span><b>Founder AI</b><i className={'pulse ' + status} /></div>
      <nav>{NAV.map(([id, ic, l]) => <button key={id} className={view === id ? 'on' : ''} onClick={() => go(id)}><i>{ic}</i><span>{l}</span></button>)}</nav>
      <div className="dm"><span>Dark Mode</span>{Toggle}</div>
      <div className="me"><img src={cfg.photo} alt="" onError={hide} /><div><b>{cfg.name}</b><small>STEM + AI Trainer</small></div></div></aside>
    <main className="main">{status === 'offline' && <div className="banner">Cloud is offline, working from this device. <button className="btn" onClick={() => { setStab('bk'); go('set') }}>Details</button></div>}{page}</main>
    <aside className="right">
      <section><div className="wh"><b>Integrations</b><button onClick={() => openInt('over')}>View all</button></div>
        <div className="tiles">{INTEG.slice(0, 7).map(([k, l, f, to]) => <Tile key={k} k={k} label={l} on={!!f(cfg)} onClick={() => openInt(to)} />)}
          <button className="tile" onClick={() => { setStab('con'); go('set') }}><span className="ti plus">+</span><small>Add New</small></button></div></section>
      <section><div className="wh"><b>Today's Tasks</b><button onClick={() => go('tasks')}>View all</button></div><TaskList items={next} tasks={tasks} setTasks={setTasks} mini /></section>
      <section><div className="wh"><b>Productivity</b><button onClick={() => go('dash')}>Open</button></div>
        <div className="prod"><Ring p={s.pct} label={Math.round(s.pct) + '%'} /><div className="ps"><small>Tasks completed</small><b>{tasks.filter(t => t.done).length}</b><small>Notes saved</small><b>{noteN}</b><small>Minds trained</small><b>{s.reach.toLocaleString()}</b></div></div></section>
    </aside></div>)
}
