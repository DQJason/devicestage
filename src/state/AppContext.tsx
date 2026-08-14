import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type Dispatch,
  type PropsWithChildren,
} from 'react';
import { createSeededState, DEVICE_STAGE_SCHEMA_VERSION, SEEDED_RUNTIME_ID } from '../domain/seed';
import type {
  AppRoute,
  Bounds,
  Checkpoint,
  ComponentRecord,
  DeviceProfile,
  DeviceStageState,
  FindingType,
  FlowStep,
  PresentationBoard,
  PrototypeFlow,
  PrototypeWorkspace,
  QAFinding,
  QARun,
  RepairNoteRecord,
  RetestResult,
  RouteTransition,
  ScreenDefinition,
  StateMutation,
  SystemChromeProfile,
  TestStateId,
  InteractionTarget,
} from '../domain/types';
import {
  clearDeviceStagePersistence,
  loadDeviceStageSnapshot,
  loadSmallPreferences,
  saveDeviceStageSnapshot,
  saveSmallPreferences,
} from '../services/db';

const PRIMARY_ROUTES = new Set(['projects', 'screens', 'flows', 'stage', 'qa', 'exports']);
const SAVE_DEBOUNCE_MS = 260;
const QA_SIMULATION_MS = 520;

export type AppAction =
  | { type: 'HYDRATE'; state: DeviceStageState; route: AppRoute; driver: DeviceStageState['persistence']['driver']; error: string | null }
  | { type: 'SET_ROUTE'; route: AppRoute }
  | { type: 'SET_CURRENT_WORKSPACE'; workspaceId: string }
  | { type: 'SET_CURRENT_SCREEN'; screenId: string }
  | { type: 'PATCH_SHARED_STATE'; workspaceId: string; patch: Record<string, unknown> }
  | { type: 'UPDATE_DEVICE_PROFILE'; workspaceId: string; deviceProfileId: string }
  | { type: 'UPDATE_DEVICE'; deviceId: string; patch: Partial<DeviceProfile> }
  | { type: 'UPDATE_CHROME'; chromeId: string; patch: Partial<SystemChromeProfile> }
  | { type: 'UPDATE_PREFERENCE'; workspaceId: string; key: keyof PrototypeWorkspace['presentationPreferences']; value: boolean | number }
  | { type: 'CREATE_WORKSPACE'; workspace: PrototypeWorkspace }
  | { type: 'DUPLICATE_WORKSPACE'; sourceId: string; newId: string; name: string; now: string }
  | { type: 'ARCHIVE_WORKSPACE'; workspaceId: string }
  | { type: 'DELETE_WORKSPACE'; workspaceId: string }
  | { type: 'UPSERT_SCREEN'; screen: ScreenDefinition }
  | { type: 'ADD_COMPONENT'; component: ComponentRecord }
  | { type: 'UPDATE_COMPONENT'; componentId: string; patch: Partial<ComponentRecord> }
  | { type: 'ADD_INTERACTION_TARGET'; target: InteractionTarget; component?: ComponentRecord }
  | { type: 'ADD_TRANSITION'; transition: RouteTransition; interactionId: string | null }
  | { type: 'UPDATE_SCREEN'; screenId: string; patch: Partial<ScreenDefinition> }
  | { type: 'ARCHIVE_SCREEN'; screenId: string }
  | { type: 'DELETE_SCREEN'; screenId: string }
  | { type: 'MASK_SCREEN_CHROME'; screenId: string; masked: boolean }
  | { type: 'UPDATE_BOARD'; boardId: string; patch: Partial<PresentationBoard> }
  | { type: 'ADD_BOARD_SHEET'; boardId: string; screenId: string }
  | { type: 'REMOVE_BOARD_SHEET'; boardId: string; screenId: string }
  | { type: 'REORDER_BOARD_SHEET'; boardId: string; screenId: string; direction: -1 | 1 }
  | { type: 'SELECT_STAGE_SCREEN'; boardId: string; screenId: string }
  | { type: 'SET_IMMERSIVE'; runtimeId: string; immersive: boolean }
  | { type: 'NAVIGATE_RUNTIME'; runtimeId: string; screenId: string; mutation?: StateMutation | null; addHistory?: boolean }
  | { type: 'REPAIR_TRANSITION'; transitionId: string; targetScreenId: string }
  | { type: 'CREATE_FLOW'; flow: PrototypeFlow }
  | { type: 'ADD_FLOW_STEP'; flowId: string; step: FlowStep }
  | { type: 'ADD_CHECKPOINT'; flowId: string; checkpoint: Checkpoint }
  | { type: 'DUPLICATE_FLOW'; flowId: string; newFlowId: string; now: string }
  | { type: 'ARCHIVE_FLOW'; flowId: string }
  | { type: 'REORDER_FLOW_STEP'; stepId: string; direction: -1 | 1 }
  | { type: 'FLOW_START'; flowId: string; runId: string }
  | { type: 'FLOW_STEP'; flowId: string; step: FlowStep; transition: RouteTransition }
  | { type: 'FLOW_PAUSE' }
  | { type: 'FLOW_RESUME' }
  | { type: 'FLOW_STOP'; reason?: string }
  | { type: 'FLOW_FINISH'; passed: boolean; error?: string }
  | { type: 'ADD_REPAIR_NOTE'; note: RepairNoteRecord }
  | { type: 'SET_FINDING_INSPECTING'; findingId: string }
  | { type: 'ACCEPT_KNOWN_LIMITATION'; findingId: string }
  | { type: 'MARK_READY_FOR_RETEST'; findingId: string }
  | { type: 'START_RETEST'; findingId: string; run: QARun }
  | { type: 'COMPLETE_RETEST'; result: RetestResult; runState: QARun['state'] }
  | { type: 'START_QA'; run: QARun }
  | { type: 'INTERRUPT_QA'; workspaceId: string; reason: string }
  | { type: 'COMPLETE_QA'; runId: string; results: Array<{ findingId: string; passed: boolean; message: string }> }
  | { type: 'APPROVE_CHECKPOINT'; checkpointId: string }
  | { type: 'SET_TEST_STATE'; testState: TestStateId }
  | { type: 'SET_ASSISTANT_STATE'; assistantState: DeviceStageState['assistantState'] }
  | { type: 'SET_PERMISSION_STATE'; permissionState: DeviceStageState['permissionState'] }
  | { type: 'SET_OFFLINE'; offline: boolean }
  | { type: 'PERSISTENCE_SAVING' }
  | { type: 'PERSISTENCE_SAVED'; driver: DeviceStageState['persistence']['driver']; savedAt: string }
  | { type: 'PERSISTENCE_FAILED'; error: string }
  | { type: 'DISMISS_TOAST' }
  | { type: 'RESET_DEMO'; state: DeviceStageState; route: AppRoute };

export interface CreateWorkspaceInput {
  name: string;
  productLabel?: string;
  purpose?: string;
  deviceProfileId?: string;
}

export interface ImportScreenInput {
  title: string;
  stableName?: string;
  routePath?: string;
  sourceType: ScreenDefinition['sourceType'];
  sourceReference?: string | null;
  contentBounds?: Bounds;
  includesDeviceFrame?: boolean;
  includesSystemChrome?: boolean;
  previewState?: ScreenDefinition['previewState'];
}

export interface DeviceStageContextValue {
  state: DeviceStageState;
  dispatch: Dispatch<AppAction>;
  currentWorkspace: PrototypeWorkspace | null;
  currentDeviceProfile: DeviceProfile | null;
  currentChromeProfile: SystemChromeProfile | null;
  currentScreen: ScreenDefinition | null;
  workspaceScreens: ScreenDefinition[];
  currentFlow: PrototypeFlow | null;
  currentBoard: PresentationBoard | null;
  currentRuntime: DeviceStageState['runtimeSessions'][number] | null;
  workspaceFindings: QAFinding[];
  navigate: (path: string) => void;
  setCurrentWorkspace: (workspaceId: string) => void;
  setCurrentScreen: (screenId: string) => void;
  patchSharedState: (patch: Record<string, unknown>) => void;
  updateDeviceProfile: (deviceProfileId: string) => void;
  updateDevice: (deviceId: string, patch: Partial<DeviceProfile>) => void;
  updateChrome: (patch: Partial<SystemChromeProfile>) => void;
  updatePreference: (key: keyof PrototypeWorkspace['presentationPreferences'], value: boolean | number) => void;
  createWorkspace: (input: CreateWorkspaceInput) => string;
  duplicateWorkspace: (workspaceId?: string) => string | null;
  archiveWorkspace: (workspaceId?: string) => void;
  deleteWorkspace: (workspaceId: string) => void;
  importScreen: (input: ImportScreenInput) => string | null;
  addComponent: (screenId: string) => string | null;
  updateComponent: (componentId: string, patch: Partial<ComponentRecord>) => void;
  addInteractionTarget: (screenId: string) => string | null;
  addTransition: (screenId: string, targetId?: string) => string | null;
  updateScreen: (screenId: string, patch: Partial<ScreenDefinition>) => void;
  archiveScreen: (screenId: string) => void;
  deleteScreen: (screenId: string) => void;
  maskScreenChrome: (screenId: string, masked?: boolean) => void;
  updateBoard: (boardId: string, patch: Partial<PresentationBoard>) => void;
  addBoardSheet: (screenId: string, boardId?: string) => void;
  removeBoardSheet: (screenId: string, boardId?: string) => void;
  reorderBoardSheet: (screenId: string, direction: -1 | 1, boardId?: string) => void;
  selectStageScreen: (screenId: string, boardId?: string) => void;
  setImmersive: (immersive: boolean) => void;
  navigateRuntime: (screenId: string, mutation?: StateMutation | null) => void;
  repairTransition: (transitionId: string, targetScreenId: string) => void;
  createFlow: () => string | null;
  addFlowStep: (flowId: string) => string | null;
  addCheckpoint: (flowId: string) => string | null;
  duplicateFlow: (flowId: string) => string | null;
  archiveFlow: (flowId: string) => void;
  reorderFlowStep: (stepId: string, direction: -1 | 1) => void;
  runFlow: (flowId?: string) => void;
  pauseFlow: () => void;
  resumeFlow: () => void;
  stopFlow: () => void;
  addRepairNote: (findingId: string, text: string) => string;
  setFindingInspecting: (findingId: string) => void;
  acceptKnownLimitation: (findingId: string) => void;
  markReadyForRetest: (findingId: string) => void;
  retestFinding: (findingId: string) => void;
  runQA: (flowId?: string | null) => void;
  pauseQA: () => void;
  stopQA: () => void;
  setTestState: (testState: TestStateId) => void;
  setAssistantState: (assistantState: DeviceStageState['assistantState']) => void;
  setPermissionState: (permissionState: DeviceStageState['permissionState']) => void;
  approveCheckpoint: (checkpointId: string) => void;
  dismissToast: () => void;
  resetDemo: () => Promise<void>;
}

const DeviceStageContext = createContext<DeviceStageContextValue | null>(null);

export function parseHashRoute(hash = typeof window !== 'undefined' ? window.location.hash : '#/projects'): AppRoute {
  const rawHash = hash || '#/projects';
  const rawPath = rawHash.replace(/^#/, '') || '/projects';
  const [pathnamePart, queryPart = ''] = rawPath.split('?');
  const pathname = pathnamePart.startsWith('/') ? pathnamePart : `/${pathnamePart}`;
  const segments = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const section = PRIMARY_ROUTES.has(segments[0]) ? (segments[0] as AppRoute['section']) : 'projects';
  const query: Record<string, string> = {};
  new URLSearchParams(queryPart).forEach((value, key) => {
    query[key] = value;
  });
  const params: AppRoute['params'] = {};

  if (section === 'projects' && segments[1]) params.projectId = segments[1];
  if (section === 'screens' && segments[1]) params.screenId = segments[1];
  if (section === 'flows' && segments[1]) params.flowId = segments[1];
  if (section === 'stage' && segments[1]) params.boardId = segments[1];
  if (section === 'qa') {
    if (segments[1] === 'findings' && segments[2]) params.findingId = segments[2];
    else if (segments[1] === 'checkpoints' && segments[2]) params.checkpointId = segments[2];
    else if (segments[1]) params.findingId = segments[1];
  }
  if (section === 'exports' && segments[1]) params.exportId = segments[1];

  return { pathname: PRIMARY_ROUTES.has(segments[0]) ? pathname : '/projects', section, params, query, rawHash: `#${rawPath}` };
}

export function appReducer(state: DeviceStageState, action: AppAction): DeviceStageState {
  switch (action.type) {
    case 'HYDRATE': {
      const seed = createSeededState();
      const restored = action.state.schemaVersion === DEVICE_STAGE_SCHEMA_VERSION ? action.state : seed;
      const routeWorkspaceId =
        action.route.params.projectId
        ?? restored.screens.find((screen) => screen.id === action.route.params.screenId)?.workspaceId
        ?? restored.flows.find((flow) => flow.id === action.route.params.flowId)?.workspaceId
        ?? restored.boards.find((board) => board.id === action.route.params.boardId)?.workspaceId
        ?? restored.findings.find((finding) => finding.id === action.route.params.findingId)?.workspaceId
        ?? restored.currentWorkspaceId;
      return {
        ...seed,
        ...restored,
        route: action.route,
        currentWorkspaceId: restored.workspaces.some((workspace) => workspace.id === routeWorkspaceId)
          ? routeWorkspaceId
          : restored.currentWorkspaceId,
        hydrated: true,
        offline: typeof navigator !== 'undefined' ? !navigator.onLine : restored.offline,
        persistence: {
          driver: action.driver,
          state: action.error ? 'failed' : 'ready',
          error: action.error,
          lastSavedAt: restored.persistence?.lastSavedAt ?? null,
        },
        toast: action.error
          ? { id: createId('toast'), tone: 'warning', message: 'Local recovery is limited. Seeded work remains available.' }
          : null,
      };
    }
    case 'SET_ROUTE': {
      const workspaceId =
        action.route.params.projectId
        ?? state.screens.find((screen) => screen.id === action.route.params.screenId)?.workspaceId
        ?? state.flows.find((flow) => flow.id === action.route.params.flowId)?.workspaceId
        ?? state.boards.find((board) => board.id === action.route.params.boardId)?.workspaceId
        ?? state.findings.find((finding) => finding.id === action.route.params.findingId)?.workspaceId
        ?? state.currentWorkspaceId;
      const validWorkspaceId = workspaceId && state.workspaces.some((workspace) => workspace.id === workspaceId)
        ? workspaceId
        : state.currentWorkspaceId;
      return {
        ...state,
        route: action.route,
        currentWorkspaceId: validWorkspaceId,
        workspaces: state.workspaces.map((workspace) =>
          workspace.id === validWorkspaceId ? { ...workspace, lastOpenedRoute: action.route.pathname } : workspace,
        ),
      };
    }
    case 'SET_CURRENT_WORKSPACE': {
      const workspace = state.workspaces.find((item) => item.id === action.workspaceId);
      if (!workspace) return state;
      return { ...state, currentWorkspaceId: workspace.id };
    }
    case 'SET_CURRENT_SCREEN': {
      const screen = state.screens.find((item) => item.id === action.screenId);
      if (!screen) return state;
      return changed(
        state,
        {
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === screen.workspaceId ? { ...workspace, currentScreenId: screen.id } : workspace,
          ),
          boards: state.boards.map((board) =>
            board.workspaceId === screen.workspaceId ? { ...board, activeDeviceScreenId: screen.id } : board,
          ),
        },
        screen.workspaceId,
      );
    }
    case 'PATCH_SHARED_STATE': {
      if (!state.workspaces.some((workspace) => workspace.id === action.workspaceId)) return state;
      return changed(
        state,
        {
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.workspaceId
              ? { ...workspace, sharedAppState: { ...workspace.sharedAppState, ...action.patch } }
              : workspace,
          ),
          runtimeSessions: state.runtimeSessions.map((runtime) =>
            runtime.workspaceId === action.workspaceId
              ? { ...runtime, sharedAppState: { ...runtime.sharedAppState, ...action.patch } }
              : runtime,
          ),
        },
        action.workspaceId,
      );
    }
    case 'UPDATE_DEVICE_PROFILE': {
      const device = state.deviceProfiles.find((item) => item.id === action.deviceProfileId);
      const workspace = state.workspaces.find((item) => item.id === action.workspaceId);
      if (!device || !workspace) return state;
      const matchingChrome = state.chromeProfiles.find((chrome) => chrome.deviceProfileId === device.id);
      return changed(
        state,
        {
          workspaces: state.workspaces.map((item) =>
            item.id === workspace.id
              ? {
                  ...item,
                  deviceProfileId: device.id,
                  chromeProfileId: matchingChrome?.id ?? item.chromeProfileId,
                  presentationPreferences: { ...item.presentationPreferences, displayScale: device.displayScale },
                }
              : item,
          ),
        },
        workspace.id,
      );
    }
    case 'UPDATE_DEVICE':
      return changed(state, { deviceProfiles: state.deviceProfiles.map((device) => (device.id === action.deviceId ? { ...device, ...action.patch, id: device.id } : device)) });
    case 'UPDATE_CHROME': {
      const chrome = state.chromeProfiles.find((item) => item.id === action.chromeId);
      if (!chrome) return state;
      const workspaceId = state.workspaces.find((workspace) => workspace.chromeProfileId === chrome.id)?.id;
      return changed(
        state,
        { chromeProfiles: state.chromeProfiles.map((item) => (item.id === chrome.id ? { ...item, ...action.patch, id: item.id } : item)) },
        workspaceId,
      );
    }
    case 'UPDATE_PREFERENCE':
      return changed(
        state,
        {
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.workspaceId
              ? { ...workspace, presentationPreferences: { ...workspace.presentationPreferences, [action.key]: action.value } }
              : workspace,
          ),
        },
        action.workspaceId,
      );
    case 'CREATE_WORKSPACE':
      return changed(state, { workspaces: [...state.workspaces, action.workspace], currentWorkspaceId: action.workspace.id }, action.workspace.id);
    case 'DUPLICATE_WORKSPACE':
      return duplicateWorkspaceState(state, action.sourceId, action.newId, action.name, action.now);
    case 'ARCHIVE_WORKSPACE':
      return changed(
        state,
        {
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.workspaceId ? { ...workspace, state: 'archived', archivedAt: nowISO() } : workspace,
          ),
        },
        action.workspaceId,
      );
    case 'DELETE_WORKSPACE':
      return deleteWorkspaceState(state, action.workspaceId);
    case 'UPSERT_SCREEN': {
      const exists = state.screens.some((screen) => screen.id === action.screen.id);
      return changed(
        state,
        {
          screens: exists ? state.screens.map((screen) => (screen.id === action.screen.id ? action.screen : screen)) : [...state.screens, action.screen],
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.screen.workspaceId && !workspace.screenIds.includes(action.screen.id)
              ? { ...workspace, screenIds: [...workspace.screenIds, action.screen.id], currentScreenId: action.screen.id }
              : workspace,
          ),
        },
        action.screen.workspaceId,
      );
    }
    case 'ADD_COMPONENT': {
      const screen = state.screens.find((item) => item.id === action.component.screenId);
      if (!screen || state.components.some((component) => component.id === action.component.id)) return state;
      return changed(
        state,
        {
          components: [...state.components, action.component],
          screens: state.screens.map((item) =>
            item.id === screen.id
              ? { ...item, componentIds: [...item.componentIds, action.component.id], updatedAt: nowISO() }
              : item,
          ),
        },
        screen.workspaceId,
      );
    }
    case 'UPDATE_COMPONENT': {
      const component = state.components.find((item) => item.id === action.componentId);
      const screen = state.screens.find((item) => item.id === component?.screenId);
      if (!component || !screen) return state;
      const nextComponent = { ...component, ...action.patch, id: component.id, screenId: component.screenId };
      return changed(
        state,
        {
          components: state.components.map((item) => (item.id === component.id ? nextComponent : item)),
          interactionTargets: state.interactionTargets.map((target) =>
            target.componentId === component.id && action.patch.bounds
              ? {
                  ...target,
                  bounds: { ...action.patch.bounds },
                  status:
                    action.patch.bounds.width < 44 || action.patch.bounds.height < 44
                      ? 'undersized'
                      : target.transitionId || target.stateMutation
                        ? 'mapped'
                        : 'missing_destination',
                }
              : target,
          ),
        },
        screen.workspaceId,
      );
    }
    case 'ADD_INTERACTION_TARGET': {
      const screen = state.screens.find((item) => item.id === action.target.screenId);
      if (!screen || state.interactionTargets.some((target) => target.id === action.target.id)) return state;
      const components = action.component && !state.components.some((component) => component.id === action.component?.id)
        ? [...state.components, action.component]
        : state.components.map((component) =>
            component.id === action.target.componentId ? { ...component, interactionTargetId: action.target.id, displayOnly: false } : component,
          );
      const componentIds = action.component && !screen.componentIds.includes(action.component.id)
        ? [...screen.componentIds, action.component.id]
        : screen.componentIds;
      return changed(
        state,
        {
          components,
          interactionTargets: [...state.interactionTargets, action.target],
          screens: state.screens.map((item) =>
            item.id === screen.id
              ? {
                  ...item,
                  componentIds,
                  interactionTargetIds: [...item.interactionTargetIds, action.target.id],
                  status: item.status === 'ready' ? 'behavior_incomplete' : item.status,
                  updatedAt: nowISO(),
                }
              : item,
          ),
        },
        screen.workspaceId,
      );
    }
    case 'ADD_TRANSITION': {
      if (state.transitions.some((transition) => transition.id === action.transition.id)) return state;
      return changed(
        state,
        {
          transitions: [...state.transitions, action.transition],
          interactionTargets: state.interactionTargets.map((target) =>
            target.id === action.interactionId
              ? { ...target, transitionId: action.transition.id, status: 'mapped' }
              : target,
          ),
          screens: state.screens.map((screen) =>
            screen.id === action.transition.sourceScreenId
              ? { ...screen, status: screen.status === 'route_incomplete' || screen.status === 'behavior_incomplete' ? 'ready' : screen.status, updatedAt: nowISO() }
              : screen,
          ),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.transition.workspaceId
              ? { ...workspace, transitionIds: [...workspace.transitionIds, action.transition.id] }
              : workspace,
          ),
        },
        action.transition.workspaceId,
      );
    }
    case 'UPDATE_SCREEN': {
      const screen = state.screens.find((item) => item.id === action.screenId);
      if (!screen) return state;
      return changed(
        state,
        { screens: state.screens.map((item) => (item.id === screen.id ? { ...item, ...action.patch, id: item.id, updatedAt: nowISO() } : item)) },
        screen.workspaceId,
      );
    }
    case 'ARCHIVE_SCREEN': {
      const screen = state.screens.find((item) => item.id === action.screenId);
      if (!screen) return state;
      return changed(state, { screens: state.screens.map((item) => (item.id === screen.id ? { ...item, status: 'archived', updatedAt: nowISO() } : item)) }, screen.workspaceId);
    }
    case 'DELETE_SCREEN':
      return deleteScreenState(state, action.screenId);
    case 'MASK_SCREEN_CHROME': {
      const screen = state.screens.find((item) => item.id === action.screenId);
      if (!screen) return state;
      const timelineFindings = new Set(['duplicate_status_bar', 'inconsistent_time']);
      return changed(
        state,
        {
          screens: state.screens.map((item) =>
            item.id === screen.id
              ? {
                  ...item,
                  chromeMasked: action.masked,
                  status: action.masked ? 'ready' : item.includesSystemChrome ? 'chrome_conflict' : item.status,
                  updatedAt: nowISO(),
                }
              : item,
          ),
          findings: state.findings.map((finding) =>
            finding.screenId === screen.id && timelineFindings.has(finding.type) && action.masked
              ? { ...finding, state: 'ready_for_retest' }
              : finding,
          ),
        },
        screen.workspaceId,
      );
    }
    case 'UPDATE_BOARD': {
      const board = state.boards.find((item) => item.id === action.boardId);
      if (!board) return state;
      return changed(state, { boards: state.boards.map((item) => (item.id === board.id ? { ...item, ...action.patch, id: item.id } : item)) }, board.workspaceId);
    }
    case 'ADD_BOARD_SHEET': {
      const board = state.boards.find((item) => item.id === action.boardId);
      const screen = state.screens.find((item) => item.id === action.screenId && item.workspaceId === board?.workspaceId);
      if (!board || !screen || board.screenSheetIds.includes(screen.id)) return state;
      return changed(
        state,
        { boards: state.boards.map((item) => (item.id === board.id ? { ...item, screenSheetIds: [...item.screenSheetIds, screen.id] } : item)) },
        board.workspaceId,
      );
    }
    case 'REMOVE_BOARD_SHEET': {
      const board = state.boards.find((item) => item.id === action.boardId);
      if (!board || !board.screenSheetIds.includes(action.screenId)) return state;
      return changed(
        state,
        {
          boards: state.boards.map((item) =>
            item.id === board.id
              ? {
                  ...item,
                  screenSheetIds: item.screenSheetIds.filter((id) => id !== action.screenId),
                  selectedSheetId: item.selectedSheetId === action.screenId ? null : item.selectedSheetId,
                }
              : item,
          ),
        },
        board.workspaceId,
      );
    }
    case 'REORDER_BOARD_SHEET': {
      const board = state.boards.find((item) => item.id === action.boardId);
      if (!board) return state;
      const index = board.screenSheetIds.indexOf(action.screenId);
      const nextIndex = index + action.direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= board.screenSheetIds.length) return state;
      const reordered = [...board.screenSheetIds];
      [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
      return changed(
        state,
        { boards: state.boards.map((item) => (item.id === board.id ? { ...item, screenSheetIds: reordered } : item)) },
        board.workspaceId,
      );
    }
    case 'SELECT_STAGE_SCREEN': {
      const board = state.boards.find((item) => item.id === action.boardId);
      const screen = state.screens.find((item) => item.id === action.screenId && item.workspaceId === board?.workspaceId);
      if (!board || !screen) return state;
      return changed(
        state,
        {
          boards: state.boards.map((item) =>
            item.id === board.id ? { ...item, selectedSheetId: screen.id, activeDeviceScreenId: screen.id } : item,
          ),
          runtimeSessions: state.runtimeSessions.map((runtime) =>
            runtime.boardId === board.id ? { ...runtime, currentScreenId: screen.id } : runtime,
          ),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === board.workspaceId ? { ...workspace, currentScreenId: screen.id } : workspace,
          ),
        },
        board.workspaceId,
      );
    }
    case 'SET_IMMERSIVE': {
      const runtime = state.runtimeSessions.find((item) => item.id === action.runtimeId);
      if (!runtime) return state;
      return changed(
        state,
        {
          runtimeSessions: state.runtimeSessions.map((item) =>
            item.id === runtime.id
              ? { ...item, mode: action.immersive ? 'immersive' : 'presentation', state: 'active' }
              : item,
          ),
        },
        runtime.workspaceId,
      );
    }
    case 'NAVIGATE_RUNTIME': {
      const runtime = state.runtimeSessions.find((item) => item.id === action.runtimeId);
      const screen = state.screens.find((item) => item.id === action.screenId);
      if (!runtime || !screen || screen.workspaceId !== runtime.workspaceId) return state;
      const nextSharedState = applyMutation(runtime.sharedAppState, action.mutation ?? null);
      return changed(
        state,
        {
          runtimeSessions: state.runtimeSessions.map((item) =>
            item.id === runtime.id
              ? {
                  ...item,
                  currentScreenId: screen.id,
                  navigationHistory:
                    action.addHistory === false || item.currentScreenId === screen.id
                      ? item.navigationHistory
                      : [...item.navigationHistory, screen.id],
                  sharedAppState: nextSharedState,
                }
              : item,
          ),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === runtime.workspaceId
              ? { ...workspace, currentScreenId: screen.id, sharedAppState: applyMutation(workspace.sharedAppState, action.mutation ?? null) }
              : workspace,
          ),
          boards: state.boards.map((board) =>
            board.workspaceId === runtime.workspaceId ? { ...board, activeDeviceScreenId: screen.id } : board,
          ),
        },
        runtime.workspaceId,
      );
    }
    case 'REPAIR_TRANSITION': {
      const transition = state.transitions.find((item) => item.id === action.transitionId);
      const target = state.screens.find((screen) => screen.id === action.targetScreenId);
      if (!transition || !target || transition.workspaceId !== target.workspaceId) return state;
      return changed(
        state,
        {
          transitions: state.transitions.map((item) =>
            item.id === transition.id ? { ...item, targetScreenId: target.id, status: 'valid', failureState: null } : item,
          ),
          interactionTargets: state.interactionTargets.map((interaction) =>
            interaction.transitionId === transition.id ? { ...interaction, status: 'mapped' } : interaction,
          ),
          findings: state.findings.map((finding) =>
            finding.workspaceId === transition.workspaceId && finding.type === 'broken_route'
              ? { ...finding, state: 'repair_planned' }
              : finding,
          ),
        },
        transition.workspaceId,
      );
    }
    case 'CREATE_FLOW':
      return changed(
        state,
        {
          flows: [...state.flows, action.flow],
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.flow.workspaceId ? { ...workspace, flowIds: [...workspace.flowIds, action.flow.id] } : workspace,
          ),
        },
        action.flow.workspaceId,
      );
    case 'ADD_FLOW_STEP': {
      const flow = state.flows.find((item) => item.id === action.flowId);
      if (!flow || state.flowSteps.some((step) => step.id === action.step.id)) return state;
      return changed(
        state,
        {
          flowSteps: [...state.flowSteps, action.step],
          flows: state.flows.map((item) =>
            item.id === flow.id
              ? {
                  ...item,
                  stepIds: [...item.stepIds, action.step.id],
                  expectedFinalScreenId: action.step.expectedDestination ?? item.expectedFinalScreenId,
                  state: 'draft',
                }
              : item,
          ),
        },
        flow.workspaceId,
      );
    }
    case 'ADD_CHECKPOINT': {
      const flow = state.flows.find((item) => item.id === action.flowId);
      if (!flow || state.checkpoints.some((checkpoint) => checkpoint.id === action.checkpoint.id)) return state;
      return changed(
        state,
        {
          checkpoints: [...state.checkpoints, action.checkpoint],
          flows: state.flows.map((item) =>
            item.id === flow.id ? { ...item, checkpointIds: [...item.checkpointIds, action.checkpoint.id], state: 'draft' } : item,
          ),
        },
        flow.workspaceId,
      );
    }
    case 'DUPLICATE_FLOW':
      return duplicateFlowState(state, action.flowId, action.newFlowId, action.now);
    case 'ARCHIVE_FLOW': {
      const flow = state.flows.find((item) => item.id === action.flowId);
      if (!flow) return state;
      return changed(
        state,
        { flows: state.flows.map((item) => (item.id === flow.id ? { ...item, state: 'archived' } : item)) },
        flow.workspaceId,
      );
    }
    case 'REORDER_FLOW_STEP': {
      const step = state.flowSteps.find((item) => item.id === action.stepId);
      const flow = state.flows.find((item) => item.id === step?.flowId);
      if (!step || !flow) return state;
      const ordered = state.flowSteps.filter((item) => flow.stepIds.includes(item.id)).sort((a, b) => a.order - b.order);
      const index = ordered.findIndex((item) => item.id === step.id);
      const nextIndex = index + action.direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return state;
      [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
      const orderById = new Map(ordered.map((item, itemIndex) => [item.id, itemIndex + 1]));
      return changed(
        state,
        {
          flowSteps: state.flowSteps.map((item) => (orderById.has(item.id) ? { ...item, order: orderById.get(item.id)! } : item)),
          flows: state.flows.map((item) => (item.id === flow.id ? { ...item, stepIds: ordered.map((orderedStep) => orderedStep.id), state: 'draft' } : item)),
        },
        flow.workspaceId,
      );
    }
    case 'FLOW_START': {
      const flow = state.flows.find((item) => item.id === action.flowId);
      if (!flow) return state;
      const runtime = runtimeForWorkspace(state, flow.workspaceId);
      return changed(
        state,
        {
          playback: { flowId: flow.id, runId: action.runId, position: 0, state: 'running', error: null },
          flows: state.flows.map((item) => (item.id === flow.id ? { ...item, state: 'running', lastRunId: action.runId } : item)),
          runtimeSessions: state.runtimeSessions.map((item) =>
            item.id === runtime?.id
              ? { ...item, mode: 'flow_playback', state: 'active', currentScreenId: flow.startScreenId, playbackPosition: 0 }
              : item,
          ),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === flow.workspaceId ? { ...workspace, currentScreenId: flow.startScreenId, state: 'testing' } : workspace,
          ),
        },
        flow.workspaceId,
      );
    }
    case 'FLOW_STEP': {
      const flow = state.flows.find((item) => item.id === action.flowId);
      const runtime = flow ? runtimeForWorkspace(state, flow.workspaceId) : null;
      if (!flow || !runtime || action.transition.status === 'broken_destination' || action.transition.status === 'failed') {
        return { ...state, playback: { ...state.playback, state: 'failed', error: 'A stored transition has a broken destination.' } };
      }
      const screenId = action.step.expectedDestination ?? action.transition.targetScreenId;
      return changed(
        state,
        {
          playback: { ...state.playback, position: action.step.order, state: 'running', error: null },
          runtimeSessions: state.runtimeSessions.map((item) =>
            item.id === runtime.id
              ? {
                  ...item,
                  currentScreenId: screenId,
                  navigationHistory: item.navigationHistory.at(-1) === screenId ? item.navigationHistory : [...item.navigationHistory, screenId],
                  sharedAppState: applyMutation(item.sharedAppState, action.transition.stateMutation),
                  playbackPosition: action.step.order,
                }
              : item,
          ),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === flow.workspaceId
              ? { ...workspace, currentScreenId: screenId, sharedAppState: applyMutation(workspace.sharedAppState, action.transition.stateMutation) }
              : workspace,
          ),
          boards: state.boards.map((board) =>
            board.workspaceId === flow.workspaceId ? { ...board, activeDeviceScreenId: screenId } : board,
          ),
        },
        flow.workspaceId,
      );
    }
    case 'FLOW_PAUSE':
      return {
        ...state,
        playback: { ...state.playback, state: 'paused' },
        runtimeSessions: state.runtimeSessions.map((runtime) =>
          runtime.mode === 'flow_playback' ? { ...runtime, state: 'paused' } : runtime,
        ),
      };
    case 'FLOW_RESUME':
      return {
        ...state,
        playback: { ...state.playback, state: 'running', error: null },
        runtimeSessions: state.runtimeSessions.map((runtime) =>
          runtime.mode === 'flow_playback' ? { ...runtime, state: 'active' } : runtime,
        ),
      };
    case 'FLOW_STOP':
      return {
        ...state,
        playback: { ...state.playback, state: 'interrupted', error: action.reason ?? null },
        flows: state.flows.map((flow) => (flow.id === state.playback.flowId ? { ...flow, state: 'interrupted' } : flow)),
        runtimeSessions: state.runtimeSessions.map((runtime) =>
          runtime.mode === 'flow_playback' ? { ...runtime, mode: 'presentation', state: 'interrupted' } : runtime,
        ),
      };
    case 'FLOW_FINISH': {
      const flow = state.flows.find((item) => item.id === state.playback.flowId);
      const runtime = flow ? runtimeForWorkspace(state, flow.workspaceId) : null;
      return changed(
        state,
        {
          playback: { ...state.playback, state: action.passed ? 'passed' : 'failed', error: action.error ?? null },
          flows: state.flows.map((item) =>
            item.id === flow?.id ? { ...item, state: action.passed ? 'passed' : 'failed' } : item,
          ),
          runtimeSessions: state.runtimeSessions.map((session) =>
            session.id === runtime?.id
              ? { ...session, mode: 'presentation', state: action.passed ? 'completed' : 'failed' }
              : session,
          ),
          checkpoints: state.checkpoints.map((checkpoint) => {
            if (!flow || checkpoint.flowId !== flow.id || !action.passed) return checkpoint;
            const routeVisited = Boolean(runtime?.navigationHistory.includes(checkpoint.screenId));
            const currentResult = checkpoint.kind === 'behavior'
              ? routeVisited
              : routeVisited && checkpoint.evidenceIds.length > 0;
            return { ...checkpoint, lastResult: currentResult ? 'passed' : 'failed' };
          }),
        },
        flow?.workspaceId,
      );
    }
    case 'ADD_REPAIR_NOTE': {
      const finding = state.findings.find((item) => item.id === action.note.findingId);
      if (!finding) return state;
      return changed(
        state,
        {
          repairNotes: [...state.repairNotes, action.note],
          findings: state.findings.map((item) =>
            item.id === finding.id
              ? { ...item, repairNoteIds: [...item.repairNoteIds, action.note.id], state: 'repair_planned' }
              : item,
          ),
        },
        finding.workspaceId,
      );
    }
    case 'SET_FINDING_INSPECTING': {
      const finding = state.findings.find((item) => item.id === action.findingId);
      if (!finding || ['passed', 'accepted_limitation', 'superseded'].includes(finding.state)) return state;
      return changed(
        state,
        { findings: state.findings.map((item) => (item.id === finding.id ? { ...item, state: 'inspecting' } : item)) },
        finding.workspaceId,
      );
    }
    case 'ACCEPT_KNOWN_LIMITATION': {
      const finding = state.findings.find((item) => item.id === action.findingId);
      if (!finding || finding.severity === 'P0') {
        return {
          ...state,
          toast: { id: createId('toast'), tone: 'warning', message: 'P0 findings cannot be accepted as a known limitation.' },
        };
      }
      return changed(
        state,
        {
          findings: state.findings.map((item) =>
            item.id === finding.id ? { ...item, state: 'accepted_limitation', resolvedAt: nowISO() } : item,
          ),
        },
        finding.workspaceId,
      );
    }
    case 'MARK_READY_FOR_RETEST': {
      const finding = state.findings.find((item) => item.id === action.findingId);
      if (!finding) return state;
      if (finding.repairNoteIds.length === 0) {
        return {
          ...state,
          toast: { id: createId('toast'), tone: 'warning', message: 'Add a repair note before marking this finding ready for retest.' },
        };
      }
      return changed(
        state,
        { findings: state.findings.map((item) => (item.id === finding.id ? { ...item, state: 'ready_for_retest' } : item)) },
        finding.workspaceId,
      );
    }
    case 'START_RETEST': {
      const finding = state.findings.find((item) => item.id === action.findingId);
      if (!finding || !['ready_for_retest', 'failed', 'repair_planned'].includes(finding.state)) return state;
      return changed(
        state,
        {
          qaRuns: [...state.qaRuns, action.run],
          findings: state.findings.map((item) => (item.id === finding.id ? { ...item, state: 'retesting' } : item)),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === finding.workspaceId && !workspace.qaRunIds.includes(action.run.id)
              ? { ...workspace, qaRunIds: [...workspace.qaRunIds, action.run.id] }
              : workspace,
          ),
        },
        finding.workspaceId,
      );
    }
    case 'COMPLETE_RETEST': {
      const finding = state.findings.find((item) => item.id === action.result.findingId);
      const run = state.qaRuns.find((item) => item.id === action.result.qaRunId);
      if (!finding || run?.state === 'interrupted') return state;
      return changed(
        state,
        {
          retestResults: [...state.retestResults, action.result],
          findings: state.findings.map((item) =>
            item.id === finding.id
              ? {
                  ...item,
                  state: action.result.state,
                  resolvedAt: action.result.state === 'passed' ? action.result.createdAt : null,
                }
              : item,
          ),
          qaRuns: state.qaRuns.map((run) =>
            run.id === action.result.qaRunId
              ? { ...run, state: action.runState, completedAt: action.result.createdAt }
              : run,
          ),
        },
        finding.workspaceId,
      );
    }
    case 'START_QA': {
      if (state.qaRuns.some((run) => run.workspaceId === action.run.workspaceId && ['queued', 'preparing', 'running'].includes(run.state))) return state;
      return changed(
        state,
        {
          qaRuns: [...state.qaRuns, action.run],
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === action.run.workspaceId
              ? { ...workspace, qaRunIds: [...workspace.qaRunIds, action.run.id], state: 'testing' }
              : workspace,
          ),
        },
        action.run.workspaceId,
      );
    }
    case 'INTERRUPT_QA': {
      const active = [...state.qaRuns]
        .filter((run) => run.workspaceId === action.workspaceId && ['queued', 'preparing', 'running'].includes(run.state))
        .sort((left, right) => right.startedAt.localeCompare(left.startedAt))[0];
      if (!active) return state;
      return changed(
        state,
        {
          qaRuns: state.qaRuns.map((run) =>
            run.id === active.id
              ? { ...run, state: 'interrupted', completedAt: nowISO(), consoleResults: [...run.consoleResults, action.reason] }
              : run,
          ),
          findings: state.findings.map((finding) =>
            active.findingIds.includes(finding.id) && finding.state === 'retesting'
              ? { ...finding, state: 'ready_for_retest' }
              : finding,
          ),
        },
        action.workspaceId,
      );
    }
    case 'COMPLETE_QA': {
      const run = state.qaRuns.find((item) => item.id === action.runId);
      if (!run || run.state === 'interrupted') return state;
      const failed = action.results.filter((result) => !result.passed);
      const completedAt = nowISO();
      return changed(
        state,
        {
          qaRuns: state.qaRuns.map((item) =>
            item.id === run.id
              ? {
                  ...item,
                  state: failed.length === 0 ? 'passed' : failed.length === action.results.length ? 'failed' : 'partially_passed',
                  completedAt,
                  findingIds: action.results.filter((result) => !result.passed).map((result) => result.findingId),
                }
              : item,
          ),
          findings: state.findings.map((finding) => {
            const result = action.results.find((item) => item.findingId === finding.id);
            if (!result || finding.state === 'accepted_limitation') return finding;
            return { ...finding, state: result.passed ? 'passed' : 'failed', resolvedAt: result.passed ? completedAt : null };
          }),
          workspaces: state.workspaces.map((workspace) =>
            workspace.id === run.workspaceId
              ? { ...workspace, state: failed.some((result) => state.findings.find((finding) => finding.id === result.findingId)?.severity === 'P0') ? 'repair_required' : failed.length ? 'testing' : 'ready_for_review' }
              : workspace,
          ),
        },
        run.workspaceId,
      );
    }
    case 'APPROVE_CHECKPOINT': {
      const checkpoint = state.checkpoints.find((item) => item.id === action.checkpointId);
      const flow = state.flows.find((item) => item.id === checkpoint?.flowId);
      if (!checkpoint || !flow || checkpoint.lastResult !== 'passed') {
        return {
          ...state,
          toast: { id: createId('toast'), tone: 'warning', message: 'A checkpoint can be approved only after its current test passes.' },
        };
      }
      return changed(
        state,
        {
          checkpoints: state.checkpoints.map((item) =>
            item.id === checkpoint.id ? { ...item, approved: true, approvedAt: nowISO() } : item,
          ),
        },
        flow.workspaceId,
      );
    }
    case 'SET_TEST_STATE':
      return {
        ...state,
        testState: action.testState,
        offline:
          action.testState === 'offline_mode'
            ? true
            : state.testState === 'offline_mode'
              ? typeof navigator !== 'undefined' && !navigator.onLine
              : state.offline,
      };
    case 'SET_ASSISTANT_STATE':
      return { ...state, assistantState: action.assistantState };
    case 'SET_PERMISSION_STATE':
      return { ...state, permissionState: action.permissionState };
    case 'SET_OFFLINE':
      return { ...state, offline: action.offline, testState: action.offline ? 'offline_mode' : state.testState === 'offline_mode' ? 'default' : state.testState };
    case 'PERSISTENCE_SAVING':
      return {
        ...state,
        persistence: { ...state.persistence, state: 'saving', error: null },
        workspaces: state.workspaces.map((workspace) => (workspace.saveState === 'unsaved' ? { ...workspace, saveState: 'saving' } : workspace)),
      };
    case 'PERSISTENCE_SAVED':
      return {
        ...state,
        persistence: { driver: action.driver, state: 'ready', error: null, lastSavedAt: action.savedAt },
        workspaces: state.workspaces.map((workspace) =>
          workspace.saveState === 'saving' || workspace.saveState === 'unsaved' ? { ...workspace, saveState: 'saved' } : workspace,
        ),
      };
    case 'PERSISTENCE_FAILED':
      return {
        ...state,
        persistence: { ...state.persistence, state: 'failed', error: action.error },
        workspaces: state.workspaces.map((workspace) =>
          workspace.saveState === 'saving' || workspace.saveState === 'unsaved' ? { ...workspace, saveState: 'failed' } : workspace,
        ),
        toast: { id: createId('toast'), tone: 'danger', message: 'Local save failed. Keep this tab open and export a review manifest.' },
      };
    case 'DISMISS_TOAST':
      return { ...state, toast: null };
    case 'RESET_DEMO':
      return { ...action.state, hydrated: true, route: action.route };
    default:
      return state;
  }
}

export function AppProvider({ children }: PropsWithChildren) {
  const [state, dispatch] = useReducer(appReducer, undefined, createSeededState);
  const stateRef = useRef(state);
  const timersRef = useRef<Set<number>>(new Set());
  const flowTokenRef = useRef(0);
  stateRef.current = state;

  useEffect(() => {
    let cancelled = false;
    void loadDeviceStageSnapshot().then((result) => {
      if (cancelled) return;
      const preferences = loadSmallPreferences();
      const restored = normalizeRestoredState(result.state ?? createSeededState(), preferences);
      const restoredRoute = window.location.hash
        ? parseHashRoute()
        : parseHashRoute(`#${preferences.lastRoute || restored.workspaces.find((workspace) => workspace.id === restored.currentWorkspaceId)?.lastOpenedRoute || '/projects'}`);
      if (!window.location.hash && restoredRoute.pathname !== '/projects') {
        window.history.replaceState(null, '', restoredRoute.rawHash);
      }
      dispatch({ type: 'HYDRATE', state: restored, route: restoredRoute, driver: result.driver, error: result.error });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => dispatch({ type: 'SET_ROUTE', route: parseHashRoute() });
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const goOffline = () => dispatch({ type: 'SET_OFFLINE', offline: true });
    const goOnline = () => dispatch({ type: 'SET_OFFLINE', offline: false });
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  useEffect(() => {
    const warnUnsaved = (event: BeforeUnloadEvent) => {
      if (!state.workspaces.some((workspace) => workspace.saveState === 'unsaved' || workspace.saveState === 'saving')) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnUnsaved);
    return () => window.removeEventListener('beforeunload', warnUnsaved);
  }, [state.workspaces]);

  useEffect(() => {
    if (!state.hydrated || state.revision === 0) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'PERSISTENCE_SAVING' });
      const savedAt = nowISO();
      const snapshot: DeviceStageState = {
        ...stateRef.current,
        workspaces: stateRef.current.workspaces.map((workspace) => ({ ...workspace, saveState: 'saved' })),
        persistence: { ...stateRef.current.persistence, state: 'ready', error: null, lastSavedAt: savedAt },
        toast: null,
      };
      void saveDeviceStageSnapshot(snapshot)
        .then((driver) => dispatch({ type: 'PERSISTENCE_SAVED', driver, savedAt }))
        .catch((error) => dispatch({ type: 'PERSISTENCE_FAILED', error: error instanceof Error ? error.message : String(error) }));
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [state.hydrated, state.revision]);

  useEffect(() => {
    const workspace = state.workspaces.find((item) => item.id === state.currentWorkspaceId);
    if (!workspace) return;
    saveSmallPreferences({
      reducedMotion: workspace.presentationPreferences.reducedMotion,
      displayScale: workspace.presentationPreferences.displayScale,
      lastRoute: state.route.pathname,
    });
  }, [state.currentWorkspaceId, state.route.pathname, state.workspaces]);

  useEffect(
    () => () => {
      flowTokenRef.current += 1;
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current.clear();
    },
    [],
  );

  const navigate = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const nextHash = `#${normalized}`;
    dispatch({ type: 'SET_ROUTE', route: parseHashRoute(nextHash) });
    if (window.location.hash !== nextHash) window.location.hash = normalized;
  }, []);

  const currentWorkspace = useMemo(
    () => state.workspaces.find((workspace) => workspace.id === state.currentWorkspaceId) ?? null,
    [state.currentWorkspaceId, state.workspaces],
  );
  const currentDeviceProfile = useMemo(
    () => state.deviceProfiles.find((device) => device.id === currentWorkspace?.deviceProfileId) ?? null,
    [currentWorkspace?.deviceProfileId, state.deviceProfiles],
  );
  const currentChromeProfile = useMemo(
    () => state.chromeProfiles.find((chrome) => chrome.id === currentWorkspace?.chromeProfileId) ?? null,
    [currentWorkspace?.chromeProfileId, state.chromeProfiles],
  );
  const workspaceScreens = useMemo(
    () => state.screens.filter((screen) => screen.workspaceId === currentWorkspace?.id && screen.status !== 'archived'),
    [currentWorkspace?.id, state.screens],
  );
  const currentScreen = useMemo(() => {
    const id = state.route.params.screenId ?? currentWorkspace?.currentScreenId;
    return state.screens.find((screen) => screen.id === id) ?? null;
  }, [currentWorkspace?.currentScreenId, state.route.params.screenId, state.screens]);
  const currentFlow = useMemo(() => {
    const id = state.route.params.flowId ?? currentWorkspace?.flowIds[0];
    return state.flows.find((flow) => flow.id === id) ?? null;
  }, [currentWorkspace?.flowIds, state.flows, state.route.params.flowId]);
  const currentBoard = useMemo(() => {
    const id = state.route.params.boardId ?? currentWorkspace?.boardIds[0];
    return state.boards.find((board) => board.id === id) ?? null;
  }, [currentWorkspace?.boardIds, state.boards, state.route.params.boardId]);
  const currentRuntime = useMemo(
    () => state.runtimeSessions.find((runtime) => runtime.workspaceId === currentWorkspace?.id) ?? null,
    [currentWorkspace?.id, state.runtimeSessions],
  );
  const workspaceFindings = useMemo(
    () => state.findings.filter((finding) => finding.workspaceId === currentWorkspace?.id),
    [currentWorkspace?.id, state.findings],
  );

  const setCurrentWorkspace = useCallback((workspaceId: string) => dispatch({ type: 'SET_CURRENT_WORKSPACE', workspaceId }), []);
  const setCurrentScreen = useCallback((screenId: string) => dispatch({ type: 'SET_CURRENT_SCREEN', screenId }), []);
  const patchSharedState = useCallback(
    (patch: Record<string, unknown>) => {
      if (currentWorkspace) dispatch({ type: 'PATCH_SHARED_STATE', workspaceId: currentWorkspace.id, patch });
    },
    [currentWorkspace],
  );
  const updateDeviceProfile = useCallback(
    (deviceProfileId: string) => {
      if (currentWorkspace) dispatch({ type: 'UPDATE_DEVICE_PROFILE', workspaceId: currentWorkspace.id, deviceProfileId });
    },
    [currentWorkspace],
  );
  const updateDevice = useCallback((deviceId: string, patch: Partial<DeviceProfile>) => dispatch({ type: 'UPDATE_DEVICE', deviceId, patch }), []);
  const updateChrome = useCallback(
    (patch: Partial<SystemChromeProfile>) => {
      if (currentChromeProfile) dispatch({ type: 'UPDATE_CHROME', chromeId: currentChromeProfile.id, patch });
    },
    [currentChromeProfile],
  );
  const updatePreference = useCallback(
    (key: keyof PrototypeWorkspace['presentationPreferences'], value: boolean | number) => {
      if (currentWorkspace) dispatch({ type: 'UPDATE_PREFERENCE', workspaceId: currentWorkspace.id, key, value });
    },
    [currentWorkspace],
  );

  const createWorkspace = useCallback(
    (input: CreateWorkspaceInput) => {
      const now = nowISO();
      const id = createId('workspace');
      const deviceProfileId = input.deviceProfileId ?? stateRef.current.deviceProfiles[0]?.id ?? '';
      const chromeProfileId = stateRef.current.chromeProfiles.find((chrome) => chrome.deviceProfileId === deviceProfileId)?.id ?? '';
      const workspace: PrototypeWorkspace = {
        id,
        name: input.name.trim() || 'Untitled prototype workspace',
        productLabel: input.productLabel?.trim() || 'Local mobile prototype',
        purpose: input.purpose?.trim() || 'Compose, present, and validate a shared mobile runtime.',
        deviceProfileId,
        chromeProfileId,
        screenIds: [],
        transitionIds: [],
        flowIds: [],
        boardIds: [],
        qaRunIds: [],
        currentScreenId: null,
        sharedAppState: {},
        presentationPreferences: {
          displayScale: stateRef.current.deviceProfiles.find((device) => device.id === deviceProfileId)?.displayScale ?? 0.72,
          showSafeAreas: false,
          showSystemChrome: true,
          showRouteLabels: true,
          reducedMotion: false,
          cleanPresentation: false,
        },
        lastOpenedRoute: `/projects/${id}`,
        state: 'draft',
        saveState: 'unsaved',
        createdAt: now,
        updatedAt: now,
        fictional: true,
      };
      dispatch({ type: 'CREATE_WORKSPACE', workspace });
      navigate(`/projects/${id}`);
      return id;
    },
    [navigate],
  );

  const duplicateWorkspace = useCallback(
    (workspaceId = currentWorkspace?.id) => {
      const source = stateRef.current.workspaces.find((workspace) => workspace.id === workspaceId);
      if (!source) return null;
      const id = createId('workspace-copy');
      dispatch({ type: 'DUPLICATE_WORKSPACE', sourceId: source.id, newId: id, name: `${source.name} Copy`, now: nowISO() });
      navigate(`/projects/${id}`);
      return id;
    },
    [currentWorkspace?.id, navigate],
  );
  const archiveWorkspace = useCallback((workspaceId = currentWorkspace?.id) => workspaceId && dispatch({ type: 'ARCHIVE_WORKSPACE', workspaceId }), [currentWorkspace?.id]);
  const deleteWorkspace = useCallback(
    (workspaceId: string) => {
      dispatch({ type: 'DELETE_WORKSPACE', workspaceId });
      if (stateRef.current.currentWorkspaceId === workspaceId) navigate('/projects');
    },
    [navigate],
  );

  const importScreen = useCallback(
    (input: ImportScreenInput) => {
      const workspace = stateRef.current.workspaces.find((item) => item.id === stateRef.current.currentWorkspaceId);
      const device = stateRef.current.deviceProfiles.find((item) => item.id === workspace?.deviceProfileId);
      if (!workspace || !device) return null;
      const id = createId('screen');
      const now = nowISO();
      const screen: ScreenDefinition = {
        id,
        workspaceId: workspace.id,
        stableName: input.stableName?.trim() || toStableName(input.title),
        routePath: input.routePath?.trim() || `/prototype/${slugify(input.title)}-${id.slice(-6)}`,
        title: input.title.trim() || 'Untitled screen',
        sourceType: input.sourceType,
        sourceReference: input.sourceReference ?? null,
        contentBounds: input.contentBounds ?? {
          x: device.leftInset,
          y: device.topInset,
          width: device.viewportWidth - device.leftInset - device.rightInset,
          height: device.viewportHeight - device.topInset - device.bottomInset,
        },
        includesDeviceFrame: input.includesDeviceFrame ?? false,
        includesSystemChrome: input.includesSystemChrome ?? false,
        chromeMasked: false,
        componentIds: [],
        interactionTargetIds: [],
        supportedStates: ['default'],
        initialState: {},
        localState: {},
        overlayIds: [],
        evidenceIds: [],
        status: input.includesDeviceFrame || input.includesSystemChrome ? 'needs_bounds_review' : 'imported',
        previewState: input.previewState,
        createdAt: now,
        updatedAt: now,
        fictional: true,
      };
      dispatch({ type: 'UPSERT_SCREEN', screen });
      return id;
    },
    [],
  );
  const addComponent = useCallback((screenId: string) => {
    const screen = stateRef.current.screens.find((item) => item.id === screenId);
    if (!screen) return null;
    const id = createId('component');
    dispatch({
      type: 'ADD_COMPONENT',
      component: {
        id,
        screenId,
        stableName: `${screen.stableName}ReviewComponent${screen.componentIds.length + 1}`,
        role: 'region',
        bounds: { x: 24, y: 120 + screen.componentIds.length * 64, width: 342, height: 56 },
        designTokenRefs: ['surface', 'border'],
        interactionTargetId: null,
        supportedStates: ['default'],
        accessibilityLabel: `${screen.title} review component ${screen.componentIds.length + 1}`,
        displayOnly: true,
        stateOwnership: 'screen_local',
        evidenceIds: [],
        fictional: true,
      },
    });
    return id;
  }, []);
  const updateComponent = useCallback(
    (componentId: string, patch: Partial<ComponentRecord>) => dispatch({ type: 'UPDATE_COMPONENT', componentId, patch }),
    [],
  );
  const addInteractionTarget = useCallback((screenId: string) => {
    const snapshot = stateRef.current;
    const screen = snapshot.screens.find((item) => item.id === screenId);
    if (!screen) return null;
    let component = snapshot.components.find((item) => item.screenId === screen.id && !item.interactionTargetId);
    let newComponent: ComponentRecord | undefined;
    if (!component) {
      const componentId = createId('component');
      newComponent = {
        id: componentId,
        screenId,
        stableName: `${screen.stableName}Action${screen.interactionTargetIds.length + 1}`,
        role: 'button',
        bounds: { x: 24, y: 684, width: 342, height: 52 },
        designTokenRefs: ['action.primary'],
        interactionTargetId: null,
        supportedStates: ['default', 'focus', 'pressed'],
        accessibilityLabel: `New action on ${screen.title}`,
        displayOnly: false,
        stateOwnership: 'route',
        evidenceIds: [],
        fictional: true,
      };
      component = newComponent;
    }
    const id = createId('target');
    const target: InteractionTarget = {
      id,
      screenId,
      componentId: component.id,
      label: `Open next screen`,
      role: 'button',
      bounds: { ...component.bounds },
      eventType: 'click',
      transitionId: null,
      stateMutation: null,
      validation: 'Map a destination or explicit display-only role.',
      disabledReason: null,
      accessibilityLabel: `Open next screen from ${screen.title}`,
      status: 'missing_destination',
      fictional: true,
    };
    if (newComponent) newComponent = { ...newComponent, interactionTargetId: id };
    dispatch({ type: 'ADD_INTERACTION_TARGET', target, component: newComponent });
    return id;
  }, []);
  const addTransition = useCallback(
    (screenId: string, targetId?: string) => {
      const snapshot = stateRef.current;
      const source = snapshot.screens.find((screen) => screen.id === screenId);
      if (!source) return null;
      const workspaceScreens = snapshot.screens.filter((screen) => screen.workspaceId === source.workspaceId && screen.status !== 'archived');
      const sourceIndex = workspaceScreens.findIndex((screen) => screen.id === source.id);
      const target = snapshot.screens.find((screen) => screen.id === targetId && screen.workspaceId === source.workspaceId)
        ?? workspaceScreens[(sourceIndex + 1) % Math.max(workspaceScreens.length, 1)];
      if (!target || target.id === source.id) return null;
      let interaction = snapshot.interactionTargets.find((item) => item.screenId === source.id && !item.transitionId);
      if (!interaction) {
        const newTargetId = addInteractionTarget(source.id);
        if (!newTargetId) return null;
        interaction = {
          id: newTargetId,
          screenId: source.id,
          componentId: null,
          label: 'Open next screen',
          role: 'button',
          bounds: { x: 24, y: 684, width: 342, height: 52 },
          eventType: 'click',
          transitionId: null,
          stateMutation: null,
          validation: null,
          disabledReason: null,
          accessibilityLabel: `Open ${target.title}`,
          status: 'missing_destination',
          fictional: true,
        };
      }
      const id = createId('transition');
      const transition: RouteTransition = {
        id,
        workspaceId: source.workspaceId,
        sourceScreenId: source.id,
        targetScreenId: target.id,
        event: interaction.label,
        targetInteractionId: interaction.id,
        guard: null,
        stateMutation: interaction.stateMutation,
        overlayBehavior: 'close',
        backBehavior: 'history',
        transitionToken: 'route-standard',
        failureState: null,
        status: 'valid',
        fictional: true,
      };
      dispatch({ type: 'ADD_TRANSITION', transition, interactionId: interaction.id });
      return id;
    },
    [addInteractionTarget],
  );
  const updateScreen = useCallback((screenId: string, patch: Partial<ScreenDefinition>) => dispatch({ type: 'UPDATE_SCREEN', screenId, patch }), []);
  const archiveScreen = useCallback((screenId: string) => dispatch({ type: 'ARCHIVE_SCREEN', screenId }), []);
  const deleteScreen = useCallback((screenId: string) => dispatch({ type: 'DELETE_SCREEN', screenId }), []);
  const maskScreenChrome = useCallback(
    (screenId: string, masked = true) => dispatch({ type: 'MASK_SCREEN_CHROME', screenId, masked }),
    [],
  );
  const updateBoard = useCallback((boardId: string, patch: Partial<PresentationBoard>) => dispatch({ type: 'UPDATE_BOARD', boardId, patch }), []);
  const addBoardSheet = useCallback(
    (screenId: string, boardId = currentBoard?.id) => boardId && dispatch({ type: 'ADD_BOARD_SHEET', boardId, screenId }),
    [currentBoard?.id],
  );
  const removeBoardSheet = useCallback(
    (screenId: string, boardId = currentBoard?.id) => boardId && dispatch({ type: 'REMOVE_BOARD_SHEET', boardId, screenId }),
    [currentBoard?.id],
  );
  const reorderBoardSheet = useCallback(
    (screenId: string, direction: -1 | 1, boardId = currentBoard?.id) => boardId && dispatch({ type: 'REORDER_BOARD_SHEET', boardId, screenId, direction }),
    [currentBoard?.id],
  );
  const selectStageScreen = useCallback(
    (screenId: string, boardId = currentBoard?.id) => boardId && dispatch({ type: 'SELECT_STAGE_SCREEN', boardId, screenId }),
    [currentBoard?.id],
  );
  const setImmersive = useCallback(
    (immersive: boolean) => currentRuntime && dispatch({ type: 'SET_IMMERSIVE', runtimeId: currentRuntime.id, immersive }),
    [currentRuntime],
  );
  const navigateRuntime = useCallback(
    (screenId: string, mutation?: StateMutation | null) =>
      currentRuntime && dispatch({ type: 'NAVIGATE_RUNTIME', runtimeId: currentRuntime.id, screenId, mutation, addHistory: true }),
    [currentRuntime],
  );
  const repairTransition = useCallback(
    (transitionIdValue: string, targetScreenId: string) => dispatch({ type: 'REPAIR_TRANSITION', transitionId: transitionIdValue, targetScreenId }),
    [],
  );
  const createFlow = useCallback(() => {
    const snapshot = stateRef.current;
    const workspace = snapshot.workspaces.find((item) => item.id === snapshot.currentWorkspaceId);
    const start = snapshot.screens.find((screen) => screen.id === workspace?.currentScreenId)
      ?? snapshot.screens.find((screen) => screen.workspaceId === workspace?.id && screen.status !== 'archived');
    if (!workspace || !start) return null;
    const id = createId('flow');
    dispatch({
      type: 'CREATE_FLOW',
      flow: {
        id,
        workspaceId: workspace.id,
        title: `Review flow ${workspace.flowIds.length + 1}`,
        scenario: 'Locally modeled review scenario. Add stored transitions before playback.',
        startScreenId: start.id,
        stepIds: [],
        checkpointIds: [],
        expectedFinalScreenId: start.id,
        expectedSharedState: {},
        state: 'draft',
        lastRunId: null,
        fictional: true,
      },
    });
    return id;
  }, []);
  const addFlowStep = useCallback((flowId: string) => {
    const snapshot = stateRef.current;
    const flow = snapshot.flows.find((item) => item.id === flowId);
    if (!flow) return null;
    const ordered = snapshot.flowSteps.filter((step) => flow.stepIds.includes(step.id)).sort((a, b) => a.order - b.order);
    const sourceScreenId = ordered.at(-1)?.expectedDestination ?? flow.startScreenId;
    const transition = snapshot.transitions.find((item) => item.workspaceId === flow.workspaceId && item.sourceScreenId === sourceScreenId && ['valid', 'tested'].includes(item.status))
      ?? snapshot.transitions.find((item) => item.workspaceId === flow.workspaceId && item.sourceScreenId === sourceScreenId);
    const id = createId('flow-step');
    const step: FlowStep = {
      id,
      flowId,
      order: ordered.length + 1,
      screenId: sourceScreenId,
      action: transition?.event ?? 'Unmapped action',
      targetInteractionId: transition?.targetInteractionId ?? null,
      expectedMutation: transition?.stateMutation ?? null,
      expectedDestination: transition?.targetScreenId ?? null,
      expectedOverlay: null,
      expectedFocus: 'Screen heading',
      timeoutMs: 800,
      recoveryAction: transition ? 'Return to the previous stored route.' : 'Add a transition before running this step.',
      fictional: true,
    };
    dispatch({ type: 'ADD_FLOW_STEP', flowId, step });
    return id;
  }, []);
  const addCheckpoint = useCallback((flowId: string) => {
    const snapshot = stateRef.current;
    const flow = snapshot.flows.find((item) => item.id === flowId);
    if (!flow) return null;
    const id = createId('checkpoint');
    const screenId = snapshot.flowSteps
      .filter((step) => flow.stepIds.includes(step.id))
      .sort((a, b) => b.order - a.order)[0]?.expectedDestination ?? flow.startScreenId;
    dispatch({
      type: 'ADD_CHECKPOINT',
      flowId,
      checkpoint: {
        id,
        flowId,
        screenId,
        title: `Checkpoint ${flow.checkpointIds.length + 1}`,
        kind: 'behavior',
        expected: 'Record an explicit expected route, state, focus, or visual condition.',
        approved: false,
        evidenceIds: [],
        lastResult: 'not_run',
        fictional: true,
      },
    });
    return id;
  }, []);
  const duplicateFlow = useCallback((flowId: string) => {
    if (!stateRef.current.flows.some((flow) => flow.id === flowId)) return null;
    const id = createId('flow-copy');
    dispatch({ type: 'DUPLICATE_FLOW', flowId, newFlowId: id, now: nowISO() });
    return id;
  }, []);
  const archiveFlow = useCallback((flowId: string) => dispatch({ type: 'ARCHIVE_FLOW', flowId }), []);
  const reorderFlowStep = useCallback(
    (stepId: string, direction: -1 | 1) => dispatch({ type: 'REORDER_FLOW_STEP', stepId, direction }),
    [],
  );

  const schedule = useCallback((callback: () => void, delay: number) => {
    const timer = window.setTimeout(() => {
      timersRef.current.delete(timer);
      callback();
    }, delay);
    timersRef.current.add(timer);
    return timer;
  }, []);

  const playFromPosition = useCallback(
    (flowId: string, startPosition: number, token: number) => {
      const snapshot = stateRef.current;
      const flow = snapshot.flows.find((item) => item.id === flowId);
      if (!flow) return;
      const steps = snapshot.flowSteps.filter((step) => flow.stepIds.includes(step.id)).sort((a, b) => a.order - b.order);
      const reduced = snapshot.workspaces.find((workspace) => workspace.id === flow.workspaceId)?.presentationPreferences.reducedMotion;
      const delay = reduced ? 0 : 180;

      const advance = (index: number) => {
        if (token !== flowTokenRef.current) return;
        const currentState = stateRef.current;
        if (currentState.playback.state === 'paused' || currentState.playback.state === 'interrupted') return;
        if (index >= steps.length) {
          dispatch({ type: 'FLOW_FINISH', passed: true });
          return;
        }
        const step = steps[index];
        const transition = currentState.transitions.find((item) => item.id === currentState.interactionTargets.find((target) => target.id === step.targetInteractionId)?.transitionId);
        if (!transition || !['valid', 'tested'].includes(transition.status)) {
          dispatch({ type: 'FLOW_FINISH', passed: false, error: `Step ${step.order} has a broken or missing transition.` });
          return;
        }
        dispatch({ type: 'FLOW_STEP', flowId, step, transition });
        schedule(() => advance(index + 1), delay);
      };

      schedule(() => advance(startPosition), delay);
    },
    [schedule],
  );

  const runFlow = useCallback(
    (flowId = currentFlow?.id) => {
      if (!flowId || stateRef.current.playback.state === 'running') return;
      flowTokenRef.current += 1;
      const token = flowTokenRef.current;
      dispatch({ type: 'FLOW_START', flowId, runId: createId('flow-run') });
      playFromPosition(flowId, 0, token);
    },
    [currentFlow?.id, playFromPosition],
  );
  const pauseFlow = useCallback(() => {
    flowTokenRef.current += 1;
    dispatch({ type: 'FLOW_PAUSE' });
  }, []);
  const resumeFlow = useCallback(() => {
    const playback = stateRef.current.playback;
    if (!playback.flowId || playback.state !== 'paused') return;
    flowTokenRef.current += 1;
    const token = flowTokenRef.current;
    dispatch({ type: 'FLOW_RESUME' });
    playFromPosition(playback.flowId, playback.position, token);
  }, [playFromPosition]);
  const stopFlow = useCallback(() => {
    flowTokenRef.current += 1;
    dispatch({ type: 'FLOW_STOP' });
  }, []);

  const addRepairNote = useCallback((findingId: string, text: string) => {
    const id = createId('repair-note');
    dispatch({
      type: 'ADD_REPAIR_NOTE',
      note: { id, findingId, text: text.trim() || 'Repair location reviewed; details pending.', createdAt: nowISO(), status: 'accepted', fictional: true },
    });
    return id;
  }, []);
  const setFindingInspecting = useCallback((findingId: string) => dispatch({ type: 'SET_FINDING_INSPECTING', findingId }), []);
  const acceptKnownLimitation = useCallback((findingId: string) => dispatch({ type: 'ACCEPT_KNOWN_LIMITATION', findingId }), []);
  const markReadyForRetest = useCallback((findingId: string) => dispatch({ type: 'MARK_READY_FOR_RETEST', findingId }), []);
  const retestFinding = useCallback(
    (findingId: string) => {
      const snapshot = stateRef.current;
      const finding = snapshot.findings.find((item) => item.id === findingId);
      if (!finding || snapshot.qaRuns.some((run) => run.mode === 'finding_retest' && run.findingIds.includes(findingId) && ['queued', 'preparing', 'running'].includes(run.state))) return;
      const run = makeQARun(snapshot, finding.workspaceId, 'finding_retest', finding.flowId, [finding.id]);
      dispatch({ type: 'START_RETEST', findingId, run });
      schedule(() => {
        const latest = stateRef.current;
        const result = evaluateFinding(latest, finding);
        dispatch({
          type: 'COMPLETE_RETEST',
          result: {
            id: createId('retest'),
            findingId,
            qaRunId: run.id,
            state: result.passed ? 'passed' : 'failed',
            message: result.message,
            createdAt: nowISO(),
            fictional: true,
          },
          runState: result.passed ? 'passed' : 'failed',
        });
      }, QA_SIMULATION_MS);
    },
    [schedule],
  );
  const runQA = useCallback(
    (flowId: string | null = null) => {
      const snapshot = stateRef.current;
      const workspace = snapshot.workspaces.find((item) => item.id === snapshot.currentWorkspaceId);
      if (!workspace || snapshot.qaRuns.some((run) => run.workspaceId === workspace.id && ['queued', 'preparing', 'running'].includes(run.state))) return;
      const findings = snapshot.findings.filter((finding) => finding.workspaceId === workspace.id && finding.state !== 'accepted_limitation');
      const run = makeQARun(snapshot, workspace.id, flowId ? 'selected_flow' : 'all_checks', flowId, findings.map((finding) => finding.id));
      dispatch({ type: 'START_QA', run });
      schedule(() => {
        const latest = stateRef.current;
        const results = findings.map((finding) => ({ findingId: finding.id, ...evaluateFinding(latest, finding) }));
        dispatch({ type: 'COMPLETE_QA', runId: run.id, results });
      }, QA_SIMULATION_MS);
    },
    [schedule],
  );
  const pauseQA = useCallback(() => {
    if (currentWorkspace) dispatch({ type: 'INTERRUPT_QA', workspaceId: currentWorkspace.id, reason: 'QA paused by the reviewer; the finite local run was interrupted.' });
  }, [currentWorkspace]);
  const stopQA = useCallback(() => {
    if (currentWorkspace) dispatch({ type: 'INTERRUPT_QA', workspaceId: currentWorkspace.id, reason: 'QA stopped by the reviewer before completion.' });
  }, [currentWorkspace]);

  const setTestState = useCallback((testState: TestStateId) => dispatch({ type: 'SET_TEST_STATE', testState }), []);
  const setAssistantState = useCallback((assistantState: DeviceStageState['assistantState']) => dispatch({ type: 'SET_ASSISTANT_STATE', assistantState }), []);
  const setPermissionState = useCallback((permissionState: DeviceStageState['permissionState']) => dispatch({ type: 'SET_PERMISSION_STATE', permissionState }), []);
  const approveCheckpoint = useCallback((checkpointId: string) => dispatch({ type: 'APPROVE_CHECKPOINT', checkpointId }), []);
  const dismissToast = useCallback(() => dispatch({ type: 'DISMISS_TOAST' }), []);
  const resetDemo = useCallback(async () => {
    flowTokenRef.current += 1;
    for (const timer of timersRef.current) window.clearTimeout(timer);
    timersRef.current.clear();
    await clearDeviceStagePersistence();
    const seeded = createSeededState();
    dispatch({ type: 'RESET_DEMO', state: seeded, route: parseHashRoute('#/projects') });
    navigate('/projects');
  }, [navigate]);

  const value = useMemo<DeviceStageContextValue>(
    () => ({
      state,
      dispatch,
      currentWorkspace,
      currentDeviceProfile,
      currentChromeProfile,
      currentScreen,
      workspaceScreens,
      currentFlow,
      currentBoard,
      currentRuntime,
      workspaceFindings,
      navigate,
      setCurrentWorkspace,
      setCurrentScreen,
      patchSharedState,
      updateDeviceProfile,
      updateDevice,
      updateChrome,
      updatePreference,
      createWorkspace,
      duplicateWorkspace,
      archiveWorkspace,
      deleteWorkspace,
      importScreen,
      addComponent,
      updateComponent,
      addInteractionTarget,
      addTransition,
      updateScreen,
      archiveScreen,
      deleteScreen,
      maskScreenChrome,
      updateBoard,
      addBoardSheet,
      removeBoardSheet,
      reorderBoardSheet,
      selectStageScreen,
      setImmersive,
      navigateRuntime,
      repairTransition,
      createFlow,
      addFlowStep,
      addCheckpoint,
      duplicateFlow,
      archiveFlow,
      reorderFlowStep,
      runFlow,
      pauseFlow,
      resumeFlow,
      stopFlow,
      addRepairNote,
      setFindingInspecting,
      acceptKnownLimitation,
      markReadyForRetest,
      retestFinding,
      runQA,
      pauseQA,
      stopQA,
      setTestState,
      setAssistantState,
      setPermissionState,
      approveCheckpoint,
      dismissToast,
      resetDemo,
    }),
    [
      state,
      currentWorkspace,
      currentDeviceProfile,
      currentChromeProfile,
      currentScreen,
      workspaceScreens,
      currentFlow,
      currentBoard,
      currentRuntime,
      workspaceFindings,
      navigate,
      setCurrentWorkspace,
      setCurrentScreen,
      patchSharedState,
      updateDeviceProfile,
      updateDevice,
      updateChrome,
      updatePreference,
      createWorkspace,
      duplicateWorkspace,
      archiveWorkspace,
      deleteWorkspace,
      importScreen,
      addComponent,
      updateComponent,
      addInteractionTarget,
      addTransition,
      updateScreen,
      archiveScreen,
      deleteScreen,
      maskScreenChrome,
      updateBoard,
      addBoardSheet,
      removeBoardSheet,
      reorderBoardSheet,
      selectStageScreen,
      setImmersive,
      navigateRuntime,
      repairTransition,
      createFlow,
      addFlowStep,
      addCheckpoint,
      duplicateFlow,
      archiveFlow,
      reorderFlowStep,
      runFlow,
      pauseFlow,
      resumeFlow,
      stopFlow,
      addRepairNote,
      setFindingInspecting,
      acceptKnownLimitation,
      markReadyForRetest,
      retestFinding,
      runQA,
      pauseQA,
      stopQA,
      setTestState,
      setAssistantState,
      setPermissionState,
      approveCheckpoint,
      dismissToast,
      resetDemo,
    ],
  );

  return <DeviceStageContext.Provider value={value}>{children}</DeviceStageContext.Provider>;
}

/** Accesses the DeviceStage domain state and behavior API. */
export function useApp(): DeviceStageContextValue {
  const context = useContext(DeviceStageContext);
  if (!context) throw new Error('useApp must be used inside AppProvider.');
  return context;
}

export const useDeviceStage = useApp;

function changed(
  state: DeviceStageState,
  patch: Partial<DeviceStageState>,
  workspaceId = state.currentWorkspaceId ?? undefined,
): DeviceStageState {
  const next = { ...state, ...patch, revision: state.revision + 1 };
  if (!workspaceId) return next;
  const updatedAt = nowISO();
  return {
    ...next,
    workspaces: next.workspaces.map((workspace) =>
      workspace.id === workspaceId ? { ...workspace, saveState: 'unsaved', updatedAt } : workspace,
    ),
  };
}

function applyMutation(source: Record<string, unknown>, mutation: StateMutation | null): Record<string, unknown> {
  if (!mutation) return source;
  const next = { ...source };
  const current = next[mutation.path];
  switch (mutation.operation) {
    case 'set':
      next[mutation.path] = mutation.value;
      break;
    case 'toggle':
      next[mutation.path] = !Boolean(current);
      break;
    case 'increment':
      next[mutation.path] = Number(current ?? 0) + Number(mutation.value ?? 1);
      break;
    case 'append':
      next[mutation.path] = [...(Array.isArray(current) ? current : []), mutation.value];
      break;
    case 'remove':
      next[mutation.path] = Array.isArray(current) ? current.filter((value) => value !== mutation.value) : current;
      break;
  }
  return next;
}

function runtimeForWorkspace(state: DeviceStageState, workspaceId: string) {
  return state.runtimeSessions.find((runtime) => runtime.workspaceId === workspaceId) ?? null;
}

function normalizeRestoredState(state: DeviceStageState, preferences: ReturnType<typeof loadSmallPreferences>): DeviceStageState {
  const seed = createSeededState();
  const normalized = state.schemaVersion === DEVICE_STAGE_SCHEMA_VERSION ? { ...seed, ...state } : seed;
  return {
    ...normalized,
    workspaces: normalized.workspaces.map((workspace) => ({
      ...workspace,
      presentationPreferences: {
        ...workspace.presentationPreferences,
        ...(workspace.id === normalized.currentWorkspaceId && preferences.reducedMotion !== undefined
          ? { reducedMotion: preferences.reducedMotion }
          : {}),
        ...(workspace.id === normalized.currentWorkspaceId && preferences.displayScale !== undefined
          ? { displayScale: preferences.displayScale }
          : {}),
      },
    })),
  };
}

function deleteWorkspaceState(state: DeviceStageState, workspaceId: string): DeviceStageState {
  const screenIds = new Set(state.screens.filter((screen) => screen.workspaceId === workspaceId).map((screen) => screen.id));
  const findingIds = new Set(state.findings.filter((finding) => finding.workspaceId === workspaceId).map((finding) => finding.id));
  const flowIds = new Set(state.flows.filter((flow) => flow.workspaceId === workspaceId).map((flow) => flow.id));
  const nextWorkspace = state.workspaces.find((workspace) => workspace.id !== workspaceId && workspace.state !== 'archived') ?? null;
  return changed(
    state,
    {
      workspaces: state.workspaces.filter((workspace) => workspace.id !== workspaceId),
      currentWorkspaceId: state.currentWorkspaceId === workspaceId ? nextWorkspace?.id ?? null : state.currentWorkspaceId,
      screens: state.screens.filter((screen) => screen.workspaceId !== workspaceId),
      components: state.components.filter((component) => !screenIds.has(component.screenId)),
      interactionTargets: state.interactionTargets.filter((target) => !screenIds.has(target.screenId)),
      transitions: state.transitions.filter((transition) => transition.workspaceId !== workspaceId),
      flows: state.flows.filter((flow) => flow.workspaceId !== workspaceId),
      flowSteps: state.flowSteps.filter((step) => !flowIds.has(step.flowId)),
      checkpoints: state.checkpoints.filter((checkpoint) => !flowIds.has(checkpoint.flowId)),
      boards: state.boards.filter((board) => board.workspaceId !== workspaceId),
      runtimeSessions: state.runtimeSessions.filter((runtime) => runtime.workspaceId !== workspaceId),
      findings: state.findings.filter((finding) => finding.workspaceId !== workspaceId),
      qaRuns: state.qaRuns.filter((run) => run.workspaceId !== workspaceId),
      repairNotes: state.repairNotes.filter((note) => !findingIds.has(note.findingId)),
      retestResults: state.retestResults.filter((result) => !findingIds.has(result.findingId)),
    },
    undefined,
  );
}

function deleteScreenState(state: DeviceStageState, screenId: string): DeviceStageState {
  const screen = state.screens.find((item) => item.id === screenId);
  if (!screen) return state;
  const componentIds = new Set(screen.componentIds);
  const targetIds = new Set(screen.interactionTargetIds);
  const transitionIds = new Set(
    state.transitions.filter((transition) => transition.sourceScreenId === screenId || transition.targetScreenId === screenId).map((transition) => transition.id),
  );
  const removedStepIds = new Set(
    state.flowSteps.filter((step) => step.screenId === screenId || step.expectedDestination === screenId).map((step) => step.id),
  );
  const fallback = state.screens.find((item) => item.workspaceId === screen.workspaceId && item.id !== screen.id && item.status !== 'archived') ?? null;
  return changed(
    state,
    {
      screens: state.screens.filter((item) => item.id !== screen.id),
      components: state.components.filter((component) => !componentIds.has(component.id)),
      interactionTargets: state.interactionTargets.filter((target) => !targetIds.has(target.id) && !transitionIds.has(target.transitionId ?? '')),
      transitions: state.transitions.filter((transition) => !transitionIds.has(transition.id)),
      flowSteps: state.flowSteps.filter((step) => !removedStepIds.has(step.id)),
      flows: state.flows.map((flow) => ({
        ...flow,
        stepIds: flow.stepIds.filter((id) => !removedStepIds.has(id)),
        state: flow.stepIds.some((id) => removedStepIds.has(id)) ? 'stale' : flow.state,
      })),
      boards: state.boards.map((board) => ({
        ...board,
        screenSheetIds: board.screenSheetIds.filter((id) => id !== screen.id),
        selectedSheetId: board.selectedSheetId === screen.id ? null : board.selectedSheetId,
        activeDeviceScreenId: board.activeDeviceScreenId === screen.id ? fallback?.id ?? board.activeDeviceScreenId : board.activeDeviceScreenId,
      })),
      runtimeSessions: state.runtimeSessions.map((runtime) =>
        runtime.workspaceId === screen.workspaceId && runtime.currentScreenId === screen.id && fallback
          ? { ...runtime, currentScreenId: fallback.id, navigationHistory: runtime.navigationHistory.filter((id) => id !== screen.id) }
          : runtime,
      ),
      findings: state.findings.map((finding) =>
        finding.screenId === screen.id ? { ...finding, screenId: null, componentId: null, state: 'superseded' } : finding,
      ),
      workspaces: state.workspaces.map((workspace) =>
        workspace.id === screen.workspaceId
          ? {
              ...workspace,
              screenIds: workspace.screenIds.filter((id) => id !== screen.id),
              transitionIds: workspace.transitionIds.filter((id) => !transitionIds.has(id)),
              currentScreenId: workspace.currentScreenId === screen.id ? fallback?.id ?? null : workspace.currentScreenId,
            }
          : workspace,
      ),
    },
    screen.workspaceId,
  );
}

function duplicateWorkspaceState(state: DeviceStageState, sourceId: string, newId: string, name: string, now: string): DeviceStageState {
  const source = state.workspaces.find((workspace) => workspace.id === sourceId);
  if (!source) return state;
  const sourceScreens = state.screens.filter((screen) => screen.workspaceId === sourceId && screen.status !== 'archived');
  const screenMap = new Map(sourceScreens.map((screen) => [screen.id, `${newId}:${screen.stableName}`]));
  const sourceTransitions = state.transitions.filter(
    (transition) => transition.workspaceId === sourceId && screenMap.has(transition.sourceScreenId) && screenMap.has(transition.targetScreenId),
  );
  const transitionMap = new Map(sourceTransitions.map((transition) => [transition.id, `${newId}:${transition.id}`]));
  const sourceFlows = state.flows.filter(
    (flow) => flow.workspaceId === sourceId && flow.state !== 'archived' && screenMap.has(flow.startScreenId) && screenMap.has(flow.expectedFinalScreenId),
  );
  const flowMap = new Map(sourceFlows.map((flow) => [flow.id, `${newId}:${flow.id}`]));
  const sourceBoards = state.boards.filter((board) => board.workspaceId === sourceId);

  const screens = sourceScreens.map((screen) => ({
    ...screen,
    id: screenMap.get(screen.id)!,
    workspaceId: newId,
    componentIds: screen.componentIds.map((id) => `${newId}:${id}`),
    interactionTargetIds: screen.interactionTargetIds.map((id) => `${newId}:${id}`),
    evidenceIds: [],
    status: screen.status,
    createdAt: now,
    updatedAt: now,
  }));
  const components = state.components
    .filter((component) => screenMap.has(component.screenId))
    .map((component) => ({
      ...component,
      id: `${newId}:${component.id}`,
      screenId: screenMap.get(component.screenId)!,
      interactionTargetId: component.interactionTargetId ? `${newId}:${component.interactionTargetId}` : null,
      evidenceIds: [],
    }));
  const targets = state.interactionTargets
    .filter((target) => screenMap.has(target.screenId))
    .map((target) => ({
      ...target,
      id: `${newId}:${target.id}`,
      screenId: screenMap.get(target.screenId)!,
      componentId: target.componentId ? `${newId}:${target.componentId}` : null,
      transitionId: target.transitionId ? transitionMap.get(target.transitionId) ?? null : null,
      status: target.status === 'failed' ? 'mapped' as const : target.status,
    }));
  const transitions = sourceTransitions.map((transition) => ({
    ...transition,
    id: transitionMap.get(transition.id)!,
    workspaceId: newId,
    sourceScreenId: screenMap.get(transition.sourceScreenId)!,
    targetScreenId: screenMap.get(transition.targetScreenId)!,
    targetInteractionId: transition.targetInteractionId ? `${newId}:${transition.targetInteractionId}` : null,
  }));
  const sourceSteps = state.flowSteps.filter(
    (step) => sourceFlows.some((flow) => flow.id === step.flowId)
      && screenMap.has(step.screenId)
      && (!step.expectedDestination || screenMap.has(step.expectedDestination)),
  );
  const stepMap = new Map(sourceSteps.map((step) => [step.id, `${newId}:${step.id}`]));
  const steps = sourceSteps.map((step) => ({
    ...step,
    id: stepMap.get(step.id)!,
    flowId: flowMap.get(step.flowId)!,
    screenId: screenMap.get(step.screenId)!,
    targetInteractionId: step.targetInteractionId ? `${newId}:${step.targetInteractionId}` : null,
    expectedDestination: step.expectedDestination ? screenMap.get(step.expectedDestination) ?? null : null,
  }));
  const sourceCheckpoints = state.checkpoints.filter(
    (checkpoint) => sourceFlows.some((flow) => flow.id === checkpoint.flowId) && screenMap.has(checkpoint.screenId),
  );
  const checkpointMap = new Map(sourceCheckpoints.map((checkpoint) => [checkpoint.id, `${newId}:${checkpoint.id}`]));
  const checkpoints = sourceCheckpoints.map((checkpoint) => ({
    ...checkpoint,
    id: checkpointMap.get(checkpoint.id)!,
    flowId: flowMap.get(checkpoint.flowId)!,
    screenId: screenMap.get(checkpoint.screenId)!,
    approved: false,
    lastResult: 'not_run' as const,
    approvedAt: undefined,
    evidenceIds: [],
  }));
  const flows = sourceFlows.map((flow) => ({
    ...flow,
    id: flowMap.get(flow.id)!,
    workspaceId: newId,
    startScreenId: screenMap.get(flow.startScreenId)!,
    stepIds: flow.stepIds.map((id) => stepMap.get(id)!).filter(Boolean),
    checkpointIds: flow.checkpointIds.map((id) => checkpointMap.get(id)!).filter(Boolean),
    expectedFinalScreenId: screenMap.get(flow.expectedFinalScreenId)!,
    state: 'draft' as const,
    lastRunId: null,
  }));
  const boards = sourceBoards.map((board) => ({
    ...board,
    id: `${newId}:${board.id}`,
    workspaceId: newId,
    screenSheetIds: board.screenSheetIds.map((id) => screenMap.get(id)!).filter(Boolean),
    activeDeviceScreenId: screenMap.get(board.activeDeviceScreenId) ?? screens[0]?.id ?? '',
    selectedSheetId: board.selectedSheetId ? screenMap.get(board.selectedSheetId) ?? null : null,
    state: 'draft' as const,
  }));
  const workspace: PrototypeWorkspace = {
    ...source,
    id: newId,
    name,
    screenIds: screens.map((screen) => screen.id),
    transitionIds: transitions.map((transition) => transition.id),
    flowIds: flows.map((flow) => flow.id),
    boardIds: boards.map((board) => board.id),
    qaRunIds: [],
    currentScreenId: source.currentScreenId ? screenMap.get(source.currentScreenId) ?? screens[0]?.id ?? null : null,
    state: screens.length ? 'mapping' : 'draft',
    saveState: 'unsaved',
    lastOpenedRoute: `/projects/${newId}`,
    createdAt: now,
    updatedAt: now,
    archivedAt: undefined,
  };
  const runtime: DeviceStageState['runtimeSessions'][number] | null = screens[0]
    ? {
        id: `${newId}:${SEEDED_RUNTIME_ID}`,
        workspaceId: newId,
        boardId: boards[0]?.id ?? null,
        mode: 'presentation',
        currentScreenId: workspace.currentScreenId ?? screens[0].id,
        navigationHistory: workspace.currentScreenId ? [workspace.currentScreenId] : [screens[0].id],
        sharedAppState: { ...workspace.sharedAppState },
        activeOverlay: null,
        activeDialog: null,
        activeSheet: null,
        playbackPosition: 0,
        startedAt: now,
        state: 'ready',
        fictional: true,
      }
    : null;
  return changed(
    state,
    {
      workspaces: [...state.workspaces, workspace],
      currentWorkspaceId: newId,
      screens: [...state.screens, ...screens],
      components: [...state.components, ...components],
      interactionTargets: [...state.interactionTargets, ...targets],
      transitions: [...state.transitions, ...transitions],
      flows: [...state.flows, ...flows],
      flowSteps: [...state.flowSteps, ...steps],
      checkpoints: [...state.checkpoints, ...checkpoints],
      boards: [...state.boards, ...boards],
      runtimeSessions: runtime ? [...state.runtimeSessions, runtime] : state.runtimeSessions,
    },
    newId,
  );
}

function duplicateFlowState(state: DeviceStageState, flowId: string, newFlowId: string, now: string): DeviceStageState {
  const source = state.flows.find((flow) => flow.id === flowId);
  if (!source) return state;
  const sourceSteps = state.flowSteps.filter((step) => source.stepIds.includes(step.id)).sort((a, b) => a.order - b.order);
  const stepMap = new Map(sourceSteps.map((step) => [step.id, `${newFlowId}:${step.id}`]));
  const sourceCheckpoints = state.checkpoints.filter((checkpoint) => source.checkpointIds.includes(checkpoint.id));
  const checkpointMap = new Map(sourceCheckpoints.map((checkpoint) => [checkpoint.id, `${newFlowId}:${checkpoint.id}`]));
  const flow: PrototypeFlow = {
    ...source,
    id: newFlowId,
    title: `${source.title} Copy`,
    stepIds: source.stepIds.map((id) => stepMap.get(id)!).filter(Boolean),
    checkpointIds: source.checkpointIds.map((id) => checkpointMap.get(id)!).filter(Boolean),
    state: 'draft',
    lastRunId: null,
  };
  const steps = sourceSteps.map((step) => ({ ...step, id: stepMap.get(step.id)!, flowId: newFlowId }));
  const checkpoints = sourceCheckpoints.map((checkpoint) => ({
    ...checkpoint,
    id: checkpointMap.get(checkpoint.id)!,
    flowId: newFlowId,
    approved: false,
    approvedAt: undefined,
    lastResult: 'not_run' as const,
    evidenceIds: [],
  }));
  return changed(
    state,
    {
      flows: [...state.flows, flow],
      flowSteps: [...state.flowSteps, ...steps],
      checkpoints: [...state.checkpoints, ...checkpoints],
      workspaces: state.workspaces.map((workspace) =>
        workspace.id === source.workspaceId
          ? { ...workspace, flowIds: [...workspace.flowIds, newFlowId], updatedAt: now }
          : workspace,
      ),
    },
    source.workspaceId,
  );
}

function makeQARun(
  state: DeviceStageState,
  workspaceId: string,
  mode: QARun['mode'],
  flowId: string | null,
  findingIds: string[],
): QARun {
  const workspace = state.workspaces.find((item) => item.id === workspaceId);
  return {
    id: createId('qa-run'),
    workspaceId,
    flowId,
    deviceProfileId: workspace?.deviceProfileId ?? state.deviceProfiles[0]?.id ?? '',
    mode,
    startedAt: nowISO(),
    completedAt: null,
    state: 'running',
    checkpointResults: [],
    findingIds,
    consoleResults: ['Deterministic local inspector started; no external AI or device connection used.'],
    viewportResults: {},
    persistenceResult: state.persistence.state === 'failed' ? 'failed' : 'available',
    knownLimitations: ['Stored bounds and modeled behavior do not replace testing on a real device.'],
    fictional: true,
  };
}

function evaluateFinding(state: DeviceStageState, finding: QAFinding): { passed: boolean; message: string } {
  const screen = state.screens.find((item) => item.id === finding.screenId);
  const workspace = state.workspaces.find((item) => item.id === finding.workspaceId);
  const device = state.deviceProfiles.find((item) => item.id === workspace?.deviceProfileId);
  const component = state.components.find((item) => item.id === finding.componentId);
  let passed = false;

  switch (finding.type) {
    case 'duplicate_status_bar':
      passed = Boolean(screen && (!screen.includesSystemChrome || screen.chromeMasked));
      break;
    case 'inconsistent_time':
      passed = Boolean(screen?.chromeMasked || screen?.localState.suppliedChromeTime === '9:41');
      break;
    case 'unsafe_top_overlap':
      passed = Boolean(screen && device && screen.contentBounds.y >= device.topInset);
      break;
    case 'unsafe_bottom_overlap':
      passed = Boolean(screen && device && screen.contentBounds.y + screen.contentBounds.height <= device.viewportHeight - device.bottomInset);
      break;
    case 'touch_target_too_small':
      passed = Boolean(component && component.bounds.width >= 44 && component.bounds.height >= 44);
      break;
    case 'broken_route': {
      const transitions = state.transitions.filter((transition) => transition.workspaceId === finding.workspaceId && transition.sourceScreenId === finding.screenId);
      passed = transitions.some((transition) => ['valid', 'tested'].includes(transition.status) && state.screens.some((item) => item.id === transition.targetScreenId));
      break;
    }
    case 'presentation_runtime_divergence': {
      const runtime = runtimeForWorkspace(state, finding.workspaceId);
      passed = Boolean(
        runtime
          && workspace
          && stableSerialize(runtime.sharedAppState) === stableSerialize(workspace.sharedAppState),
      );
      break;
    }
    case 'reduced_motion_failure':
      passed = Boolean(workspace?.presentationPreferences.reducedMotion);
      break;
    case 'system_icon_order': {
      const chrome = state.chromeProfiles.find((item) => item.id === workspace?.chromeProfileId);
      passed = Boolean(chrome?.showSignal && chrome.showWifi && chrome.showBattery);
      break;
    }
    case 'duplicated_device_frame':
      passed = Boolean(screen && !screen.includesDeviceFrame);
      break;
    case 'content_bounds_mismatch':
      passed = Boolean(screen && device && screen.contentBounds.width <= device.viewportWidth && screen.contentBounds.height <= device.viewportHeight);
      break;
    case 'dead_control':
    case 'missing_state_mutation': {
      const targets = state.interactionTargets.filter((target) => target.screenId === finding.screenId);
      passed = targets.every((target) => target.status === 'display_only' || Boolean(target.transitionId || target.stateMutation));
      break;
    }
    case 'state_reset':
      passed = Boolean(runtimeForWorkspace(state, finding.workspaceId)?.navigationHistory.length);
      break;
    case 'contrast_failure': {
      const chrome = state.chromeProfiles.find((item) => item.id === workspace?.chromeProfileId);
      passed = chrome?.state !== 'contrast_warning';
      break;
    }
    default:
      passed = finding.state === 'ready_for_retest' && Boolean(screen);
  }

  return { passed, message: passed ? 'The current deterministic check passed.' : `The current ${finding.type.replace(/_/g, ' ')} check still fails.` };
}

let fallbackId = 0;
function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `${prefix}-${crypto.randomUUID()}`;
  fallbackId += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackId.toString(36)}`;
}

function nowISO(): string {
  return new Date().toISOString();
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'screen';
}

function toStableName(value: string): string {
  const words = value.trim().split(/[^a-zA-Z0-9]+/).filter(Boolean);
  return `${words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join('') || 'Untitled'}Screen`;
}

function stableSerialize(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableSerialize(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}
