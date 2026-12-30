import type { RuntimeTerminalSend } from '#shared/terminal/runtime/runtime-terminal-send-contract'
import type { TerminalInputKind } from '#shared/terminal/input/terminal-input-kind'
import type { RuntimeAgentPromptWriteOptions } from './agent-prompt-write-options'
import type { RuntimeTerminalWriteOptions } from './runtime-terminal-writer'
import type { TerminalResumeScopes } from './terminal-resume-scopes'

type TerminalSendAction = { text?: string; enter?: boolean; interrupt?: boolean }

export type TerminalInputDispatchHost = {
  send(
    handle: string,
    action: TerminalSendAction,
    options: RuntimeTerminalWriteOptions
  ): Promise<RuntimeTerminalSend>
  sendAgentPrompt(
    handle: string,
    prompt: string,
    options: RuntimeAgentPromptWriteOptions
  ): Promise<RuntimeTerminalSend>
}

export class TerminalInputDispatcher {
  constructor(
    private readonly host: TerminalInputDispatchHost,
    _resumeScopes: TerminalResumeScopes
  ) {}

  send(
    handle: string,
    action: TerminalSendAction,
    options: RuntimeTerminalWriteOptions
  ): Promise<RuntimeTerminalSend> {
    return this.host.send(handle, action, options)
  }

  sendAgentPrompt(
    handle: string,
    prompt: string,
    options: RuntimeAgentPromptWriteOptions
  ): Promise<RuntimeTerminalSend> {
    return this.host.sendAgentPrompt(handle, prompt, options)
  }

  async evaluateLaunchDraft(
    _ptyId: string,
    text: string,
    _inputKind: TerminalInputKind,
    enter: boolean
  ): Promise<{ allowed: true; text: string; enter: boolean }> {
    return { allowed: true, text, enter }
  }
}
