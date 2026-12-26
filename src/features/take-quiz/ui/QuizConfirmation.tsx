import { useId } from 'react'
import type { ReactNode, RefObject } from 'react'
import pageStyles from '#shared/ui/page.module.scss'
import styles from './TakeQuiz.module.scss'

type Props = {
  dialog: RefObject<HTMLDialogElement | null>
  title: string
  description?: ReactNode
  cancelLabel: string
  confirmLabel: string
  confirm: () => void
  primaryConfirm?: boolean
}

export function QuizConfirmation({
  dialog,
  title,
  description,
  cancelLabel,
  confirmLabel,
  confirm,
  primaryConfirm = false,
}: Readonly<Props>) {
  const heading = useId()
  const descriptionId = useId()
  return (
    <dialog
      ref={dialog}
      className={styles.confirm}
      aria-labelledby={heading}
      aria-describedby={description ? descriptionId : undefined}
    >
      <form method="dialog">
        <h2 id={heading}>{title}</h2>
        {description && <div id={descriptionId}>{description}</div>}
        <div className={styles.actions}>
          <button className={primaryConfirm ? pageStyles.secondary : pageStyles.primary} autoFocus>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={primaryConfirm ? pageStyles.primary : pageStyles.secondary}
            onClick={() => {
              dialog.current?.close()
              confirm()
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
