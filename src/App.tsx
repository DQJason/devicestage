import { useEffect, useMemo, useRef } from 'react';
import {
  Boxes,
  Download,
  Film,
  FolderKanban,
  GitBranch,
  MonitorPlay,
  ScanSearch,
  TestTube2,
} from 'lucide-react';
import { OfflineBanner, PermissionState, Skeleton, TestStateMenu, Toast, type TestStateOption } from './components/ui/UI';
import type { TestStateId } from './domain/types';
import { putLocalPreview } from './services/db';
import { downloadPreparedArtifact, prepareReviewArtifact, type ReviewArtifactKind } from './services/exports';
import { useApp } from './state/AppContext';
import { ProjectsPage } from './pages/ProjectsPage';
import { ScreensPage } from './pages/ScreensPage';
import { FlowsPage } from './pages/FlowsPage';
import { StagePage } from './pages/StagePage';
import { QAPage } from './pages/QAPage';
import { ExportsPage, type ExportKind } from './pages/ExportsPage';
import './App.css';
import './pages/Pages.css';

const NAV_ITEMS = [
  { id: 'projects', label: 'Projects', path: '/projects', Icon: FolderKanban },
  { id: 'screens', label: 'Screens', path: '/screens', Icon: Boxes },
  { id: 'flows', label: 'Flows', path: '/flows', Icon: GitBranch },
  { id: 'stage', label: 'Stage', path: '/stage', Icon: MonitorPlay },
  { id: 'qa', label: 'QA Lab', path: '/qa', Icon: ScanSearch },
  { id: 'exports', label: 'Exports', path: '/exports', Icon: Download },
] as const;

const TEST_STATES: TestStateOption[] = [
  { id: 'default', label: 'Default workspace', group: 'General', description: 'Restores the normal fictional seeded workspace view.' },
  { id: 'initial_loading', label: 'Initial loading', group: 'General', description: 'Shows a finite loading shell and skeletons.' },
  { id: 'empty_project_library', label: 'Empty project library', group: 'Empty states' },
  { id: 'empty_workspace', label: 'Empty workspace', group: 'Empty states' },
  { id: 'no_screens', label: 'No screens', group: 'Empty states' },
  { id: 'no_routes', label: 'No routes', group: 'Empty states' },
  { id: 'no_flows', label: 'No flows', group: 'Empty states' },
  { id: 'no_board', label: 'No presentation board', group: 'Empty states' },
  { id: 'file_picker_cancelled', label: 'File picker cancelled', group: 'Local files', description: 'No file was uploaded and existing records remain unchanged.' },
  { id: 'unsupported_image', label: 'Unsupported image', group: 'Local files' },
  { id: 'oversized_image', label: 'Oversized image', group: 'Local files' },
  { id: 'read_failure', label: 'Read failure', group: 'Local files' },
  { id: 'decode_failure', label: 'Decode failure', group: 'Local files' },
  { id: 'relink_required', label: 'Relink required', group: 'Local files' },
  { id: 'relink_mismatch', label: 'Relink mismatch', group: 'Local files' },
  { id: 'screenshot_contains_device_frame', label: 'Screenshot has device frame', group: 'Chrome & bounds' },
  { id: 'duplicate_status_bar', label: 'Duplicate status bar', group: 'Chrome & bounds' },
  { id: 'inconsistent_time', label: 'Inconsistent time', group: 'Chrome & bounds' },
  { id: 'wrong_system_icon_order', label: 'Wrong icon order', group: 'Chrome & bounds' },
  { id: 'unsafe_top_overlap', label: 'Unsafe top overlap', group: 'Chrome & bounds' },
  { id: 'unsafe_bottom_overlap', label: 'Unsafe bottom overlap', group: 'Chrome & bounds' },
  { id: 'status_contrast_warning', label: 'Status contrast warning', group: 'Chrome & bounds' },
  { id: 'content_bounds_mismatch', label: 'Content-bounds mismatch', group: 'Chrome & bounds' },
  { id: 'broken_destination', label: 'Broken destination', group: 'Routes & runtime' },
  { id: 'dead_control', label: 'Dead control', group: 'Routes & runtime' },
  { id: 'missing_state_mutation', label: 'Missing state mutation', group: 'Routes & runtime' },
  { id: 'touch_target_too_small', label: 'Touch target too small', group: 'Routes & runtime' },
  { id: 'obscured_control', label: 'Obscured control', group: 'Routes & runtime' },
  { id: 'text_overflow', label: 'Text overflow', group: 'Routes & runtime' },
  { id: 'horizontal_overflow', label: 'Horizontal overflow', group: 'Routes & runtime' },
  { id: 'presentation_runtime_divergence', label: 'Presentation/runtime divergence', group: 'Routes & runtime' },
  { id: 'shared_state_reset', label: 'Shared-state reset', group: 'Routes & runtime' },
  { id: 'immersive_session_interrupted', label: 'Immersive interrupted', group: 'Routes & runtime' },
  { id: 'ai_preparing', label: 'AI preparing', group: 'Inspector' },
  { id: 'ai_partial_result', label: 'AI partial result', group: 'Inspector' },
  { id: 'ai_low_confidence', label: 'AI low confidence', group: 'Inspector' },
  { id: 'ai_unavailable', label: 'AI unavailable', group: 'Inspector' },
  { id: 'qa_queued', label: 'QA queued', group: 'QA & retest' },
  { id: 'qa_running', label: 'QA running', group: 'QA & retest' },
  { id: 'qa_failed', label: 'QA failed', group: 'QA & retest' },
  { id: 'repair_note_added', label: 'Repair note added', group: 'QA & retest' },
  { id: 'retest_required', label: 'Retest required', group: 'QA & retest' },
  { id: 'retest_passed', label: 'Retest passed', group: 'QA & retest' },
  { id: 'retest_failed', label: 'Retest failed', group: 'QA & retest' },
  { id: 'reduced_motion_failure', label: 'Reduced Motion failure', group: 'Accessibility' },
  { id: 'keyboard_flow_failure', label: 'Keyboard-flow failure', group: 'Accessibility' },
  { id: 'save_failure', label: 'Save failure', group: 'Storage & network' },
  { id: 'indexeddb_failure', label: 'IndexedDB failure', group: 'Storage & network' },
  { id: 'storage_warning', label: 'Storage warning', group: 'Storage & network' },
  { id: 'offline_mode', label: 'Offline mode', group: 'Storage & network' },
  { id: 'export_blocked', label: 'Export blocked', group: 'Export & recovery' },
  { id: 'export_failure', label: 'Export failure', group: 'Export & recovery' },
  { id: 'successful_recovery', label: 'Successful recovery', group: 'Export & recovery' },
];

const TEST_STATE_COPY: Record<string, string> = {
  file_picker_cancelled: 'File selection was cancelled. No file was uploaded; seeded screens and QA history remain unchanged.',
  unsupported_image: 'The chosen file format is unsupported. Use PNG, JPEG, WebP, or a JSON screen manifest.',
  oversized_image: 'The local image exceeds the 10 MB prototype-preview limit. No screen was created.',
  read_failure: 'The selected local file could not be read. Existing data remains intact.',
  decode_failure: 'The file was read but could not be decoded as a supported image.',
  relink_required: 'The screen record is preserved, but its local preview must be relinked after refresh.',
  relink_mismatch: 'The selected file fingerprint does not match the stored screen source.',
  duplicate_status_bar: 'Timeline Editor includes supplied 9:42 chrome beneath the shell-owned 9:41 SystemChrome.',
  inconsistent_time: 'A screen-local time conflicts with the fixed review time 9:41.',
  unsafe_top_overlap: 'AI Assistant content begins inside the protected top inset.',
  broken_destination: 'The Export action points to a modeled destination that is currently marked broken.',
  touch_target_too_small: 'One stored interaction target is smaller than the configured 44×44 minimum.',
  presentation_runtime_divergence: 'Presentation and immersive snapshots are intentionally different in the fictional seed.',
  ai_unavailable: 'Prototype Inspector is unavailable. Manual screen, route, stage, QA, repair, retest, and export tools remain usable.',
  offline_mode: 'DeviceStage is in local-only mode. Existing routes, QA, notes, retests, and exports remain available.',
  save_failure: 'The save-failure state is visible. Seeded data remains available and recovery controls are enabled.',
  indexeddb_failure: 'Structured local storage is unavailable. DeviceStage exposes the recovery state without discarding records.',
  export_blocked: 'The current review package is blocked; source data and earlier artifacts remain unchanged.',
  export_failure: 'The download simulation failed. Retry after leaving the test state.',
  successful_recovery: 'Local workspace state recovered successfully without duplicating screens, QA runs, or exports.',
};

function App() {
  const app = useApp();
  const {
    state,
    currentWorkspace,
    currentScreen,
    currentFlow,
    workspaceScreens,
    workspaceFindings,
    navigate,
    setCurrentWorkspace,
    setCurrentScreen,
    updateDeviceProfile,
    updatePreference,
    createWorkspace,
    duplicateWorkspace,
    archiveWorkspace,
    deleteWorkspace,
    importScreen,
    updateScreen,
    archiveScreen,
    deleteScreen,
    maskScreenChrome,
    addComponent,
    addInteractionTarget,
    addTransition,
    createFlow,
    addFlowStep,
    addCheckpoint,
    duplicateFlow,
    archiveFlow,
    reorderFlowStep,
    repairTransition,
    patchSharedState,
    runFlow,
    pauseFlow,
    stopFlow,
    setTestState,
    setPermissionState,
    resetDemo,
    dismissToast,
  } = app;
  const importFingerprints = useRef(new Set<string>());

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [state.route.rawHash]);

  const routeLabel = NAV_ITEMS.find((item) => item.id === state.route.section)?.label ?? 'Projects';
  const saveState = currentWorkspace?.saveState ?? 'idle';
  const activeTest = TEST_STATES.find((option) => option.id === state.testState);
  const openFindings = workspaceFindings.filter((finding) => !['passed', 'superseded', 'accepted_limitation'].includes(finding.state));

  const routeContent = useMemo(() => {
    if (!state.hydrated || state.testState === 'initial_loading') {
      return (
        <section aria-label="Loading DeviceStage workspace" className="surface" style={{ padding: 20 }}>
          <Skeleton lines={7} label="Loading workspace records" />
        </section>
      );
    }

    if (!currentWorkspace && state.route.section !== 'projects') {
      return (
        <section className="empty-message surface">
          <div><FolderKanban aria-hidden="true" /><h2>No active workspace</h2><p>Create or open a workspace to continue.</p><button className="button button--primary" type="button" onClick={() => navigate('/projects')}>Open projects</button></div>
        </section>
      );
    }

    switch (state.route.section) {
      case 'projects':
        return (
          <ProjectsPage
            workspaces={state.workspaces}
            currentWorkspaceId={state.currentWorkspaceId}
            deviceProfiles={state.deviceProfiles}
            screens={state.screens}
            transitions={state.transitions}
            flows={state.flows}
            findings={state.findings}
            qaRuns={state.qaRuns}
            emptyLibrary={state.testState === 'empty_project_library'}
            onNavigate={navigate}
            onCreateWorkspace={(name, productLabel, deviceProfileId) => {
              const id = createWorkspace({
                name,
                productLabel,
                deviceProfileId,
                purpose: 'Compose and validate a shared mobile prototype runtime locally.',
              });
              navigate(`/projects/${id}`);
            }}
            onOpenWorkspace={setCurrentWorkspace}
            onDuplicateWorkspace={duplicateWorkspace}
            onChangeDevice={(workspaceId, deviceId) => {
              setCurrentWorkspace(workspaceId);
              app.dispatch({ type: 'UPDATE_DEVICE_PROFILE', workspaceId, deviceProfileId: deviceId });
            }}
            onArchiveWorkspace={archiveWorkspace}
            onDeleteWorkspace={deleteWorkspace}
          />
        );
      case 'screens':
        return (
          <ScreensPage
            workspaceId={currentWorkspace!.id}
            screens={state.screens}
            components={state.components}
            targets={state.interactionTargets}
            transitions={state.testState === 'no_routes' ? [] : state.transitions}
            flows={state.flows}
            boards={state.boards}
            findings={state.findings}
            selectedScreenId={state.route.params.screenId ?? currentScreen?.id ?? null}
            noScreens={state.testState === 'no_screens' || state.testState === 'empty_workspace'}
            onNavigate={navigate}
            onSelectScreen={setCurrentScreen}
            onAddSeededScreen={() => {
              const id = importScreen({
                title: `Seeded review screen ${workspaceScreens.length + 1}`,
                stableName: `SeededReviewScreen${workspaceScreens.length + 1}`,
                sourceType: 'seeded_react_screen',
                sourceReference: 'seed:generic-review-screen',
              });
              if (id) navigate(`/screens/${id}`);
            }}
            onImportFile={(file, kind) => void handleLocalImport(file, kind)}
            onUpdateScreen={updateScreen}
            onMaskChrome={(screenId) => maskScreenChrome(screenId, true)}
            onAddComponent={addComponent}
            onAddInteraction={addInteractionTarget}
            onLinkTransition={(screenId) => addTransition(screenId)}
            onArchiveScreen={archiveScreen}
            onDeleteScreen={deleteScreen}
          />
        );
      case 'flows':
        return (
          <FlowsPage
            workspaceId={currentWorkspace!.id}
            flows={state.flows}
            screens={workspaceScreens}
            transitions={state.testState === 'no_routes' ? [] : state.transitions}
            steps={state.flowSteps}
            targets={state.interactionTargets}
            checkpoints={state.checkpoints}
            selectedFlowId={state.route.params.flowId ?? currentFlow?.id ?? null}
            playback={state.playback}
            noFlows={state.testState === 'no_flows'}
            onNavigate={navigate}
            onSelectFlow={(flowId) => navigate(`/flows/${flowId}`)}
            onCreateFlow={() => {
              const id = createFlow();
              if (id) navigate(`/flows/${id}`);
            }}
            onRunFlow={runFlow}
            onPauseFlow={pauseFlow}
            onResetFlow={stopFlow}
            onRepairTransition={(transitionId) => {
              const transition = state.transitions.find((item) => item.id === transitionId);
              const target = workspaceScreens.find((screen) => screen.id === 'screen-export-receipt') ?? workspaceScreens.find((screen) => screen.id !== transition?.sourceScreenId);
              if (target) {
                repairTransition(transitionId, target.id);
                if (transition?.sourceScreenId === 'screen-export-settings') patchSharedState({ exportDestinationFixed: true });
              }
            }}
            onAddTransition={(flowId) => {
              const flow = state.flows.find((item) => item.id === flowId);
              if (flow) addTransition(flow.startScreenId);
            }}
            onAddStep={addFlowStep}
            onAddCheckpoint={addCheckpoint}
            onDuplicateFlow={duplicateFlow}
            onArchiveFlow={archiveFlow}
            onReorderStep={reorderFlowStep}
          />
        );
      case 'stage':
        if (state.testState === 'no_board') {
          return <section className="empty-message surface"><div><MonitorPlay aria-hidden="true" /><h2>No presentation board</h2><p>Add a board to place flat ScreenSheets around one active DeviceShell.</p><button className="button button--primary" type="button" onClick={() => navigate('/projects')}>Open workspace</button></div></section>;
        }
        return <StagePage />;
      case 'qa':
        return <QAPage />;
      case 'exports':
        return (
          <ExportsPage
            workspace={currentWorkspace!}
            findings={workspaceFindings}
            qaRuns={state.qaRuns}
            offline={state.offline || state.testState === 'offline_mode'}
            exportBlocked={state.testState === 'export_blocked' || state.testState === 'export_failure'}
            onExport={handleExport}
            onTogglePreference={updatePreference}
            onResetDemo={() => void resetDemo()}
          />
        );
    }
  // Event handlers are stable callbacks from AppContext; revision is the intentional invalidation key.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.revision, state.hydrated, state.route.rawHash, state.testState, state.currentWorkspaceId]);

  async function handleLocalImport(file: File, kind: 'image' | 'manifest') {
    setPermissionState('requesting');
    const fingerprint = `${file.name}:${file.size}:${file.lastModified}`;
    if (importFingerprints.current.has(fingerprint)) {
      setPermissionState('granted');
      return;
    }
    importFingerprints.current.add(fingerprint);

    if (kind === 'manifest') {
      if (!file.name.toLowerCase().endsWith('.json') && file.type !== 'application/json') {
        setTestState('unsupported_image');
        setPermissionState('denied');
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => { setTestState('read_failure'); setPermissionState('denied'); };
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const records = Array.isArray(parsed) ? parsed : Array.isArray(parsed.screens) ? parsed.screens : [parsed];
          let imported = 0;
          for (const record of records.slice(0, 300)) {
            if (!record || typeof record !== 'object') continue;
            const title = String(record.title ?? record.stableName ?? `Imported screen ${imported + 1}`);
            const routePath = String(record.routePath ?? `/prototype/imported-${imported + 1}`);
            if (state.screens.some((screen) => screen.workspaceId === currentWorkspace?.id && screen.routePath === routePath)) continue;
            importScreen({
              title,
              stableName: typeof record.stableName === 'string' ? record.stableName : undefined,
              routePath,
              sourceType: 'html_fragment_manifest',
              sourceReference: `local-manifest:${file.name}`,
              contentBounds: record.contentBounds,
              includesDeviceFrame: Boolean(record.includesDeviceFrame),
              includesSystemChrome: Boolean(record.includesSystemChrome),
            });
            imported += 1;
          }
          setPermissionState('granted');
          navigate('/screens');
        } catch {
          setTestState('read_failure');
          setPermissionState('denied');
        }
      };
      reader.readAsText(file);
      return;
    }

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setTestState('unsupported_image');
      setPermissionState('denied');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setTestState('oversized_image');
      setPermissionState('denied');
      return;
    }

    const existingRelink = state.screens.find(
      (screen) => screen.previewState === 'relink_required' && screen.localState.fileFingerprint === fingerprint,
    );
    const selectedRelink = state.screens.find(
      (screen) => screen.id === state.route.params.screenId && screen.previewState === 'relink_required',
    );
    if (selectedRelink && !existingRelink && selectedRelink.localState.fileFingerprint && selectedRelink.localState.fileFingerprint !== fingerprint) {
      updateScreen(selectedRelink.id, { previewState: 'relink_mismatch' });
      setTestState('relink_mismatch');
      setPermissionState('denied');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => { setTestState('read_failure'); setPermissionState('denied'); };
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => { setTestState('decode_failure'); setPermissionState('denied'); };
      image.onload = async () => {
        const device = state.deviceProfiles.find((profile) => profile.id === currentWorkspace?.deviceProfileId);
        const expectedRatio = device ? device.viewportWidth / device.viewportHeight : 390 / 844;
        const actualRatio = image.naturalWidth / image.naturalHeight;
        const wrongRatio = Math.abs(actualRatio - expectedRatio) / expectedRatio > 0.15;
        const includesSystemChrome = /status|chrome|system[-_ ]?bar/i.test(file.name);
        const includesDeviceFrame = /device|phone|frame|mockup/i.test(file.name);
        let screenId = existingRelink?.id ?? null;
        if (!screenId) {
          screenId = importScreen({
            title: file.name.replace(/\.[^.]+$/, ''),
            sourceType: 'local_screenshot',
            sourceReference: null,
            includesSystemChrome,
            includesDeviceFrame,
            previewState: 'available',
          });
        }
        if (!screenId) return;
        const previewId = `preview-${screenId}`;
        updateScreen(screenId, {
          sourceReference: `local-preview:${previewId}`,
          previewState: 'available',
          includesSystemChrome,
          includesDeviceFrame,
          status: includesSystemChrome || includesDeviceFrame || wrongRatio ? 'needs_bounds_review' : 'imported',
          localState: {
            ...(state.screens.find((screen) => screen.id === screenId)?.localState ?? {}),
            fileFingerprint: fingerprint,
            decodedSize: `${image.naturalWidth}×${image.naturalHeight}`,
            aspectRatioReview: wrongRatio ? 'wrong_aspect_ratio' : 'matched',
            transparentImageAssumption: file.type === 'image/png' ? 'alpha_not_inspected' : 'not_applicable',
          },
        });
        try {
          await putLocalPreview({
            id: previewId,
            screenId,
            fileName: file.name,
            mimeType: file.type,
            byteSize: file.size,
            width: image.naturalWidth,
            height: image.naturalHeight,
            fingerprint,
            state: 'available',
            updatedAt: new Date().toISOString(),
            blob: file,
          });
        } catch {
          updateScreen(screenId, { previewState: 'relink_required' });
          setTestState('indexeddb_failure');
        }
        setPermissionState('granted');
        navigate(`/screens/${screenId}`);
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleExport(kind: ExportKind) {
    if (!currentWorkspace || state.testState === 'export_blocked' || state.testState === 'export_failure') return;
    const serviceKind = (kind === 'workspace_backup' ? 'portable_review_manifest' : kind) as ReviewArtifactKind;
    downloadPreparedArtifact(prepareReviewArtifact(state, serviceKind, currentWorkspace.id));
  }

  const testDescription = TEST_STATE_COPY[state.testState] ?? activeTest?.description;
  const showOffline = state.offline || state.testState === 'offline_mode';
  const showPermission = state.permissionState !== 'not_requested';

  return (
    <div className="ds-shell">
      <aside className="ds-sidebar" aria-label="DeviceStage primary navigation">
        <div className="ds-brand">
          <span className="ds-brand__mark" aria-hidden="true" />
          <span className="ds-brand__copy"><strong>DeviceStage</strong><small>RUNTIME QA STUDIO</small></span>
        </div>
        <nav className="ds-nav" aria-label="Workspace sections">
          <p className="ds-nav__label">Workspace</p>
          {NAV_ITEMS.map(({ id, label, path, Icon }) => (
            <a
              className="ds-nav__link"
              href={`#${path}`}
              key={id}
              aria-current={state.route.section === id ? 'page' : undefined}
              onClick={(event) => { event.preventDefault(); navigate(path); }}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {id === 'screens' ? <span className="nav-count">{workspaceScreens.length}</span> : null}
              {id === 'qa' && openFindings.length ? <span className="nav-count">{openFindings.length}</span> : null}
            </a>
          ))}
        </nav>
        {currentWorkspace ? (
          <div className="ds-sidebar__project">
            <p className="eyebrow">Active workspace</p>
            <strong>{currentWorkspace.name}</strong>
            <small>{currentWorkspace.id}</small>
          </div>
        ) : null}
      </aside>

      <main className="ds-main">
        <header className="ds-topbar">
          <span className="mobile-page-title">{routeLabel}</span>
          <div className="ds-topbar__context">
            <Film aria-hidden="true" />
            <strong>{currentWorkspace?.name ?? 'Workspace library'}</strong>
            <span>/</span>
            <span>{routeLabel}</span>
          </div>
          <div className="ds-topbar__actions">
            <span className={`badge ${saveState === 'failed' ? 'badge--danger' : saveState === 'saved' ? 'badge--success' : 'badge--info'}`}>
              {saveState}
            </span>
            <details className="test-state-popover">
              <summary className="button button--small"><TestTube2 aria-hidden="true" /> Test state</summary>
              <div className="test-state-popover__panel">
                <TestStateMenu
                  options={TEST_STATES}
                  value={state.testState}
                  onChange={(id) => setTestState(id as TestStateId)}
                />
              </div>
            </details>
          </div>
        </header>

        {showOffline ? <OfflineBanner queuedCount={state.persistence.state === 'saving' ? 1 : 0} /> : null}
        {showPermission ? <div className="global-status-region"><PermissionState status={state.permissionState} /></div> : null}
        {state.testState !== 'default' && state.testState !== 'initial_loading' ? (
          <div className={`test-state-banner ${state.testState.includes('failure') || state.testState.includes('broken') ? 'is-danger' : ''}`} role="status">
            <TestTube2 aria-hidden="true" />
            <span><strong>Test state · {activeTest?.label ?? state.testState.replaceAll('_', ' ')}</strong><small>{testDescription ?? 'This deterministic edge state is active without editing source code.'}</small></span>
            <button className="button button--small" type="button" onClick={() => setTestState('default')}>Return to default</button>
          </div>
        ) : null}
        {state.persistence.state === 'failed' || state.testState === 'save_failure' || state.testState === 'indexeddb_failure' ? (
          <div className="test-state-banner is-danger" role="alert">
            <ScanSearch aria-hidden="true" />
            <span><strong>Local persistence needs attention</strong><small>{state.persistence.error ?? 'The visible failure state is simulated; current in-memory records remain available.'}</small></span>
            <button className="button button--small" type="button" onClick={() => void resetDemo()}>Recover demo</button>
          </div>
        ) : null}

        <div className={`ds-content route-${state.route.section}`}>{routeContent}</div>
      </main>

      <nav className="mobile-bottom-nav" aria-label="Mobile workspace navigation">
        {NAV_ITEMS.map(({ id, label, path, Icon }) => (
          <a href={`#${path}`} key={id} aria-current={state.route.section === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); navigate(path); }}>
            <Icon aria-hidden="true" /><span>{label}</span>
          </a>
        ))}
      </nav>

      {state.toast ? (
        <div className="toast-region">
          <Toast
            message={state.toast.message}
            tone={state.toast.tone === 'success' ? 'passed' : state.toast.tone === 'danger' ? 'danger' : state.toast.tone === 'warning' ? 'warning' : 'neutral'}
            onDismiss={dismissToast}
          />
        </div>
      ) : null}
      <div className="sr-only" aria-live="polite">{routeLabel} opened. {testDescription ?? ''}</div>
    </div>
  );
}

export default App;
