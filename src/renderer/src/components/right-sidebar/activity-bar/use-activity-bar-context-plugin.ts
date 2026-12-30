import React, { useState } from 'react'

export function useActivityBarContextPlugin(): {
  pluginKey: string | null
  itemId: string | null
  onContextMenu: React.MouseEventHandler<HTMLElement>
  onPointerDown: React.PointerEventHandler<HTMLElement>
} {
  const [itemId, setItemId] = useState<string | null>(null)
  const updateItemId = (event: React.SyntheticEvent<HTMLElement>): void => {
    const target = event.target
    setItemId(
      target instanceof Element
        ? (target.closest('[data-activity-item-id]')?.getAttribute('data-activity-item-id') ?? null)
        : null
    )
  }
  return {
    pluginKey: null,
    itemId,
    onContextMenu: updateItemId,
    onPointerDown: (event) => {
      if (event.pointerType !== 'mouse') {
        updateItemId(event)
      }
    }
  }
}
