import { FICTIONAL_DATA_NOTICE } from '../domain/seed';
import type {
  DeviceStageState,
  PortableReviewManifest,
  PrototypeWorkspace,
  QAFinding,
  QARun,
} from '../domain/types';

export type ReviewArtifactKind =
  | 'device_manifest'
  | 'screen_manifest'
  | 'flow_report'
  | 'presentation_package'
  | 'qa_report'
  | 'portable_review_manifest';

export interface PreparedDownload {
  fileName: string;
  blob: Blob;
  kind: ReviewArtifactKind;
}

/** Builds a traceable, local-only review package without embedding media Blobs. */
export function buildPortableReviewManifest(state: DeviceStageState, workspaceId?: string): PortableReviewManifest {
  const workspace = requireWorkspace(state, workspaceId);
  const screenIds = new Set(workspace.screenIds);
  const flowIds = new Set(workspace.flowIds);
  const screens = state.screens.filter((screen) => screen.workspaceId === workspace.id && screen.status !== 'archived');
  const componentIds = new Set(screens.flatMap((screen) => screen.componentIds));
  const findingIds = new Set(state.findings.filter((finding) => finding.workspaceId === workspace.id).map((finding) => finding.id));

  return {
    schema: 'devicestage.portable-review',
    version: 1,
    exportedAt: new Date().toISOString(),
    fictionalDataNotice: FICTIONAL_DATA_NOTICE,
    workspace,
    deviceProfile: state.deviceProfiles.find((device) => device.id === workspace.deviceProfileId) ?? null,
    chromeProfile: state.chromeProfiles.find((chrome) => chrome.id === workspace.chromeProfileId) ?? null,
    screens,
    components: state.components.filter((component) => componentIds.has(component.id)),
    interactionTargets: state.interactionTargets.filter((target) => screenIds.has(target.screenId)),
    transitions: state.transitions.filter((transition) => transition.workspaceId === workspace.id),
    flows: state.flows.filter((flow) => flow.workspaceId === workspace.id),
    flowSteps: state.flowSteps.filter((step) => flowIds.has(step.flowId)),
    checkpoints: state.checkpoints.filter((checkpoint) => flowIds.has(checkpoint.flowId)),
    boards: state.boards.filter((board) => board.workspaceId === workspace.id),
    qaRuns: state.qaRuns.filter((run) => run.workspaceId === workspace.id),
    findings: state.findings.filter((finding) => finding.workspaceId === workspace.id),
    repairNotes: state.repairNotes.filter((note) => findingIds.has(note.findingId)),
    retestResults: state.retestResults.filter((result) => findingIds.has(result.findingId)),
  };
}

export function buildDeviceManifest(state: DeviceStageState, workspaceId?: string): Record<string, unknown> {
  const workspace = requireWorkspace(state, workspaceId);
  return {
    schema: 'devicestage.device-manifest',
    version: 1,
    exportedAt: new Date().toISOString(),
    fictionalDataNotice: FICTIONAL_DATA_NOTICE,
    workspaceId: workspace.id,
    deviceProfile: state.deviceProfiles.find((device) => device.id === workspace.deviceProfileId) ?? null,
    systemChrome: state.chromeProfiles.find((chrome) => chrome.id === workspace.chromeProfileId) ?? null,
    layerOwnership: ['PresentationCanvas', 'DeviceFrame', 'SystemChrome', 'AppRuntime', 'ScreenContent', 'QAOverlay'],
    coordinateContract: 'Display scale changes presentation size only; screen bounds remain in the active device viewport coordinate system.',
  };
}

export function buildScreenManifest(state: DeviceStageState, workspaceId?: string): Record<string, unknown> {
  const workspace = requireWorkspace(state, workspaceId);
  const screens = state.screens.filter((screen) => screen.workspaceId === workspace.id && screen.status !== 'archived');
  const screenIds = new Set(screens.map((screen) => screen.id));
  return {
    schema: 'devicestage.screen-manifest',
    version: 1,
    exportedAt: new Date().toISOString(),
    fictionalDataNotice: FICTIONAL_DATA_NOTICE,
    workspaceId: workspace.id,
    screens,
    components: state.components.filter((component) => screenIds.has(component.screenId)),
    interactionTargets: state.interactionTargets.filter((target) => screenIds.has(target.screenId)),
    localPreviewNotice: 'Local object URLs and media Blobs are intentionally excluded. Relink records by stable screen ID and fingerprint.',
  };
}

export function buildFlowReportMarkdown(state: DeviceStageState, workspaceId?: string): string {
  const workspace = requireWorkspace(state, workspaceId);
  const flows = state.flows.filter((flow) => flow.workspaceId === workspace.id);
  const lines = [
    `# ${workspace.name} — Flow Report`,
    '',
    `> ${FICTIONAL_DATA_NOTICE}`,
    '',
    `Exported: ${new Date().toISOString()}`,
    '',
  ];

  for (const flow of flows) {
    const steps = state.flowSteps.filter((step) => flow.stepIds.includes(step.id)).sort((a, b) => a.order - b.order);
    lines.push(`## ${flow.title}`, '', `State: **${humanize(flow.state)}**`, '', flow.scenario, '', '| # | Screen | Action | Expected destination |', '|---:|---|---|---|');
    for (const step of steps) {
      lines.push(`| ${step.order} | ${titleForScreen(state, step.screenId)} | ${escapeCell(step.action)} | ${titleForScreen(state, step.expectedDestination)} |`);
    }
    lines.push('', `Expected final screen: **${titleForScreen(state, flow.expectedFinalScreenId)}**`, '');
  }

  return lines.join('\n');
}

export function buildQAReportMarkdown(state: DeviceStageState, workspaceId?: string): string {
  const workspace = requireWorkspace(state, workspaceId);
  const findings = state.findings.filter((finding) => finding.workspaceId === workspace.id);
  const runs = state.qaRuns.filter((run) => run.workspaceId === workspace.id);
  const open = findings.filter((finding) => !['passed', 'accepted_limitation', 'superseded'].includes(finding.state));
  const lines = [
    `# ${workspace.name} — QA Report`,
    '',
    `> ${FICTIONAL_DATA_NOTICE}`,
    '',
    `Exported: ${new Date().toISOString()}`,
    '',
    '## Readiness evidence',
    '',
    `- Screens: ${workspace.screenIds.length}`,
    `- Valid or tested transitions: ${state.transitions.filter((transition) => transition.workspaceId === workspace.id && ['valid', 'tested'].includes(transition.status)).length}/${workspace.transitionIds.length}`,
    `- Passed flows: ${state.flows.filter((flow) => flow.workspaceId === workspace.id && flow.state === 'passed').length}/${workspace.flowIds.length}`,
    `- Open P0/P1 findings: ${open.filter((finding) => finding.severity === 'P0' || finding.severity === 'P1').length}`,
    `- Known limitations: ${unique(runs.flatMap((run) => run.knownLimitations)).length}`,
    '',
    '## Findings',
    '',
    '| Severity | Finding | Screen | State | Retest required |',
    '|---|---|---|---|---|',
  ];

  for (const finding of sortFindings(findings)) {
    lines.push(`| ${finding.severity} | ${escapeCell(finding.title)} | ${escapeCell(titleForScreen(state, finding.screenId))} | ${humanize(finding.state)} | ${finding.state === 'ready_for_retest' || finding.state === 'failed' ? 'Yes' : 'No'} |`);
  }

  lines.push('', '## Known limitations', '');
  const limitations = unique(runs.flatMap((run) => run.knownLimitations));
  if (limitations.length === 0) lines.push('- None recorded.');
  else limitations.forEach((limitation) => lines.push(`- ${limitation}`));

  lines.push('', '## Latest run', '');
  const latest = latestRun(runs);
  lines.push(latest ? `**${humanize(latest.state)}** · ${latest.completedAt ?? 'still running'}` : 'No QA run recorded.');
  return lines.join('\n');
}

/** Prepares any supported review artifact as a Blob; no upload or network request occurs. */
export function prepareReviewArtifact(
  state: DeviceStageState,
  kind: ReviewArtifactKind,
  workspaceId?: string,
): PreparedDownload {
  const workspace = requireWorkspace(state, workspaceId);
  const base = slugify(workspace.name);

  switch (kind) {
    case 'device_manifest':
      return jsonDownload(kind, `${base}-device-manifest.json`, buildDeviceManifest(state, workspace.id));
    case 'screen_manifest':
      return jsonDownload(kind, `${base}-screen-manifest.json`, buildScreenManifest(state, workspace.id));
    case 'flow_report':
      return markdownDownload(kind, `${base}-flow-report.md`, buildFlowReportMarkdown(state, workspace.id));
    case 'qa_report':
      return markdownDownload(kind, `${base}-qa-report.md`, buildQAReportMarkdown(state, workspace.id));
    case 'presentation_package': {
      const manifest = buildPortableReviewManifest(state, workspace.id);
      return jsonDownload(kind, `${base}-presentation-package.json`, {
        ...manifest,
        packageType: 'clean_local_presentation',
        exportOptions: { includeQAOverlays: false, includeLocalMedia: false, includeAnnotations: false },
      });
    }
    case 'portable_review_manifest':
      return jsonDownload(kind, `${base}-portable-review.json`, buildPortableReviewManifest(state, workspace.id));
  }
}

/** Starts a browser download and revokes its temporary object URL promptly. */
export function downloadPreparedArtifact(download: PreparedDownload): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Blob downloads require a browser document.');
  }
  const url = URL.createObjectURL(download.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = download.fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function createJSONBlob(value: unknown): Blob {
  return new Blob([JSON.stringify(value, null, 2)], { type: 'application/json;charset=utf-8' });
}

export function createMarkdownBlob(value: string): Blob {
  return new Blob([value], { type: 'text/markdown;charset=utf-8' });
}

function requireWorkspace(state: DeviceStageState, workspaceId?: string): PrototypeWorkspace {
  const id = workspaceId ?? state.currentWorkspaceId;
  const workspace = state.workspaces.find((item) => item.id === id);
  if (!workspace) throw new Error('Select a workspace before exporting a review artifact.');
  return workspace;
}

function jsonDownload(kind: ReviewArtifactKind, fileName: string, value: unknown): PreparedDownload {
  return { kind, fileName, blob: createJSONBlob(value) };
}

function markdownDownload(kind: ReviewArtifactKind, fileName: string, value: string): PreparedDownload {
  return { kind, fileName, blob: createMarkdownBlob(value) };
}

function titleForScreen(state: DeviceStageState, screenId: string | null | undefined): string {
  if (!screenId) return '—';
  return state.screens.find((screen) => screen.id === screenId)?.title ?? screenId;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'devicestage-review';
}

function humanize(value: string): string {
  return value.replace(/_/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function sortFindings(findings: QAFinding[]): QAFinding[] {
  const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
  return [...findings].sort((a, b) => order[a.severity] - order[b.severity] || a.title.localeCompare(b.title));
}

function latestRun(runs: QARun[]): QARun | null {
  return [...runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0] ?? null;
}
