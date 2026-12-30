import { useState } from 'react'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderInput,
  FolderPlus,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger
} from '@/components/ui/context-menu'
import { useTranslate } from '@/i18n/use-translate'
import { appStoreActions } from '@/store/actions'
import { openHeaderCreateComposer } from '@/lib/workspace/creation/header-create-workspace-target'
import {
  assignSession,
  deleteCategory,
  saveCategory,
  sessionKey,
  setCategoryArchived,
  shiftCategory,
  type Category,
  type SessionTree
} from './session-tree'
import { useUnifiedThreads, type UnifiedThreadActions } from './unified-threads-store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useShallow } from '@/store/shallow'
import type { ThreadListHeading } from './thread-list-projects'
import type { ThreadListHeader } from './unified-thread-rows'
import { ThreadMarkGlyph } from './ThreadMarkGlyph'
import { getProjectGroupHeaderPaddingLeft } from '../../worktree-list/rows/indentation'

export type TreePanel =
  | { kind: 'archive'; category: Category }
  | { kind: 'completed'; project: ThreadListHeading; category?: Category }
  | {
      kind: 'category'
      project: ThreadListHeading
      category?: Category
      remove?: boolean
      session?: string
    }

export type TreeControls = {
  tree: SessionTree
  treeKey: string
  show: (panel: TreePanel | null) => void
}

export function AddCategory({
  project,
  show
}: Pick<TreeControls, 'show'> & { project: ThreadListHeading }) {
  const t = useTranslate()
  const label = t('sessionTree.add', 'New category')
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      title={label}
      aria-label={label}
      onClick={() => show({ kind: 'category', project })}
    >
      <FolderPlus />
    </Button>
  )
}

export function CategoryDialog({
  panel,
  controls
}: {
  panel: Extract<TreePanel, { kind: 'category' }>
  controls: TreeControls
}) {
  const t = useTranslate()
  const { category, project, remove, session } = panel
  const { tree, treeKey, show } = controls
  const [name, setName] = useState(category?.name ?? '')
  const folded = useAppStoreKey('collapsedGroups')
  const value = name.trim()
  const match = tree.categories.find(
    (item) => item.id !== category?.id && item.project === project.key && item.name === value
  )
  const reuse = !category && match?.archived
  const duplicate = !!match && !reuse
  const title = remove
    ? t('sessionTree.delete', 'Delete category')
    : category
      ? t('sessionTree.rename', 'Rename category')
      : t('sessionTree.add', 'New category')
  const invalid = !remove && (!value || duplicate)
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          show(null)
        }
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (invalid) {
              return
            }
            const ok =
              remove && category
                ? deleteCategory(treeKey, category.id)
                : saveCategory(treeKey, project.key, value, category?.id, session)
            if (ok) {
              if (reuse && match && folded.has(`threads:category:${match.id}`)) {
                appStoreActions.toggleCollapsedGroup(`threads:category:${match.id}`)
              }
              if ('folded' in project && project.folded) {
                appStoreActions.toggleCollapsedGroup(project.key)
              }
              show(null)
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {remove
                ? t(
                    'sessionTree.confirm',
                    'Move the sessions in “{{name}}” back to the project? Completed sessions stay completed.',
                    { name: category?.name }
                  )
                : project.label}
            </DialogDescription>
          </DialogHeader>
          {!remove && (
            <Input
              autoFocus
              maxLength={60}
              aria-label={title}
              placeholder={t('sessionTree.name', 'Category name')}
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={duplicate}
            />
          )}
          {reuse && (
            <p className="text-xs text-muted-foreground">
              {t(
                'sessionTree.reuse',
                'This category will reopen. Its completed sessions will stay in the archive.'
              )}
            </p>
          )}
          {duplicate && !remove && (
            <p className="text-xs text-destructive">
              {t('sessionTree.duplicate', 'This category already exists.')}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => show(null)}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" variant={remove ? 'destructive' : 'default'} disabled={invalid}>
              {remove ? title : t('common.save', 'Save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ArchiveCategoryDialog({
  category,
  controls,
  actions
}: {
  category: Category
  controls: TreeControls
  actions: UnifiedThreadActions
}) {
  const t = useTranslate()
  const { tree, treeKey, show } = controls
  const [saving, setSaving] = useState(false)
  const panes = useUnifiedThreads(
    useShallow(({ threads, closed, records }) =>
      [...threads, ...closed]
        .filter((thread) => tree.assignments[sessionKey(thread, records)]?.category === category.id)
        .map((thread) => thread.paneKey)
    )
  )
  const archive = async () => {
    setSaving(true)
    try {
      if (panes.length && !(await actions.archiveMany?.(panes))) {
        setSaving(false)
        return
      }
      if (setCategoryArchived(treeKey, category.id, true)) {
        show(null)
      }
      setSaving(false)
    } catch (error) {
      setSaving(false)
      throw error
    }
  }
  const title = t('sessionTree.archive', 'Archive category')
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) {
          show(null)
        }
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {panes.length === 0
              ? t(
                  'sessionTree.archiveEmpty',
                  'Hide “{{name}}” from the sidebar? You can reopen it by creating a category with the same name.',
                  { name: category.name }
                )
              : panes.length === 1
                ? t(
                    'sessionTree.archiveOne',
                    'Mark the remaining session in “{{name}}” as done and hide this category? Reusing the name keeps its history together.',
                    { name: category.name }
                  )
                : t(
                    'sessionTree.archiveConfirm',
                    'Mark all {{count}} active sessions in “{{name}}” as done and hide this category? Creating it again with the same name keeps its history together.',
                    { name: category.name, count: panes.length }
                  )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={saving} onClick={() => show(null)}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            type="button"
            disabled={saving || (panes.length > 0 && !actions.archiveMany)}
            onClick={() => void archive()}
          >
            {title}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function CategoryHeader({
  row,
  category,
  controls,
  project
}: {
  row: ThreadListHeader
  category: Category
  controls: TreeControls
  project: ThreadListHeader
}) {
  const t = useTranslate()
  const { show, treeKey, tree } = controls
  const categories = tree.categories.filter(
    (item) => item.project === project.key && !item.archived
  )
  const position = categories.indexOf(category)
  const create = () => {
    if (!project.repo) {
      return
    }
    if (row.folded) {
      appStoreActions.toggleCollapsedGroup(row.key)
    }
    openHeaderCreateComposer(project.repo, {
      pinHost: !!project.pinHost,
      threadCategory: category.id,
      startsWorkspace: false
    })
  }
  const start = t('threads.new', 'New thread')
  const Chevron = row.folded ? ChevronRight : ChevronDown
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <div
          data-thread-list-row={row.key}
          className="group flex h-7.5 items-center gap-1 pr-1"
          style={{ paddingLeft: getProjectGroupHeaderPaddingLeft(row.depth - 1) }}
        >
          <Button
            data-thread-target=""
            variant="ghost-muted"
            size="xs"
            className="min-w-0 flex-1 justify-start"
            aria-expanded={!row.folded}
            onClick={() => appStoreActions.toggleCollapsedGroup(row.key)}
          >
            <Chevron className="size-3" />
            <Folder className="size-3.5" />
            <span className="truncate">{row.label}</span>
            {row.mark && <ThreadMarkGlyph mark={row.mark} quiet />}
          </Button>
          <span className="flex shrink-0 can-hover:opacity-0 group-hover:opacity-100 focus-within:opacity-100">
            <Button
              variant="ghost-muted"
              size="icon-xs"
              title={start}
              aria-label={start}
              onClick={create}
            >
              <Plus />
            </Button>
          </span>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={create}>
          <Plus />
          {start}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => show({ kind: 'archive', category })}>
          <Archive />
          {t('sessionTree.archive', 'Archive category')}
        </ContextMenuItem>
        <ContextMenuItem onSelect={() => show({ kind: 'completed', project, category })}>
          <CheckCheck />
          {t('sessionTree.view', 'View completed sessions')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onSelect={() => show({ kind: 'category', project, category })}>
          <Pencil />
          {t('sessionTree.rename', 'Rename category')}
        </ContextMenuItem>
        <ContextMenuItem
          disabled={categories[0] === category}
          onSelect={() => shiftCategory(treeKey, category, categories[position - 1])}
        >
          <ArrowUp />
          {t('sessionTree.up', 'Move up')}
        </ContextMenuItem>
        <ContextMenuItem
          disabled={categories.at(-1) === category}
          onSelect={() => shiftCategory(treeKey, category, categories[position + 1])}
        >
          <ArrowDown />
          {t('sessionTree.down', 'Move down')}
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem
          variant="destructive"
          onSelect={() => show({ kind: 'category', project, category, remove: true })}
        >
          <Trash2 />
          {t('sessionTree.delete', 'Delete category')}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

export function SessionMenuItems({
  session,
  project,
  controls
}: {
  session: string
  project: ThreadListHeading
  controls: TreeControls
}) {
  const t = useTranslate()
  const { tree, treeKey, show } = controls
  const assignment = tree.assignments[session]
  const pinned = assignment?.pinned
  const categories = tree.categories.filter(
    (item) => item.project === project.key && !item.archived
  )
  return (
    <>
      <ContextMenuItem onSelect={() => assignSession(treeKey, session, { pinned: !pinned })}>
        {pinned ? <PinOff /> : <Pin />}
        {pinned ? t('sessionTree.unpin', 'Unpin') : t('sessionTree.pin', 'Pin')}
      </ContextMenuItem>
      <ContextMenuSub>
        <ContextMenuSubTrigger>
          <FolderInput />
          {t('sessionTree.move', 'Move to category')}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent>
          <ContextMenuItem
            onSelect={() => assignSession(treeKey, session, { category: undefined })}
          >
            {t('sessionTree.root', 'Project root')}
            {!assignment?.category && <Check className="ml-auto" />}
          </ContextMenuItem>
          {categories.map(({ id, name }) => (
            <ContextMenuItem
              key={id}
              onSelect={() => assignSession(treeKey, session, { category: id })}
            >
              <span className="max-w-48 truncate">{name}</span>
              {assignment?.category === id && <Check className="ml-auto" />}
            </ContextMenuItem>
          ))}
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => show({ kind: 'category', project, session })}>
            <FolderPlus />
            {t('sessionTree.add', 'New category')}
          </ContextMenuItem>
        </ContextMenuSubContent>
      </ContextMenuSub>
    </>
  )
}
