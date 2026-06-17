export interface BrailleChar {
  char: string
  dots: number[]
  unicode: string
}

export type LearnMode = 'charToBraille' | 'brailleToChar' | 'dictation'

export type ChallengeDifficulty = 'easy' | 'medium' | 'hard'

export interface ChallengeState {
  active: boolean
  difficulty: ChallengeDifficulty
  streak: number
  score: number
  lives: number
  maxLives: number
  currentChar: string
  selectedDots: number[]
  timeLeft: number
  timePerQuestion: number
  totalAnswered: number
  correctAnswered: number
  bestStreak: number
  history: { char: string; correct: boolean; difficulty: ChallengeDifficulty; timeTaken: number }[]
  finished: boolean
  timerId: ReturnType<typeof setInterval> | null
}

export const DIFFICULTY_CONFIG: Record<ChallengeDifficulty, {
  label: string
  dotRange: [number, number]
  timeLimit: number
  scoreBase: number
  color: string
  bgColor: string
  includeNumbers: boolean
  streakToUpgrade: number
  wrongsToDowngrade: number
}> = {
  easy: { label: '初级', dotRange: [1, 3], timeLimit: 18, scoreBase: 10, color: 'text-green-400', bgColor: 'bg-green-500/20', includeNumbers: false, streakToUpgrade: 5, wrongsToDowngrade: 3 },
  medium: { label: '中级', dotRange: [3, 4], timeLimit: 14, scoreBase: 20, color: 'text-yellow-400', bgColor: 'bg-yellow-500/20', includeNumbers: false, streakToUpgrade: 5, wrongsToDowngrade: 3 },
  hard: { label: '高级', dotRange: [4, 6], timeLimit: 10, scoreBase: 40, color: 'text-red-400', bgColor: 'bg-red-500/20', includeNumbers: true, streakToUpgrade: 999, wrongsToDowngrade: 3 },
}

export interface DifficultyChangeEvent {
  from: ChallengeDifficulty
  to: ChallengeDifficulty
  type: 'upgrade' | 'downgrade'
  show: boolean
}
