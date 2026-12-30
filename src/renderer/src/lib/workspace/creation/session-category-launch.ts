import { create } from 'zustand'

type Launch = { category: string; workspace: string; tab: string }
export const useCategoryLaunches = create<readonly Launch[]>(() => [])

export function trackCategoryLaunch(category: string, workspace: string, tab: string) {
  useCategoryLaunches.setState((rows) => [...rows.slice(-31), { category, workspace, tab }], true)
}
