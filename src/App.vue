<template>
  <div class="app-container">
    
    <!-- ================= 页面 1：场景关卡选择页 ================= -->
    <div v-if="!activeCategory" class="home-page">
      <h1 class="main-title">生活常用字学习</h1>
      <p class="subtitle">点击卡片，开始今天的学习吧</p>
      
      <div class="category-grid">
        <button 
          v-for="cat in categories" 
          :key="cat.categoryId"
          class="category-card"
          @click="enterCategory(cat)"
        >
          <span class="card-icon">{{ cat.icon }}</span>
          <div class="card-info">
            <h2 class="card-name">{{ cat.categoryName }}</h2>
            <p class="card-progress">进度: {{ getCategoryProgress(cat.categoryId) }} / {{ cat.words.length }}</p>
          </div>
        </button>
      </div>
    </div>

    <!-- ================= 页面 2：沉浸式学习与描红页 ================= -->
    <div v-else class="learning-page">
      
      <!-- 顶部导航与释义 (无拼音，纯净大字) -->
      <header class="header">
        <button class="btn-back" @click="exitCategory">
          ⬅️ 返回
        </button>
        <div class="word-info">
          <p class="explanation">{{ currentWord.explanation }}</p>
        </div>
      </header>

      <!-- 核心描红区 (Hanzi Writer) -->
      <main class="writer-box">
        <div id="grid-background" class="grid-bg">
          <div id="character-target"></div>
        </div>
      </main>

      <!-- 适老化互动按钮 -->
      <div class="action-controls">
        <button class="btn btn-audio" @click="speakCurrent">🔊 听读音</button>
        <button class="btn btn-demo" @click="animateStroke">👁️ 看示范</button>
        <button class="btn btn-quiz" @click="startQuiz">✍️ 手指写</button>
      </div>

      <!-- 底部前后导航 -->
      <footer class="nav-controls">
        <button 
          class="btn-nav" 
          :disabled="wordIndex === 0" 
          @click="prevWord"
        >
          ⬅️ 上一字
        </button>
        <span class="progress-text">{{ wordIndex + 1 }} / {{ activeCategory.words.length }}</span>
        <button 
          class="btn-nav" 
          :disabled="wordIndex === activeCategory.words.length - 1" 
          @click="nextWord"
        >
          下一字 ➡️
        </button>
      </footer>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import HanziWriter from 'hanzi-writer'

// 数据状态
const categories = ref([])
const activeCategory = ref(null)
const wordIndex = ref(0)
let writerInstance = null

// 全局语音状态控制，用于随时打断当前语音流
let currentSpeechId = 0

// 当前字词的计算属性
const currentWord = computed(() => {
  if (!activeCategory.value || !activeCategory.value.words[wordIndex.value]) return {}
  return activeCategory.value.words[wordIndex.value]
})

// 加载字库数据
const loadData = async () => {
  try {
    const res = await fetch('/words.json')
    categories.value = await res.json()
  } catch (error) {
    console.error('加载字库失败:', error)
  }
}

// 本地进度记忆 (静默保存，免登录)
const getCategoryProgress = (categoryId) => {
  const saved = localStorage.getItem(`mom_progress_${categoryId}`)
  return saved ? parseInt(saved) : 0
}

const saveCategoryProgress = () => {
  if (activeCategory.value) {
    localStorage.setItem(`mom_progress_${activeCategory.value.categoryId}`, wordIndex.value)
  }
}

// 页面切换逻辑
const enterCategory = (cat) => {
  activeCategory.value = cat
  wordIndex.value = getCategoryProgress(cat.categoryId)
  initWriter()
}

const exitCategory = () => {
  activeCategory.value = null
  if (writerInstance) {
    writerInstance.cancelQuiz()
  }
  window.speechSynthesis.cancel() // 退出时停止所有声音
  currentSpeechId++
}

// Hanzi Writer 核心引擎初始化
const initWriter = () => {
  nextTick(() => {
    const target = document.getElementById('character-target')
    if (target) target.innerHTML = ''

    writerInstance = HanziWriter.create('character-target', currentWord.value.char, {
      width: 240,
      height: 240,
      padding: 10,
      strokeColor: '#1E293B',
      radicalColor: '#dc2626',
      outlineColor: '#cbd5e1',
      showOutline: true,
      strokeAnimationSpeed: 0.7, 
      delayBetweenStrokes: 200,
    })
    
    // 每次翻页自动读音并慢速演示
    speakCurrent()
    animateStroke()
  })
}

// ==================== 语音引擎核心逻辑 ====================

// 将发音封装为 Promise，以便精准控制时间间隙
const speakTextAsync = (text) => {
  return new Promise((resolve) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'zh-CN'
      utterance.rate = 0.8
      utterance.onend = resolve
      utterance.onerror = resolve
      window.speechSynthesis.speak(utterance)
    } else {
      resolve()
    }
  })
}

// 延时辅助函数
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

// 执行：读三遍（间隔 0.5 秒），最后读解释，如果是最后一个字则增加通关引导
const speakCurrent = async () => {
  if (!('speechSynthesis' in window)) return
  
  window.speechSynthesis.cancel()
  currentSpeechId++
  const mySpeechId = currentSpeechId 
  
  const charText = currentWord.value.char
  const expText = currentWord.value.explanation

  // 循环播放 3 次单字
  for (let i = 0; i < 3; i++) {
    if (mySpeechId !== currentSpeechId) return 
    await speakTextAsync(charText)
    
    if (mySpeechId !== currentSpeechId) return
    await delay(500) 
  }
  
  // 播放释义
  if (mySpeechId !== currentSpeechId) return
  await speakTextAsync(expText)

  // 【新增逻辑】：判断是否是该场景的最后一个字
  if (wordIndex.value === activeCategory.value.words.length - 1) {
    if (mySpeechId !== currentSpeechId) return
    await delay(600) // 读完释义后，停顿一下再给引导，避免语速太赶
    if (mySpeechId !== currentSpeechId) return
    await speakTextAsync("这个部分学完啦。如果想学下一个部分，请点左上角的返回去选择吧。")
  }
}

// ===============================================================

const animateStroke = () => {
  if (writerInstance) {
    writerInstance.cancelQuiz()
    writerInstance.animateCharacter()
  }
}

// 手指手写描红模式 + 正向激励与通关反馈
const startQuiz = () => {
  if (writerInstance) {
    // 优先播报操作指令
    window.speechSynthesis.cancel()
    currentSpeechId++
    speakTextAsync("请跟着提示，用手指写一遍吧")
    
    writerInstance.quiz({
      strokeAnimationSpeed: 0.7,
      highlightOnComplete: true,
      onComplete: () => {
        window.speechSynthesis.cancel()
        currentSpeechId++
        
        // 【新增逻辑】：动态组合表扬与引导语音
        let successMessage = "太棒了，这个字你写对了！"
        
        // 如果是本关最后一个字，把引导语连起来说
        if (wordIndex.value === activeCategory.value.words.length - 1) {
          successMessage += "这个部分学完啦。如果想学下一个部分，请点左上角的返回去选择吧。"
        }
        
        speakTextAsync(successMessage)
      }
    })
  }
}

// 前后切换导航
const nextWord = () => {
  if (wordIndex.value < activeCategory.value.words.length - 1) {
    wordIndex.value++
    saveCategoryProgress()
    initWriter()
  }
}

const prevWord = () => {
  if (wordIndex.value > 0) {
    wordIndex.value--
    saveCategoryProgress()
    initWriter()
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
/* 全局温情护眼背景 */
.app-container {
  min-height: 100vh;
  background-color: #FAF6EE;
  color: #1E293B;
  font-family: system-ui, sans-serif;
  padding: 1.5rem;
  box-sizing: border-box;
}

/* 首页样式 */
.home-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 2rem;
}

.main-title {
  font-size: 2rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.subtitle {
  font-size: 1.2rem;
  color: #475569;
  margin-bottom: 2rem;
}

.category-grid {
  display: flex;
  flex-direction: column;
  gap: 1.2rem;
  width: 100%;
  max-width: 400px;
}

.category-card {
  display: flex;
  align-items: center;
  background-color: #FFFFFF;
  border: none;
  border-radius: 1rem;
  padding: 1.5rem;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  transition: transform 0.1s;
}

.category-card:active {
  transform: scale(0.97);
}

.card-icon {
  font-size: 2.5rem;
  margin-right: 1.5rem;
}

.card-info {
  text-align: left;
}

.card-name {
  font-size: 1.5rem;
  font-weight: bold;
  margin: 0 0 0.3rem 0;
}

.card-progress {
  font-size: 1rem;
  color: #64748b;
  margin: 0;
}

/* 学习页样式 */
.learning-page {
  display: flex;
  flex-direction: column;
  flex: 1; /* 核心修改：让学习页撑满容器的剩余高度 */
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
}

.header {
  position: relative;
  text-align: center;
  margin-bottom: 1.5rem;
}

.btn-back {
  position: absolute;
  left: 0;
  top: 0;
  background: none;
  border: none;
  font-size: 1.2rem;
  color: #475569;
  font-weight: bold;
  padding: 0.5rem;
}

.word-info {
  margin-top: 3rem; 
}

.explanation {
  font-size: 1.3rem;
  font-weight: 500;
  color: #334155;
  margin-top: 0.5rem;
  line-height: 1.5;
}

/* 米字格 */
.writer-box {
  display: flex;
  justify-content: center;
  margin: 1.5rem 0;
}

.grid-bg {
  width: 260px;
  height: 260px;
  background-color: #ffffff;
  border: 4px solid #cbd5e1;
  border-radius: 1rem;
  display: flex;
  justify-content: center;
  align-items: center;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05);
  background-image: 
    linear-gradient(to right, rgba(239, 68, 68, 0.15) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(239, 68, 68, 0.15) 1px, transparent 1px);
  background-position: center;
  background-size: 100% 100%;
}

/* 操作区 */
.action-controls {
  display: flex;
  justify-content: space-between;
  gap: 0.8rem;
  margin-bottom: 2rem;
}

.btn {
  flex: 1;
  font-size: 1.2rem;
  font-weight: bold;
  padding: 1rem 0;
  border: none;
  border-radius: 0.8rem;
  color: #ffffff;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.btn:active { transform: scale(0.95); }
.btn-audio { background-color: #0284c7; }
.btn-demo { background-color: #059669; }
.btn-quiz { background-color: #d97706; } 

/* 底部导航 */
.nav-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #ffffff;
  padding: 0.5rem;
  border-radius: 1rem;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
  margin-top: auto; /* 核心魔法：利用 auto 边距将导航栏推向最底部 */
  margin-bottom: 1rem; /* 底部稍微留一点呼吸空间，防误触 */
}

.btn-nav {
  background: none;
  border: none;
  font-size: 1.2rem;
  font-weight: bold;
  color: #4f46e5;
  padding: 1rem;
}

.btn-nav:disabled {
  color: #cbd5e1;
}

.progress-text {
  font-size: 1.2rem;
  font-weight: bold;
  color: #475569;
}
</style>