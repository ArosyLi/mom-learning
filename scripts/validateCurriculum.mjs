import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { stages, curriculum, allItems } from '../src/data/curriculum.js'
import { makeOptions, suitableDistractor } from '../src/data/questionOptions.js'

const expectedCounts = [15, 18, 15, 18, 15, 16, 15, 16, 16, 16, 16, 18, 16, 16, 16, 16, 16, 18]
const stage = stages.find(entry => entry.stageId === 'stage1')
const recordings = JSON.parse(readFileSync(new URL('../src/data/recordings.json', import.meta.url), 'utf8'))
const spokenTexts = new Set(curriculum.map(unit => unit.unitName))
assert.equal(stage?.units.length, expectedCounts.length, '第一阶段必须包含 18 关')
const han = /^\p{Script=Han}$/u
const ids = new Set()
const characters = new Set()
assert.equal(new Set(curriculum.map(unit => unit.unitId)).size, curriculum.length, '关卡 ID 重复')
for (const item of allItems) {
  const { id, char, words, sentence, distractors, needWrite } = item
  for (const text of [char, ...words, sentence]) spokenTexts.add(text)
  assert.ok(id && !ids.has(id), '学习项 ID 为空或重复 ' + id)
  assert.ok(han.test(char) && !characters.has(char), '目标字无效或重复 ' + char)
  ids.add(id)
  characters.add(char)
  assert.ok(Array.isArray(words) && words.length === 2 && new Set(words).size === 2 &&
    words.every(word => word.length > 1 && word.includes(char)), id + ' 的词组缺失或不含目标字')
  const length = [...sentence].filter(letter => han.test(letter)).length
  assert.ok(length >= 6 && length <= 14 && sentence.includes(char), id + ' 的例句不符合要求')
  assert.ok(words.some(word => sentence.includes(word)), id + ' 的例句须用到一个完整的配词')
  assert.ok(Array.isArray(distractors) && distractors.length === 3 && new Set(distractors).size === 3 &&
    distractors.every(letter => han.test(letter) && letter !== char), id + ' 的干扰项不符合要求')
  assert.equal(typeof needWrite, 'boolean', id + ' 缺少描红设置')
  for (const count of [3, 4]) {
    const options = makeOptions(item, count)
    assert.equal(new Set(options).size, count, id + ' 选项数量不足或重复')
    assert.ok(options.includes(char), id + ' 缺少正确答案')
    assert.ok(options.every(option => option === char || suitableDistractor(item, option)),
      id + ' 含有易混读音或例句里的其他字')
  }
}
for (const [index, unit] of stage.units.entries()) {
  const code = 'u' + String(index + 1).padStart(2, '0')
  assert.ok(unit.unitId.startsWith(code + '_'), code + ' 缺失')
  assert.equal(unit.stageId, stage.stageId)
  assert.equal(unit.stageName, stage.stageName)
  assert.equal(unit.items.length, expectedCounts[index], unit.unitId + ' 字数不符')
}
const items = stage.units.flatMap(unit => unit.items)
const written = items.filter(item => item.needWrite).length
const percent = 100 * written / items.length
assert.ok(items.length >= 285 && items.length <= 305)
for (const char of '一二三四五六七八九十百千万大小多少') {
  assert.ok(items.some(item => item.char === char && item.needWrite), '基础数量字应安排练写：' + char)
}
console.log('U01–U18 校验通过，共 %d 个单元，%d 个字。', stage.units.length, items.length)
console.log('精学描红 %d 字（%s%%），速认 %d 字。', written, percent.toFixed(1), items.length - written)
console.log('ID 和汉字均唯一，词组、例句、干扰项全部通过。')
console.log('所有字的三选一、四选一出题检查通过。')
for (const text of spokenTexts) assert.ok(recordings[text], '缺少普通话音频：' + text)
for (const [text, file] of Object.entries(recordings)) {
  assert.ok(existsSync(new URL('../public/audio/' + file + '.mp3', import.meta.url)), '缺少音频文件：' + text)
}
console.log('课程朗读覆盖完整，%d 条音频可用于静态部署。', Object.keys(recordings).length)
