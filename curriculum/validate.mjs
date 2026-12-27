import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { grade } from '../src/engine.ts'
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const count = (qs, k) =>
  Object.fromEntries(
    [...new Set(qs.map((q) => q[k]))].map((v) => [v, qs.filter((q) => q[k] === v).length]),
  )
const required = { py: 600, ml: 700, ai: 600, ds: 600, sec: 500, h1: 250, h2: 300, h3: 450 }
const audio = read('curriculum/speech.json')
const numbersRemoved = new Map(),
  pairs = new Map(),
  errors = [],
  seen = new Set(),
  fingerprints = new Map(),
  batches = [],
  matrix = []
const bad = (id, issue) => errors.push({ id, issue })
const checks = new Set([
  'Calculation-verified',
  'Execution-verified',
  'Reasoning-reviewed',
  'Linguistic-reference-checked',
  'Source-verified',
])
for (const [text, id] of Object.entries(audio)) {
  const clip = fs.readFileSync('public/speech/' + id + '.flac')
  // FLAC STREAMINFO contains the total sample count in the low 36 bits.
  if (clip.length < 100 || clip.toString('ascii', 0, 4) !== 'fLaC' ||
      (clip[4] & 127) !== 0 || clip.readUIntBE(21, 5) % 2 ** 36 === 0)
    bad(id, 'Invalid packaged audio')
  const source = 'public/mandarin/' + id + '.wav'
  if (!fs.existsSync(source)) continue
  const bytes = fs.readFileSync(source)
  const start = bytes.indexOf('data') + 8
  if (start < 8 || bytes.length < 2000 || !bytes.subarray(start).some((x) => x > 0))
    bad(id, 'Silent or missing waveform')
}
const words = read('curriculum/dictionary.json')
const pool = []
for (const file of fs.globSync('src/units/*/*.json').sort()) {
  const u = read(file)
  if (!u.notes.length || !u.notes.every((n) => n.concept && n.example))
    bad(u.id, 'Missing teaching notes')
  matrix.push({
    unit: u.topic,
    subject: u.questions[0].subject,
    file,
    concepts: [...new Set(u.questions.map((q) => q.subtopic))],
    generated: u.questions.length,
    types: count(u.questions, 'type'),
    difficulty: count(u.questions, 'difficulty'),
  })
  pool.push(...u.questions)
}
const mocks = fs.globSync('src/papers/*.json').sort().map(read)
for (const [index, paper] of mocks.entries()) {
  const totals = [...new Set(paper.map((q) => q.section))].map(
    (k) => paper.filter((q) => q.section === k).length,
  )
  if (String(totals) !== ['20,20', '35,25', '40,30,10'][paper[0].hsk - 1])
    bad(index, 'Exam structure')
}
const normal = (s) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N}]/gu, '')
for (const q of [...pool, ...mocks.flat()]) {
  if (!checks.has(q.validation)) bad(q.id, 'Review required')
  if (q.accepted?.some((a) => !grade(q, [a]))) bad(q.id, 'Alternative grading failed')
  if (['multi', 'compare'].includes(q.type)) {
    const pair = (q.type === 'multi' ? q.answer : q.points).map(normal).sort().join('+')
    if (pairs.has(pair)) bad(q.id, 'Repeated pair in ' + pairs.get(pair))
    pairs.set(pair, q.id)
  }
  if (
    q.accepted?.some(
      (a) => normal([...a].sort().join('')) !== normal([...q.answer.join('')].sort().join('')),
    )
  )
    bad(q.id, 'Alternative contains different characters')
  if (q.type === 'calc' && (!Number.isFinite(+q.answer[0]) || !q.formula))
    bad(q.id, 'Invalid calculation')
  if (q.options && q.options.length < 2) bad(q.id, 'Too few choices')
  if (q.reference && !q.reference.url.startsWith('https://')) bad(q.id, 'Invalid reference URL')
  if (q.subject !== 'zh' && ![0, 1, 2, 3].includes(q.difficulty)) bad(q.id, 'Invalid level')
  if (seen.has(q.id)) bad(q.id, 'Duplicate ID')
  seen.add(q.id)
  const fingerprint = normal(
    q.prompt +
      ' ' +
      (q.code || '') +
      ' ' +
      (q.type === 'listening' ? q.pronunciation : '') +
      ' ' +
      (q.type === 'arrange' ? q.options.slice().sort().join('') : ''),
  )
  if (q.subject !== 'zh') {
    const shape = fingerprint.replace(/[0-9]+/g, '#')
    if (numbersRemoved.has(shape)) bad(q.id, 'Number-only variant of ' + numbersRemoved.get(shape))
    numbersRemoved.set(shape, q.id)
  }
  if (fingerprints.has(fingerprint)) bad(q.id, 'Same stimulus as ' + fingerprints.get(fingerprint))
  else fingerprints.set(fingerprint, q.id)
  for (const k of [
    'id',
    'subject',
    'topic',
    'subtopic',
    'difficulty',
    'type',
    'prompt',
    'why',
    'answer',
    'objective',
    'hint',
    'seconds',
    'tags',
    'relevance',
    'validation',
    'origin',
  ]) {
    if (
      q[k] == null ||
      String(q[k]).trim() === '' ||
      /^(TBD|TODO|placeholder)$/i.test(String(q[k]))
    )
      bad(q.id, 'Missing ' + k)
  }
  if (!Array.isArray(q.answer) || q.answer.some((a) => typeof a !== 'string' || !a.trim()))
    bad(q.id, 'Invalid answer')
  if (
    q.options &&
    (!q.answer.every((a) => q.options.includes(a)) || q.options.length !== new Set(q.options).size)
  )
    bad(q.id, 'Answer/option mismatch')
  if (q.type === 'arrange' && (q.options.length !== q.answer.length || grade(q, q.options)))
    bad(q.id, 'Unshuffled tiles')
  if (q.subject === 'zh') {
    if (
      !q.pinyin ||
      !q.english ||
      !q.simplified ||
      !q.hsk ||
      !q.pronunciation ||
      !q.version ||
      !/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(q.pinyin)
    )
      bad(q.id, 'Language fields')
    if (q.audio && audio[q.pronunciation] !== q.audio) bad(q.id, 'Speech mismatch')
    if (q.type === 'flash' && !q.audio) bad(q.id, 'Missing recall clip')
    if (q.type === 'listening' && !q.audio) bad(q.id, 'Missing listening')
    if (q.section && q.validation === 'Pending review') bad(q.id, 'Unverified exam material')
  }
  if (
    ['coding', 'written', 'interview', 'compare', 'design'].includes(q.type) &&
    !(q.points?.length && q.mistake && q.alternative && q.rubric?.length === 3)
  )
    bad(q.id, 'Incomplete rubric')
  if (
    !q.points &&
    (!grade(q, q.type === 'flash' ? ['known'] : q.answer) || grade(q, ['unrelated']))
  )
    bad(q.id, 'Grading failed')
}
const counts = {}
for (const [key, target] of Object.entries(required)) {
  const all = pool.filter((q) => (q.hsk ? 'h' + q.hsk : q.subject) === key)
  if (all.length < target) bad(key, 'Below minimum')
  const level = +key[1]
  if (key.startsWith('h')) {
    for (const [word, en] of words[level - 1])
      if (!all.some((q) => q.simplified === word && q.english === en)) bad(key, word + ' missing')
  }
  const ok = (q) =>
    !errors.some((e) => e.id === q.id) && !['Rejected', 'Pending review'].includes(q.validation)
  counts[key] = {
    required: target,
    generated: all.length,
    validated: all.filter(ok).length,
    difficulty: count(all, 'difficulty'),
    format: count(all, 'type'),
    validation: count(all, 'validation'),
  }
  const n = Math.ceil(all.length / 150)
  for (let i = 0; i < n; i++) {
    const chunk = all.slice(
      Math.floor((i * all.length) / n),
      Math.floor(((i + 1) * all.length) / n),
    )
    batches.push({
      key,
      batch: i + 1,
      generated: chunk.length,
      validated: chunk.filter(ok).length,
      digest: createHash('sha256').update(JSON.stringify(chunk)).digest('hex'),
      ids: chunk.map((q) => q.id),
    })
  }
}
for (const unit of matrix) {
  const data = read(unit.file)
  unit.validated = data.questions.filter(
    (q) => checks.has(q.validation) && !errors.some((e) => e.id === q.id),
  ).length
  unit.validation = count(data.questions, 'validation')
}
const report = {
  version: 4,
  numericVariants: errors.filter((e) => e.issue.startsWith('Number-only')).length,
  checkedUnorderedPairs: pairs.size,
  duplicatePairs: errors.filter((e) => e.issue.startsWith('Repeated pair')).length,
  required: 4000,
  generated: pool.length,
  validated: Object.values(counts).reduce((n, s) => n + s.validated, 0),
  checks: count(pool, 'validation'),
  counts,
  exam: mocks.map((p) => count(p, 'section')),
  voice: 'Microsoft Huihui Desktop (zh-CN)',
  clips: Object.keys(audio).length,
  duplicateIds: errors.filter((e) => e.issue === 'Duplicate ID').length,
  duplicateStimuli: errors.filter((e) => e.issue.includes('Same stimulus')).length,
  limits: [
    'Screening checks schema, stimuli, options, references to answers and grading. Related case exercises share underlying concepts.',
    'Reasoning and language reviews are author reviews. No independent expert, native-speaker or psychometric certification.',
    'Speech checks confirm waveform data, not full pronunciation accuracy.',
  ],
  errors,
  batches,
}
fs.writeFileSync('curriculum/manifest.json', JSON.stringify(report, null, 2))
fs.writeFileSync('curriculum/coverage.json', JSON.stringify(matrix, null, 2))
console.log(report.generated, report.validated, report.checks, errors.length, errors.slice(0, 35))
if (errors.length) process.exitCode = 1
