// Built-in Founder Assistant: answers from YOUR data. No external AI service, no API key, free and private.
import { allNotes, putNote } from './notes.js'
import { ROADMAP } from './roadmap.js'
const TT = { skill: 'name', experience: 'role', achievement: 'title', testimonial: 'from_name' }
const names = (s, t, n = 3) => s.c(t).map(x => x[TT[t]]).filter(Boolean).slice(-n)
const iso = () => new Date().toISOString()

export async function answer(text, x) {
  const q = text.trim(), l = q.toLowerCase(), { cfg, s, rows, tasks } = x
  let m
  if ((m = q.match(/^(?:add task|task|todo)[:\s]+(.+)/i))) { x.addTask(m[1]); return `Done. I added this task for today:\n"${m[1]}"` }
  if ((m = q.match(/^(?:save note|note|remember)[:\s]+(.+)/i))) {
    await putNote({ id: Date.now().toString(36), kind: 'idea', title: m[1].slice(0, 60), body: m[1], link: '', tags: '', image: '', imageUrl: '', pinned: false, created: iso(), updated: iso(), synced: false })
    return `Saved to Founder Notes:\n"${m[1]}"`
  }
  if ((m = q.match(/^(?:search|find)[:\s]+(.+)/i))) {
    const nd = m[1].toLowerCase(), notes = await allNotes()
    const hits = [...rows.filter(r => JSON.stringify(r).toLowerCase().includes(nd)).map(r => `• ${r.type}: ${r[TT[r.type]] || ''}`),
      ...(notes || []).filter(n => JSON.stringify([n.title, n.body, n.tags]).toLowerCase().includes(nd)).map(n => `• note: ${n.title}`),
      ...tasks.filter(t => t.t.toLowerCase().includes(nd)).map(t => `• task: ${t.t}`)].slice(0, 8)
    return hits.length ? `I found ${hits.length} match(es) for "${m[1]}":\n${hits.join('\n')}` : `Nothing found for "${m[1]}". Try another word.`
  }
  const sk = names(s, 'skill', 5), topics = sk.length ? sk : ['Python basics', 'Data cleaning', 'AI for beginners']
  const pitch = `${cfg.name}, ${cfg.tagline}.\n${s.reach ? `I have helped train ${s.reach.toLocaleString()} students` : 'I train students and teachers'}${s.c('achievement').length ? `, with ${s.c('achievement').length} recorded achievements` : ''}${s.avg ? ` and an average rating of ${s.avg.toFixed(1)}/5` : ''}.\nI teach: ${sk.join(', ') || 'Python, data science and AI'}.\nBook a workshop: ${cfg.email || cfg.site}`
  if (/content plan|plan for|content/.test(l)) return `Content plan for ${new Date().toLocaleString('en', { month: 'long' })}:\n\nWeek 1: YouTube video "${topics[0]} in 10 minutes" + a LinkedIn post about one student win.\nWeek 2: Short demo of "${topics[1] || topics[0]}" from your GitHub projects + a post on X.\nWeek 3: A testimonial post (ask a student or teacher for one line) + share on Facebook.\nWeek 4: Live Q&A or workshop announcement${cfg.email ? ' with ' + cfg.email : ''}.\n\nTip: say "add task: record week 1 video" and I will put it on your list.`
  if (/e-?mail|mail/.test(l)) return `Subject: Workshop proposal for your school\n\nDear Principal,\n\nI would like to offer a hands-on workshop for your students and teachers.\n\n${pitch}\n\nMay I share a one-page plan and available dates?\n\nWarm regards,\n${cfg.name}`
  if (/pitch|introduce|about me/.test(l)) return `Your pitch:\n\n${pitch}`
  if (/brainstorm|idea|business|income|monetize|earn/.test(l)) return `Business ideas from your skills (${topics.slice(0, 3).join(', ')}):\n\n1. School workshop packages: 1 day, 3 days, 1 term.\n2. Teacher training bundle (techno-pedagogy + AI tools).\n3. A paid mini-course on YouTube/Teachable: "${topics[0]} for beginners".\n4. Student project kits (robotics + data) sold to schools.\n5. Corporate or NGO upskilling days.\n\nPick one, and say "add task: ..." for the first step.`
  if (/roadmap|trainer path|become|12.?week/.test(l)) {
    const cur = ROADMAP.findIndex((_, i) => !x.road[i]); if (cur < 0) return 'You finished all 12 weeks. Now run your next workshop and review the results.'
    const w = ROADMAP[cur]; return `Your trainer path, Week ${cur + 1} of 12: ${w.t}\n${w.focus}\n\n${w.tasks.map(t => '• ' + t).join('\n')}\n\nDeliverable: ${w.out}\n(Open Dashboard > Trainer Path to tick it off.)`
  }
  if (/summar|progress|data|index|stats|how am i/.test(l)) return `Your progress:\n• Asset Index: ${s.index} (${s.level}), goal 1000\n• Skills ${s.c('skill').length} · Experience ${s.c('experience').length} · Achievements ${s.c('achievement').length} · Testimonials ${s.c('testimonial').length}\n• Minds trained: ${s.reach.toLocaleString()}${s.avg ? '\n• Average rating: ' + s.avg.toFixed(1) + '/5' : ''}\n• Open tasks: ${tasks.filter(t => !t.done).length}`
  if (/next|priority|what should|advice|focus/.test(l)) {
    const steps = [[s.c('skill').length < 3, 'Add 3 skills in Dashboard > Add records, so your pitch has substance.'], [s.c('testimonial').length < 3, 'Ask 3 students or teachers for a one-line testimonial.'],
      [!cfg.huggingface, 'Connect Hugging Face in Settings > Connections.'], [!cfg.resume, 'Add your resume link in Settings > Connections.'], [!tasks.some(t => !t.done), "Add today's top 3 tasks."]]
    const hit = steps.find(z => z[0]); return hit ? 'Your next move:\n' + hit[1] : 'The basics are done. This week: publish one YouTube video and send one workshop email.'
  }
  if (/skill/.test(l)) return sk.length ? 'Your recent skills:\n' + sk.map(z => '• ' + z).join('\n') : 'No skills saved yet. Add some in Dashboard > Add records.'
  return 'I can help with these (type or tap):\n• "content plan"\n• "summary" of your data\n• "what should I do next"\n• "brainstorm" business ideas\n• "pitch" or "email"\n• "add task: ..." and "note: ..."\n• "search: word"'
}
