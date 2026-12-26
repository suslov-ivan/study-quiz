export type Mode = 'study' | 'exam'
export type Attempt = {
  score: number
  total: number
  missed: string[]
  missedAnswers?: (string | null)[]
  mode: Mode
  completedAt?: string
}
