/**
 * DeviceStage domain model.
 *
 * The model deliberately keeps device chrome, application screens, presentation
 * boards, runtime sessions, and QA evidence separate.  All identifiers are
 * stable strings so exported review artifacts can be diffed and deep-linked.
 */

export type Id = string;
export type ISODateString = string;

export type WorkspaceState =
  | 'draft'
  | 'importing'
  | 'mapping'
  | 'ready_for_stage'
  | 'testing'
  | 'repair_required'
  | 'ready_for_review'
  | 'approved'
  | 'archived';

export type SaveState = 'idle' | 'unsaved' | 'saving' | 'saved' | 'failed';
export type Platform = 'ios_style' | 'android_style';
export type Orientation = 'portrait' | 'landscape';
export type ChromeAppearance = 'light' | 'dark' | 'hidden';
export type TimeMode = 'fixed_review_time' | 'custom_fixed_time' | 'hidden';
export type ChromeState =
  | 'valid'
  | 'contrast_warning'
  | 'duplicate_detected'
  | 'unsafe_overlap'
  | 'hidden_by_screen'
  | 'invalid';

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PrototypeWorkspace {
  id: Id;
  name: string;
  productLabel: string;
  purpose: string;
  deviceProfileId: Id;
  chromeProfileId: Id;
  screenIds: Id[];
  transitionIds: Id[];
  flowIds: Id[];
  boardIds: Id[];
  qaRunIds: Id[];
  currentScreenId: Id | null;
  sharedAppState: Record<string, unknown>;
  presentationPreferences: PresentationPreferences;
  lastOpenedRoute: string;
  state: WorkspaceState;
  saveState: SaveState;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  archivedAt?: ISODateString;
  fictional: true;
}

export interface PresentationPreferences {
  displayScale: number;
  showSafeAreas: boolean;
  showSystemChrome: boolean;
  showRouteLabels: boolean;
  reducedMotion: boolean;
  cleanPresentation: boolean;
}

export interface DeviceProfile {
  id: Id;
  name: string;
  platform: Platform;
  viewportWidth: number;
  viewportHeight: number;
  pixelRatio: number;
  cornerRadius: number;
  topInset: number;
  bottomInset: number;
  leftInset: number;
  rightInset: number;
  systemChromeHeight: number;
  homeIndicatorHeight: number;
  orientation: Orientation;
  displayScale: number;
  fictional: true;
}

export interface SystemChromeProfile {
  id: Id;
  deviceProfileId: Id;
  fixedTime: string;
  timeMode: TimeMode;
  appearance: ChromeAppearance;
  showSignal: boolean;
  showWifi: boolean;
  showBattery: boolean;
  batteryLevel: number;
  showHomeIndicator: boolean;
  backgroundBehavior: 'transparent' | 'solid' | 'adaptive';
  foregroundContrast: 'automatic' | 'light' | 'dark';
  state: ChromeState;
  fictional: true;
}

export type ScreenSourceType =
  | 'seeded_react_screen'
  | 'local_screenshot'
  | 'html_fragment_manifest'
  | 'design_reference'
  | 'placeholder';

export type ScreenStatus =
  | 'draft'
  | 'imported'
  | 'needs_bounds_review'
  | 'chrome_conflict'
  | 'ready'
  | 'route_incomplete'
  | 'behavior_incomplete'
  | 'tested'
  | 'approved'
  | 'invalid'
  | 'archived';

export interface ScreenDefinition {
  id: Id;
  workspaceId: Id;
  stableName: string;
  routePath: string;
  title: string;
  sourceType: ScreenSourceType;
  sourceReference: string | null;
  contentBounds: Bounds;
  includesDeviceFrame: boolean;
  includesSystemChrome: boolean;
  chromeMasked?: boolean;
  componentIds: Id[];
  interactionTargetIds: Id[];
  supportedStates: string[];
  initialState: Record<string, unknown>;
  localState: Record<string, unknown>;
  overlayIds: Id[];
  evidenceIds: Id[];
  status: ScreenStatus;
  previewState?: LocalPreviewState;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  fictional: true;
}

export type StateOwnership =
  | 'shared_app'
  | 'route'
  | 'screen_local'
  | 'component_local'
  | 'display_only';

export interface ComponentRecord {
  id: Id;
  screenId: Id;
  stableName: string;
  role: string;
  bounds: Bounds;
  designTokenRefs: string[];
  interactionTargetId: Id | null;
  supportedStates: string[];
  accessibilityLabel: string;
  displayOnly: boolean;
  stateOwnership: StateOwnership;
  evidenceIds: Id[];
  fictional: true;
}

export type InteractionStatus =
  | 'mapped'
  | 'display_only'
  | 'missing_destination'
  | 'missing_mutation'
  | 'undersized'
  | 'obstructed'
  | 'disabled'
  | 'tested'
  | 'failed';

export interface StateMutation {
  path: string;
  operation: 'set' | 'toggle' | 'increment' | 'append' | 'remove';
  value?: unknown;
}

export interface InteractionTarget {
  id: Id;
  screenId: Id;
  componentId: Id | null;
  label: string;
  role: string;
  bounds: Bounds;
  eventType: 'click' | 'tap' | 'submit' | 'change' | 'keyboard' | 'gesture';
  transitionId: Id | null;
  stateMutation: StateMutation | null;
  validation: string | null;
  disabledReason: string | null;
  accessibilityLabel: string;
  status: InteractionStatus;
  fictional: true;
}

export type TransitionStatus =
  | 'draft'
  | 'valid'
  | 'broken_destination'
  | 'missing_trigger'
  | 'conflicting'
  | 'tested'
  | 'failed';

export interface RouteTransition {
  id: Id;
  workspaceId: Id;
  sourceScreenId: Id;
  targetScreenId: Id;
  event: string;
  targetInteractionId: Id | null;
  guard: string | null;
  stateMutation: StateMutation | null;
  overlayBehavior: 'preserve' | 'close' | 'open' | 'none';
  backBehavior: 'history' | 'source' | 'disabled';
  transitionToken: string;
  failureState: string | null;
  status: TransitionStatus;
  fictional: true;
}

export type FlowState = 'draft' | 'ready' | 'running' | 'passed' | 'failed' | 'interrupted' | 'stale' | 'archived';

export interface PrototypeFlow {
  id: Id;
  workspaceId: Id;
  title: string;
  scenario: string;
  startScreenId: Id;
  stepIds: Id[];
  checkpointIds: Id[];
  expectedFinalScreenId: Id;
  expectedSharedState: Record<string, unknown>;
  state: FlowState;
  lastRunId: Id | null;
  fictional: true;
}

export interface FlowStep {
  id: Id;
  flowId: Id;
  order: number;
  screenId: Id;
  action: string;
  targetInteractionId: Id | null;
  expectedMutation: StateMutation | null;
  expectedDestination: Id | null;
  expectedOverlay: string | null;
  expectedFocus: string | null;
  timeoutMs: number;
  recoveryAction: string | null;
  fictional: true;
}

export interface Checkpoint {
  id: Id;
  flowId: Id;
  screenId: Id;
  title: string;
  kind: 'visual' | 'behavior';
  expected: string;
  approved: boolean;
  evidenceIds: Id[];
  lastResult: 'not_run' | 'passed' | 'failed';
  approvedAt?: ISODateString;
  fictional: true;
}

export type BoardLayoutMode =
  | 'center_device_with_side_sheets'
  | 'horizontal_flow'
  | 'grid'
  | 'single_device'
  | 'comparison';

export interface PresentationBoard {
  id: Id;
  workspaceId: Id;
  title: string;
  screenSheetIds: Id[];
  activeDeviceScreenId: Id;
  selectedSheetId: Id | null;
  layoutMode: BoardLayoutMode;
  zoom: number;
  panPosition: Point;
  showAnnotations: boolean;
  showDeviceLabels: boolean;
  backgroundToken: string;
  state: 'draft' | 'ready' | 'presenting' | 'archived';
  fictional: true;
}

export type RuntimeMode = 'presentation' | 'immersive' | 'qa_inspection' | 'flow_playback';
export type RuntimeState = 'ready' | 'active' | 'paused' | 'interrupted' | 'completed' | 'failed';

export interface RuntimeSession {
  id: Id;
  workspaceId: Id;
  boardId: Id | null;
  mode: RuntimeMode;
  currentScreenId: Id;
  navigationHistory: Id[];
  sharedAppState: Record<string, unknown>;
  activeOverlay: string | null;
  activeDialog: string | null;
  activeSheet: string | null;
  playbackPosition: number;
  startedAt: ISODateString;
  state: RuntimeState;
  fictional: true;
}

export type FindingType =
  | 'duplicate_status_bar'
  | 'inconsistent_time'
  | 'system_icon_order'
  | 'unsafe_top_overlap'
  | 'unsafe_bottom_overlap'
  | 'duplicated_device_frame'
  | 'content_bounds_mismatch'
  | 'touch_target_too_small'
  | 'text_overflow'
  | 'horizontal_overflow'
  | 'obscured_control'
  | 'broken_route'
  | 'dead_control'
  | 'missing_state_mutation'
  | 'state_reset'
  | 'presentation_runtime_divergence'
  | 'focus_loss'
  | 'reduced_motion_failure'
  | 'contrast_failure';

export type Severity = 'P0' | 'P1' | 'P2' | 'P3';
export type FindingState =
  | 'open'
  | 'inspecting'
  | 'repair_planned'
  | 'ready_for_retest'
  | 'retesting'
  | 'passed'
  | 'failed'
  | 'accepted_limitation'
  | 'superseded';

export interface FindingEvidence {
  id: Id;
  label: string;
  kind: 'bounds' | 'route' | 'state' | 'visual' | 'console' | 'human_note';
  value: unknown;
}

export interface QAFinding {
  id: Id;
  workspaceId: Id;
  screenId: Id | null;
  componentId: Id | null;
  flowId: Id | null;
  type: FindingType;
  severity: Severity;
  title: string;
  description: string;
  expected: string;
  observed: string;
  evidence: FindingEvidence[];
  state: FindingState;
  repairNoteIds: Id[];
  confidence: number;
  detectionRule: string;
  unsupportedAssumptions: string[];
  suggestedRepairLocation: string;
  createdAt: ISODateString;
  resolvedAt: ISODateString | null;
  fictional: true;
}

export type QAState =
  | 'queued'
  | 'preparing'
  | 'running'
  | 'passed'
  | 'failed'
  | 'partially_passed'
  | 'interrupted'
  | 'save_failed';

export interface CheckpointResult {
  checkpointId: Id;
  state: 'passed' | 'failed' | 'skipped';
  message: string;
}

export interface QARun {
  id: Id;
  workspaceId: Id;
  flowId: Id | null;
  deviceProfileId: Id;
  mode: 'all_checks' | 'selected_flow' | 'finding_retest';
  startedAt: ISODateString;
  completedAt: ISODateString | null;
  state: QAState;
  checkpointResults: CheckpointResult[];
  findingIds: Id[];
  consoleResults: string[];
  viewportResults: Record<string, string>;
  persistenceResult: string;
  knownLimitations: string[];
  fictional: true;
}

export interface RepairNoteRecord {
  id: Id;
  findingId: Id;
  text: string;
  createdAt: ISODateString;
  status: 'draft' | 'accepted' | 'rejected';
  fictional: true;
}

export interface RetestResult {
  id: Id;
  findingId: Id;
  qaRunId: Id;
  state: 'passed' | 'failed';
  message: string;
  createdAt: ISODateString;
  fictional: true;
}

export type AssistantState =
  | 'idle'
  | 'preparing'
  | 'inspecting'
  | 'partial_result'
  | 'completed'
  | 'low_confidence'
  | 'insufficient_evidence'
  | 'conflicted'
  | 'unavailable'
  | 'failed'
  | 'accepted_by_user'
  | 'edited_by_user'
  | 'rejected_by_user';

export type PermissionStatus = 'not_requested' | 'requesting' | 'granted' | 'denied' | 'unavailable';
export type LocalPreviewState =
  | 'available'
  | 'relink_required'
  | 'relink_mismatch'
  | 'unsupported'
  | 'oversized'
  | 'read_failed'
  | 'decode_failed';

export interface LocalPreviewRecord {
  id: Id;
  screenId: Id;
  fileName: string;
  mimeType: string;
  byteSize: number;
  width: number;
  height: number;
  fingerprint: string;
  state: LocalPreviewState;
  updatedAt: ISODateString;
  blob?: Blob;
}

export type TestStateId =
  | 'default'
  | 'initial_loading'
  | 'empty_project_library'
  | 'empty_workspace'
  | 'no_screens'
  | 'no_routes'
  | 'no_flows'
  | 'no_board'
  | 'file_picker_cancelled'
  | 'file_picker_denied'
  | 'unsupported_image'
  | 'oversized_image'
  | 'read_failure'
  | 'decode_failure'
  | 'wrong_aspect_ratio'
  | 'transparent_image'
  | 'relink_required'
  | 'relink_mismatch'
  | 'screenshot_contains_device_frame'
  | 'screenshot_contains_status_bar'
  | 'duplicate_status_bar'
  | 'inconsistent_time'
  | 'wrong_system_icon_order'
  | 'unsafe_top_overlap'
  | 'unsafe_bottom_overlap'
  | 'status_contrast_warning'
  | 'content_bounds_mismatch'
  | 'screen_route_missing'
  | 'broken_destination'
  | 'dead_control'
  | 'missing_state_mutation'
  | 'touch_target_too_small'
  | 'obscured_control'
  | 'text_overflow'
  | 'horizontal_overflow'
  | 'presentation_runtime_divergence'
  | 'shared_state_reset'
  | 'immersive_session_interrupted'
  | 'ai_preparing'
  | 'ai_partial_result'
  | 'ai_low_confidence'
  | 'ai_unavailable'
  | 'qa_queued'
  | 'qa_running'
  | 'qa_failed'
  | 'repair_note_added'
  | 'retest_required'
  | 'retest_passed'
  | 'retest_failed'
  | 'reduced_motion_failure'
  | 'keyboard_flow_failure'
  | 'save_failure'
  | 'indexeddb_failure'
  | 'storage_warning'
  | 'offline_mode'
  | 'export_blocked'
  | 'export_failure'
  | 'successful_recovery';

export type PrimaryRoute = 'projects' | 'screens' | 'flows' | 'stage' | 'qa' | 'exports';

export interface AppRoute {
  pathname: string;
  section: PrimaryRoute;
  params: {
    projectId?: Id;
    screenId?: Id;
    flowId?: Id;
    boardId?: Id;
    findingId?: Id;
    checkpointId?: Id;
    exportId?: Id;
  };
  query: Record<string, string>;
  rawHash: string;
}

export interface ToastMessage {
  id: Id;
  tone: 'info' | 'success' | 'warning' | 'danger';
  message: string;
  undoAction?: string;
}

export interface PersistenceStatus {
  driver: 'indexeddb' | 'localstorage' | 'memory';
  state: 'idle' | 'loading' | 'ready' | 'saving' | 'failed';
  error: string | null;
  lastSavedAt: ISODateString | null;
}

export interface PlaybackState {
  flowId: Id | null;
  runId: Id | null;
  position: number;
  state: 'idle' | 'running' | 'paused' | 'passed' | 'failed' | 'interrupted';
  error: string | null;
}

export interface DeviceStageState {
  schemaVersion: number;
  revision: number;
  hydrated: boolean;
  route: AppRoute;
  currentWorkspaceId: Id | null;
  workspaces: PrototypeWorkspace[];
  deviceProfiles: DeviceProfile[];
  chromeProfiles: SystemChromeProfile[];
  screens: ScreenDefinition[];
  components: ComponentRecord[];
  interactionTargets: InteractionTarget[];
  transitions: RouteTransition[];
  flows: PrototypeFlow[];
  flowSteps: FlowStep[];
  checkpoints: Checkpoint[];
  boards: PresentationBoard[];
  runtimeSessions: RuntimeSession[];
  findings: QAFinding[];
  qaRuns: QARun[];
  repairNotes: RepairNoteRecord[];
  retestResults: RetestResult[];
  assistantState: AssistantState;
  permissionState: PermissionStatus;
  testState: TestStateId;
  playback: PlaybackState;
  offline: boolean;
  persistence: PersistenceStatus;
  toast: ToastMessage | null;
}

export interface PortableReviewManifest {
  schema: 'devicestage.portable-review';
  version: 1;
  exportedAt: ISODateString;
  fictionalDataNotice: string;
  workspace: PrototypeWorkspace;
  deviceProfile: DeviceProfile | null;
  chromeProfile: SystemChromeProfile | null;
  screens: ScreenDefinition[];
  components: ComponentRecord[];
  interactionTargets: InteractionTarget[];
  transitions: RouteTransition[];
  flows: PrototypeFlow[];
  flowSteps: FlowStep[];
  checkpoints: Checkpoint[];
  boards: PresentationBoard[];
  qaRuns: QARun[];
  findings: QAFinding[];
  repairNotes: RepairNoteRecord[];
  retestResults: RetestResult[];
}
