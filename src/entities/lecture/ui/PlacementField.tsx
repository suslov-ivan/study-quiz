import { useState } from 'react'
import type { DragEvent } from 'react'
import { useI18n } from '#shared/i18n'
import type { Answer, PlacementQuestion, PlacementZone } from '../model/types.ts'
import { cardFits, movePlacementItem } from '../model/placement.ts'
import { RichContent } from './RichContent.tsx'
import { PlacementTable } from './PlacementTable.tsx'
import styles from './PlacementField.module.scss'

type Props = {
  question: PlacementQuestion
  answer: Answer
  setAnswer: (answer: Answer) => void
  locked: boolean
}

export function PlacementField({ question, answer, setAnswer, locked }: Readonly<Props>) {
  const { t } = useI18n()
  const [selected, setSelected] = useState<number | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const values = question.items.map((item, i) =>
    Array.isArray(answer) ? (answer[i] ?? '') : (item.initial ?? ''),
  )
  const count = values.filter(Boolean).length

  function move(index: number, target: string) {
    if (locked) {
      return
    }
    setAnswer(movePlacementItem(question, values, index, target))
    setSelected(null)
    setOver(null)
  }

  function drop(event: DragEvent, target: string) {
    event.preventDefault()
    event.stopPropagation()
    if (locked) {
      return
    }
    const id = event.dataTransfer.getData('application/x-study-quiz-card')
    const index = question.items.findIndex((item) => item.id === id)
    if (index >= 0) {
      move(index, target)
    }
    setOver(null)
  }

  function card(index: number) {
    const item = question.items[index]
    let state: 'correct' | 'incorrect' | undefined
    if (locked && values[index]) {
      state = cardFits(question, index, values[index]) ? 'correct' : 'incorrect'
    }
    return (
      <button
        type="button"
        key={item.id}
        className={styles.card}
        data-state={state}
        aria-pressed={!locked && selected === index}
        disabled={locked}
        draggable={!locked}
        onClick={() => setSelected((current) => (current === index ? null : index))}
        onDragStart={(event) => {
          event.dataTransfer.setData('application/x-study-quiz-card', item.id)
          event.dataTransfer.effectAllowed = 'move'
          setSelected(index)
        }}
        onDragEnd={() => {
          setOver(null)
          setSelected(null)
        }}
      >
        {item.image && <img src={import.meta.env.BASE_URL + item.image} alt="" />}
        <span>
          <RichContent parts={item.parts} fallback={item.label} />
        </span>
      </button>
    )
  }

  function dropZone(zone?: PlacementZone, compact = false) {
    const id = zone?.id ?? ''
    const members = question.items.flatMap((_, i) => (values[i] === id ? [i] : []))
    const label = zone?.label ?? t('unplacedCards')
    let targetLabel = label
    if (compact) {
      targetLabel =
        selected !== null && !locked
          ? t('placementChoose')
          : (zone?.label.split(' — ').at(-1) ?? label)
    }
    return (
      <section
        className={zone ? styles.zone : styles.pool}
        key={id}
        aria-label={label}
        data-over={over === id}
        data-compact={compact}
        onDragOver={(event) => {
          if (!locked) {
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            setOver(id)
          }
        }}
        onDragLeave={(event) => {
          if (
            !(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setOver(null)
          }
        }}
        onDrop={(event) => drop(event, id)}
      >
        <button
          type="button"
          className={styles.target}
          aria-label={zone ? label + ': ' + t('placementChoose') : t('placementReturn')}
          disabled={locked || selected === null}
          onClick={() => {
            if (selected !== null) {
              move(selected, id)
            }
          }}
        >
          <RichContent fallback={targetLabel} />
          {!compact && !locked && selected !== null && (
            <span>{zone ? t('placementChoose') : t('placementReturn')}</span>
          )}
        </button>
        <div className={styles.members}>
          {members.map(card)}
          {!members.length && zone && (
            <span className={styles.placeholder}>{t('placementEmpty')}</span>
          )}
        </div>
      </section>
    )
  }

  function tree(parent?: string) {
    const nodes = question.zones.filter((zone) => zone.parent === parent)
    if (!nodes.length) {
      return null
    }
    return (
      <ul className={styles.tree}>
        {nodes.map((zone) => (
          <li key={zone.id}>
            {dropZone(zone)}
            {tree(zone.id)}
          </li>
        ))}
      </ul>
    )
  }

  function renderLayout() {
    if (question.layout === 'table' && question.rows) {
      return (
        <PlacementTable
          rows={question.rows}
          zones={question.zones}
          renderZone={(zone) => dropZone(zone, true)}
        />
      )
    }
    if (question.layout === 'tree') {
      return tree()
    }
    return <div className={styles.columns}>{question.zones.map((zone) => dropZone(zone))}</div>
  }

  return (
    <div className={styles.board}>
      {question.figure && (
        <img
          className={styles.figure}
          src={import.meta.env.BASE_URL + question.figure}
          alt={question.figureAlt ?? ''}
        />
      )}
      <div className={styles.toolbar}>
        <output>{t('placementProgress', { current: count, total: values.length })}</output>
        {!locked && (
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              setAnswer(question.items.map((item) => item.initial ?? ''))
              setSelected(null)
              setOver(null)
            }}
          >
            {t('placementReset')}
          </button>
        )}
      </div>
      {selected !== null && !locked && (
        <div className={styles.selected}>
          <output>
            {t('placementSelected')}:{' '}
            <RichContent
              parts={question.items[selected].parts}
              fallback={question.items[selected].label}
            />
          </output>
        </div>
      )}
      {dropZone()}
      {renderLayout()}
    </div>
  )
}
