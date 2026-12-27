const fs = require('fs')
const { pinyin } = require('../test-output/reference/node_modules/pinyin-pro')
const dict = require('./dictionary.json')
const save = (file, obj) => fs.writeFileSync(file, JSON.stringify(obj, null, 2) + '\n')
const rows = (file) =>
  fs
    .readFileSync('curriculum/' + file + '.txt', 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((s) => s.split('|'))
const audio = JSON.parse(fs.readFileSync('curriculum/speech.json', 'utf8'))
const topicRules = {
  'Time & numbers':
    '一 七 三 上午 下午 中午 九 二 五 今天 八 六 几 分钟 十 号 岁 年 时候 明天 星期 昨天 月 点 现在 一下 两 千 去年 小时 已经 日 早上 时间 晚上 次 每 百 第一 零 一会儿 一共 万 久 以前 冬 分 刚才 刻 半 后来 周末 夏 季节 最后 最近 春 秋 突然 终于 经常 过去 马上',
  'People & relationships':
    '人 他 你 儿子 先生 医生 同学 名字 女儿 她 妈妈 学生 我 我们 朋友 爸爸 老师 谁 丈夫 哥哥 大家 女 妹妹 妻子 姐姐 姓 孩子 弟弟 您 服务员 男 别人 叔叔 司机 同事 客人 奶奶 校长 爷爷 经理 自己 邻居 阿姨',
  'Places & transport':
    '上 下 中国 出租车 前面 北京 医院 后面 哪儿 商店 家 飞机 饭店 里 住 去 回 来 公共汽车 公司 右边 外 宾馆 左边 房间 旁边 机场 火车站 路 走 远 近 进 门 东 世界 中间 公园 北方 南 办公室 图书馆 地方 地图 地铁 城市 层 楼 洗手间 电梯 船 街道 西 银行 附近 自行车 起飞 骑 站',
  'Food, objects & nature':
    '下雨 东西 水 水果 杯子 桌子 椅子 衣服 狗 猫 茶 苹果 米饭 菜 电脑 电视 天气 吃 喝 咖啡 好吃 手机 手表 牛奶 羊肉 药 西瓜 雪 面条 鱼 鸡蛋 伞 冰箱 动物 包 啤酒 太阳 树 月亮 灯 熊猫 瓶子 皮鞋 盘子 碗 礼物 筷子 裙子 裤子 草 菜单 花 香蕉 面包 饮料 鸟 马 蛋糕 脚 鼻子',
  'Study & work':
    '书 字 学习 学校 工作 写 汉语 看 读 听 说 上班 报纸 教室 考试 课 铅笔 问题 题 中文 会议 作业 体育 历史 句子 复习 年级 成绩 教 数学 文化 新闻 水平 班 电子邮件 留学 笔记本 练习 词典 讲 黑板 音乐',
  'Grammar & classifiers':
    '了 不 个 些 吗 呢 和 哪 什么 多 多少 太 本 很 怎么 怎么样 是 的 都 在 没有 会 能 请 一起 也 为什么 从 件 吧 因为 所以 它 就 得 比 离 正在 让 虽然……但是…… 着 还 过 要 为 为了 不但 而且 位 其他 双 只 只有 才 地 如果 张 或者 把 条 被 跟 辆 还是 除了 越 更',
}
function topic(w) {
  return (
    Object.keys(topicRules).find((k) => topicRules[k].split(' ').includes(w)) ||
    'Actions & descriptions'
  )
}
function mix(array, seed) {
  const r = [...array]
  for (let i = r.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647
    const j = seed % (i + 1)
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const tones = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ']
const pronounce = (x) =>
  pinyin(x, { toneSandhi: true })
    .replaceAll('yǎn jīng', 'yǎn jing')
    .replaceAll('xiè xiè', 'xiè xie')
    .replaceAll('míng zì', 'míng zi')
    .replaceAll('duì bù qǐ', 'duì bu qǐ')
    .replaceAll('duō shǎo', 'duō shao')
    .replaceAll('yì sī', 'yì si')
    .replaceAll('dōng xī', 'dōng xi')
    .replaceAll('yī diǎn ér', 'yì diǎnr')
    .replaceAll('nǎ ér', 'nǎr')
    .replaceAll('zhè ér', 'zhèr')
    .replaceAll('zhēn dì', 'zhēn de')
    .replaceAll('hái gěi', 'huán gěi')
    .replaceAll('gēng xīn xiān', 'gèng xīn xiān')
    .replaceAll('dé hěn', 'de hěn')
    .replaceAll('diǎn ér', 'diǎnr')
    .replaceAll('diǎn er', 'diǎnr')
    .replaceAll('qún zǐ', 'qún zi')
    .replaceAll('shí hòu', 'shí hou')
    .replaceAll('gù shì', 'gù shi')
    .replaceAll('shū fú', 'shū fu')
    .replaceAll('qù guò', 'qù guo')
    .replaceAll('chī guò', 'chī guo')
    .replaceAll('kàn guò', 'kàn guo')
    .replaceAll('zǒu lù shang bān', 'zǒu lù shàng bān')
    .replaceAll('tiān jiǎ', 'tiān jià')
    .replaceAll('chuāng hù', 'chuāng hu')
    .replaceAll('dì fāng', 'dì fang')
    .replaceAll('kù zǐ', 'kù zi')
    .replaceAll('péng yǒu', 'péng you')
    .replaceAll('xuè xí', 'xué xí')
    .replaceAll('zhǎng shí jiān', 'cháng shí jiān')
    .replaceAll('zhī hē', 'zhǐ hē')
    .replaceAll('jué dé', 'jué de')
    .replaceAll('qù dé', 'qù de')
    .replaceAll('jiào nǐ', 'jiāo nǐ')
    .replaceAll('jiào wǒ de', 'jiāo wǒ de')
    .replaceAll('néng jiào wǒ', 'néng jiāo wǒ')
    .replaceAll('yīn lè', 'yīn yuè')
    .replaceAll('yín xíng', 'yín háng')
const corrected = {
  朋友: 'péng you',
  裙子: 'qún zi',
  裤子: 'kù zi',
  谢谢: 'xiè xie',
  名字: 'míng zi',
  对不起: 'duì bu qǐ',
  多少: 'duō shao',
  意思: 'yì si',
  眼睛: 'yǎn jing',
  妻子: 'qī zi',
  事情: 'shì qing',
  休息: 'xiū xi',
  早上: 'zǎo shang',
  晚上: 'wǎn shang',
  明白: 'míng bai',
  清楚: 'qīng chu',
  地方: 'dì fang',
  故事: 'gù shi',
  身体: 'shēn tǐ',
  舒服: 'shū fu',
  漂亮: 'piào liang',
  知道: 'zhī dào',
  '虽然……但是……': 'suī rán … dàn shì …',
}
const labels = ['HSK 1', 'HSK 2', 'HSK 3']
const extra = [
  [],
  [['对', 'towards someone', 'duì']],
  [
    ['花', 'to spend money or time', 'huā'],
    ['只', 'only', 'zhǐ'],
  ],
]
const folder = 'src/units/zh'
fs.mkdirSync(folder, { recursive: true })
const sentences = []
const guidance = {
  'Tones & pinyin':
    'Use a high level pitch for first tone, rising for second, low or dipping for third and sharply falling for fourth. Neutral syllables have no tone mark.',
  'Grammar & classifiers':
    'Put a classifier between a number and noun. Compare 一本书 (one book) and 一杯水 (one glass of water).',
  'Time & numbers':
    'A time expression usually precedes the action. State larger units before smaller ones in dates and clock times.',
  'People & relationships':
    'Identify who is speaking and who is being discussed. 他, 她 and 它 have the same pronunciation but different written forms.',
  'Places & transport':
    'Use 在 for location and 去 for a destination. A transport phrase such as 坐飞机 comes before the trip verb.',
  'Food, objects & nature':
    'Identify the object after the action. 喝 selects drinks and 吃 usually selects food.',
  'Study & work':
    'Find the activity and its object. 看书 means to read a book and 写字 means to write characters.',
  Listening:
    'Listen once for the overall shape of the word and again for initials and tones. Confirm the characters only after choosing.',
  'Reading & dialogue':
    'Find the question word first. 谁 calls for a person, 哪儿 for a place and 什么时候 for a time.',
  'Actions & descriptions':
    'Place the action before its object. With a descriptive predicate such as 很好, a separate 是 is usually unnecessary.',
}
const alternatives = {
  爸爸去了北京: ['爸爸去北京了'],
  我看见了小狗: ['我看见小狗了'],
  你为什么不吃羊肉: ['为什么你不吃羊肉'],
  他终于解决了问题: ['他终于解决问题了'],
  他比我高多了: ['我比他高多了'],
  他刚才给我打电话了: ['刚才他给我打电话了'],
  你每天几点上班: ['每天你几点上班'],
  我给妹妹买了牛奶: ['我买了牛奶给妹妹'],
  他在办公室等你: ['在办公室他等你'],
}
for (let h = 1; h <= 3; h++) {
  const name = labels[h - 1],
    words = dict[h - 1],
    units = {},
    id = 'zh.v2.' + h + '.'
  const ref = {
    title: 'Manchester Confucius Institute · ' + name + ' vocabulary',
    url:
      'https://hummedia.manchester.ac.uk/schools/salc/centres/confucius/hsk/vocabularylists/hsk-level-' +
      h +
      '-vocabulary-list.pdf',
  }
  const sentenceRows = rows('zh' + h)
  const put = (section, key, w, p, e, q) => {
    const topic = name + ' · ' + section
    const unit = (units[section] ??= {
      topic,
      id: id + Object.keys(units).length,
      questions: [],
      notes: [],
    })
    const answer = Array.isArray(q.answer) ? q.answer : [q.answer]
    if (!audio[w]) audio[w] = 'm' + String(Object.keys(audio).length).padStart(4, '0')
    const example = require('./recall.json')[id + key]
    if (example) audio[example[0]] ??= 'm' + String(Object.keys(audio).length).padStart(4, '0')
    unit.questions.push({
      id: id + key,
      subject: 'zh',
      topic,
      subtopic: w,
      difficulty: h - 1,
      hsk: h,
      version: 'HSK 2.0 · traditional six-level',
      simplified: w,
      english: e,
      pinyin: p,
      example,
      pronunciation: example?.[0] ?? w,
      audio: example
        ? audio[example[0]]
        : ['地', '长', '还', '过', '着', '得', '种', '为', '只', '教', '了'].includes(w)
          ? undefined
          : audio[w],
      seconds: 30,
      origin: 'Original',
      validation: 'Linguistic-reference-checked',
      reference: ref,
      tags: [name, section, q.type],
      relevance: name + ' practice',
      objective: section + ' · ' + w,
      hint: 'Recall the sound and role of the target word.',
      why: w + ' · ' + p + ' · ' + e,
      ...q,
      answer,
    })
  }
  const all = words.concat(extra[h - 1])
  for (const [i, entry] of all.entries()) {
    const [w, e, raw] = entry,
      p = corrected[w] || raw,
      k = topic(w)
    const others = mix(
      all.filter((x) => x[0] !== w && x[1] !== e && x[2] !== raw),
      771 + i * 96,
    )
    const candidates = [
      ...others.filter((x) => topic(x[0]) === k),
      ...others.filter((x) => topic(x[0]) !== k),
    ]
    const mode = i >= words.length ? 1 : i % 4
    const ask =
      mode === 0
        ? {
            type: 'choice',
            prompt: 'Which meaning matches ' + w + '?',
            answer: e,
            options: mix([e, ...candidates.slice(0, 3).map((x) => x[1])], 132 + i),
          }
        : mode === 1
          ? { type: 'flash', prompt: 'Recall the Mandarin for “' + e + '”.', answer: w + ' · ' + p }
          : mode === 2
            ? {
                type: 'choice',
                prompt: 'Find the characters meaning “' + e + '”.',
                options: mix(
                  [w, ...[...new Set(candidates.map((x) => x[0]))].slice(0, 3)],
                  392 + i,
                ),
                answer: w,
              }
            : {
                type: 'flash',
                prompt: 'Read ' + w + ' aloud and explain its meaning.',
                answer: p + ' · ' + e,
              }
    // Disambiguate repeated written forms in different levels.
    if (['过', '还', '长', '只', '花'].includes(w) && mode !== 1) ask.prompt += ' (' + p + ')'
    put(k, 'word' + i, w, p, e, {
      ...ask,
      hint: 'Think about ' + k.toLowerCase() + '. The reading starts with ' + p[0] + '.',
    })
  }
  const add = [100, 150, 150][h - 1] - sentenceRows.length - extra[h - 1].length
  const chosen = mix(
    words.filter(([w]) => !/[过还长…]|^得$|^地$|^为$|^了$|^着$|^只$|^教$|^种$/.test(w)),
    h * 27,
  ).slice(0, add)
  for (const [i, [w, e, raw]] of chosen.entries()) {
    const p = corrected[w] || raw
    if (i % 2) {
      const t = tones.findIndex((group) => [...group].some((x) => p.split(' ')[0].includes(x))) + 1
      const options = ['Neutral', 'First', 'Second', 'Third', 'Fourth']
      put('Tones & pinyin', 'tone' + i, w, p, e, {
        type: 'choice',
        prompt:
          'Which tone starts ' +
          w +
          ' in this reading? Use the spoken form, including 一 or 不 tone changes.',
        answer: options[t],
        options,
        hint: 'Say the first syllable slowly. Does it rise, dip, stay high, fall or sound light?',
        why:
          w +
          ' · ' +
          p +
          ' · ' +
          e +
          '. The first syllable takes ' +
          (t ? 'tone ' + t : 'the neutral tone') +
          '.',
      })
    } else {
      const wrong = mix(
        words.filter(
          (x) =>
            !x[0].includes('…') &&
            x[0] !== w &&
            x[2] !== raw &&
            x[2].split(' ')[0] !== p.split(' ')[0],
        ),
        i + 199,
      )
        .slice(0, 3)
        .map((x) => x[0])
      put('Listening', 'ear' + i, w, p, e, {
        type: 'listening',
        prompt: 'Which word did you hear?',
        options: mix([w, ...wrong], i + 913),
        answer: w,
        hint: 'Listen for the syllable count, then the tones.',
      })
    }
  }
  for (const [i, [tiles, e]] of sentenceRows.entries()) {
    const a = tiles.split('/'),
      w = a.join(''),
      p = pronounce(w),
      options = mix(a, i + 961)
    if ([w, ...(alternatives[w] ?? [])].includes(options.join(''))) options.reverse()
    const rule = w.includes('把')
      ? '把 puts the affected object before the verb and its result.'
      : w.includes('比')
        ? '比 introduces the comparison before the describing word.'
        : w.endsWith('吗')
          ? '吗 turns the preceding statement into a yes-or-no question.'
          : w.includes('正在')
            ? '正在 comes before the action in progress.'
            : w.includes('已经')
              ? '已经 precedes the completed action or changed state.'
              : w.includes('想')
                ? '想 introduces the intended action.'
                : 'Build the sentence in chunks — ' + a.join(' · ') + '.'
    put('Sentence building', 'order' + i, w, p, e, {
      type: 'arrange',
      prompt: e,
      options,
      answer: a,
      accepted: alternatives[w],
      hint: 'Begin with ' + a[0] + '.',
      why: rule + ' ' + w + ' · ' + p + ' · ' + e,
      validation: 'Reasoning-reviewed',
      reference: null,
    })
    sentences.push(w + ' ' + p)
  }
  for (const [i, [_, prompt, opts, english, why]] of rows('reading')
    .filter((row) => Number(row[0]) === h)
    .entries()) {
    const answers = opts.split('/')
    const w = prompt.replace('___', answers[0]).replace(/[甲乙]：/g, '')
    const py = pronounce(w)
    sentences.push(w + ' ' + py)
    put('Reading & dialogue', 'read' + i, w, py, english, {
      type: 'reading',
      prompt,
      options: mix(answers, 124 + i * 17 + h),
      answer: answers[0],
      why: why + '\n' + w + ' · ' + py + ' · ' + english,
      hint: 'Identify the question word or the missing grammatical role first.',
      validation: 'Reasoning-reviewed',
      reference: w.includes('天假')
        ? { title: '汉典 · 假', url: 'https://zdic.net/hans/假' }
        : w.includes('还给')
          ? { title: '汉典 · 还', url: 'https://zdic.net/hans/还' }
          : null,
    })
  }
  for (const [key, u] of Object.entries(units)) {
    const sample = sentenceRows[Object.keys(units).indexOf(key) * 2],
      w = sample[0].replaceAll('/', '')
    u.notes = [
      {
        title: key,
        concept:
          guidance[key] ??
          {
            1: 'For a simple statement, place the subject before the verb and the object after it. Add 吗 for a yes-or-no question.',
            2: 'Place 比 before a comparison target. Use 得 after a verb to introduce a description of how it is done.',
            3: '把 moves a specific affected object before the action. Use 还是 for alternatives in questions.',
          }[h],
        example: w + ' · ' + pronounce(w) + ' · ' + sample[1],
      },
      ...u.questions
        .slice(0, 4)
        .map((q) => ({ title: q.simplified, concept: q.pinyin, example: q.english })),
    ]
    save(folder + '/' + u.id + '.json', u)
  }
  for (const form of [0, 1, 2]) {
    const data = form
      ? rows('forms' + h).map((fields) => fields.join('|').split('~')[form - 1].split('|'))
      : rows('mock' + h)
    const mocks = data.map(([audioText, question, answers, english], i) => {
      if (answers === '✓' || answers === '✗') answers += '/' + (answers === '✓' ? '✗' : '✓')
      if (
        !answers.includes('/') &&
        [...answers].length === 3 &&
        /\p{Extended_Pictographic}/u.test(answers)
      )
        answers = [...answers].join('/')
      const section = audioText ? 'Listening' : i >= 70 ? 'Writing' : 'Reading'
      let options = answers.split('/'),
        answer = [options[0]],
        type = audioText ? 'listening' : 'reading',
        prompt = question
      if (answers === 'order') {
        type = 'arrange'
        answer = question.split('/')
        options = answer
        prompt = 'Arrange the tiles into a sentence.'
      }
      if (options.length === 1) {
        type = 'blank'
        options = undefined
      }
      if (options) options = options.includes('✓') ? ['✓', '✗'] : mix(options, i * 67 + h * 137)
      if (
        type === 'arrange' &&
        [answer.join(''), ...(alternatives[answer.join('')] ?? [])].includes(options.join(''))
      )
        options.reverse()
      const w =
        audioText ||
        question
          .replaceAll('/', '')
          .replace(/（[a-zāáǎàēéěèīíǐìōóǒòūúǔù]+）/g, '')
          .replace('___', answer[0])
          .replace(/[^\u4e00-\u9fff，。？！]/g, '')
      const py = pronounce(w)
      if (audioText) audio[w] ??= 'm' + String(Object.keys(audio).length).padStart(4, '0')
      const topic =
        type === 'arrange'
          ? 'Word order'
          : type === 'blank'
            ? 'Character recall'
            : question.includes('___')
              ? 'Grammar & completion'
              : answers.includes('✓')
                ? 'Statement matching'
                : question === '选图'
                  ? 'Picture matching'
                  : audioText
                    ? 'Listening for detail'
                    : question.includes('？')
                      ? 'Questions & replies'
                      : 'Reading detail'
      sentences.push(w + ' ' + py)
      return {
        id: 'mock.' + h + '.' + (form ? ['', 'b.', 'c.'][form] : '') + (i + 1),
        paper: form + 1,
        print:
          h < 3
            ? Object.fromEntries(
                [prompt, ...(options || [])]
                  .filter((x) => /[一-龥]/.test(x))
                  .map((x) => [
                    x,
                    {
                      得: 'de',
                      的: 'de',
                      地: 'de',
                      过: 'guo',
                      着: 'zhe',
                      了: 'le',
                      吗: 'ma',
                      一: 'yī',
                      只: 'zhī',
                      哪儿: 'nǎr',
                    }[x] ||
                      pronounce(x.replace(/[^一-龥，。？！★_]/gu, '')).replaceAll('_ _ _', '___'),
                  ]),
              )
            : undefined,
        subject: 'zh',
        hsk: h,
        version: 'HSK 2.0 · traditional six-level',
        section,
        topic,
        subtopic: name + ' · ' + topic,
        difficulty: h - 1,
        seconds: 60,
        origin: 'Original',
        type,
        prompt,
        options,
        answer,
        english,
        simplified: w,
        accepted: type === 'arrange' ? alternatives[w] : undefined,
        pinyin: py,
        pronunciation: w,
        audio: audioText ? audio[w] : undefined,
        objective: topic,
        relevance: name + ' original mock',
        tags: [section, topic],
        hint: 'Identify the key detail before answering.',
        why:
          w +
          ' · ' +
          py +
          '\n' +
          english +
          '\n' +
          (type === 'arrange' ? 'Standard order — ' + answer.join(' · ') : 'Match — ' + answer[0]) +
          (w === '他比我高多了'
            ? '\n比 introduces the person you compare against. 我比他高多了 means “I am much taller than him.” Either order is grammatical here.'
            : ''),
        validation: 'Reasoning-reviewed',
        reference: {
          title: name + ' · paper structure',
          url:
            h === 3
              ? 'https://download.chinesetest.cn/newhsk-site/model/HSK3_yj.pdf'
              : 'https://download.chinesetest.cn/newhsk-site/Syllabus/H' + h + '_DG.pdf',
        },
      }
    })
    save('src/papers/hsk' + h + ['', 'b', 'c'][form] + '.json', mocks)
  }
  console.log(h, Object.values(units).flatMap((u) => u.questions).length)
}
save('curriculum/speech.json', audio)
fs.writeFileSync('test-output/readings.txt', sentences.join('\n'))
