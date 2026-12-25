import type { ReactNode } from 'react'
import { keyedItems } from '#shared/lib/keyedItems'
import type { PlacementCell, PlacementZone } from '../model/types.ts'
import { RichContent } from './RichContent.tsx'
import styles from './PlacementField.module.scss'

type RenderZone = (zone: PlacementZone | undefined) => ReactNode

type Props = {
  rows: PlacementCell[][]
  zones: PlacementZone[]
  renderZone: RenderZone
}

function renderCellContent(cell: PlacementCell, zones: PlacementZone[], renderZone: RenderZone) {
  if ('zone' in cell) {
    return renderZone(zones.find((zone) => zone.id === cell.zone))
  }
  return (
    <span className={styles.fixed}>
      {cell.image && <img src={import.meta.env.BASE_URL + cell.image} alt="" />}
      <RichContent fallback={cell.label} />
    </span>
  )
}

export function PlacementTable({ rows, zones, renderZone }: Readonly<Props>) {
  return (
    <div className={styles.tableScroll}>
      <table className={styles.table}>
        <tbody>
          {keyedItems(rows, (row) => JSON.stringify(row)).map(
            ({ item: row, key: rowKey }, index) => {
              const Cell = index === 0 ? 'th' : 'td'
              return (
                <tr key={rowKey}>
                  {keyedItems(row, (cell) => JSON.stringify(cell)).map(({ item: cell, key }) => (
                    <Cell key={key} scope={index === 0 ? 'col' : undefined}>
                      {renderCellContent(cell, zones, renderZone)}
                    </Cell>
                  ))}
                </tr>
              )
            },
          )}
        </tbody>
      </table>
    </div>
  )
}
