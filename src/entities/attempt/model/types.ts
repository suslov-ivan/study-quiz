export type Mode = 'study' | 'exam'
export type Attempt = { score: number; total: number; missed: string[]; mode: Mode }
