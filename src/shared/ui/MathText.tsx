import formulas from 'virtual:study-math'
import { keyedItems } from '#shared/lib/keyedItems'
import { mathKey, splitMathText } from '#shared/lib/mathText'
import styles from './MathText.module.scss'

type FormulaProps = { value: string; display: boolean }

function Formula({ value, display }: Readonly<FormulaProps>) {
  const asset = formulas[mathKey(value, display)]
  if (!asset) {
    return <span>{value}</span>
  }

  return (
    <span className={display ? styles.display : styles.inline}>
      <img
        className={styles.formula}
        src={asset.src}
        alt={value}
        title={value}
        style={{
          width: asset.width,
          aspectRatio: Number.parseFloat(asset.width) / Number.parseFloat(asset.height),
          verticalAlign: asset.verticalAlign,
        }}
        draggable={false}
      />
    </span>
  )
}

export function MathText({ text }: Readonly<{ text: string }>) {
  const parts = splitMathText(text)
  if (parts.length === 1 && parts[0].kind === 'text') {
    return parts[0].value
  }
  return keyedItems(parts, (part) => JSON.stringify(part)).map(({ item, key }) =>
    item.kind === 'math' ? (
      <Formula key={key} value={item.value} display={item.display} />
    ) : (
      <span key={key}>{item.value}</span>
    ),
  )
}
