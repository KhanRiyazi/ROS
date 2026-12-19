// Official public APIs only. Results are cached 1 hour to respect rate limits.
export async function getJSON(url, map = x => x, ttl = 36e5) {
  const k = 'edp_c_' + url
  try { const c = JSON.parse(localStorage.getItem(k)); if (c && Date.now() - c.t < ttl) return c.d } catch {}
  const r = await fetch(url)
  if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? 'Rate limit reached. Retry later; results are cached for 1 hour.'
    : r.status === 404 ? 'Account not found. Check the username in Connections.' : 'Request failed (' + r.status + ')')
  const d = map(await r.json())
  try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })) } catch {}
  return d
}
const slim = a => a.map(r => ({ name: r.name, description: r.description, language: r.language, stars: r.stargazers_count, url: r.html_url, updated: r.updated_at, fork: r.fork, home: r.homepage }))
export async function ghRepos(u) {
  let all = []
  for (let p = 1; p <= 6; p++) {
    const d = await getJSON(`https://api.github.com/users/${u}/repos?per_page=100&page=${p}&sort=updated`, slim)
    all = all.concat(d); if (d.length < 100) break
  }
  return all
}
const HF = { datasets: 'https://huggingface.co/datasets/', models: 'https://huggingface.co/', spaces: 'https://huggingface.co/spaces/' }
export const hfList = (kind, author, limit = 24) => getJSON(`https://huggingface.co/api/${kind}?author=${author}&limit=${limit}&sort=downloads&direction=-1`,
  a => a.map(x => ({ id: x.id, downloads: x.downloads, likes: x.likes, url: HF[kind] + x.id })))
