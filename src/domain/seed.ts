import type {
  AppRoute,
  Checkpoint,
  ComponentRecord,
  DeviceProfile,
  DeviceStageState,
  FindingType,
  FlowStep,
  InteractionTarget,
  PresentationBoard,
  PrototypeFlow,
  PrototypeWorkspace,
  QAFinding,
  QARun,
  RepairNoteRecord,
  RouteTransition,
  RuntimeSession,
  ScreenDefinition,
  Severity,
  SystemChromeProfile,
} from './types';

export const DEVICE_STAGE_SCHEMA_VERSION = 1;
export const FICTIONAL_DATA_NOTICE =
  'Fictional prototype data for local DeviceStage demonstration and review only. It is not device-test evidence.';
export const SEEDED_WORKSPACE_ID = 'ws-travel-editor-showcase';
export const SEEDED_FLOW_ID = 'flow-travel-editor-primary';
export const SEEDED_BOARD_ID = 'board-travel-editor-review';
export const SEEDED_RUNTIME_ID = 'runtime-travel-editor-active';
export const SEEDED_SAVED_IMMERSIVE_ID = 'runtime-travel-editor-saved-immersive';

const SEEDED_AT = '2026-08-09T15:41:00.000Z';

export const seededDeviceProfiles: DeviceProfile[] = [
  {
    id: 'device-iphone-style-390',
    name: 'iPhone-style · 390 × 844',
    platform: 'ios_style',
    viewportWidth: 390,
    viewportHeight: 844,
    pixelRatio: 3,
    cornerRadius: 47,
    topInset: 59,
    bottomInset: 34,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 59,
    homeIndicatorHeight: 21,
    orientation: 'portrait',
    displayScale: 0.72,
    fictional: true,
  },
  {
    id: 'device-iphone-style-430',
    name: 'Large iPhone-style · 430 × 932',
    platform: 'ios_style',
    viewportWidth: 430,
    viewportHeight: 932,
    pixelRatio: 3,
    cornerRadius: 52,
    topInset: 62,
    bottomInset: 34,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 62,
    homeIndicatorHeight: 21,
    orientation: 'portrait',
    displayScale: 0.66,
    fictional: true,
  },
  {
    id: 'device-android-style-412',
    name: 'Android-style · 412 × 915',
    platform: 'android_style',
    viewportWidth: 412,
    viewportHeight: 915,
    pixelRatio: 2.75,
    cornerRadius: 36,
    topInset: 36,
    bottomInset: 24,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 36,
    homeIndicatorHeight: 18,
    orientation: 'portrait',
    displayScale: 0.68,
    fictional: true,
  },
];

export const seededChromeProfiles: SystemChromeProfile[] = seededDeviceProfiles.map((device, index) => ({
  id: `chrome-${device.id.replace('device-', '')}`,
  deviceProfileId: device.id,
  fixedTime: '9:41',
  timeMode: 'fixed_review_time',
  appearance: index === 0 ? 'light' : 'dark',
  showSignal: true,
  showWifi: true,
  showBattery: true,
  batteryLevel: 86,
  showHomeIndicator: true,
  backgroundBehavior: 'adaptive',
  foregroundContrast: 'automatic',
  state: 'valid',
  fictional: true,
}));

interface SeedScreenSpec {
  slug: string;
  title: string;
  stableName: string;
  appearance: 'light' | 'dark';
  action: string | null;
  stateOwnership: ComponentRecord['stateOwnership'];
}

const screenSpecs: SeedScreenSpec[] = [
  { slug: 'launch', title: 'Launch', stableName: 'TravelLaunchScreen', appearance: 'dark', action: 'Try as guest', stateOwnership: 'route' },
  { slug: 'guest-import', title: 'Guest Import', stableName: 'GuestImportScreen', appearance: 'light', action: 'Import travel media', stateOwnership: 'shared_app' },
  { slug: 'media-picker', title: 'Media Picker', stableName: 'MediaPickerScreen', appearance: 'light', action: 'Use 3 selected clips', stateOwnership: 'shared_app' },
  { slug: 'journey-classification', title: 'Journey Classification', stableName: 'JourneyClassificationScreen', appearance: 'light', action: 'Confirm journey groups', stateOwnership: 'shared_app' },
  { slug: 'ai-analysis', title: 'AI Analysis', stableName: 'AIAnalysisScreen', appearance: 'dark', action: 'Review current findings', stateOwnership: 'shared_app' },
  { slug: 'highlight-folder', title: 'Highlight Folder', stableName: 'HighlightFolderScreen', appearance: 'light', action: 'Build story with 4 highlights', stateOwnership: 'shared_app' },
  { slug: 'storyline-builder', title: 'Storyline Builder', stableName: 'StorylineBuilderScreen', appearance: 'light', action: 'Approve story sequence', stateOwnership: 'shared_app' },
  { slug: 'music-and-beat', title: 'Music and Beat', stableName: 'MusicAndBeatScreen', appearance: 'dark', action: 'Apply track and beat map', stateOwnership: 'shared_app' },
  { slug: 'timeline-editor', title: 'Timeline Editor', stableName: 'TimelineEditorScreen', appearance: 'dark', action: 'Ask AI assistant', stateOwnership: 'shared_app' },
  { slug: 'ai-assistant', title: 'AI Assistant', stableName: 'AIAssistantScreen', appearance: 'dark', action: 'Approve suggestion', stateOwnership: 'shared_app' },
  { slug: 'export-settings', title: 'Export Settings', stableName: 'ExportSettingsScreen', appearance: 'light', action: 'Export film', stateOwnership: 'shared_app' },
  { slug: 'export-receipt', title: 'Export Receipt', stableName: 'ExportReceiptScreen', appearance: 'light', action: 'Return to launch', stateOwnership: 'route' },
];

const screenId = (slug: string) => `screen-${slug}`;
const componentId = (slug: string) => `component-${slug}-primary`;
const targetId = (slug: string) => `target-${slug}-primary`;
const transitionId = (index: number) => `transition-primary-${String(index + 1).padStart(2, '0')}`;

export const seededScreens: ScreenDefinition[] = screenSpecs.map((spec, index) => {
  const hasAction = Boolean(spec.action);
  const timelineConflict = spec.slug === 'timeline-editor';
  const unsafeTop = spec.slug === 'ai-assistant';
  return {
    id: screenId(spec.slug),
    workspaceId: SEEDED_WORKSPACE_ID,
    stableName: spec.stableName,
    routePath: `/prototype/${spec.slug}`,
    title: spec.title,
    sourceType: 'seeded_react_screen',
    sourceReference: `seed:${spec.stableName}`,
    contentBounds: unsafeTop
      ? { x: 0, y: 42, width: 390, height: 768 }
      : { x: 0, y: 59, width: 390, height: 751 },
    includesDeviceFrame: false,
    includesSystemChrome: timelineConflict,
    chromeMasked: false,
    componentIds: hasAction ? [componentId(spec.slug)] : [],
    interactionTargetIds: hasAction ? [targetId(spec.slug)] : [],
    supportedStates: ['default', 'loading', 'error'],
    initialState: { appearance: spec.appearance },
    localState: timelineConflict
      ? { appearance: spec.appearance, suppliedChromeTime: '9:42', selectedClipId: 'timeline-clip-01' }
      : { appearance: spec.appearance },
    overlayIds: spec.slug === 'ai-assistant' ? ['overlay-ai-suggestion'] : [],
    evidenceIds: timelineConflict ? ['evidence-timeline-chrome'] : unsafeTop ? ['evidence-assistant-safe-area'] : [],
    status: timelineConflict ? 'chrome_conflict' : unsafeTop ? 'needs_bounds_review' : index === 11 ? 'tested' : 'ready',
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
    fictional: true,
  };
});

export const seededComponents: ComponentRecord[] = screenSpecs
  .filter((spec) => spec.action)
  .map((spec) => {
    const undersized = spec.slug === 'ai-assistant';
    return {
      id: componentId(spec.slug),
      screenId: screenId(spec.slug),
      stableName: `${spec.stableName}PrimaryAction`,
      role: 'button',
      bounds: undersized ? { x: 336, y: 64, width: 30, height: 30 } : { x: 24, y: 724, width: 342, height: 52 },
      designTokenRefs: ['action.primary', 'radius.control'],
      interactionTargetId: targetId(spec.slug),
      supportedStates: ['default', 'focus', 'pressed', 'disabled'],
      accessibilityLabel: spec.action ?? '',
      displayOnly: false,
      stateOwnership: spec.stateOwnership,
      evidenceIds: undersized ? ['evidence-touch-target-30'] : [],
      fictional: true,
    };
  });

export const seededInteractionTargets: InteractionTarget[] = screenSpecs
  .filter((spec) => spec.action)
  .map((spec, index) => {
    const undersized = spec.slug === 'ai-assistant';
    const exportAction = spec.slug === 'export-settings';
    return {
      id: targetId(spec.slug),
      screenId: screenId(spec.slug),
      componentId: componentId(spec.slug),
      label: spec.action ?? '',
      role: 'button',
      bounds: undersized ? { x: 336, y: 64, width: 30, height: 30 } : { x: 24, y: 724, width: 342, height: 52 },
      eventType: 'click',
      transitionId: transitionId(index),
      stateMutation: stateMutationFor(spec.slug),
      validation: 'Enabled only when the seeded fictional prerequisite is satisfied.',
      disabledReason: null,
      accessibilityLabel: spec.action ?? '',
      status: exportAction ? 'missing_destination' : undersized ? 'undersized' : 'mapped',
      fictional: true,
    };
  });

function stateMutationFor(slug: string) {
  const mutations: Record<string, InteractionTarget['stateMutation']> = {
    'guest-import': { path: 'importedClipsReady', operation: 'set', value: true },
    'media-picker': { path: 'selectedClipCount', operation: 'set', value: 3 },
    'journey-classification': { path: 'journeyClassificationConfirmed', operation: 'set', value: true },
    'ai-analysis': { path: 'analysisViewed', operation: 'set', value: true },
    'highlight-folder': { path: 'acceptedHighlightCount', operation: 'set', value: 4 },
    'storyline-builder': { path: 'storylineApproved', operation: 'set', value: true },
    'music-and-beat': { path: 'beatMapApplied', operation: 'set', value: true },
    'timeline-editor': { path: 'assistantOpened', operation: 'set', value: true },
    'ai-assistant': { path: 'aiSuggestionApproved', operation: 'set', value: true },
    'export-settings': { path: 'exportRequested', operation: 'set', value: true },
  };
  return mutations[slug] ?? null;
}

const seededForwardTransitions: RouteTransition[] = screenSpecs.slice(0, -1).map((spec, index) => {
  const next = screenSpecs[index + 1];
  const brokenExport = spec.slug === 'export-settings';
  return {
    id: transitionId(index),
    workspaceId: SEEDED_WORKSPACE_ID,
    sourceScreenId: screenId(spec.slug),
    targetScreenId: screenId(next.slug),
    event: spec.action ?? 'continue',
    targetInteractionId: targetId(spec.slug),
    guard: null,
    stateMutation: stateMutationFor(spec.slug),
    overlayBehavior: 'close',
    backBehavior: 'history',
    transitionToken: 'route-standard',
    failureState: brokenExport ? 'Destination registry link intentionally disconnected in the seeded fictional QA baseline.' : null,
    status: brokenExport ? 'broken_destination' : 'valid',
    fictional: true,
  };
});

export const seededTransitions: RouteTransition[] = [
  ...seededForwardTransitions,
  {
    id: transitionId(screenSpecs.length - 1),
    workspaceId: SEEDED_WORKSPACE_ID,
    sourceScreenId: screenId('export-receipt'),
    targetScreenId: screenId('launch'),
    event: 'Return to launch',
    targetInteractionId: targetId('export-receipt'),
    guard: null,
    stateMutation: null,
    overlayBehavior: 'close',
    backBehavior: 'history',
    transitionToken: 'route-reset',
    failureState: null,
    status: 'valid',
    fictional: true,
  },
];

export const seededFlowSteps: FlowStep[] = seededForwardTransitions.map((transition, index) => ({
  id: `flow-step-${String(index + 1).padStart(2, '0')}`,
  flowId: SEEDED_FLOW_ID,
  order: index + 1,
  screenId: transition.sourceScreenId,
  action: transition.event,
  targetInteractionId: transition.targetInteractionId,
  expectedMutation: transition.stateMutation,
  expectedDestination: transition.targetScreenId,
  expectedOverlay: null,
  expectedFocus: index === seededTransitions.length - 1 ? 'Export receipt heading' : 'Screen heading',
  timeoutMs: 800,
  recoveryAction: transition.status === 'broken_destination' ? 'Repair transition destination and rerun the affected step.' : 'Reset to the flow start.',
  fictional: true,
}));

export const seededCheckpoints: Checkpoint[] = [
  {
    id: 'checkpoint-import-selection',
    flowId: SEEDED_FLOW_ID,
    screenId: 'screen-media-picker',
    title: 'Three clips remain selected',
    kind: 'behavior',
    expected: 'Shared app state reports selectedClipCount = 3.',
    approved: true,
    evidenceIds: ['evidence-checkpoint-selected-clips'],
    lastResult: 'passed',
    approvedAt: SEEDED_AT,
    fictional: true,
  },
  {
    id: 'checkpoint-timeline-state',
    flowId: SEEDED_FLOW_ID,
    screenId: 'screen-timeline-editor',
    title: 'Selected clip persists into timeline',
    kind: 'behavior',
    expected: 'timeline-clip-01 is selected and the device shell is unchanged.',
    approved: false,
    evidenceIds: [],
    lastResult: 'failed',
    fictional: true,
  },
  {
    id: 'checkpoint-export-receipt',
    flowId: SEEDED_FLOW_ID,
    screenId: 'screen-export-receipt',
    title: 'Export receipt route reached',
    kind: 'visual',
    expected: 'Receipt is visible after the deterministic local export simulation.',
    approved: false,
    evidenceIds: [],
    lastResult: 'failed',
    fictional: true,
  },
];

export const seededFlows: PrototypeFlow[] = [
  {
    id: SEEDED_FLOW_ID,
    workspaceId: SEEDED_WORKSPACE_ID,
    title: 'Complete travel editor creation flow',
    scenario: 'A guest imports three fictional clips, reviews AI-assisted structure, edits a timeline, and exports a local review receipt.',
    startScreenId: 'screen-launch',
    stepIds: seededFlowSteps.map((step) => step.id),
    checkpointIds: seededCheckpoints.map((checkpoint) => checkpoint.id),
    expectedFinalScreenId: 'screen-export-receipt',
    expectedSharedState: { exportRequested: true, selectedClipCount: 3, acceptedHighlightCount: 4 },
    state: 'failed',
    lastRunId: 'qa-run-seeded-failed',
    fictional: true,
  },
];

export const seededBoards: PresentationBoard[] = [
  {
    id: SEEDED_BOARD_ID,
    workspaceId: SEEDED_WORKSPACE_ID,
    title: 'Travel editor review wall',
    screenSheetIds: ['screen-guest-import', 'screen-ai-analysis', 'screen-timeline-editor', 'screen-export-settings'],
    activeDeviceScreenId: 'screen-launch',
    selectedSheetId: 'screen-ai-analysis',
    layoutMode: 'center_device_with_side_sheets',
    zoom: 1,
    panPosition: { x: 0, y: 0 },
    showAnnotations: true,
    showDeviceLabels: true,
    backgroundToken: 'presentation_canvas',
    state: 'ready',
    fictional: true,
  },
];

const sharedAppState = {
  importedClips: [
    { id: 'clip-paris-01', name: 'Seine morning', durationSeconds: 18 },
    { id: 'clip-paris-02', name: 'Montmartre walk', durationSeconds: 34 },
    { id: 'clip-paris-03', name: 'Rooftop sunset', durationSeconds: 21 },
  ],
  selectedClipCount: 3,
  analysisJob: { id: 'analysis-job-01', status: 'in_progress', progress: 68 },
  highlightRanges: [
    { id: 'highlight-01', clipId: 'clip-paris-01', start: 2.2, end: 8.4, accepted: true },
    { id: 'highlight-02', clipId: 'clip-paris-02', start: 4.1, end: 12.8, accepted: true },
    { id: 'highlight-03', clipId: 'clip-paris-02', start: 19.0, end: 26.2, accepted: true },
    { id: 'highlight-04', clipId: 'clip-paris-03', start: 6.5, end: 15.6, accepted: true },
  ],
  storyBeatSequence: ['arrival', 'discovery', 'human-moment', 'release'],
  selectedMusicTrack: { id: 'music-01', title: 'Soft Horizon', fictional: true },
  selectedTimelineClip: 'timeline-clip-01',
  aiEditingSuggestion: { id: 'suggestion-01', status: 'awaiting_approval', text: 'Trim the opening by 0.8 seconds.' },
  exportConfiguration: { resolution: '1080p', frameRate: 30, aspectRatio: '9:16', processing: 'simulated_only' },
};

export const seededRuntimeSessions: RuntimeSession[] = [
  {
    id: SEEDED_RUNTIME_ID,
    workspaceId: SEEDED_WORKSPACE_ID,
    boardId: SEEDED_BOARD_ID,
    mode: 'presentation',
    currentScreenId: 'screen-launch',
    navigationHistory: ['screen-launch'],
    sharedAppState: { ...sharedAppState, presentationRuntimeParity: 'intentionally_diverged_seed' },
    activeOverlay: null,
    activeDialog: null,
    activeSheet: null,
    playbackPosition: 0,
    startedAt: SEEDED_AT,
    state: 'active',
    fictional: true,
  },
  {
    id: SEEDED_SAVED_IMMERSIVE_ID,
    workspaceId: SEEDED_WORKSPACE_ID,
    boardId: null,
    mode: 'immersive',
    currentScreenId: 'screen-timeline-editor',
    navigationHistory: ['screen-launch', 'screen-guest-import', 'screen-media-picker', 'screen-timeline-editor'],
    sharedAppState: { ...sharedAppState },
    activeOverlay: null,
    activeDialog: null,
    activeSheet: null,
    playbackPosition: 8,
    startedAt: SEEDED_AT,
    state: 'paused',
    fictional: true,
  },
];

function finding(
  id: string,
  type: FindingType,
  severity: Severity,
  screen: string | null,
  title: string,
  observed: string,
  repairLocation: string,
  state: QAFinding['state'] = 'open',
): QAFinding {
  return {
    id,
    workspaceId: SEEDED_WORKSPACE_ID,
    screenId: screen,
    componentId: screen ? seededScreens.find((item) => item.id === screen)?.componentIds[0] ?? null : null,
    flowId: SEEDED_FLOW_ID,
    type,
    severity,
    title,
    description: `${title}. This is a deterministic fictional Prototype Inspector result.`,
    expected: expectedFor(type),
    observed,
    evidence: [{ id: `evidence-${id}`, label: 'Stored model evidence', kind: type.includes('route') ? 'route' : 'bounds', value: observed }],
    state,
    repairNoteIds: state === 'ready_for_retest' ? ['repair-note-touch-target'] : [],
    confidence: type === 'presentation_runtime_divergence' ? 0.86 : 0.98,
    detectionRule: `local.rule.${type}`,
    unsupportedAssumptions: ['Stored geometry is treated as current; no real iOS or Android device was inspected.'],
    suggestedRepairLocation: repairLocation,
    createdAt: SEEDED_AT,
    resolvedAt: null,
    fictional: true,
  };
}

function expectedFor(type: FindingType): string {
  const values: Partial<Record<FindingType, string>> = {
    duplicate_status_bar: 'Exactly one SystemChrome instance owned by DeviceShell.',
    inconsistent_time: 'Fixed review time remains 9:41.',
    unsafe_top_overlap: 'Application content begins at or below the profile top inset.',
    touch_target_too_small: 'Interactive targets are at least 44 × 44 CSS pixels.',
    broken_route: 'The Export action resolves to the registered Export Receipt screen.',
    presentation_runtime_divergence: 'Presentation and immersive modes share one runtime state object.',
    reduced_motion_failure: 'Every primary task remains available without spatial motion.',
  };
  return values[type] ?? 'The stored prototype contract is satisfied.';
}

export const seededFindings: QAFinding[] = [
  finding('finding-duplicate-status', 'duplicate_status_bar', 'P1', 'screen-timeline-editor', 'Timeline supplies a second status bar', 'Screen metadata includes system chrome while DeviceShell also renders SystemChrome.', 'ScreenRegistry → Timeline Editor → supplied chrome mask'),
  finding('finding-time-942', 'inconsistent_time', 'P2', 'screen-timeline-editor', 'Timeline displays 9:42', 'Stored supplied screenshot time is 9:42 while shared review time is 9:41.', 'ScreenRegistry → Timeline Editor → content crop'),
  finding('finding-assistant-safe-top', 'unsafe_top_overlap', 'P0', 'screen-ai-assistant', 'AI action enters the top safe area', 'Primary action begins at y=64 with a 59px inset and overlaps the protected top control band.', 'AIAssistantScreen → primary action bounds'),
  finding('finding-export-route', 'broken_route', 'P0', 'screen-export-settings', 'Export destination is broken', 'Transition is deliberately marked broken_destination in the fictional seed.', 'RouteTransition transition-primary-11', 'failed'),
  finding('finding-touch-target', 'touch_target_too_small', 'P2', 'screen-ai-assistant', 'AI approval target is 30 × 30', 'Stored component bounds are 30 × 30 rather than 44 × 44 or larger.', 'AIAssistantScreen → approve suggestion target', 'ready_for_retest'),
  finding('finding-runtime-divergence', 'presentation_runtime_divergence', 'P1', 'screen-timeline-editor', 'Presentation state diverges from immersive state', 'Saved runtime carries an intentionally divergent parity marker.', 'StageRuntime shared session state'),
  finding('finding-reduced-motion', 'reduced_motion_failure', 'P2', 'screen-storyline-builder', 'Flow traversal still depends on motion', 'The seeded failed run recorded animated traversal under Reduced Motion.', 'StageRuntime → playback transition token', 'failed'),
];

export const seededRepairNotes: RepairNoteRecord[] = [
  {
    id: 'repair-note-touch-target',
    findingId: 'finding-touch-target',
    text: 'Increase the approval target to 44 × 44 while keeping its visible icon at 20 × 20. Retest is still required.',
    createdAt: SEEDED_AT,
    status: 'accepted',
    fictional: true,
  },
];

export const seededQARuns: QARun[] = [
  {
    id: 'qa-run-seeded-failed',
    workspaceId: SEEDED_WORKSPACE_ID,
    flowId: SEEDED_FLOW_ID,
    deviceProfileId: 'device-iphone-style-390',
    mode: 'all_checks',
    startedAt: SEEDED_AT,
    completedAt: '2026-08-09T15:42:12.000Z',
    state: 'failed',
    checkpointResults: seededCheckpoints.map((checkpoint) => ({
      checkpointId: checkpoint.id,
      state: checkpoint.lastResult === 'not_run' ? 'skipped' : checkpoint.lastResult,
      message: checkpoint.lastResult === 'passed' ? 'Stored check passed.' : 'Stored check failed in the seeded fictional run.',
    })),
    findingIds: seededFindings.map((item) => item.id),
    consoleResults: ['No blocking console error was recorded in the fictional seed.'],
    viewportResults: {
      '390x844': 'failed: duplicate chrome and unsafe top overlap',
      '430x932': 'partially passed: export route remains broken',
      '412x915': 'not yet retested',
      '768x1024': 'failed: presentation/runtime parity',
      '1440x900': 'failed: Reduced Motion playback',
    },
    persistenceResult: 'passed: seeded state restored from local snapshot simulation',
    knownLimitations: ['Local geometry checks do not replace testing on a real mobile device.'],
    fictional: true,
  },
];

export const seededWorkspaces: PrototypeWorkspace[] = [
  {
    id: SEEDED_WORKSPACE_ID,
    name: 'Travel Editor Prototype Showcase',
    productLabel: 'DeviceStage · fictional travel editor',
    purpose: 'Present and validate a complete AI travel-video creation flow using one shared mobile runtime.',
    deviceProfileId: 'device-iphone-style-390',
    chromeProfileId: 'chrome-iphone-style-390',
    screenIds: seededScreens.map((screen) => screen.id),
    transitionIds: seededTransitions.map((transition) => transition.id),
    flowIds: [SEEDED_FLOW_ID],
    boardIds: [SEEDED_BOARD_ID],
    qaRunIds: ['qa-run-seeded-failed'],
    currentScreenId: 'screen-launch',
    sharedAppState,
    presentationPreferences: {
      displayScale: 0.72,
      showSafeAreas: false,
      showSystemChrome: true,
      showRouteLabels: true,
      reducedMotion: false,
      cleanPresentation: false,
    },
    lastOpenedRoute: '/projects',
    state: 'repair_required',
    saveState: 'saved',
    createdAt: SEEDED_AT,
    updatedAt: SEEDED_AT,
    fictional: true,
  },
];

export const defaultAppRoute: AppRoute = {
  pathname: '/projects',
  section: 'projects',
  params: {},
  query: {},
  rawHash: '#/projects',
};

/** Returns a fresh, serializable seed so reducer mutations never alter module constants. */
export function createSeededState(): DeviceStageState {
  return structuredCloneSafe({
    schemaVersion: DEVICE_STAGE_SCHEMA_VERSION,
    revision: 0,
    hydrated: false,
    route: defaultAppRoute,
    currentWorkspaceId: SEEDED_WORKSPACE_ID,
    workspaces: seededWorkspaces,
    deviceProfiles: seededDeviceProfiles,
    chromeProfiles: seededChromeProfiles,
    screens: seededScreens,
    components: seededComponents,
    interactionTargets: seededInteractionTargets,
    transitions: seededTransitions,
    flows: seededFlows,
    flowSteps: seededFlowSteps,
    checkpoints: seededCheckpoints,
    boards: seededBoards,
    runtimeSessions: seededRuntimeSessions,
    findings: seededFindings,
    qaRuns: seededQARuns,
    repairNotes: seededRepairNotes,
    retestResults: [],
    assistantState: 'idle',
    permissionState: 'not_requested',
    testState: 'default',
    playback: { flowId: null, runId: null, position: 0, state: 'idle', error: null },
    offline: typeof navigator !== 'undefined' ? !navigator.onLine : false,
    persistence: { driver: 'memory', state: 'idle', error: null, lastSavedAt: null },
    toast: null,
  });
}

function structuredCloneSafe<T>(value: T): T {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value)) as T;
}
