import { z } from 'zod'
import { lazyZodSchema } from '../schema/lazy-zod-schema'
import { isValidAppVersion } from '../app-lifecycle/identity/app-version'

export const agentCliPolicyModeSchema = lazyZodSchema(() =>
  z.enum(['member', 'off', 'remind', 'auto', 'unknown']).catch('unknown')
)

export const orcaCloudTeamPolicySchema = lazyZodSchema(() =>
  z.object({
    orgIds: z.array(z.string().min(1)).min(1),
    reportingOrgIds: z.array(z.string().min(1)).optional(),
    agentCliUpdateMode: agentCliPolicyModeSchema.optional(),
    updateChannel: z.enum(['stable', 'rc']).optional(),
    updateDelayDays: z.number().int().min(0).max(90).optional(),
    minimumVersion: z.string().max(64).refine(isValidAppVersion).optional(),
    disableUpdates: z.boolean().optional(),
    forceUpdates: z.boolean().optional(),
    forceUpdateDelayDays: z.number().int().min(0).max(30).optional(),
    forceUsesMemberDelay: z.boolean().optional(),
    restartDeadlineHours: z.number().int().min(1).max(168).optional(),
    disableTelemetry: z.boolean().optional()
  })
)

export type OrcaCloudTeamPolicy = z.infer<typeof orcaCloudTeamPolicySchema>
