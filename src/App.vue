<template>
<div class="app" :class="{ 'lesson-screen': view === 'learn' }">
 <button v-if="audioMessage" class="audio-retry" @click="retryAudio">{{ audioMessage }}</button>
 <header v-if="view !== 'home'" class="top">
   <button @click="view = 'home'">← 返回首页</button>
   <span v-if="view === 'learn'">第 {{ learnIndex + 1 }} 个，共 {{ queue.length }} 个</span>
   <strong v-if="view === 'boss'" aria-live="polite">本关大考　{{ hearts }} ❤️</strong>
 </header>
 <template v-if="view==='home'"><button class="gear" @click="view='manage'">⚙️</button><main class="home"><div class="flower">🌷</div><h1>学汉字</h1><p>每天学一点，慢慢就会啦</p><section class="card"><b>{{currentUnit.unitName}}</b><span>已学 {{progress(currentUnit)}}/{{currentUnit.items.length}}</span><div class="bar"><i :style="{width:progress(currentUnit)/currentUnit.items.length*100+'%'}"/></div></section><button class="primary" @click="startToday()">{{isBossReady?'🏆 挑战本关大考':'🌞 开始今日学习'}}</button><button class="secondary" @click="view='map'">查看全部关卡</button></main></template>
 <main v-else-if="view === 'map'" class="panel">
   <h1>全部关卡</h1>
   <section v-for="stage in stages" :key="stage.stageId">
     <h2>{{ stage.stageName }}</h2>
     <p>点关卡名听一听，点右边箭头进入。</p>
     <div v-for="unit in stage.units" :key="unit.unitId" class="unit-row">
       <button class="unit-name" :aria-label="'朗读' + unit.unitName" @click="speak(unit.unitName)">
         <span class="unit-icon" aria-hidden="true">{{ unit.icon }}</span>
         <span class="unit-copy">
           <b>{{ unit.unitName }}</b>
           <small v-if="state.passedUnits.includes(unit.unitId)">已通关 · 可以复习</small>
           <small v-else-if="state.unlockedUnits.includes(unit.unitId)">学习中 · 已学 {{ progress(unit) }}/{{ unit.items.length }}</small>
           <small v-else>🔒 未解锁</small>
         </span>
       </button>
       <button class="unit-enter" :aria-label="'进入' + unit.unitName"
          :disabled="!state.unlockedUnits.includes(unit.unitId)" @click="enterUnit(unit)">→</button>
     </div>
   </section>
 </main>
 <main v-else-if="view === 'bossReview'" class="panel review">
   <h1>错题回顾</h1>
   <p>{{ reviewMessage }}</p>
   <button v-for="word in missedBossItems" :key="word.id" class="review-word study-text" @click="readMissed(word)">
     <b>{{ word.char }}</b><span>{{ word.words.join('　') }}</span><span>{{ word.sentence }}</span>
   </button>
   <button class="primary" @click="startBoss">再挑战一次</button>
   <button class="secondary" @click="view = 'home'">返回首页</button>
 </main>
 <template v-else-if="view==='manage'"><section class="panel manage"><p>这里是给家人帮忙用的设置。</p><button @click="backup">📋 复制备份进度</button><textarea v-model="backupText" placeholder="把备份内容粘贴到这里"/><button @click="restore">恢复进度</button><button @click="unlock(curriculum[curriculum.indexOf(currentUnit) + 1].unitId)" :disabled="currentUnit === curriculum.at(-1)">测试解锁下一关</button><button @click="advanceDay">模拟过一天</button><button @click="resetCurrent">重置当前关进度</button></section></template>
 <main v-else-if="view === 'learn'" class="lesson" :class="{ 'read-only': !item.needWrite }">
   <section class="lesson-reading">
     <button class="lesson-char study-text" :class="{ reading: highlight === 'char' }" @click="readOne('char')">{{ item.char }}</button>
     <div class="lesson-words">
       <button v-for="(word, i) in item.words" :key="word" class="study-text" :class="{ reading: highlight === 'word-' + i }"
         @click="readOne('word-' + i)">{{ word }}</button>
     </div>
     <button class="lesson-sentence study-text" :class="{ reading: highlight === 'sentence' }" @click="readOne('sentence')">{{ item.sentence }}</button>
   </section>
   <WritingPad v-if="item.needWrite" :key="item.id" :character="item.char" @say="speak" />
   <p v-else class="lesson-note">这个字先认熟，不用写</p>
   <footer class="lesson-footer">
     <button class="repeat" @click="readSequence">再读一遍</button>
     <button class="next" @click="finishLearn">下一个字</button>
   </footer>
 </main>
 <template v-else>
   <main class="quiz">
     <div class="task">{{ type === 'B' ? '请选出空的字，把句子补完整' : '请选出你听到的字' }}</div>
     <button class="listen" @click="rereadQuestion">🔊 再听一遍</button>
     <h2 v-if="type === 'B'" class="study-text">{{ target.sentence.replaceAll(target.char, '［　］') }}</h2>
     <div class="options">
       <button v-for="o in options" :key="o" :disabled="lockedOptions.includes(o) || feedback"
         :class="optionClass(o)" @click="answer(o)">
         <span class="study-text">{{ o }}</span> {{ feedback === 'correct' && o === target.char ? '✓' : '' }}
       </button>
     </div>
     <div v-if="feedback" class="result">
       <p v-if="feedback === 'correct'">答对啦！</p>
       <p v-else>正确答案是：<span class="study-text">{{ target.char }}</span></p>
       <p class="example study-text" v-html="highlightSentence(target.sentence, target.char)"></p>
       <button class="primary" @click="nextQuestion">下一题</button>
     </div>
     <div class="count">第 {{ quizIndex + 1 }} 题，共 {{ quizItems.length }} 题</div>
   </main>
 </template>
</div>
</template>
<script setup>
import {computed,ref,watch} from 'vue'
import WritingPad from './components/WritingPad.vue'
import {curriculum, stages} from './data/curriculum'
import { makeOptions } from './data/questionOptions.js'
import {useLearningEngine, shuffled} from './composables/useLearningEngine'
import { useSpeech } from './composables/useSpeech.js'
const { state, currentUnit, progress, isBossReady, buildQueue, finishNew, reviewCorrect,
  reviewWrong, buildBoss, bossWrong, passBoss, resetCurrent, unlock, advanceDay, KEY } = useLearningEngine()
const missedBossItems = ref([])
const bossTypes = ref([])
const reviewMessage = '差一点点就过关啦，我们把刚才没记住的几个字再看一遍'
const view=ref('home'),queue=ref([]),learnIndex=ref(0),quizItems=ref([]),quizIndex=ref(0),hearts=ref(3),type=ref('A'),options=ref([]),backupText=ref(''),highlight=ref(null),feedback=ref(null),lockedOptions=ref([]),mistakes=ref(0)
const { speak, speakSteps, stop, pause, isCurrent, message: audioMessage, retryAudio } = useSpeech()
const item=computed(()=>queue.value[learnIndex.value]),target=computed(()=>quizItems.value[quizIndex.value]||{})
watch(view, value => { if (value === 'home') stop() }, { flush: 'sync' })
function readingText(part, word) {
  if (part === 'char') return word.char
  if (part === 'sentence') return word.sentence
  return word.words[Number(part.slice(5))]
}

async function readOne(part) {
  const token = stop()
  highlight.value = part
  await speak(readingText(part, item.value), token)
  if (isCurrent(token)) highlight.value = null
}
async function readSequence() {
  const token = stop()
  const word = item.value
  for (const [part, gap] of [['char', 800], ['word-0', 800], ['word-1', 900], ['sentence', 900]]) {
    if (!isCurrent(token)) return
    highlight.value = part
    if (!await speak(readingText(part, word), token)) return
    await pause(gap)
  }
  if (!isCurrent(token)) return
  highlight.value = null
  await speak(word.needWrite ? '用手指在框里跟着写一写' : '这个字先认熟，不用写', token)
}
function startToday(unit) {
  if (isBossReady.value) return startBoss()
  const { cards, questions } = buildQueue(unit)
  quizItems.value = questions
  queue.value = cards
  learnIndex.value = 0
  if (queue.value.length) {
    view.value = 'learn'
    readSequence()
  } else if (questions.length) {
    startQuiz()
  }
}
function finishLearn() {
  finishNew(item.value)
  if (learnIndex.value + 1 === queue.value.length) return startQuiz()
  learnIndex.value++
  highlight.value = null
  readSequence()
}
function startQuiz() {
  quizIndex.value = 0
  view.value = 'quiz'
  setQuestion()
}
function questionSounds(word) {
  return type.value === 'B' ? [word.sentence] : [word.char, word.char, word.sentence]
}

function setQuestion() {
  feedback.value = null
  lockedOptions.value = []
  mistakes.value = 0
  type.value = view.value === 'boss' ? bossTypes.value[quizIndex.value] : (Math.random() < .25 ? 'B' : 'A')
  const word = target.value
  options.value = makeOptions(word, type.value === 'B' ? 3 : 4)
  const instruction = type.value === 'B' ? '请选出空的字，把句子补完整' : '请选出你听到的字'
  speakSteps([instruction, ...questionSounds(word)], [1000, 600, 600])
}
const rereadQuestion = () => speakSteps(questionSounds(target.value), [600, 600])
const highlightSentence=(sentence,char)=>sentence.replaceAll(char,'<mark>'+char+'</mark>')
const optionClass=o=>({correct:feedback.value&&(o===target.value.char),wrong:lockedOptions.value.includes(o)})
function answer(option) {
  if (feedback.value || lockedOptions.value.includes(option)) return
  const word = target.value
  const boss = view.value === 'boss'
  if (option === word.char) {
    if (!boss) reviewCorrect(word)
    feedback.value = 'correct'
    speakSteps(['答对啦', word.char, word.sentence], [400, 500])
    return
  }
  lockedOptions.value.push(option)
  mistakes.value++
  if (boss) {
    bossWrong(word)
    if (!missedBossItems.value.some(item => item.id === word.id)) missedBossItems.value.push(word)
    hearts.value--
    if (hearts.value === 0) {
      view.value = 'bossReview'
      speak(reviewMessage)
      return
    }
  } else if (mistakes.value === 1) {
    // Each missed presentation adds one new attempt at the tail.
    reviewWrong(word)
    quizItems.value.push(word)
  }

  if (mistakes.value >= 3) {
    feedback.value = 'revealed'
    speakSteps(['没关系，正确是这个字', word.char, word.sentence], [400, 500])
    return
  }
  const sounds = type.value === 'B' ? [word.sentence] : [word.char, word.char, word.sentence]
  speakSteps(['再听一遍，重新选一次哦', ...sounds], [500, 600, 600])
}
function nextQuestion() {
  if (!feedback.value) return
  if (quizIndex.value + 1 === quizItems.value.length) {
    if (view.value === 'boss') passBoss()
    view.value = 'home'
    return
  }
  quizIndex.value++
  setQuestion()
}
function startBoss() {
  quizItems.value = buildBoss()
  bossTypes.value = shuffled(['A', 'A', 'A', 'A', 'A', 'A', 'A', 'B', 'B', 'B'])
  missedBossItems.value = []
  quizIndex.value = 0
  hearts.value = 3
  view.value = 'boss'
  setQuestion()
}

function readMissed(word) {
  speakSteps([word.char, ...word.words, word.sentence], [600, 600, 800])
}
function enterUnit(unit) {
  if (!state.unlockedUnits.includes(unit.unitId)) return
  stop()
  unlock(unit.unitId)
  startToday(unit)
}
const backup=async()=>{backupText.value=localStorage.getItem(KEY)||'';try{await navigator.clipboard.writeText(backupText.value);speak('进度已经复制好了')}catch{}}
const restore=()=>{try{const p=JSON.parse(backupText.value);if(p.version!==3)throw Error();localStorage.setItem(KEY,backupText.value);location.reload()}catch{speak('备份内容有问题，请再试一次')}}
</script>
<style scoped>
:global(*){box-sizing:border-box}:global(body){margin:0}.app{min-height:100vh;background:#faf6ee;color:#1e293b;font-family:system-ui,"Microsoft YaHei",sans-serif;padding:20px}.home,.learn,.quiz{max-width:520px;margin:auto;text-align:center}.home{padding-top:7vh}.flower{font-size:48px}.home h1{font-size:38px;margin:8px}.home p{font-size:22px;color:#64748b}.gear{position:fixed;right:18px;top:18px;border:0;background:none;font-size:25px}.card,.panel{background:#fff;border-radius:22px;padding:22px;margin:28px auto;max-width:520px;box-shadow:0 5px 18px #33415512}.card{display:flex;justify-content:space-between;flex-wrap:wrap;font-size:20px}.bar{height:14px;background:#e2e8f0;border-radius:20px;width:100%;margin-top:18px;overflow:hidden}.bar i{display:block;height:100%;background:#f59e0b}.primary,.secondary,.unit,.options button,.words button,.sentence,.listen,.manage button{border:0;border-radius:18px;font-weight:700;cursor:pointer}.primary{display:block;width:100%;padding:22px;background:#d97706;color:white;font-size:25px;margin:20px auto;box-shadow:0 5px #b45309}.secondary{background:none;color:#475569;font-size:20px;padding:12px}.top{max-width:720px;margin:0 auto 25px;display:flex;justify-content:space-between;align-items:center}.top button{border:0;background:none;font-size:20px}.unit{display:grid;grid-template-columns:55px 1fr;grid-template-rows:1fr 1fr;text-align:left;width:100%;padding:18px;margin:10px 0;background:#fff}.unit strong{grid-row:span 2;font-size:38px}.unit b{font-size:23px}.unit small{font-size:17px;color:#64748b}.learn label{color:#b45309;font-size:22px;font-weight:bold}.char{border:0;background:none;font-size:150px;line-height:1}.words{display:flex;gap:12px;justify-content:center}.words button{padding:12px 22px;background:#ffedd5;color:#9a3412;font-size:24px}.sentence{display:block;margin:20px auto;padding:14px;background:#fff;font-size:24px}.writer{background:#fff;border-radius:20px;padding:12px}.writer #character-target{height:220px}.writer button{padding:12px;border:0;border-radius:12px}.listen{padding:16px 25px;background:#0284c7;color:#fff;font-size:22px;margin:18px}.options{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:30px auto}.options button{padding:30px;background:#fff;border:3px solid #fed7aa;font-size:45px}.manage{display:flex;flex-direction:column;gap:14px}.manage button{padding:15px;background:#ffedd5;font-size:19px}.manage textarea{min-height:120px;font-size:15px;padding:10px}
.char-row{background:#fff;border-radius:18px;padding:8px;margin-bottom:14px}.learn label{font-size:20px}.char{font-size:5rem}.char.active,.words button.active,.sentence.active{background:#ffedd5;outline:4px solid #f59e0b;transform:scale(1.04)}.words button{font-size:1.7rem}.sentence{font-size:1.5rem;padding:16px}.writer{padding:14px}.writer strong{display:block;font-size:1.3rem;margin-bottom:8px}.no-write{padding:16px;background:#fef3c7;border-radius:14px;font-size:1.2rem}.task{font-size:1.5rem;font-weight:bold;color:#334155;background:#ffedd5;padding:16px;border-radius:14px}.options button.correct{background:#bbf7d0;border-color:#16a34a;color:#166534}.options button.wrong{background:#fecaca;border-color:#dc2626;color:#991b1b}.result{font-size:1.4rem}.example{background:#fff;padding:16px;border-radius:14px;color:#151515;font-size:1.75rem;font-weight:700}
.count{font-size:1.15rem;color:#475569;font-weight:700;margin:16px}.example :deep(mark){background:#bbf7d0;color:#15803d;font-weight:800;padding:0 3px}
.char-row{padding:8px}.writer #character-target{height:286px}.writer-actions{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}.writer-actions button{font-size:1.15rem;padding:14px 20px;background:#ffedd5;color:#7c2d12}.writer-actions button:last-child{background:#d97706;color:#fff}.no-write{font-weight:700}.options button:disabled{cursor:default}
.review-word { display: grid; width: 100%; gap: .3rem; padding: 1rem; margin-block: .75rem; background: white; color: #1e293b; border: 2px solid #fed7aa; border-radius: 1rem; font-size: 1.35rem; text-align: left; }
.review-word b { font-size: 2.5rem; }
.review p { font-size: 1.3rem; }
.unit-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 48px;
  align-items: center;
  gap: 12px;
  padding-block: 12px;
  border-bottom: 1px solid #e2e8f0;
}
.unit-name {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 18px;
  align-items: center;
  padding: 6px 0;
  background: transparent;
  border: 0;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.unit-icon { font-size: clamp(26px, 7vw, 36px); white-space: nowrap; }
.unit-copy { display: grid; gap: 4px; overflow-wrap: anywhere; }
.unit-copy b { font-size: 1.35rem; }
.unit-copy small { color: #475569; font-size: 1rem; }
.unit-enter { min-height: 48px; border: 0; border-radius: 12px; font-size: 1.65rem; background: #ffedd5; color: #823600; cursor: pointer; }
.unit-enter:disabled { background: #f1f5f9; color: #64748b; cursor: default; }
.lesson-screen {
  min-height: 0;
  height: 100vh;
  height: 100dvh;
  padding: max(6px, env(safe-area-inset-top)) 12px calc(clamp(20px, 4vh, 40px) + env(safe-area-inset-bottom));
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
}
.lesson-screen .top, .lesson {
  width: min(100%, 520px);
  margin: 0 auto;
}
.lesson-screen .top { min-height: 44px; }
.lesson-screen .top button { min-height: 44px; }
.lesson {
  display: grid;
  grid-template-rows: minmax(min-content, 1fr) minmax(0, 1.4fr) auto;
  gap: clamp(4px, 1vh, 12px);
  min-height: 0;
  text-align: center;
}
.lesson-reading {
  display: grid;
  grid-template-rows: minmax(min-content, 1.5fr) minmax(min-content, 1fr) minmax(min-content, 1fr);
  gap: clamp(10px, 2vh, 20px);
  padding-block: clamp(2px, 0.8vh, 8px);
  min-width: 0;
}
.lesson.read-only { grid-template-rows: minmax(0, 1fr) auto auto; }
.read-only .lesson-reading { grid-template-rows: minmax(min-content, 2fr) 1fr 1.25fr; }
.app :deep(button), .app :deep(textarea) { font-family: inherit; }
.lesson button { cursor: pointer; }
.lesson-reading button { border: 0; border-radius: 12px; color: inherit; }
@font-face {
  font-family: 'Lesson Serif';
  src: url('/fonts/lesson-serif.woff2') format('woff2');
  font-weight: 600;
  font-display: swap;
}
.app .study-text {
  font-family: 'Lesson Serif', 'Songti SC', 'SimSun', serif;
  font-weight: 600;
}
.lesson .lesson-char {
  background: white;
  font-size: clamp(50px, 10vh, 92px);
  line-height: 1.1;
}
.read-only .lesson-char { font-size: clamp(72px, 17vh, 144px); }
.lesson-words { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.lesson-words button { background: #ffedd5; color: #83370c; font-size: clamp(1.75rem, 7.5vw, 2rem); min-height: 44px; }
.lesson-sentence { background: white; font-size: clamp(1.6rem, 7vw, 1.85rem); line-height: 1.35; min-height: 44px; padding: 4px 8px; }
.lesson-reading .reading { background: #ffedd5; box-shadow: inset 0 0 0 3px #b65d0d; }
.lesson-note { align-self: center; font-size: 1.35rem; }
.lesson-footer { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.lesson-footer button { border: 0; border-radius: 14px; min-height: 48px; color: white; font-size: 1.4rem; font-weight: 700; }
.lesson-footer .repeat { background: #096581; }
.lesson-footer .next { background: #a44708; }
@media (orientation: landscape) and (max-height: 540px) {
  .lesson-screen .top, .lesson { width: min(100%, 850px); }
  .lesson, .lesson.read-only { grid-template: minmax(0, 1fr) auto / 1fr 1fr; }
  .lesson.read-only .lesson-reading { grid-template-rows: auto 1fr 1fr; }
  .lesson-footer { grid-column: 1 / -1; }
}
.audio-retry {
  position: fixed;
  z-index: 2;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  min-height: 52px;
  padding: 12px 22px;
  border: 2px solid #075985;
  border-radius: 14px;
  background: white;
  color: #075985;
  font-size: 1.3rem;
  font-weight: 700;
}
</style>
