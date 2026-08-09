<template>
  <div class="app-container">
    <!-- 1. 顶部：拼音与释义区 -->
    <header class="header">
      <span class="pinyin">{{ currentWord.pinyin }}</span>
      <p class="explanation">{{ currentWord.explanation }}</p>
    </header>

    <!-- 2. 中间：Hanzi Writer 笔顺渲染大框 (尺寸 260x260px，超大清晰) -->
    <main class="writer-box">
      <div id="grid-background" class="grid-bg">
        <div id="character-target"></div>
      </div>
    </main>

    <!-- 3. 底部：适老化三大主控按钮 (超大字号、高对比度、防误触) -->
    <footer class="controls">
      <button class="btn btn-audio" @click="speakCurrent">
        🔊 听读音
      </button>
      <button class="btn btn-animate" @click="animateStroke">
        ✍️ 看笔顺
      </button>
      <button class="btn btn-next" @click="nextWord">
        下一字 ➔
      </button>
    </footer>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import HanziWriter from 'hanzi-writer'

// 响应式状态
const wordList = ref([])
const currentIndex = ref(0)
const currentWord = ref({ char: '妈', pinyin: 'mā', explanation: '加载中...' })
let writerInstance = null

// 加载 JSON 字库
const loadWords = async () => {
  try {
    const res = await fetch('/words.json')
    wordList.value = await res.json()
    if (wordList.value.length > 0) {
      currentWord.value = wordList.value[0]
      initWriter(currentWord.value.char)
    }
  } catch (error) {
    console.error('加载字库失败:', error)
  }
}

// 初始化/更新 Hanzi Writer 引擎
const initWriter = (char) => {
  nextTick(() => {
    // 清空旧容器
    const target = document.getElementById('character-target')
    if (target) target.innerHTML = ''

    // 配置适老化参数：红米字格背景感、超大字体、清晰笔画颜色
    writerInstance = HanziWriter.create('character-target', char, {
      width: 240,
      height: 240,
      padding: 10,
      strokeColor: '#0f172a',    // 笔画颜色：深黑
      radicalColor: '#dc2626',   // 偏旁颜色：中国红（方便理解汉字偏旁结构）
      outlineColor: '#e2e8f0',   // 轮廓描边：淡灰
      showOutline: true,
      strokeAnimationSpeed: 1,   // 动画速度：1倍速（稳重不晃眼）
      delayBetweenStrokes: 200,  // 笔画间停顿：200ms
    })

    // 加载完自动演示一次笔顺并朗读
    animateStroke()
    speakCurrent()
  })
}

// 播放发音
const speakCurrent = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel()
    const text = `${currentWord.value.char}，拼音：${currentWord.value.pinyin}。${currentWord.value.explanation}`
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = 0.8
    window.speechSynthesis.speak(utterance)
  }
}

// 播放笔顺动画
const animateStroke = () => {
  if (writerInstance) {
    writerInstance.animateCharacter()
  }
}

// 切换下一个汉字
const nextWord = () => {
  if (wordList.value.length === 0) return
  currentIndex.value = (currentIndex.value + 1) % wordList.value.length
  currentWord.value = wordList.value[currentIndex.value]
  initWriter(currentWord.value.char)
}

onMounted(() => {
  loadWords()
})
</script>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: center;
  min-height: 100vh;
  padding: 1.5rem;
  background-color: #f8fafc;
  box-sizing: border-box;
  font-family: system-ui, sans-serif;
}

.header {
  text-align: center;
  margin-top: 1rem;
}

.pinyin {
  font-size: 2.2rem;
  font-weight: bold;
  color: #dc2626; /* 鲜艳红色拼音，清晰醒目 */
  letter-spacing: 2px;
}

.explanation {
  font-size: 1.2rem;
  color: #475569;
  margin-top: 0.5rem;
  max-width: 320px;
}

/* 米字格框样式 */
.writer-box {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 1rem 0;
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
  /* 虚拟红虚线米字格背景 */
  background-image: 
    linear-gradient(to right, rgba(239, 68, 68, 0.15) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(239, 68, 68, 0.15) 1px, transparent 1px);
  background-position: center;
  background-size: 100% 100%;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  width: 100%;
  max-width: 340px;
  margin-bottom: 1rem;
}

/* 大按钮通用的适老化交互样式 */
.btn {
  font-size: 1.5rem;
  font-weight: bold;
  padding: 1rem;
  border: none;
  border-radius: 1rem;
  cursor: pointer;
  transition: transform 0.1s;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

.btn:active {
  transform: scale(0.96);
}

.btn-audio {
  background-color: #0284c7;
  color: #ffffff;
}

.btn-animate {
  background-color: #059669;
  color: #ffffff;
}

.btn-next {
  background-color: #4f46e5;
  color: #ffffff;
}
</style>