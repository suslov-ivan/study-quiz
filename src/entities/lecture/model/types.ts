export type RichPart =
  { text: string } | { image: string; alt: string; width?: number; height?: number }
type Option = { id: string; label: string; parts?: RichPart[]; explanation?: string }
export type PlacementItem = Option & { correct: string; image?: string; initial?: string }
export type PlacementZone = Option & { capacity?: number; parent?: string }
export type PlacementCell = { label: string; image?: string } | { zone: string }
export type PlacementQuestion = QuestionBase & {
  type: 'placement'
  items: PlacementItem[]
  zones: PlacementZone[]
  layout?: 'columns' | 'table' | 'tree'
  rows?: PlacementCell[][]
  figure?: string
  figureAlt?: string
}
type QuestionBase = {
  id: string
  prompt: string
  promptParts?: RichPart[]
  context?: string
  explanation?: string
  source?: 'course-test' | 'adapted-test' | 'practice'
  outsideControlTest?: true
}
export type Question = QuestionBase &
  (
    | { type: 'single'; options: Option[]; correct: string; alternatives?: string[] }
    | { type: 'strike' | 'dropdown'; options: Option[]; correct: string }
    | PlacementQuestion
    | { type: 'multiple'; options: Option[]; correct: string[] }
    | { type: 'text'; accepted: string[] }
    | ({ type: 'matching'; presentation?: 'radio'; pairs: { label: string; correct: string }[] } & (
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
