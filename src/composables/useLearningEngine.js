import { computed, reactive } from 'vue'
import { curriculum, allItems } from '../data/curriculum.js'

const KEY = 'mom_literacy_v3_progress'
const intervals = [0, 1, 3, 7, 15, 30]
const firstUnitId = curriculum[0].unitId
const legacyCharacters = {
  daily_buy: '买', daily_food: '菜', daily_water: '水', daily_home: '家',
  daily_mom: '妈', daily_good: '好', pay_phone: '手', pay_scan: '扫',
  pay_pay: '付', pay_money: '钱', pay_open: '开', pay_friend: '友',
}

function loadProgress() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(KEY))
  } catch { /* Start with an empty progress record if storage is unavailable. */ }
  if (saved?.version !== 3 || !saved.records || !Array.isArray(saved.unlockedUnits) || !Array.isArray(saved.passedUnits)) {
    return { version: 3, currentUnitId: firstUnitId, unlockedUnits: [firstUnitId], passedUnits: [], records: {} }
  }

  // The two sample units had different content. Carry over individual words.
  for (const [oldId, char] of Object.entries(legacyCharacters)) {
    if (!saved.records[oldId]) continue
    const item = allItems.find(entry => entry.char === char)
    if (item) {
      saved.records[item.id] ??= saved.records[oldId]
      delete saved.records[oldId]
    }
  }
  if (!saved.unlockedUnits.includes(firstUnitId)) saved.unlockedUnits.push(firstUnitId)
  if (!curriculum.some(unit => unit.unitId === saved.currentUnitId)) saved.currentUnitId = firstUnitId
  return saved
}

export function shuffled(items) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function useLearningEngine() {
  const state = reactive(loadProgress())
  const save = () => localStorage.setItem(KEY, JSON.stringify(state))
  const currentUnit = computed(() => curriculum.find(unit => unit.unitId === state.currentUnitId))
  const levelOf = item => state.records[item.id]?.level || 0
  const progress = unit => unit.items.filter(item => levelOf(item) > 0).length
  const isBossReady = computed(() => progress(currentUnit.value) === currentUnit.value.items.length &&
    !state.passedUnits.includes(currentUnit.value.unitId))

  function localDate(days = 0) {
    const date = new Date()
    date.setDate(date.getDate() + (state.dayOffset || 0) + days)
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
  }

  function buildQueue(unit) {
    const today = localDate()
    const reviews = (unit?.items ?? allItems).filter(item => levelOf(item) > 0 && state.records[item.id].nextReview <= today)
      .sort((a, b) => {
        const first = state.records[a.id]
        const second = state.records[b.id]
        return first.nextReview.localeCompare(second.nextReview) || second.wrongCount - first.wrongCount
      }).slice(0, 6)
    const freshItems = currentUnit.value.items.filter(item => !levelOf(item)).slice(0, 3)
    let cards = freshItems
    if (!reviews.length && !cards.length && state.passedUnits.includes(currentUnit.value.unitId)) {
      cards = currentUnit.value.items.slice(0, 3)
    }
    return { cards, questions: [...reviews, ...cards] }
  }

  function schedule(item, level, mistake = false) {
    state.records[item.id] = {
      level,
      wrongCount: (state.records[item.id]?.wrongCount || 0) + Number(mistake),
      nextReview: localDate(intervals[level]),
    }
    save()
  }

  function finishNew(item) {
    if (!levelOf(item)) schedule(item, 1)
  }

  function reviewCorrect(item) {
    const record = state.records[item.id]
    // New words and in-session retries already have a future review date.
    if (record && record.nextReview <= localDate()) schedule(item, Math.min(5, record.level + 1))
  }

  function reviewWrong(item) {
    schedule(item, 1, true)
  }

  function buildBoss() {
    const historical = shuffled(allItems.filter(item => state.records[item.id]?.wrongCount > 0)).slice(0, 2)
    const reserved = new Set(historical.map(item => item.id))
    const local = shuffled(currentUnit.value.items.filter(item => !reserved.has(item.id)))
    return shuffled([...historical, ...local.slice(0, 10 - historical.length)])
  }

  function bossWrong(item) {
    state.records[item.id].wrongCount++
    save()
  }

  function unlock(id) {
    if (!state.unlockedUnits.includes(id)) state.unlockedUnits.push(id)
    state.currentUnitId = id
    save()
  }

  function passBoss() {
    const unit = currentUnit.value
    if (!state.passedUnits.includes(unit.unitId)) state.passedUnits.push(unit.unitId)
    const next = curriculum[curriculum.indexOf(unit) + 1]
    if (next) unlock(next.unitId)
    else save()
  }

  function resetCurrent() {
    const unit = currentUnit.value
    unit.items.forEach(item => { delete state.records[item.id] })
    state.passedUnits = state.passedUnits.filter(id => id !== unit.unitId)
    save()
  }

  function advanceDay() {
    state.dayOffset = (state.dayOffset || 0) + 1
    save()
  }

  return { state, currentUnit, progress, isBossReady, levelOf, buildQueue, finishNew, reviewCorrect,
    reviewWrong, buildBoss, bossWrong, passBoss, resetCurrent, unlock, advanceDay, KEY }
}
