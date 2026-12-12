<template>
  <section class="pad">
    <strong>用手指在框里跟着写一写</strong>
    <div class="pad-space">
      <svg ref="board" class="board" viewBox="0 0 280 280" :aria-label="'描红：' + character" />
    </div>
    <div class="actions">
      <button @click="showDemo">看一遍示范</button>
      <button @click="startWriting">开始手写</button>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import HanziWriter from 'hanzi-writer'

const props = defineProps({ character: { type: String, required: true } })
const emit = defineEmits(['say'])
const board = ref(null)
let writer

onMounted(() => {
  writer = HanziWriter.create(board.value, props.character, {
    width: 280,
    height: 280,
    padding: 10,
    showOutline: true,
    outlineColor: '#c4cbd2',
    drawingColor: '#0a448c',
    drawingWidth: 7,
    strokeColor: '#075441',
    radicalColor: '#075441',
    highlightColor: '#b34a05',
    highlightCompleteColor: '#075441',
  })
})

function showDemo() {
  writer.cancelQuiz()
  writer.animateCharacter()
}

function startWriting() {
  writer.cancelQuiz()
  emit('say', '请用手指在框里写一写')
  writer.quiz({ onComplete: () => emit('say', '写得真好') })
}

onBeforeUnmount(() => writer?.cancelQuiz())
</script>

<style scoped>
.pad {
  align-self: center;
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 100%;
  min-height: 0;
  padding: 6px;
  border-radius: 16px;
  background: white;
  font-size: 1.25rem;
}
.pad-space {
  align-self: center;
  width: min(100%, 360px);
  aspect-ratio: 1;
  min-height: 0;
  min-width: 0;
  display: grid;
  place-items: center;
  container-type: size;
}
.board {
  display: block;
  width: 100%;
  height: 100%;
  width: min(100cqw, 100cqh);
  height: min(100cqw, 100cqh);
  background: #fff;
  box-shadow: inset 0 0 0 2px #a8b2bd;
  border-radius: 10px;
  touch-action: none;
}
.actions { display: flex; justify-content: center; gap: 8px; }
.actions button {
  min-height: 44px;
  padding: 4px 10px;
  border: 0;
  border-radius: 10px;
  background: #ffedd5;
  color: #713205;
  font-family: inherit;
  font-size: 1.15rem;
  font-weight: 700;
  cursor: pointer;
}
</style>
