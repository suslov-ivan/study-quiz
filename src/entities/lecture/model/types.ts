type Option = { id: string; label: string }
type QuestionBase = {
  id: string
  prompt: string
  explanation?: string
  outsideControlTest?: true
}
export type Question = QuestionBase & (
  | { type: 'single'; options: Option[]; correct: string; alternatives?: string[] }
  | { type: 'multiple'; options: Option[]; correct: string[] }
  | { type: 'text'; accepted: string[] }
  | ({ type: 'matching'; pairs: { label: string; correct: string }[] } & (
      | { figure: string; figureAlt: string; choices?: never }
      | { choices: Option[]; figure?: never; figureAlt?: never }
    ))
)
export type Lecture = {
  id: string
  title: string
  demo?: boolean
  topic?: string
  english?: { title: string; topic?: string }
  order?: number
  questions: Question[]
}
export type Answer = string | string[]
