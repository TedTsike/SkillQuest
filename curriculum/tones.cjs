const { pinyin } = require('../test-output/reference/node_modules/pinyin-pro')
const fs = require('node:fs')
const data = require('./words.json')
const override = {
  东西: 'dōng xi',
  一点儿: 'yì diǎnr',
  一会儿: 'yí huìr',
  哪儿: 'nǎr',
  了: 'le',
  呢: 'ne',
  的: 'de',
  和: 'hé',
  谁: 'shéi',
  喂: 'wèi',
  得: 'de',
  便宜: 'pián yi',
  着: 'zhe',
  过: 'guo',
  还: 'hái',
  地: 'de',
  为: 'wèi',
  教: 'jiāo',
  只: 'zhī',
  种: 'zhǒng',
  长: 'cháng',
  吗: 'ma',
  吧: 'ba',
  啊: 'a',
  行李箱: 'xíng li xiāng',
  一: 'yī',
  个: 'gè',
}
for (const [i, l] of data.entries())
  for (const x of l)
    x[2] =
      i === 2 && ['过', '还', '长'].includes(x[0])
        ? { 过: 'guò', 还: 'huán', 长: 'zhǎng' }[x[0]]
        : override[x[0]] || pinyin(x[0])
fs.writeFileSync('curriculum/dictionary.json', JSON.stringify(data, null, 1))
console.log(data.map((l) => l.map((x) => x[2]).join('|')).join('\n'))
