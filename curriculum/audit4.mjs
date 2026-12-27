// Show only prompts before the answer pass. Use the saved order for repeatable checks.
import fs from 'node:fs'
const qs = fs
  .globSync('src/units/*/*.json')
  .sort()
  .flatMap((f) => JSON.parse(fs.readFileSync(f)).questions)
const group = (q) => (q.hsk ? 'h' + q.hsk : q.subject)
const sample = []
for (const s of ['py', 'ml', 'ai', 'ds', 'sec', 'h1', 'h2', 'h3']) {
  const eligible = qs.filter((q) => group(q) === s)
  function pick(type, n, where = () => true) {
    const a = eligible.filter((q) => q.type === type && where(q))
    if (a.length < n) throw Error(type + s + a.length)
    for (let i = 0; i < n; i++) sample.push(a[Math.floor(((i + 0.5) * a.length) / n)])
  }
  if (s.startsWith('h')) {
    pick('choice', 35, (q) => q.id.includes('word'))
    pick('choice', 8, (q) => q.id.includes('tone'))
    pick('reading', 7)
  } else if (s === 'py') {
    pick('choice', 31, (q) => !q.id.startsWith('py.v2.001'))
    pick('debug', 19, (q) => !!q.code)
  } else if (s === 'sec') {
    pick('choice', 5)
    pick('binary', 45, (q) => +q.id.split('.')[2] > 3)
  } else {
    pick('choice', 20)
    pick('calc', 30, (q) => s !== 'ds' || +q.id.split('.')[2] > 5)
  }
}
if (process.argv[2] === 'freeze') {
  fs.writeFileSync(
    'curriculum/prompts4.json',
    JSON.stringify(
      sample.map(({ id, prompt, code, options }) => ({ id, prompt, code, options })),
      null,
      2,
    ),
    { flag: 'wx' },
  )
} else if (process.argv[2] === 'show') {
  for (const [i, q] of sample.entries())
    if (process.argv.includes(group(q)))
      console.log(
        i,
        q.code ||
          q.prompt
            .replace('You need to ', '')
            .replace('. Which option most directly addresses this requirement?', '')
            .replace('Which tone starts ', 'Tone ')
            .split(' in this reading?')[0],
        q.type === 'binary' || q.id.includes('.tone') ? '' : (q.options?.join('|') ?? ''),
      )
} else {
  const old = JSON.parse(fs.readFileSync('curriculum/prompts4.json'))
  const values = fs.readFileSync('curriculum/solutions4.txt', 'utf8').trim().split(/\s+/)
  if (values.length !== 400) throw Error(values.length)
  const records = sample.map((q, i) => {
    const raw = values[i],
      solution =
        q.type === 'binary'
          ? raw === 'T'
            ? 'True'
            : 'False'
          : q.type === 'calc'
            ? raw
            : q.id.includes('.tone')
              ? ['Neutral', 'First', 'Second', 'Third', 'Fourth'][+raw]
              : old[i].options['ABCD'.indexOf(raw)]
    const matches =
      q.type === 'calc'
        ? Math.abs(+solution - Number(q.answer[0])) <= 0.000051
        : q.answer[0] === solution
    if (!matches) console.log(i, q.id, q.prompt, solution, q.answer, q.why)
    return { id: q.id, type: q.type, solution, stored: q.answer[0], matches }
  })
  fs.writeFileSync('curriculum/audit4.json', JSON.stringify(records, null, 2))
  console.log(records.length, 'compared', records.filter((x) => x.matches).length, 'agree')
}
