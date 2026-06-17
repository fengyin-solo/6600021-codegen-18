import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { BRAILLE_MAP, textToBraille, brailleToText, dotsToUnicode } from '../utils/braille'
import type { LearnMode, ChallengeDifficulty, ChallengeState, DifficultyChangeEvent } from '../types'
import { DIFFICULTY_CONFIG } from '../types'

function getDifficultyPool(difficulty: ChallengeDifficulty): string[] {
  const config = DIFFICULTY_CONFIG[difficulty]
  const pool: string[] = []
  for (const [char, dots] of Object.entries(BRAILLE_MAP)) {
    if (char === ' ') continue
    const isNumber = /^[0-9]$/.test(char)
    if (isNumber) {
      if (config.includeNumbers) {
        pool.push(char)
      }
      continue
    }
    if (dots.length >= config.dotRange[0] && dots.length <= config.dotRange[1]) {
      pool.push(char)
    }
  }
  return pool.length > 0 ? pool : Object.keys(BRAILLE_MAP).filter(c => c !== ' ')
}

export const useBrailleStore = defineStore('braille', () => {
  const inputText = ref('')
  const brailleOutput = ref<number[][]>([])
  const learnMode = ref<LearnMode>('charToBraille')
  const quizChar = ref('')
  const selectedDots = ref<number[]>([])
  const score = ref({ correct: 0, total: 0 })
  const history = ref<{ input: string; correct: boolean }[]>([])

  const brailleUnicode = computed(() =>
    brailleOutput.value.map(d => dotsToUnicode(d)).join('')
  )

  function translate() {
    brailleOutput.value = textToBraille(inputText.value)
  }

  function reverseTranslate() {
    return brailleToText(selectedDots.value)
  }

  function generateQuiz() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    quizChar.value = chars[Math.floor(Math.random() * chars.length)]
    selectedDots.value = []
  }

  function toggleDot(dot: number) {
    const idx = selectedDots.value.indexOf(dot)
    if (idx >= 0) selectedDots.value.splice(idx, 1)
    else selectedDots.value.push(dot)
  }

  function checkQuizAnswer() {
    const correct = JSON.stringify([...selectedDots.value].sort()) === JSON.stringify([...(BRAILLE_MAP[quizChar.value] || [])].sort())
    score.value.total++
    if (correct) score.value.correct++
    history.value.unshift({ input: quizChar.value, correct })
    if (navigator.vibrate) navigator.vibrate(correct ? 100 : [100, 50, 100])
    generateQuiz()
  }

  function resetScore() {
    score.value = { correct: 0, total: 0 }
    history.value = []
  }

  function exportPDF(): string {
    const lines = inputText.value.toUpperCase().split('')
    let out = '盲文翻译输出\n\n'
    for (const ch of lines) {
      const dots = BRAILLE_MAP[ch] || []
      out += `${ch} → [${dots.join(',')}] ${dotsToUnicode(dots)}\n`
    }
    return out
  }

  const challenge = ref<ChallengeState>({
    active: false,
    difficulty: 'easy',
    streak: 0,
    score: 0,
    lives: 3,
    maxLives: 3,
    currentChar: '',
    selectedDots: [],
    timeLeft: 15,
    timePerQuestion: 15,
    totalAnswered: 0,
    correctAnswered: 0,
    bestStreak: 0,
    history: [],
    finished: false,
    timerId: null,
  })

  const difficultyChange = ref<DifficultyChangeEvent | null>(null)
  const lastAnswerCorrect = ref<boolean | null>(null)
  const showCombo = ref(false)
  const comboLevel = ref(0)

  const challengeTimerPercent = computed(() => {
    if (challenge.value.timePerQuestion === 0) return 0
    return (challenge.value.timeLeft / challenge.value.timePerQuestion) * 100
  })

  const challengeAccuracy = computed(() => {
    if (challenge.value.totalAnswered === 0) return 0
    return Math.round((challenge.value.correctAnswered / challenge.value.totalAnswered) * 100)
  })

  function startChallenge() {
    stopChallengeTimer()
    challenge.value = {
      active: true,
      difficulty: 'easy',
      streak: 0,
      score: 0,
      lives: 3,
      maxLives: 3,
      currentChar: '',
      selectedDots: [],
      timeLeft: DIFFICULTY_CONFIG.easy.timeLimit,
      timePerQuestion: DIFFICULTY_CONFIG.easy.timeLimit,
      totalAnswered: 0,
      correctAnswered: 0,
      bestStreak: 0,
      history: [],
      finished: false,
      timerId: null,
    }
    difficultyChange.value = null
    lastAnswerCorrect.value = null
    showCombo.value = false
    comboLevel.value = 0
    nextChallengeQuestion()
  }

  function nextChallengeQuestion() {
    const pool = getDifficultyPool(challenge.value.difficulty)
    challenge.value.currentChar = pool[Math.floor(Math.random() * pool.length)]
    challenge.value.selectedDots = []
    challenge.value.timePerQuestion = DIFFICULTY_CONFIG[challenge.value.difficulty].timeLimit
    challenge.value.timeLeft = challenge.value.timePerQuestion
    startChallengeTimer()
  }

  function startChallengeTimer() {
    stopChallengeTimer()
    challenge.value.timerId = setInterval(() => {
      challenge.value.timeLeft--
      if (challenge.value.timeLeft <= 0) {
        handleChallengeTimeout()
      }
    }, 1000)
  }

  function stopChallengeTimer() {
    if (challenge.value.timerId !== null) {
      clearInterval(challenge.value.timerId)
      challenge.value.timerId = null
    }
  }

  function handleChallengeTimeout() {
    stopChallengeTimer()
    lastAnswerCorrect.value = false
    challenge.value.lives--
    challenge.value.streak = 0
    challenge.value.totalAnswered++
    challenge.value.history.unshift({
      char: challenge.value.currentChar,
      correct: false,
      difficulty: challenge.value.difficulty,
      timeTaken: challenge.value.timePerQuestion,
    })
    if (challenge.value.lives <= 0) {
      endChallenge()
    } else {
      adjustDifficulty(false)
      setTimeout(() => {
        lastAnswerCorrect.value = null
        nextChallengeQuestion()
      }, 600)
    }
  }

  function checkChallengeAnswer() {
    stopChallengeTimer()
    const timeTaken = challenge.value.timePerQuestion - challenge.value.timeLeft
    const correctDots = BRAILLE_MAP[challenge.value.currentChar] || []
    const isCorrect = JSON.stringify([...challenge.value.selectedDots].sort()) === JSON.stringify([...correctDots].sort())

    lastAnswerCorrect.value = isCorrect
    challenge.value.totalAnswered++
    if (isCorrect) {
      challenge.value.correctAnswered++
      challenge.value.streak++
      if (challenge.value.streak > challenge.value.bestStreak) {
        challenge.value.bestStreak = challenge.value.streak
      }
      const config = DIFFICULTY_CONFIG[challenge.value.difficulty]
      const streakMultiplier = 1 + Math.floor(challenge.value.streak / 5) * 0.5
      const timeBonus = Math.max(0, Math.floor((challenge.value.timeLeft / challenge.value.timePerQuestion) * config.scoreBase * 0.5))
      challenge.value.score += Math.floor(config.scoreBase * streakMultiplier) + timeBonus

      if (challenge.value.streak > 0 && challenge.value.streak % 5 === 0) {
        comboLevel.value = Math.floor(challenge.value.streak / 5)
        showCombo.value = true
        setTimeout(() => { showCombo.value = false }, 1500)
      }
    } else {
      challenge.value.streak = 0
      challenge.value.lives--
    }

    challenge.value.history.unshift({
      char: challenge.value.currentChar,
      correct: isCorrect,
      difficulty: challenge.value.difficulty,
      timeTaken,
    })

    if (navigator.vibrate) navigator.vibrate(isCorrect ? 100 : [100, 50, 100])

    if (challenge.value.lives <= 0) {
      endChallenge()
    } else {
      adjustDifficulty(isCorrect)
      setTimeout(() => {
        lastAnswerCorrect.value = null
        nextChallengeQuestion()
      }, 600)
    }
  }

  function adjustDifficulty(lastCorrect: boolean) {
    const order: ChallengeDifficulty[] = ['easy', 'medium', 'hard']
    const currentIdx = order.indexOf(challenge.value.difficulty)
    const config = DIFFICULTY_CONFIG[challenge.value.difficulty]

    if (lastCorrect && challenge.value.streak >= config.streakToUpgrade && currentIdx < order.length - 1) {
      const newDifficulty = order[currentIdx + 1]
      difficultyChange.value = {
        from: challenge.value.difficulty,
        to: newDifficulty,
        type: 'upgrade',
        show: true,
      }
      challenge.value.difficulty = newDifficulty
      setTimeout(() => {
        if (difficultyChange.value) difficultyChange.value.show = false
      }, 2000)
    } else if (!lastCorrect) {
      const recentResults = challenge.value.history.slice(0, config.wrongsToDowngrade).map(h => h.correct)
      const recentWrongCount = recentResults.filter(r => !r).length
      if (recentWrongCount >= config.wrongsToDowngrade && currentIdx > 0) {
        const newDifficulty = order[currentIdx - 1]
        difficultyChange.value = {
          from: challenge.value.difficulty,
          to: newDifficulty,
          type: 'downgrade',
          show: true,
        }
        challenge.value.difficulty = newDifficulty
        setTimeout(() => {
          if (difficultyChange.value) difficultyChange.value.show = false
        }, 2000)
      }
    }
  }

  function endChallenge() {
    stopChallengeTimer()
    challenge.value.active = false
    challenge.value.finished = true
  }

  function toggleChallengeDot(dot: number) {
    const idx = challenge.value.selectedDots.indexOf(dot)
    if (idx >= 0) challenge.value.selectedDots.splice(idx, 1)
    else challenge.value.selectedDots.push(dot)
  }

  return {
    inputText, brailleOutput, learnMode, quizChar, selectedDots, score, history,
    brailleUnicode, translate, reverseTranslate, generateQuiz, toggleDot,
    checkQuizAnswer, resetScore, exportPDF,
    challenge, challengeTimerPercent, challengeAccuracy,
    difficultyChange, lastAnswerCorrect, showCombo, comboLevel,
    startChallenge, nextChallengeQuestion, checkChallengeAnswer,
    endChallenge, toggleChallengeDot,
  }
})
