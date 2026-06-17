<template>
  <div class="min-h-screen p-4 flex flex-col gap-4 max-w-6xl mx-auto">
    <h1 class="text-3xl font-bold text-purple-400">盲文翻译与触觉学习器</h1>

    <div class="flex gap-2">
      <button v-for="t in tabs" :key="t.id" @click="activeTab = t.id"
        class="px-4 py-2 rounded text-sm"
        :class="activeTab === t.id ? 'bg-purple-500 text-white' : 'bg-gray-800 text-gray-300 hover:bg-gray-700'">
        {{ t.label }}
      </button>
    </div>

    <!-- Translate -->
    <div v-if="activeTab === 'translate'" class="grid grid-cols-2 gap-4">
      <div class="bg-gray-900 rounded-xl p-4">
        <h3 class="text-purple-300 font-bold mb-2">文本输入</h3>
        <textarea v-model="store.inputText" @input="store.translate()"
          class="w-full h-32 bg-gray-800 rounded p-3 text-white resize-none" placeholder="输入英文文本..." />
      </div>
      <div class="bg-gray-900 rounded-xl p-4">
        <h3 class="text-purple-300 font-bold mb-2">盲文输出</h3>
        <div class="text-4xl tracking-wider text-purple-300 h-16">{{ store.brailleUnicode }}</div>
        <div class="flex flex-wrap gap-2 mt-3">
          <BrailleCell v-for="(dots, i) in store.brailleOutput" :key="i" :dots="dots" :size="40" />
        </div>
      </div>
    </div>

    <!-- Learn -->
    <div v-if="activeTab === 'learn'" class="grid grid-cols-2 gap-4">
      <div class="bg-gray-900 rounded-xl p-4 flex flex-col items-center gap-4">
        <h3 class="text-purple-300 font-bold">猜盲文</h3>
        <div v-if="!store.quizChar">
          <button @click="store.generateQuiz()" class="bg-purple-500 px-6 py-3 rounded-lg text-lg hover:bg-purple-400">
            开始训练
          </button>
        </div>
        <div v-else class="flex flex-col items-center gap-3">
          <div class="text-7xl font-bold text-purple-400">{{ store.quizChar }}</div>
          <div class="text-sm text-gray-400">点击下方 6 点阵选择对应盲文</div>
          <div class="grid grid-cols-2 gap-2 p-4 bg-gray-800 rounded-xl">
            <button v-for="d in 6" :key="d" @click="store.toggleDot(d)"
              class="w-14 h-14 rounded-full border-2 transition-all"
              :class="store.selectedDots.includes(d) ? 'bg-purple-500 border-purple-400 scale-110' : 'bg-gray-700 border-gray-600 hover:border-purple-400'">
              <span class="text-xs">{{ d }}</span>
            </button>
          </div>
          <button @click="store.checkQuizAnswer()" class="bg-purple-500 px-6 py-2 rounded hover:bg-purple-400">确认</button>
        </div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4">
        <div class="flex justify-between mb-2">
          <h3 class="text-purple-300 font-bold">统计</h3>
          <button @click="store.resetScore()" class="text-red-400 text-xs hover:underline">重置</button>
        </div>
        <div class="grid grid-cols-3 gap-2 text-center mb-3">
          <div class="bg-gray-800 rounded p-2">
            <div class="text-2xl font-bold text-green-400">{{ store.score.correct }}</div>
            <div class="text-xs text-gray-400">正确</div>
          </div>
          <div class="bg-gray-800 rounded p-2">
            <div class="text-2xl font-bold text-red-400">{{ store.score.total - store.score.correct }}</div>
            <div class="text-xs text-gray-400">错误</div>
          </div>
          <div class="bg-gray-800 rounded p-2">
            <div class="text-2xl font-bold text-purple-400">{{ store.score.total ? Math.round(store.score.correct / store.score.total * 100) : 0 }}%</div>
            <div class="text-xs text-gray-400">正确率</div>
          </div>
        </div>
        <div class="space-y-1 max-h-48 overflow-y-auto">
          <div v-for="(h, i) in store.history.slice(0, 20)" :key="i"
            class="flex justify-between bg-gray-800 rounded p-2 text-sm"
            :class="h.correct ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'">
            <span>{{ h.input }}</span><span>{{ h.correct ? '✓' : '✗' }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Challenge -->
    <div v-if="activeTab === 'challenge'">
      <div v-if="!store.challenge.active && !store.challenge.finished" class="bg-gray-900 rounded-xl p-6 flex flex-col items-center gap-6">
        <h2 class="text-2xl font-bold text-purple-400">挑战赛模式</h2>
        <p class="text-gray-300 text-center max-w-md">
          连续答题挑战！根据表现动态调整难度——连续答对5题难度提升，连续答错3题难度降低。
          3条生命，限时作答，争取最高分数！
        </p>
        <div class="grid grid-cols-3 gap-4 text-center w-full max-w-md">
          <div class="bg-gray-800 rounded-lg p-3">
            <div class="text-green-400 font-bold text-lg">初级</div>
            <div class="text-xs text-gray-400">1-3点 · 18秒</div>
            <div class="text-xs text-gray-500">基础分 10</div>
          </div>
          <div class="bg-gray-800 rounded-lg p-3">
            <div class="text-yellow-400 font-bold text-lg">中级</div>
            <div class="text-xs text-gray-400">3-4点 · 14秒</div>
            <div class="text-xs text-gray-500">基础分 20</div>
          </div>
          <div class="bg-gray-800 rounded-lg p-3">
            <div class="text-red-400 font-bold text-lg">高级</div>
            <div class="text-xs text-gray-400">4-6点+数字 · 10秒</div>
            <div class="text-xs text-gray-500">基础分 40</div>
          </div>
        </div>
        <p class="text-gray-400 text-sm text-center max-w-md">
          💡 连续答对5题难度提升，连续答错3题难度下降。连击越多，分数加成越高！
        </p>
        <button @click="store.startChallenge()" class="bg-purple-500 px-8 py-3 rounded-lg text-lg font-bold hover:bg-purple-400 transition-colors">
          开始挑战
        </button>
      </div>

      <div v-if="store.challenge.active" class="grid grid-cols-2 gap-4">
        <div class="bg-gray-900 rounded-xl p-4 flex flex-col items-center gap-4 relative overflow-hidden">
          <transition name="fade">
            <div v-if="store.difficultyChange?.show"
              class="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
              <div class="text-center animate-bounce">
                <div class="text-5xl mb-2">{{ store.difficultyChange.type === 'upgrade' ? '⬆️' : '⬇️' }}</div>
                <div class="text-2xl font-bold" :class="store.difficultyChange.type === 'upgrade' ? 'text-green-400' : 'text-yellow-400'">
                  {{ store.difficultyChange.type === 'upgrade' ? '难度提升！' : '难度下降' }}
                </div>
                <div class="text-lg text-gray-300">
                  {{ DIFFICULTY_CONFIG[store.difficultyChange.from].label }} → {{ DIFFICULTY_CONFIG[store.difficultyChange.to].label }}
                </div>
              </div>
            </div>
          </transition>

          <transition name="combo">
            <div v-if="store.showCombo" class="absolute top-1/3 left-1/2 -translate-x-1/2 z-30 pointer-events-none">
              <div class="text-4xl font-bold text-orange-400 animate-pulse whitespace-nowrap">
                🔥 {{ store.comboLevel * 5 }} 连击！
              </div>
            </div>
          </transition>

          <div class="w-full flex items-center justify-between mb-1">
            <div class="flex items-center gap-2">
              <span class="text-sm text-gray-400">难度</span>
              <span class="font-bold" :class="difficultyColor">{{ difficultyLabel }}</span>
            </div>
            <div class="flex items-center gap-1">
              <span v-for="i in store.challenge.maxLives" :key="i" class="text-lg transition-all duration-300"
                :class="i <= store.challenge.lives ? 'scale-100' : 'scale-75 opacity-50'">
                {{ i <= store.challenge.lives ? '❤️' : '🖤' }}
              </span>
            </div>
          </div>

          <div class="w-full bg-gray-800 rounded-full h-3 overflow-hidden">
            <div class="h-full rounded-full transition-all duration-1000"
              :class="store.challengeTimerPercent > 50 ? 'bg-green-500' : store.challengeTimerPercent > 25 ? 'bg-yellow-500' : 'bg-red-500'"
              :style="{ width: store.challengeTimerPercent + '%' }">
            </div>
          </div>
          <div class="text-sm text-gray-400">{{ store.challenge.timeLeft }}秒</div>

          <transition name="answer">
            <div v-if="store.lastAnswerCorrect !== null"
              class="absolute inset-0 z-10 pointer-events-none flex items-center justify-center"
              :class="store.lastAnswerCorrect ? 'bg-green-500/20' : 'bg-red-500/20'">
              <div class="text-6xl">
                {{ store.lastAnswerCorrect ? '✓' : '✗' }}
              </div>
            </div>
          </transition>

          <div class="text-7xl font-bold text-purple-400 my-2 transition-all duration-200"
            :class="store.lastAnswerCorrect === true ? 'text-green-400 scale-110' : store.lastAnswerCorrect === false ? 'text-red-400 shake' : ''">
            {{ store.challenge.currentChar }}
          </div>
          <div class="text-sm text-gray-400">点击下方 6 点阵选择对应盲文</div>

          <div class="grid grid-cols-2 gap-2 p-4 bg-gray-800 rounded-xl">
            <button v-for="d in 6" :key="d" @click="store.toggleChallengeDot(d)"
              class="w-14 h-14 rounded-full border-2 transition-all"
              :class="store.challenge.selectedDots.includes(d) ? 'bg-purple-500 border-purple-400 scale-110' : 'bg-gray-700 border-gray-600 hover:border-purple-400'">
              <span class="text-xs">{{ d }}</span>
            </button>
          </div>
          <button @click="store.checkChallengeAnswer()" class="bg-purple-500 px-6 py-2 rounded hover:bg-purple-400 transition-all active:scale-95">
            确认
          </button>
        </div>

        <div class="bg-gray-900 rounded-xl p-4">
          <div class="grid grid-cols-2 gap-3 mb-4">
            <div class="bg-gray-800 rounded p-3 text-center">
              <div class="text-3xl font-bold text-purple-400">{{ store.challenge.score }}</div>
              <div class="text-xs text-gray-400">得分</div>
            </div>
            <div class="bg-gray-800 rounded p-3 text-center">
              <div class="text-3xl font-bold text-orange-400">{{ store.challenge.streak }}🔥</div>
              <div class="text-xs text-gray-400">连击</div>
            </div>
            <div class="bg-gray-800 rounded p-3 text-center">
              <div class="text-3xl font-bold text-blue-400">{{ store.challenge.totalAnswered }}</div>
              <div class="text-xs text-gray-400">已答题</div>
            </div>
            <div class="bg-gray-800 rounded p-3 text-center">
              <div class="text-3xl font-bold text-green-400">{{ store.challengeAccuracy }}%</div>
              <div class="text-xs text-gray-400">正确率</div>
            </div>
          </div>

          <div class="space-y-1 max-h-52 overflow-y-auto">
            <div v-for="(h, i) in store.challenge.history.slice(0, 20)" :key="i"
              class="flex justify-between items-center bg-gray-800 rounded p-2 text-sm"
              :class="h.correct ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'">
              <span>{{ h.char }}</span>
              <span class="text-xs" :class="h.difficulty === 'easy' ? 'text-green-400' : h.difficulty === 'medium' ? 'text-yellow-400' : 'text-red-400'">
                {{ h.difficulty === 'easy' ? '初级' : h.difficulty === 'medium' ? '中级' : '高级' }}
              </span>
              <span>{{ h.correct ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="store.challenge.finished && !store.challenge.active" class="bg-gray-900 rounded-xl p-6 flex flex-col items-center gap-6">
        <h2 class="text-2xl font-bold text-purple-400">挑战结束</h2>
        <div class="grid grid-cols-2 gap-4 w-full max-w-sm">
          <div class="bg-gray-800 rounded-lg p-4 text-center">
            <div class="text-4xl font-bold text-purple-400">{{ store.challenge.score }}</div>
            <div class="text-sm text-gray-400">最终得分</div>
          </div>
          <div class="bg-gray-800 rounded-lg p-4 text-center">
            <div class="text-4xl font-bold text-orange-400">{{ store.challenge.bestStreak }}🔥</div>
            <div class="text-sm text-gray-400">最佳连击</div>
          </div>
          <div class="bg-gray-800 rounded-lg p-4 text-center">
            <div class="text-4xl font-bold text-blue-400">{{ store.challenge.totalAnswered }}</div>
            <div class="text-sm text-gray-400">总答题数</div>
          </div>
          <div class="bg-gray-800 rounded-lg p-4 text-center">
            <div class="text-4xl font-bold text-green-400">{{ store.challengeAccuracy }}%</div>
            <div class="text-sm text-gray-400">正确率</div>
          </div>
        </div>

        <div class="w-full max-w-sm">
          <h3 class="text-purple-300 font-bold mb-2">答题记录</h3>
          <div class="space-y-1 max-h-40 overflow-y-auto">
            <div v-for="(h, i) in store.challenge.history.slice(0, 30)" :key="i"
              class="flex justify-between items-center bg-gray-800 rounded p-2 text-sm"
              :class="h.correct ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'">
              <span>{{ h.char }}</span>
              <span class="text-xs" :class="h.difficulty === 'easy' ? 'text-green-400' : h.difficulty === 'medium' ? 'text-yellow-400' : 'text-red-400'">
                {{ h.difficulty === 'easy' ? '初级' : h.difficulty === 'medium' ? '中级' : '高级' }}
              </span>
              <span class="text-xs text-gray-500">{{ h.timeTaken }}s</span>
              <span>{{ h.correct ? '✓' : '✗' }}</span>
            </div>
          </div>
        </div>

        <button @click="store.startChallenge()" class="bg-purple-500 px-8 py-3 rounded-lg text-lg font-bold hover:bg-purple-400 transition-colors">
          再来一局
        </button>
      </div>
    </div>

    <!-- Reference -->
    <div v-if="activeTab === 'ref'" class="bg-gray-900 rounded-xl p-4">
      <h3 class="text-purple-300 font-bold mb-3">盲文速查表</h3>
      <div class="grid grid-cols-6 md:grid-cols-9 gap-3">
        <div v-for="(dots, char) in brailleMap" :key="char" class="flex flex-col items-center">
          <div class="text-xl font-bold text-purple-400">{{ char }}</div>
          <BrailleCell :dots="dots" :size="30" />
          <div class="text-xs text-gray-500">{{ dots.join(',') }}</div>
        </div>
      </div>
    </div>

    <button @click="doExport" class="bg-green-700 px-4 py-2 rounded self-start hover:bg-green-600 text-sm">
      导出翻译文本
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useBrailleStore } from './store/braille'
import { BRAILLE_MAP } from './utils/braille'
import { DIFFICULTY_CONFIG } from './types'
import BrailleCell from './components/BrailleCell.vue'

const store = useBrailleStore()
const brailleMap = BRAILLE_MAP
const tabs = [
  { id: 'translate', label: '翻译模式' },
  { id: 'learn', label: '训练模式' },
  { id: 'challenge', label: '挑战赛' },
  { id: 'ref', label: '速查表' },
]
const activeTab = ref('translate')

const difficultyLabel = computed(() => DIFFICULTY_CONFIG[store.challenge.difficulty].label)
const difficultyColor = computed(() => DIFFICULTY_CONFIG[store.challenge.difficulty].color)

function doExport() {
  const text = store.exportPDF()
  const blob = new Blob([text], { type: 'text/plain' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'braille-output.txt'
  a.click()
}
</script>
