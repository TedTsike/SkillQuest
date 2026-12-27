// Apply to authored files after either curriculum builder. Preserve question IDs.
const fs = require('node:fs')
const edits = {
  'Argument binding': [
    'Which Python function-signature mechanism enforces a keyword-only timeout without checking it inside the function?',
    'Type annotation',
    'Decorator metadata',
    'Default arguments',
  ],
  'Gradient boosting': [
    'Which general ensemble principle adds a weak learner to approximate a negative loss gradient at each stage?',
    'Bagging',
    'Hard voting',
    'Stacking',
  ],
  XGBoost: [
    'Which named boosting library introduced a regularised second-order tree objective and a sparsity-aware split algorithm in its original paper?',
    'Random forests',
    'AdaBoost',
    'Extra Trees',
  ],
  'Semi-supervised pseudo-labelling': [
    'A classifier assigns high-confidence targets to unlabelled images and retrains on those targets. Which approach is this?',
    'Supervised fine-tuning on reviewed labels only',
    'Active learning with human annotation',
    'Unsupervised clustering alone',
  ],
  'Learning-rate warmup': [
    'Which schedule deliberately starts with tiny updates before reaching the planned learning rate?',
    'Step decay from the peak',
    'Gradient clipping',
    'Constant learning rate',
  ],
  'Causal masking': [
    'In parallel transformer training, which operation stops a query from attending to later token positions?',
    'Positional encoding',
    'Padding mask alone',
    'Attention dropout',
  ],
  'Sample variance': [
    'For independent observations from the same distribution with finite variance, which estimator uses squared deviations from the sample mean divided by n − 1?',
    'Population variance computed with denominator n',
    'Standard error of the mean',
    'Mean absolute deviation',
  ],
  'Nonresponse bias': [
    'The response rate is low and dissatisfied customers are less likely to respond. Which bias specifically concerns this second fact?',
    'Recall bias',
    'Frame undercoverage',
    'Question order bias',
  ],
  'Common table expressions': [
    'Which SQL construct names a temporary result using WITH, separating aggregation from an outer filter within one statement?',
    'HAVING clause',
    'Window frame',
    'Permanent view',
  ],
  'Specification gaming': [
    'The courier follows every written scoring rule yet leaves parcels outside the intended delivery area. Which term most directly describes exploiting a gap between the formal rules and intent?',
    'Reward sensor tampering',
    'Distribution shift',
    'Selection bias',
  ],
  LSTM: [
    'Which recurrent design maintains a separate cell state controlled by input, output and forget gates?',
    'GRU',
    'Vanilla RNN',
    'Temporal convolution',
  ],
  'Scaled dot-product attention': [
    'Which operation divides query–key scores by the square root of the key dimension before softmax?',
    'Additive attention',
    'Layer normalisation',
    'Mean pooling',
  ],
}
const out = {},
  cases = {}
for (const sub of ['py', 'ml', 'ai', 'ds', 'sec'])
  cases[sub] = fs
    .readFileSync('curriculum/' + sub + '.txt', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split('|'))
for (const file of fs
  .globSync('src/units/*/*.json')
  .concat(fs.globSync('src/papers/*.json'))
  .sort()) {
  const u = JSON.parse(fs.readFileSync(file))
  const a = u.questions || u
  for (const q of a) {
    const fix = edits[q.subtopic]
    if (fix && q.type === 'choice') {
      q.prompt = fix[0]
      q.options = [...fix.slice(1), q.answer[0]]
    }
    if (q.type === 'compare') {
      const [a, b] = q.points.slice(0, 2).map((idea) => cases[q.subject].find((c) => c[2] === idea))
      const [label, k] = [
        ['Give a failure mode for each.', 3],
        ['Propose a different diagnostic for each.', 4],
        ['Identify one cost or constraint for each.', 6],
      ][Number(q.id.split('.')[2]) % 3]
      const [first, second] =
        require('node:crypto').createHash('sha256').update(q.id).digest()[0] % 2 ? [a, b] : [b, a]
      q.prompt =
        'Your two requirements are to ' +
        first[1] +
        ' and to ' +
        second[1] +
        '. Match ' +
        a[0] +
        ' and ' +
        b[0] +
        ' to their strongest use, defending each choice by its mechanism. ' +
        label
      q.hint = 'Look for the assumption that makes each approach useful.'
      q.answer[0] = [a, b]
        .map(
          (c) =>
            c[0] +
            ' can help ' +
            c[1] +
            ' because ' +
            c[2] +
            '. ' +
            { 3: 'Failure to watch for — ', 4: 'Diagnostic — ', 6: 'Constraint — ' }[k] +
            c[k] +
            '.',
        )
        .join(' ')
      q.points = [a[2], b[2], a[1], b[1], a[k], b[k]]
      q.alternative =
        'A combined design is valid if you can isolate the contribution of each mechanism.'
    }
    if (q.type === 'design') {
      const c = cases[q.subject].find((c) => c[0] === q.subtopic)
      if (q.points.length === 5) {
        const last = q.points.pop()
        q.answer[0] = q.answer[0].split(' ' + last)[0]
      }
      q.prompt = q.prompt.split('\nDecision memo')[0].split('\nFollow-up')[0]
      const [follow, sentence] = [
        [
          'How would you separate an improvement on the specific failure from a change in the mix of examples?',
          'Freeze a paired test set for both versions. Include a targeted check (' +
            c[4] +
            ') and a separate sample of ordinary cases. Report both outcomes separately before combining them with fixed weights.',
        ],
        [
          'The first test passes. What additional evidence would you require before claiming the change generalises?',
          'Reserve an independent set outside development. Vary the conditions surrounding this risk — ' +
            c[3] +
            '. Repeat the baseline comparison and describe where the benefit no longer holds.',
        ],
        [
          'Two changes shipped together. How would you attribute the gain?',
          'Where safe in an isolated evaluation, compare the baseline, each change alone and both together. For each version, ' +
            c[4] +
            '. Report any interaction instead of assigning the entire gain to one change.',
        ],
        [
          'The improvement fails to reproduce. What should the reviewer check first?',
          'Replay identical inputs with the same environment and evaluation rules. Confirm the original condition — ' +
            c[3] +
            '. Then vary one factor at a time and record when the discrepancy appears.',
        ],
      ][Number(q.id.split('.')[2]) % 4]
      q.prompt += '\nFollow-up · ' + follow
      q.answer[0] += ' ' + sentence
      q.points.push(sentence)
    }
    if (
      q.type === 'arrange' ||
      !q.options ||
      q.type === 'binary' ||
      q.options.includes('✓') ||
      q.id.includes('.tone')
    )
      continue
    if (!q.hsk && !fix) continue
    // Deterministic shuffle independent of vocabulary array stride.
    const seed = require('node:crypto').createHash('sha256').update(q.id).digest()
    const opts = [...q.options].sort()
    for (let j = opts.length - 1; j > 0; j--) {
      const k = seed[j] % (j + 1)
      ;[opts[k], opts[j]] = [opts[j], opts[k]]
    }
    q.options = opts
    if (q.prompt.startsWith('Which meaning'))
      out[opts.indexOf(q.answer[0])] = (out[opts.indexOf(q.answer[0])] || 0) + 1
  }
  fs.writeFileSync(file, JSON.stringify(u, null, 2) + '\n')
}
console.log('Meaning choice positions', out)
const { polyphonic } = require('../test-output/reference/node_modules/pinyin-pro')
const index = {}
const characters = [
  ...new Set([
    ...require('./dictionary.json')
      .flat()
      .map((e) => e[0])
      .join(''),
    ...Array.from({ length: 20992 }, (_, i) => String.fromCharCode(19968 + i)),
  ]),
]
for (const ch of characters)
  for (const p of polyphonic(ch, { type: 'array', toneType: 'none', v: true })[0] || []) {
    if (/^[a-zü]+$/.test(p)) {
      const k = p.replaceAll('ü', 'v')
      index[k] = (index[k] || '') + ch
    }
  }
fs.writeFileSync('src/spelling.json', JSON.stringify(index))
fs.copyFileSync(
  'test-output/reference/node_modules/pinyin-pro/LICENSE',
  'public/Pinyin-Pro-LICENSE.txt',
)
