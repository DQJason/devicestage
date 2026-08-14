import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CirclePlus,
  Copy,
  Diamond,
  GitBranch,
  Link2,
  ListChecks,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  Square,
} from 'lucide-react';
import type {
  Checkpoint,
  FlowStep,
  InteractionTarget,
  PlaybackState,
  PrototypeFlow,
  RouteTransition,
  ScreenDefinition,
} from '../domain/types';

interface FlowsPageProps {
  workspaceId: string;
  flows: PrototypeFlow[];
  screens: ScreenDefinition[];
  transitions: RouteTransition[];
  steps: FlowStep[];
  targets: InteractionTarget[];
  checkpoints: Checkpoint[];
  selectedFlowId: string | null;
  playback: PlaybackState;
  noFlows?: boolean;
  onNavigate: (path: string) => void;
  onSelectFlow: (flowId: string) => void;
  onCreateFlow: () => void;
  onRunFlow: (flowId: string) => void;
  onPauseFlow: () => void;
  onResetFlow: () => void;
  onRepairTransition: (transitionId: string) => void;
  onAddTransition: (flowId: string) => void;
  onAddStep: (flowId: string) => void;
  onAddCheckpoint: (flowId: string) => void;
  onDuplicateFlow: (flowId: string) => void;
  onArchiveFlow: (flowId: string) => void;
  onReorderStep: (stepId: string, direction: -1 | 1) => void;
}

const NODE_WIDTH = 118;
const NODE_GAP = 26;

function nodePosition(index: number) {
  const column = index % 6;
  const row = Math.floor(index / 6);
  return { x: 16 + column * (NODE_WIDTH + NODE_GAP), y: 22 + row * 128 };
}

export function RouteGraph({
  screens,
  transitions,
  activeScreenId,
  onOpenScreen,
}: {
  screens: ScreenDefinition[];
  transitions: RouteTransition[];
  activeScreenId?: string | null;
  onOpenScreen: (screenId: string) => void;
}) {
  const positions = new Map(screens.map((screen, index) => [screen.id, nodePosition(index)]));
  return (
    <div className="route-graph" aria-label="Route graph. A complete text alternative follows below.">
      <div className="route-graph__canvas">
        <svg className="route-graph__lines" viewBox="0 0 900 268" role="img" aria-label="Stored route transition diagram">
          <defs>
            <marker id="route-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#8da4bc" />
            </marker>
            <marker id="route-arrow-broken" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#c94e48" />
            </marker>
          </defs>
          {transitions.map((transition) => {
            const source = positions.get(transition.sourceScreenId);
            const target = positions.get(transition.targetScreenId);
            if (!source || !target) return null;
            const broken = transition.status === 'broken_destination' || transition.status === 'failed';
            const sx = source.x + NODE_WIDTH;
            const sy = source.y + 34;
            const tx = target.x;
            const ty = target.y + 34;
            const wraps = target.y > source.y && tx < sx;
            const path = wraps
              ? `M${sx},${sy} C${sx + 32},${sy + 32} ${tx - 32},${ty - 32} ${tx},${ty}`
              : `M${sx},${sy} C${sx + 22},${sy} ${tx - 22},${ty} ${tx},${ty}`;
            return (
              <path
                key={transition.id}
                className={`route-graph__line ${broken ? 'route-graph__line--broken' : ''}`}
                d={path}
                markerEnd={`url(#${broken ? 'route-arrow-broken' : 'route-arrow'})`}
              />
            );
          })}
        </svg>
        {screens.map((screen, index) => {
          const position = nodePosition(index);
          return (
            <button
              className="route-node"
              style={{ left: position.x, top: position.y, borderColor: activeScreenId === screen.id ? 'var(--action)' : undefined }}
              key={screen.id}
              type="button"
              onClick={() => onOpenScreen(screen.id)}
            >
              <span className="route-node__index">S{String(index + 1).padStart(2, '0')}</span>
              <strong>{screen.title}</strong>
              <span>{screen.routePath}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FlowsPage({
  workspaceId,
  flows,
  screens,
  transitions,
  steps,
  targets,
  checkpoints,
  selectedFlowId,
  playback,
  noFlows,
  onNavigate,
  onSelectFlow,
  onCreateFlow,
  onRunFlow,
  onPauseFlow,
  onResetFlow,
  onRepairTransition,
  onAddTransition,
  onAddStep,
  onAddCheckpoint,
  onDuplicateFlow,
  onArchiveFlow,
  onReorderStep,
}: FlowsPageProps) {
  const [view, setView] = useState<'graph' | 'list'>('graph');
  const workspaceFlows = noFlows ? [] : flows.filter((flow) => flow.workspaceId === workspaceId && flow.state !== 'archived');
  const selectedFlow = workspaceFlows.find((flow) => flow.id === selectedFlowId) ?? workspaceFlows[0];
  const flowSteps = selectedFlow
    ? steps.filter((step) => step.flowId === selectedFlow.id).sort((a, b) => a.order - b.order)
    : [];
  const flowScreenIds = Array.from(new Set(flowSteps.map((step) => step.screenId)));
  const flowScreens = flowScreenIds
    .map((id) => screens.find((screen) => screen.id === id))
    .filter((screen): screen is ScreenDefinition => Boolean(screen));
  const flowTransitions = transitions.filter(
    (transition) =>
      transition.workspaceId === workspaceId &&
      flowScreenIds.includes(transition.sourceScreenId) &&
      flowScreenIds.includes(transition.targetScreenId),
  );
  const brokenTransitions = transitions.filter(
    (transition) => transition.workspaceId === workspaceId && ['broken_destination', 'failed'].includes(transition.status),
  );
  const flowCheckpoints = selectedFlow ? checkpoints.filter((checkpoint) => checkpoint.flowId === selectedFlow.id) : [];
  const mappedTargets = targets.filter((target) => flowScreenIds.includes(target.screenId));
  const progress = flowSteps.length ? Math.min(100, ((playback.position + (playback.state === 'passed' ? 1 : 0)) / flowSteps.length) * 100) : 0;

  const routeSummary = useMemo(
    () =>
      flowSteps.map((step) => ({
        id: step.id,
        screen: screens.find((screen) => screen.id === step.screenId),
        target: targets.find((target) => target.id === step.targetInteractionId),
      })),
    [flowSteps, screens, targets],
  );

  return (
    <section aria-labelledby="flows-title">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Stored routes · deterministic playback</p>
          <h1 id="flows-title">Flow builder</h1>
          <p>
            Graph position is presentation only. Every edge below is backed by a RouteTransition, interaction target,
            expected destination, and state checkpoint.
          </p>
        </div>
        <div className="page-heading__actions">
          <button className="button" type="button" onClick={onCreateFlow}>
            <Plus aria-hidden="true" /> Create flow
          </button>
          <button
            className="button button--primary"
            type="button"
            disabled={!selectedFlow || playback.state === 'running'}
            onClick={() => selectedFlow && onRunFlow(selectedFlow.id)}
          >
            <Play aria-hidden="true" /> Run flow
          </button>
        </div>
      </header>

      {selectedFlow ? (
        <>
          <div className="metric-strip" style={{ marginBottom: 14 }}>
            <div className="metric">
              <div className="metric__label">Flow steps</div>
              <div className="metric__value">{flowSteps.length}</div>
              <div className="metric__detail">ordered behavior contract</div>
            </div>
            <div className="metric">
              <div className="metric__label">Stored transitions</div>
              <div className="metric__value">{flowTransitions.length}</div>
              <div className="metric__detail">node position creates none</div>
            </div>
            <div className="metric">
              <div className="metric__label">Mapped targets</div>
              <div className="metric__value">{mappedTargets.length}</div>
              <div className="metric__detail">events + mutations</div>
            </div>
            <div className="metric">
              <div className="metric__label">Checkpoints</div>
              <div className="metric__value">{flowCheckpoints.length}</div>
              <div className="metric__detail">visual + behavior</div>
            </div>
          </div>

          <div className="flow-workspace">
            <div className="stack">
              <div className="surface" style={{ overflow: 'hidden' }}>
                <div className="panel-header">
                  <div>
                    <h2>{selectedFlow.title}</h2>
                    <p className="eyebrow" style={{ marginTop: 5 }}>{selectedFlow.id}</p>
                  </div>
                  <div className="inspector-actions">
                    <button
                      className={`button button--small ${view === 'graph' ? 'button--primary' : ''}`}
                      type="button"
                      onClick={() => setView('graph')}
                    >
                      <GitBranch aria-hidden="true" /> Graph
                    </button>
                    <button
                      className={`button button--small ${view === 'list' ? 'button--primary' : ''}`}
                      type="button"
                      onClick={() => setView('list')}
                    >
                      <ListChecks aria-hidden="true" /> List
                    </button>
                  </div>
                </div>
                {view === 'graph' ? (
                  <RouteGraph
                    screens={flowScreens}
                    transitions={flowTransitions}
                    activeScreenId={playback.flowId === selectedFlow.id ? flowSteps[playback.position]?.screenId : null}
                    onOpenScreen={(screenId) => onNavigate(`/screens/${screenId}`)}
                  />
                ) : (
                  <div className="panel-body stack">
                    {routeSummary.map(({ id, screen, target }, index) => (
                      <button className="item-row" type="button" key={id} onClick={() => screen && onNavigate(`/screens/${screen.id}`)}>
                        <span className="flow-step__order">{index + 1}</span>
                        <span className="item-row__copy">
                          <strong>{screen?.title ?? 'Missing screen'}</strong>
                          <span>{target?.label ?? 'No mapped target'} · {screen?.routePath ?? 'broken route'}</span>
                        </span>
                        <ChevronText />
                      </button>
                    ))}
                  </div>
                )}
                <div className="flow-summary">
                  <div className="flow-summary__route" aria-label="Text route summary">
                    {routeSummary.map(({ id, screen }, index) => (
                      <span key={id} style={{ display: 'contents' }}>
                        <span>{screen?.title ?? 'Missing'}</span>
                        {index < routeSummary.length - 1 ? <ArrowRight aria-hidden="true" /> : null}
                      </span>
                    ))}
                  </div>
                  <div className="notice">
                    <Diamond aria-hidden="true" />
                    Expected final screen: {screens.find((screen) => screen.id === selectedFlow.expectedFinalScreenId)?.title ?? 'Missing'}.
                    Shared-state assertions are evaluated during playback.
                  </div>
                </div>
                <div className="playback-bar">
                  <div className="inspector-actions">
                    {playback.state === 'running' ? (
                      <button className="button button--small" type="button" onClick={onPauseFlow}>
                        <Pause aria-hidden="true" /> Pause
                      </button>
                    ) : (
                      <button className="button button--small" type="button" onClick={() => onRunFlow(selectedFlow.id)}>
                        <Play aria-hidden="true" /> {playback.state === 'paused' ? 'Resume' : 'Run'}
                      </button>
                    )}
                    <button className="button button--small" type="button" onClick={onResetFlow}>
                      <RotateCcw aria-hidden="true" /> Reset
                    </button>
                  </div>
                  <div className="playback-progress" aria-label={`Playback progress ${Math.round(progress)} percent`}>
                    <span style={{ width: `${progress}%` }} />
                  </div>
                  <span className={`badge ${playback.state === 'failed' ? 'badge--danger' : playback.state === 'passed' ? 'badge--success' : 'badge--info'}`}>
                    {playback.state}
                  </span>
                </div>
              </div>

              {brokenTransitions.length ? (
                <div className="surface">
                  <div className="panel-header">
                    <h2>Broken destinations</h2>
                    <span className="badge badge--danger">{brokenTransitions.length} failure</span>
                  </div>
                  <div className="panel-body stack">
                    {brokenTransitions.map((transition) => (
                      <div className="notice notice--danger" key={transition.id}>
                        <ShieldAlert aria-hidden="true" />
                        <div style={{ flex: 1 }}>
                          <strong>{transition.event}</strong>
                          <div className="mono" style={{ marginTop: 4 }}>
                            {transition.sourceScreenId} → {transition.targetScreenId || 'missing destination'}
                          </div>
                        </div>
                        <button className="button button--small" type="button" onClick={() => onRepairTransition(transition.id)}>
                          Repair route
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <aside className="stack">
              <div className="surface flow-steps">
                <div className="panel-header">
                  <h2>Ordered steps</h2>
                  <button className="button button--quiet button--small" type="button" onClick={() => onAddStep(selectedFlow.id)}>
                    <Plus aria-hidden="true" /> Add
                  </button>
                </div>
                {flowSteps.map((step, index) => {
                  const screen = screens.find((item) => item.id === step.screenId);
                  const target = targets.find((item) => item.id === step.targetInteractionId);
                  return (
                    <div className="flow-step" key={step.id}>
                      <div className="flow-step__order">{index + 1}</div>
                      <button className="flow-step__copy button--quiet" type="button" onClick={() => onNavigate(`/screens/${step.screenId}`)}>
                        <strong>{screen?.title ?? 'Missing screen'}</strong>
                        <span>{target?.label ?? step.action} → {step.expectedDestination ?? 'no destination'}</span>
                      </button>
                      <div className="step-order-actions" aria-label={`Reorder step ${index + 1}`}>
                        <button
                          className="icon-button"
                          type="button"
                          aria-label="Move step up"
                          disabled={index === 0}
                          onClick={() => onReorderStep(step.id, -1)}
                        >
                          <ArrowUp aria-hidden="true" />
                        </button>
                        <button
                          className="icon-button"
                          type="button"
                          aria-label="Move step down"
                          disabled={index === flowSteps.length - 1}
                          onClick={() => onReorderStep(step.id, 1)}
                        >
                          <ArrowDown aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="surface">
                <div className="panel-header"><h2>Flow actions</h2></div>
                <div className="panel-body inspector-actions">
                  <button className="button button--small" type="button" onClick={() => onAddTransition(selectedFlow.id)}>
                    <Link2 aria-hidden="true" /> Add transition
                  </button>
                  <button className="button button--small" type="button" onClick={() => onAddCheckpoint(selectedFlow.id)}>
                    <CirclePlus aria-hidden="true" /> Add checkpoint
                  </button>
                  <button className="button button--small" type="button" onClick={() => onDuplicateFlow(selectedFlow.id)}>
                    <Copy aria-hidden="true" /> Duplicate
                  </button>
                  <button className="button button--small" type="button" onClick={() => onArchiveFlow(selectedFlow.id)}>
                    <Square aria-hidden="true" /> Archive
                  </button>
                </div>
              </div>
              <div className="surface">
                <div className="panel-header"><h2>Checkpoints</h2></div>
                <div className="panel-body item-list">
                  {flowCheckpoints.map((checkpoint) => (
                    <button
                      className="item-row"
                      type="button"
                      key={checkpoint.id}
                      onClick={() => onNavigate(`/flows/${selectedFlow.id}/checkpoints/${checkpoint.id}`)}
                    >
                      <Diamond aria-hidden="true" />
                      <span className="item-row__copy">
                        <strong>{checkpoint.title}</strong>
                        <span>{checkpoint.kind} · {checkpoint.lastResult}</span>
                      </span>
                      <span className={`badge ${checkpoint.approved ? 'badge--success' : 'badge--warning'}`}>
                        {checkpoint.approved ? 'approved' : 'review'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </>
      ) : (
        <div className="empty-message surface">
          <div>
            <GitBranch aria-hidden="true" />
            <h3>No prototype flows</h3>
            <p>Create a deterministic sequence from stored transitions. A node’s visual position never creates behavior.</p>
            <button className="button button--primary" type="button" onClick={onCreateFlow}>
              <Plus aria-hidden="true" /> Create flow
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ChevronText() {
  return <ArrowRight aria-hidden="true" />;
}
