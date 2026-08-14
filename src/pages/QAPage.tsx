import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Crop, GitBranch, MoveDown, Ruler, ScanSearch } from 'lucide-react';
import {
  QALab,
  type EvidenceItem,
  type QAFindingModel,
  type QARunModel,
} from '../components/qa/QALab';
import { downloadPreparedArtifact, prepareReviewArtifact } from '../services/exports';
import { useApp } from '../state/AppContext';

export function QAPage() {
  const app = useApp();
  const {
    state,
    currentWorkspace,
    currentDeviceProfile,
    currentFlow,
    currentBoard,
    currentRuntime,
    workspaceScreens,
    workspaceFindings,
    navigate,
    maskScreenChrome,
    updateScreen,
    updateComponent,
    repairTransition,
    patchSharedState,
    updatePreference,
    runQA,
    pauseQA,
    stopQA,
    addRepairNote,
    markReadyForRetest,
    retestFinding,
    acceptKnownLimitation,
    approveCheckpoint,
    setAssistantState,
  } = app;
  const [selectedRunId, setSelectedRunId] = useState<string | undefined>();
  const [selectedFlowId, setSelectedFlowId] = useState(currentFlow?.id ?? '');
  const [liveMessage, setLiveMessage] = useState('QA Lab ready. Fictional deterministic evidence is available for inspection.');
  const [compareOpen, setCompareOpen] = useState(false);
  const assistantTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (assistantTimer.current) window.clearTimeout(assistantTimer.current);
  }, []);

  if (!currentWorkspace || !currentDeviceProfile) {
    return (
      <section className="empty-message surface">
        <div><ScanSearch aria-hidden="true" /><h2>No workspace to test</h2><p>Open or create a workspace first.</p><button className="button button--primary" type="button" onClick={() => navigate('/projects')}>Open projects</button></div>
      </section>
    );
  }

  const workspace = currentWorkspace;
  const deviceProfile = currentDeviceProfile;

  const workspaceRuns = state.qaRuns
    .filter((run) => run.workspaceId === workspace.id)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  const latestActiveRun = workspaceRuns.find((run) => ['queued', 'preparing', 'running'].includes(run.state));
  const runState = latestActiveRun?.state ?? 'idle';
  const selectedFindingId = state.route.params.findingId ?? workspaceFindings[0]?.id;

  const qaRuns: QARunModel[] = workspaceRuns.map((run) => {
    const device = state.deviceProfiles.find((item) => item.id === run.deviceProfileId);
    const flow = state.flows.find((item) => item.id === run.flowId);
    return {
      id: run.id,
      state: run.state,
      flowId: run.flowId ?? undefined,
      flowTitle: flow?.title ?? 'All workspace checks',
      deviceLabel: device?.name ?? 'Missing device profile',
      viewportLabel: device ? `${device.viewportWidth}×${device.viewportHeight}` : 'unknown viewport',
      mode: run.mode.replaceAll('_', ' '),
      startedAt: run.startedAt,
      completedAt: run.completedAt ?? undefined,
      passedChecks: run.checkpointResults.filter((item) => item.state === 'passed').length,
      failedChecks: run.checkpointResults.filter((item) => item.state === 'failed').length,
      findingCount: run.findingIds.length,
      persistenceResult: run.persistenceResult,
      knownLimitations: run.knownLimitations,
      fictional: true,
    };
  });

  const qaFindings: QAFindingModel[] = workspaceFindings.map((finding) => {
    const screen = workspaceScreens.find((item) => item.id === finding.screenId);
    const component = state.components.find((item) => item.id === finding.componentId);
    const flow = state.flows.find((item) => item.id === finding.flowId);
    const notes = state.repairNotes.filter((note) => finding.repairNoteIds.includes(note.id));
    const retest = state.retestResults
      .filter((item) => item.findingId === finding.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const evidence: EvidenceItem[] = finding.evidence.map((item) => ({
      id: item.id,
      label: item.label,
      value: typeof item.value === 'string' ? item.value : JSON.stringify(item.value),
      kind:
        item.kind === 'bounds'
          ? 'measurement'
          : item.kind === 'human_note'
            ? 'behavior'
            : item.kind,
    }));
    return {
      id: finding.id,
      type: finding.type,
      severity: finding.severity,
      state: finding.state,
      title: finding.title,
      description: finding.description,
      expected: finding.expected,
      observed: finding.observed,
      screenId: finding.screenId ?? undefined,
      screenTitle: screen?.title,
      componentId: finding.componentId ?? undefined,
      componentLabel: component?.stableName,
      flowId: finding.flowId ?? undefined,
      flowTitle: flow?.title,
      inputsUsed: finding.evidence.length
        ? finding.evidence.map((item) => `${item.kind}: ${item.label}`)
        : ['Stored ScreenDefinition', 'Active DeviceProfile', 'Modeled RouteTransition'],
      detectionRule: finding.detectionRule,
      confidence: finding.confidence,
      unsupportedAssumptions: finding.unsupportedAssumptions,
      suggestedRepairLocation: finding.suggestedRepairLocation,
      retestChecklist: [
        'Inspect the modeled screen and affected component',
        'Apply the repair without changing the baseline automatically',
        'Mark ready for retest and run the current check',
      ],
      evidence,
      assistantState: state.assistantState,
      repairNotes: notes.map((note) => ({
        id: note.id,
        authorLabel: 'Local reviewer',
        note: note.text,
        createdAt: note.createdAt,
        changedStateTo: finding.state,
      })),
      latestRetest: retest
        ? {
            id: retest.id,
            state: retest.state,
            runId: retest.qaRunId,
            checkedAt: retest.createdAt,
            summary: retest.message,
          }
        : undefined,
      createdAt: finding.createdAt,
      fictional: true,
    };
  });

  const latestTwo = qaRuns.slice(0, 2);

  function exportQA() {
    downloadPreparedArtifact(prepareReviewArtifact(state, 'qa_report', workspace.id));
    setLiveMessage('Fictional QA report downloaded locally as Markdown.');
  }

  function repairTimelineChrome() {
    maskScreenChrome('screen-timeline-editor', true);
    setLiveMessage('Timeline supplied chrome is masked. The finding still requires a current retest.');
  }

  function repairAssistantSafeArea() {
    const screen = workspaceScreens.find((item) => item.id === 'screen-ai-assistant');
    if (screen) {
      updateScreen(screen.id, { contentBounds: { ...screen.contentBounds, y: deviceProfile.topInset } });
      setLiveMessage(`AI Assistant content moved to y=${deviceProfile.topInset}. Repair recorded; retest still required.`);
    }
  }

  function repairTouchTarget() {
    const finding = workspaceFindings.find((item) => item.type === 'touch_target_too_small');
    const component = state.components.find((item) => item.id === finding?.componentId);
    if (component) {
      updateComponent(component.id, { bounds: { ...component.bounds, width: 44, height: 44 } });
      setLiveMessage('AI approval target expanded to 44×44 internal pixels. Retest still required.');
    }
  }

  function repairExportRoute() {
    const transition = state.transitions.find(
      (item) => item.workspaceId === workspace.id && item.sourceScreenId === 'screen-export-settings',
    );
    if (transition) {
      repairTransition(transition.id, 'screen-export-receipt');
      patchSharedState({ exportDestinationFixed: true });
      setLiveMessage('Export now targets Export Receipt. Stored transition and runtime state were repaired; retest still required.');
    }
  }

  function repairRuntimeParity() {
    patchSharedState({ presentationRuntimeParity: 'aligned' });
    if (currentBoard && currentRuntime && currentBoard.activeDeviceScreenId !== currentRuntime.currentScreenId) {
      app.selectStageScreen(currentRuntime.currentScreenId, currentBoard.id);
    }
    setLiveMessage('Presentation and immersive snapshots now share the active runtime state. Retest still required.');
  }

  return (
    <section className="qa-page-wrap">
      <div className="qa-repair-bar surface" aria-label="Human-controlled repair sandbox">
        <div>
          <p className="eyebrow">Repair sandbox · human actions</p>
          <strong>Apply a modeled repair, then retest the finding</strong>
          <small>These controls never mark a finding passed. Only the current deterministic retest can do that.</small>
        </div>
        <div className="qa-repair-bar__actions">
          <button className="button button--small" type="button" onClick={repairTimelineChrome}><Crop aria-hidden="true" /> Mask Timeline chrome</button>
          <button className="button button--small" type="button" onClick={repairAssistantSafeArea}><MoveDown aria-hidden="true" /> Fix top inset</button>
          <button className="button button--small" type="button" onClick={repairTouchTarget}><Ruler aria-hidden="true" /> Set target 44×44</button>
          <button className="button button--small" type="button" onClick={repairExportRoute}><GitBranch aria-hidden="true" /> Repair Export route</button>
          <button className="button button--small" type="button" onClick={repairRuntimeParity}><CheckCircle2 aria-hidden="true" /> Align runtime state</button>
          <button className="button button--small" type="button" onClick={() => { updatePreference('reducedMotion', true); setLiveMessage('Reduced Motion enabled; retest still required.'); }}><CheckCircle2 aria-hidden="true" /> Enable Reduced Motion</button>
        </div>
      </div>

      {compareOpen ? (
        <div className="qa-compare surface" role="region" aria-label="QA run comparison">
          <div><p className="eyebrow">Run comparison</p><h2>Latest deterministic runs</h2></div>
          {latestTwo.map((run) => (
            <div key={run.id}><strong>{run.state}</strong><span>{run.viewportLabel}</span><small>{run.passedChecks} passed · {run.failedChecks} failed · {run.findingCount} findings</small></div>
          ))}
          <button className="button button--quiet" type="button" onClick={() => setCompareOpen(false)}>Close comparison</button>
        </div>
      ) : null}

      <QALab
        runs={qaRuns}
        findings={qaFindings}
        selectedRunId={selectedRunId ?? qaRuns[0]?.id}
        selectedFindingId={selectedFindingId}
        inspectorState={state.assistantState}
        runState={runState}
        availableFlows={state.flows.filter((flow) => flow.workspaceId === workspace.id && flow.state !== 'archived').map((flow) => ({ id: flow.id, title: flow.title }))}
        selectedFlowId={selectedFlowId}
        liveMessage={liveMessage}
        onSelectFlow={setSelectedFlowId}
        onRunAll={() => { runQA(null); setLiveMessage('All deterministic checks started across five configured viewports.'); }}
        onRunFlow={() => { runQA(selectedFlowId); setLiveMessage('Selected flow QA started. Duplicate taps are ignored while a run is active.'); }}
        onPauseRun={() => { pauseQA(); setLiveMessage('QA run paused as an interrupted local checkpoint.'); }}
        onStopRun={() => { stopQA(); setLiveMessage('QA run stopped. Existing evidence and workspace data remain intact.'); }}
        onCompareRuns={() => { setCompareOpen(true); setLiveMessage('Comparing the two latest saved fictional QA runs.'); }}
        onExportReport={exportQA}
        onOpenRun={(runId) => { setSelectedRunId(runId); setLiveMessage(`Opened QA run ${runId}.`); }}
        onRerun={(runId) => { const run = state.qaRuns.find((item) => item.id === runId); runQA(run?.flowId ?? null); }}
        onExportRun={exportQA}
        onInspectFinding={(findingId) => { navigate(`/qa/findings/${findingId}`); app.setFindingInspecting(findingId); setLiveMessage(`Inspecting ${findingId}.`); }}
        onAddRepairNote={(findingId, note) => { addRepairNote(findingId, note); setLiveMessage('Repair note added. The finding is not passed.'); }}
        onMarkReadyForRetest={(findingId) => { markReadyForRetest(findingId); setLiveMessage('Finding marked ready for retest; it is not yet passed.'); }}
        onRetest={(findingId) => { retestFinding(findingId); setLiveMessage('Current deterministic check is rerunning against the repaired model.'); }}
        onAcceptLimitation={(findingId) => { acceptKnownLimitation(findingId); setLiveMessage('Known limitation accepted and retained in exports.'); }}
        onApproveCheckpoint={(findingId) => {
          const finding = state.findings.find((item) => item.id === findingId);
          const checkpoint = state.checkpoints.find((item) => item.flowId === finding?.flowId && item.screenId === finding?.screenId);
          if (checkpoint) {
            approveCheckpoint(checkpoint.id);
            setLiveMessage(checkpoint.lastResult === 'passed' ? 'Passed checkpoint approved with existing evidence.' : 'Approval blocked: the current checkpoint has not passed.');
          } else setLiveMessage('Approval blocked: no modeled checkpoint maps to this finding.');
        }}
        onRunInspector={(findingId) => {
          if (!findingId) return;
          if (assistantTimer.current) window.clearTimeout(assistantTimer.current);
          setAssistantState('inspecting');
          setLiveMessage('Prototype Inspector is evaluating stored bounds, routes, and state snapshots locally.');
          assistantTimer.current = window.setTimeout(() => {
            setAssistantState('completed');
            setLiveMessage('Prototype Inspector completed. Suggestions did not modify the baseline or pass findings.');
          }, 380);
        }}
        onAcceptInspectorPlan={() => { setAssistantState('accepted_by_user'); setLiveMessage('Repair plan accepted for human execution. No baseline change was made.'); }}
        onEditInspectorPlan={() => { setAssistantState('edited_by_user'); setLiveMessage('Repair plan marked edited by the reviewer.'); }}
        onRejectInspectorPlan={() => { setAssistantState('rejected_by_user'); setLiveMessage('Repair plan rejected. Manual QA remains fully available.'); }}
      />
    </section>
  );
}
