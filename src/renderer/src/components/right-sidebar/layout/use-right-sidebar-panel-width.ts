import { useAppStore } from '@/store/index'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import {
  clampRightSidebarPanelWidth,
  computeMaxRightSidebarPanelWidth,
  selectRightSidebarOccupiedWidth
} from './right-sidebar-width'
import { useWindowWidth } from './use-window-width'

/** The widest the panel may be now, and the width to draw. The saved width is not changed. */
export function useRightSidebarPanelWidth(): { maxWidth: number; renderedWidth: number } {
  const windowWidth = useWindowWidth()
  const savedWidth = useAppStoreKey('rightSidebarWidth')
  const occupiedWidth = useAppStore(selectRightSidebarOccupiedWidth)
  return {
    maxWidth: computeMaxRightSidebarPanelWidth(windowWidth, occupiedWidth),
    renderedWidth: clampRightSidebarPanelWidth(savedWidth, windowWidth, occupiedWidth)
  }
}
