// Clear the launching terminal’s inherited HACL identity so test branches depend on fixture env, not which agent launched runner.
// Clear the launching terminal's identity too: macOS /etc/zshrc and /etc/bashrc source /etc/{zsh,bash}rc_$TERM_PROGRAM.
for (const name of [
  'ELECTRON_RUN_AS_NODE',
  'HACL_DEVELOPMENT',
  'ORCA_APP_EXECUTABLE',
  'ORCA_APP_VERSION',
  'ORCA_CHAT_SCRATCH_DIR',
  'ORCA_CLI_BIN_DIR',
  'ORCA_CLI_COMMAND',
  'ORCA_DISABLE_BUN_AOT_RUNTIME',
  'ORCA_ENVIRONMENT',
  'ORCA_PAIRING_CODE',
  'ORCA_PROVIDER_TREE',
  'ORCA_REMOTE_PAIRING',
  'ORCA_TELEMETRY_DISABLED',
  'ORCA_USER_DATA_PATH',
  'ORCA_WSL_HOSTS_GATE_STATE',
  'ORCA_AGENT_SESSION_ID',
  'ORCA_STRUCTURED_SESSION',
  'ORCA_WORKTREE_ID',
  'ORCA_WORKSPACE_ID',
  'ORCA_RUNTIME_SOURCE_ID',
  'ORCA_RUNTIME_SOURCE_INCARNATION',
  'ORCA_RUNTIME_SOURCE_PROFILE_PATH',
  'TERM_PROGRAM',
  'TERM_PROGRAM_VERSION',
  'TERM_SESSION_ID'
]) {
  delete process.env[name]
}
