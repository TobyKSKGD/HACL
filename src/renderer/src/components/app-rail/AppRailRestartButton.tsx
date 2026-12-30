import React, { useState } from 'react'
import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { useAgentBucketCounts } from '@/components/dashboard/bucket-counts/useAgentBucketCounts'
import { useMountedRef } from '@/hooks/useMountedRef'
import { useTranslate } from '@/i18n/use-translate'
import { restartOrcaFromUi } from '@/lib/app-restart/restart-orca-from-ui'
import {
  APP_RAIL_ICON_SIZE,
  APP_RAIL_ICON_STROKE_WIDTH,
  AppRailButton,
  RailItem
} from './AppRailButton'

/**
 * The rail's on-demand restart, so a stale window can be replaced at a quiet moment. Live agents are counted from the
 * agent projection, and the dialog asks first because a restart ends them.
 */
export function AppRailRestartButton({ tabStop }: { tabStop: boolean }): React.JSX.Element {
  const t = useTranslate()
  const counts = useAgentBucketCounts()
  const liveAgents = counts.working + counts.attention
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const mountedRef = useMountedRef()
  const label = t('appRail.restart.label', 'Restart HACL')

  const restart = (): void => {
    if (restarting) {
      return
    }
    setRestarting(true)
    setConfirmOpen(false)
    restartOrcaFromUi(t, {
      canReport: () => mountedRef.current,
      onFailed: () => setRestarting(false)
    })
  }

  return (
    <>
      <RailItem tooltip={label}>
        {/* aria-disabled, not disabled: it keeps focus and hover while the restart is in flight. */}
        <AppRailButton
          itemId="restart"
          icon={
            <RotateCw
              size={APP_RAIL_ICON_SIZE}
              strokeWidth={APP_RAIL_ICON_STROKE_WIDTH}
              className={restarting ? 'animate-spin motion-reduce:animate-none' : undefined}
              aria-hidden
            />
          }
          label={label}
          tabStop={tabStop}
          aria-disabled={restarting || undefined}
          className={restarting ? 'cursor-default hover:bg-transparent' : undefined}
          onClick={() => {
            if (restarting) {
              return
            }
            if (liveAgents > 0) {
              setConfirmOpen(true)
              return
            }
            restart()
          }}
        />
      </RailItem>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent size="confirm" showCloseButton>
          <DialogHeader>
            <DialogTitle>{t('appRail.restart.confirmTitle', 'Restart HACL?')}</DialogTitle>
            <DialogDescription>
              {t(
                'appRail.restart.runningAgents',
                '{{count}} agents are still running. Restarting ends them.',
                {
                  count: liveAgents,
                  defaultValue_one: '{{count}} agent is still running. Restarting ends it.'
                }
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
              {t('appRail.restart.cancel', 'Cancel')}
            </Button>
            <Button size="sm" onClick={restart}>
              {t('appRail.restart.action', 'Restart')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
