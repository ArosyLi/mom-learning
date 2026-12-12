import { onBeforeUnmount, ref } from 'vue'
import recordings from '../data/recordings.json'

export function useSpeech() {
  // Keep the same media element for the first tap and all subsequent clips.
  const audio = new Audio()
  audio.preload = 'none'
  const synth = window.speechSynthesis
  const message = ref('')
  let preferRecording = /android/i.test(navigator.userAgent) || !synth
  let generation = 0
  let interrupt
  let retry

  function stop() {
    generation++
    interrupt?.()
    interrupt = null
    retry = null
    message.value = ''
    return generation
  }

  function playClip(text) {
    return new Promise(resolve => {
      let timer
      function finish(result) {
        clearTimeout(timer)
        audio.onended = audio.onerror = null
        audio.pause()
        interrupt = null
        resolve(result)
      }
      const cancel = () => finish('cancelled')
      interrupt = cancel
      audio.onended = () => finish('done')
      audio.onerror = () => finish('failed')
      timer = setTimeout(() => finish('failed'), 30000)
      audio.src = import.meta.env.BASE_URL + 'audio/' + recordings[text] + '.mp3'
      audio.play()?.catch(error => {
        if (interrupt === cancel) finish(error.name === 'NotAllowedError' ? 'blocked' : 'failed')
      })
    })
  }

  function playNative(text) {
    if (!synth || !window.SpeechSynthesisUtterance) return Promise.resolve('failed')
    return new Promise(resolve => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'zh-CN'
      utterance.rate = 0.75
      const voice = synth.getVoices().find(v => /^zh[-_]CN/i.test(v.lang))
      if (voice) utterance.voice = voice
      let timer = setTimeout(() => finish('failed'), 3000)
      function finish(result) {
        clearTimeout(timer)
        utterance.onstart = utterance.onerror = utterance.onend = null
        interrupt = null
        if (result !== 'done') synth.cancel()
        resolve(result)
      }
      interrupt = () => finish('cancelled')
      utterance.onstart = () => {
        clearTimeout(timer)
        timer = setTimeout(() => finish('failed'), Math.max(12000, text.length * 1200))
      }
      utterance.onend = () => finish('done')
      utterance.onerror = () => finish('failed')
      try { synth.speak(utterance) } catch { finish('failed') }
    })
  }

  async function speak(text, token = stop()) {
    if (token !== generation) return false
    const hasClip = Object.hasOwn(recordings, text)
    const clipFirst = preferRecording && hasClip
    let result = await (clipFirst ? playClip(text) : playNative(text))
    if (token !== generation) return false
    if (result === 'failed' && hasClip) {
      if (!clipFirst) preferRecording = true
      result = await (clipFirst ? playNative(text) : playClip(text))
    }
    if (token !== generation) return false
    if (result === 'done') return true

    message.value = result === 'blocked' ? '点这里开启声音' : '声音没播出来，点这里重试'
    return new Promise(resolve => {
      interrupt = () => resolve(false)
      retry = () => {
        message.value = ''
        retry = interrupt = null
        // Called directly by the button while browser user activation is live.
        resolve(speak(text, token))
      }
    })
  }

  const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

  async function speakSteps(texts, gaps, token = stop()) {
    for (const [index, text] of texts.entries()) {
      if (!await speak(text, token)) return false
      if (gaps[index]) await pause(gaps[index])
    }
    return token === generation
  }

  onBeforeUnmount(stop)
  return { speak, speakSteps, stop, pause, isCurrent: token => token === generation,
    message, retryAudio: () => retry?.() }
}
