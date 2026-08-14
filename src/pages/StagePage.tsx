import { useEffect, useMemo, useState } from 'react';
import { Eye, Layers3, RotateCcw, Ruler, ShieldCheck } from 'lucide-react';
import { DeviceShell } from '../components/device/DeviceShell';
import type { PrototypeAction, SharedPrototypeState } from '../components/device/PrototypeScreens';
import { PresentationCanvas, type FlowPlaybackModel, type StageLayoutMode, type StageScreenSheet } from '../components/stage/Stage';
import { useApp } from '../state/AppContext';

function previewKind(screenId: string): StageScreenSheet['previewKind'] {
  const id = screenId.replace('screen-', '');
  if (id === 'launch') return 'launch';
  if (id === 'guest-import') return 'import';
  if (id === 'media-picker') return 'media';
  if (id === 'journey-classification') return 'classification';
  if (id === 'ai-analysis') return 'analysis';
  if (id === 'highlight-folder') return 'highlights';
  if (id === 'storyline-builder') return 'storyline';
  if (id === 'music-and-beat') return 'music';
  if (id === 'timeline-editor') return 'timeline';
  if (id === 'ai-assistant') return 'assistant';
  if (id === 'export-settings') return 'export';
  if (id === 'export-receipt') return 'receipt';
  return 'generic';
}

export function StagePage() {
  const app = useApp();
  const {
    state,
    currentWorkspace,
    currentDeviceProfile,
    currentChromeProfile,
    currentBoard,
    currentRuntime,
    currentFlow,
    workspaceScreens,
    workspaceFindings,
    navigate,
    navigateRuntime,
    patchSharedState,
    updateDeviceProfile,
    updateDevice,
    updateChrome,
    updatePreference,
    updateBoard,
    selectStageScreen,
    setImmersive,
    runFlow,
    pauseFlow,
    resumeFlow,
    stopFlow,
    addBoardSheet,
    removeBoardSheet,
    reorderBoardSheet,
  } = app;
  const [showLayerInspector, setShowLayerInspector] = useState(true);
  const [liveMessage, setLiveMessage] = useState('Presentation board ready. The center device is the only interactive runtime.');

  const immersive = state.route.query.immersive === '1';

  useEffect(() => {
    const requested = state.route.query.screen;
    if (requested && workspaceScreens.some((screen) => screen.id === requested) && requested !== currentRuntime?.currentScreenId) {
      selectStageScreen(requested);
      setLiveMessage(`${workspaceScreens.find((screen) => screen.id === requested)?.title ?? 'Screen'} loaded into the shared runtime.`);
    }
  }, [state.route.query.screen, workspaceScreens, currentRuntime?.currentScreenId, selectStageScreen]);

  if (!currentWorkspace || !currentDeviceProfile || !currentChromeProfile || !currentBoard || !currentRuntime) {
    return (
      <section className="empty-message surface">
        <div>
          <Layers3 aria-hidden="true" />
          <h2>No presentation board</h2>
          <p>Create a workspace and add ScreenDefinitions before opening the presentation stage.</p>
          <button className="button button--primary" type="button" onClick={() => navigate('/projects')}>Open projects</button>
        </div>
      </section>
    );
  }

  const activeScreen = workspaceScreens.find((screen) => screen.id === currentRuntime.currentScreenId) ?? workspaceScreens[0];
  if (!activeScreen) return null;
  const sideScreenIds = currentBoard.screenSheetIds.filter((id) => id !== activeScreen.id);
  for (const screen of workspaceScreens) {
    if (sideScreenIds.length >= 4) break;
    if (screen.id !== activeScreen.id && !sideScreenIds.includes(screen.id)) sideScreenIds.push(screen.id);
  }
  const boardScreenIds = [activeScreen.id, ...sideScreenIds.slice(0, 4)];
  const sheets: StageScreenSheet[] = boardScreenIds
    .map((id) => workspaceScreens.find((screen) => screen.id === id))
    .filter((screen): screen is NonNullable<typeof screen> => Boolean(screen))
    .map((screen) => {
      const screenFindings = workspaceFindings.filter(
        (finding) => finding.screenId === screen.id && !['passed', 'accepted_limitation', 'superseded'].includes(finding.state),
      );
      const severity = screenFindings.some((finding) => finding.severity === 'P0')
        ? 'P0'
        : screenFindings.some((finding) => finding.severity === 'P1')
          ? 'P1'
          : undefined;
      return {
        id: screen.id,
        title: screen.title,
        routePath: screen.routePath,
        stableName: screen.stableName,
        status: screen.status.replaceAll('_', ' '),
        statusTone: severity === 'P0' ? 'p0' : severity === 'P1' ? 'p1' : screen.status === 'tested' ? 'passed' : 'neutral',
        previewKind: previewKind(screen.id),
        sourceLabel: screen.sourceType.replaceAll('_', ' '),
        missingSource: screen.previewState === 'relink_required',
        invalid: screen.status === 'invalid',
        annotations: screenFindings.map((finding, index) => ({
          id: finding.id,
          label: finding.title,
          x: 18 + (index * 19) % 62,
          y: 14 + (index * 23) % 68,
          severity: finding.severity,
        })),
      };
    });

  const screenIndex = Math.max(0, workspaceScreens.findIndex((screen) => screen.id === activeScreen.id));
  const unsafeAssistant = activeScreen.id === 'screen-ai-assistant' && activeScreen.contentBounds.y < currentDeviceProfile.topInset;
  const showQA = currentBoard.showAnnotations && !currentWorkspace.presentationPreferences.cleanPresentation;
  const playback: FlowPlaybackModel = {
    state:
      state.playback.state === 'passed'
        ? 'completed'
        : state.playback.state === 'failed'
          ? 'failed'
          : state.playback.state,
    title: currentFlow?.title ?? 'No stored flow',
    currentStep: state.playback.position,
    totalSteps: currentFlow?.stepIds.length ?? 0,
    currentAction: currentFlow
      ? state.flowSteps.find(
          (step) => step.flowId === currentFlow.id && step.order === state.playback.position,
        )?.action
      : undefined,
    failureMessage: state.playback.error ?? undefined,
  };

  const changePresentationScreen = (screenId: string) => {
    selectStageScreen(screenId, currentBoard.id);
    if (state.route.query.screen) navigate(immersive ? '/stage?immersive=1' : '/stage');
    setLiveMessage(`${workspaceScreens.find((screen) => screen.id === screenId)?.title ?? 'Screen'} loaded into the active device. Flat sheets remain non-interactive.`);
  };

  const handleAppNavigation = (targetId: string) => {
    const target = workspaceScreens.find((screen) => screen.id === targetId || screen.id === `screen-${targetId}` || (targetId === 'music-beat' && screen.id === 'screen-music-and-beat'));
    const transition = state.transitions.find(
      (item) => item.sourceScreenId === activeScreen.id && target && item.targetScreenId === target.id,
    );
    if (!target || !transition || ['broken_destination', 'failed'].includes(transition.status)) {
      setLiveMessage(`Navigation blocked: ${activeScreen.title} has no valid stored destination for ${targetId}. A QA finding is available.`);
      app.setTestState('broken_destination');
      return;
    }
    navigateRuntime(target.id, transition.stateMutation);
    setLiveMessage(`Application route changed to ${target.title}. SystemChrome remained mounted.`);
  };

  const handlePrototypeAction = (action: PrototypeAction) => {
    if (action.type === 'broken_destination') {
      app.setTestState('broken_destination');
      setLiveMessage('Export is blocked by the modeled broken destination. Repair the stored transition in Flows or QA.');
    } else if (action.type === 'qa_evidence') {
      setLiveMessage(`QA evidence recorded: ${action.label}`);
    }
  };

  const activeDevice = (
    <DeviceShell
      deviceProfile={currentDeviceProfile}
      orientation={currentDeviceProfile.orientation}
      displayScale={currentWorkspace.presentationPreferences.displayScale}
      activeScreenId={activeScreen.id}
      sharedState={currentRuntime.sharedAppState as SharedPrototypeState}
      reviewTime={currentChromeProfile.fixedTime}
      timeMode={currentChromeProfile.timeMode}
      chromeAppearance={currentChromeProfile.appearance === 'hidden' ? 'auto' : currentChromeProfile.appearance}
      showSystemChrome={currentWorkspace.presentationPreferences.showSystemChrome && currentChromeProfile.appearance !== 'hidden'}
      showSignal={currentChromeProfile.showSignal}
      showWifi={currentChromeProfile.showWifi}
      showBattery={currentChromeProfile.showBattery}
      batteryLevel={currentChromeProfile.batteryLevel}
      showHomeIndicator={currentChromeProfile.showHomeIndicator}
      showSafeAreaGuides={currentWorkspace.presentationPreferences.showSafeAreas}
      showQAOverlay={showQA}
      inspectionMode={false}
      maskDuplicateChrome={Boolean(activeScreen.chromeMasked)}
      assistantSafeAreaCollision={unsafeAssistant}
      runtimeMode={immersive ? 'immersive' : state.playback.state === 'running' ? 'flow_playback' : 'presentation'}
      onNavigate={handleAppNavigation}
      onSharedStateChange={patchSharedState}
      onAction={handlePrototypeAction}
    />
  );

  const layerInspector = showLayerInspector ? (
    <div className="stage-layer-inspector surface">
      <div className="panel-header">
        <div><p className="eyebrow">Live ownership</p><h2>Runtime layers</h2></div>
        <button className="icon-button" type="button" aria-label="Hide layer inspector" onClick={() => setShowLayerInspector(false)}><Eye aria-hidden="true" /></button>
      </div>
      <ol className="layer-contract-list">
        <li><span>01</span><div><strong>PresentationCanvas</strong><small>Board, labels, zoom, review controls</small></div></li>
        <li><span>02</span><div><strong>DeviceFrame</strong><small>Bezel, clipping, shadow</small></div></li>
        <li className="is-persistent"><span>03</span><div><strong>SystemChrome</strong><small>Mounted once · {currentChromeProfile.fixedTime} · signal / Wi-Fi / battery</small></div></li>
        <li><span>04</span><div><strong>AppRuntime</strong><small>{activeScreen.routePath} · history {currentRuntime.navigationHistory.length}</small></div></li>
        <li><span>05</span><div><strong>ScreenContent</strong><small>{activeScreen.stableName}</small></div></li>
        <li><span>06</span><div><strong>QAOverlay</strong><small>{showQA ? 'Inspection visible' : 'Clean presentation hidden'}</small></div></li>
      </ol>
      <div className="stage-device-controls stack">
        <div className="field">
          <label htmlFor="stage-device-profile">Device profile</label>
          <select id="stage-device-profile" value={currentDeviceProfile.id} onChange={(event) => updateDeviceProfile(event.target.value)}>
            {state.deviceProfiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
          </select>
        </div>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="stage-display-scale">Display scale</label>
            <input
              id="stage-display-scale"
              type="number"
              min="0.4"
              max="1"
              step="0.02"
              value={currentWorkspace.presentationPreferences.displayScale}
              onChange={(event) => updatePreference('displayScale', Number(event.target.value))}
            />
          </div>
          <div className="field">
            <label htmlFor="stage-orientation">Orientation</label>
            <select
              id="stage-orientation"
              value={currentDeviceProfile.orientation}
              onChange={(event) => updateDevice(currentDeviceProfile.id, { orientation: event.target.value as 'portrait' | 'landscape' })}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
        </div>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="stage-review-time">Review time</label>
            <input
              className="mono"
              id="stage-review-time"
              value={currentChromeProfile.fixedTime}
              onChange={(event) => updateChrome({ fixedTime: event.target.value, timeMode: 'custom_fixed_time' })}
            />
          </div>
          <div className="field">
            <label htmlFor="stage-chrome-appearance">Chrome</label>
            <select
              id="stage-chrome-appearance"
              value={currentChromeProfile.appearance}
              onChange={(event) => updateChrome({ appearance: event.target.value as 'light' | 'dark' | 'hidden' })}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="hidden">Hidden</option>
            </select>
          </div>
        </div>
        <label className="inline-check"><input type="checkbox" checked={currentWorkspace.presentationPreferences.showSafeAreas} onChange={(event) => updatePreference('showSafeAreas', event.target.checked)} />Safe-area guides</label>
        <label className="inline-check"><input type="checkbox" checked={currentWorkspace.presentationPreferences.showSystemChrome} onChange={(event) => updatePreference('showSystemChrome', event.target.checked)} />Shared SystemChrome</label>
        <button
          className="button button--small"
          type="button"
          onClick={() => {
            updateBoard(currentBoard.id, { zoom: 1, panPosition: { x: 0, y: 0 } });
            updatePreference('displayScale', currentDeviceProfile.displayScale);
          }}
        >
          <RotateCcw aria-hidden="true" /> Reset viewport
        </button>
      </div>
      <div className="notice"><ShieldCheck aria-hidden="true" /> Scaling affects presentation size only. Internal {currentDeviceProfile.viewportWidth}×{currentDeviceProfile.viewportHeight} bounds remain unchanged.</div>
    </div>
  ) : (
    <button className="button" type="button" onClick={() => setShowLayerInspector(true)}><Layers3 aria-hidden="true" /> Inspect layers</button>
  );

  const selectRelative = (direction: -1 | 1) => {
    const all = workspaceScreens;
    const next = all[(screenIndex + direction + all.length) % all.length];
    if (next) changePresentationScreen(next.id);
  };

  return (
    <PresentationCanvas
      boardTitle={currentBoard.title}
      boardState={currentBoard.state}
      sheets={sheets}
      activeScreenId={activeScreen.id}
      activeDevice={activeDevice}
      immersive={immersive}
      cleanPresentation={currentWorkspace.presentationPreferences.cleanPresentation}
      playback={playback}
      panPosition={currentBoard.panPosition}
      activeScreenTitle={activeScreen.title}
      activeRoutePath={activeScreen.routePath}
      zoom={currentBoard.zoom}
      layoutMode={currentBoard.layoutMode as StageLayoutMode}
      showRouteLabels={currentWorkspace.presentationPreferences.showRouteLabels}
      showAnnotations={currentBoard.showAnnotations}
      canGoPrevious={workspaceScreens.length > 1}
      canGoNext={workspaceScreens.length > 1}
      onPrevious={() => selectRelative(-1)}
      onNext={() => selectRelative(1)}
      onOpenScreen={() => navigate(`/screens/${activeScreen.id}`)}
      onEnterImmersive={() => {
        setImmersive(true);
        navigate('/stage?immersive=1');
        setLiveMessage(`Immersive mode entered on ${activeScreen.title}. Route, history, shared state, overlays, and playback position were preserved.`);
      }}
      onExitImmersive={() => {
        setImmersive(false);
        navigate('/stage');
        setLiveMessage(`Returned to ${currentBoard.title}. Selected sheet and board position were restored.`);
      }}
      onZoomIn={() => updateBoard(currentBoard.id, { zoom: Math.min(1.4, Number((currentBoard.zoom + 0.1).toFixed(2))) })}
      onZoomOut={() => updateBoard(currentBoard.id, { zoom: Math.max(0.5, Number((currentBoard.zoom - 0.1).toFixed(2))) })}
      onFit={() => updateBoard(currentBoard.id, { zoom: 1, panPosition: { x: 0, y: 0 } })}
      onPan={(direction) => {
        const delta = 32;
        updateBoard(currentBoard.id, {
          panPosition: {
            x: currentBoard.panPosition.x + (direction === 'left' ? -delta : direction === 'right' ? delta : 0),
            y: currentBoard.panPosition.y + (direction === 'up' ? -delta : direction === 'down' ? delta : 0),
          },
        });
      }}
      onLayoutChange={(layoutMode) => updateBoard(currentBoard.id, { layoutMode })}
      onToggleRouteLabels={() => updatePreference('showRouteLabels', !currentWorkspace.presentationPreferences.showRouteLabels)}
      onToggleAnnotations={() => updateBoard(currentBoard.id, { showAnnotations: !currentBoard.showAnnotations })}
      onAddSheet={() => {
        const candidate = workspaceScreens.find((screen) => screen.id !== activeScreen.id && !currentBoard.screenSheetIds.includes(screen.id));
        if (candidate) addBoardSheet(candidate.id, currentBoard.id);
        else setLiveMessage('Every registered screen is already represented on this board.');
      }}
      onSelectSheet={changePresentationScreen}
      onMoveSheet={(screenId, direction) => reorderBoardSheet(screenId, direction === 'before' ? -1 : 1, currentBoard.id)}
      onRemoveSheet={(screenId) => removeBoardSheet(screenId, currentBoard.id)}
      onOpenSheetDetail={(screenId) => navigate(`/screens/${screenId}`)}
      onStartPlayback={() => state.playback.state === 'paused' ? resumeFlow() : runFlow(currentFlow?.id)}
      onPausePlayback={pauseFlow}
      onResetPlayback={stopFlow}
      onStopPlayback={stopFlow}
      layerInspector={layerInspector}
      liveMessage={liveMessage}
    />
  );
}
