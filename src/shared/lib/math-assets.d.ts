declare module 'virtual:study-math' {
  type FormulaAsset = {
    src: string
    width: string
    height: string
    verticalAlign: string
  }

  const formulas: Record<string, FormulaAsset | undefined>
  export default formulas
}
