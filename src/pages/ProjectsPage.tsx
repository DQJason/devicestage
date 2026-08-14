import { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Copy,
  ExternalLink,
  FolderOpen,
  MonitorSmartphone,
  PackageOpen,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type {
  DeviceProfile,
  PrototypeFlow,
  PrototypeWorkspace,
  QAFinding,
  QARun,
  RouteTransition,
  ScreenDefinition,
} from '../domain/types';

interface ProjectsPageProps {
  workspaces: PrototypeWorkspace[];
  currentWorkspaceId: string | null;
  deviceProfiles: DeviceProfile[];
  screens: ScreenDefinition[];
  transitions: RouteTransition[];
  flows: PrototypeFlow[];
  findings: QAFinding[];
  qaRuns: QARun[];
  emptyLibrary?: boolean;
  onNavigate: (path: string) => void;
  onCreateWorkspace: (name: string, productLabel: string, deviceProfileId: string) => void;
  onOpenWorkspace: (workspaceId: string) => void;
  onDuplicateWorkspace: (workspaceId: string) => void;
  onChangeDevice: (workspaceId: string, deviceProfileId: string) => void;
  onArchiveWorkspace: (workspaceId: string) => void;
  onDeleteWorkspace: (workspaceId: string) => void;
}

function readinessFor(
  workspace: PrototypeWorkspace,
  screens: ScreenDefinition[],
  transitions: RouteTransition[],
  flows: PrototypeFlow[],
  findings: QAFinding[],
  qaRuns: QARun[],
) {
  const workspaceScreens = screens.filter((item) => item.workspaceId === workspace.id && item.status !== 'archived');
  const workspaceTransitions = transitions.filter((item) => item.workspaceId === workspace.id);
  const workspaceFlows = flows.filter((item) => item.workspaceId === workspace.id && item.state !== 'archived');
  const openFindings = findings.filter(
    (item) => item.workspaceId === workspace.id && !['passed', 'superseded', 'accepted_limitation'].includes(item.state),
  );
  const highFindings = openFindings.filter((item) => item.severity === 'P0' || item.severity === 'P1');
  const validTransitions = workspaceTransitions.filter((item) => ['valid', 'tested'].includes(item.status));
  const passedFlows = workspaceFlows.filter((item) => item.state === 'passed');
  const latestRun = qaRuns
    .filter((item) => item.workspaceId === workspace.id)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  return {
    workspaceScreens,
    workspaceTransitions,
    workspaceFlows,
    openFindings,
    highFindings,
    validTransitions,
    passedFlows,
    latestRun,
  };
}

export function ProjectsPage({
  workspaces,
  currentWorkspaceId,
  deviceProfiles,
  screens,
  transitions,
  flows,
  findings,
  qaRuns,
  emptyLibrary,
  onNavigate,
  onCreateWorkspace,
  onOpenWorkspace,
  onDuplicateWorkspace,
  onChangeDevice,
  onArchiveWorkspace,
  onDeleteWorkspace,
}: ProjectsPageProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('Untitled mobile prototype');
  const [productLabel, setProductLabel] = useState('Prototype review');
  const [deviceId, setDeviceId] = useState(deviceProfiles[0]?.id ?? 'device-iphone-390');
  const visibleWorkspaces = emptyLibrary ? [] : workspaces.filter((item) => item.state !== 'archived');
  const currentWorkspace = workspaces.find((item) => item.id === currentWorkspaceId) ?? visibleWorkspaces[0];
  const currentReadiness = useMemo(
    () =>
      currentWorkspace
        ? readinessFor(currentWorkspace, screens, transitions, flows, findings, qaRuns)
        : null,
    [currentWorkspace, screens, transitions, flows, findings, qaRuns],
  );

  function submitCreate(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    onCreateWorkspace(name.trim(), productLabel.trim() || 'Prototype review', deviceId);
    setShowCreate(false);
  }

  return (
    <section aria-labelledby="projects-title">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Workspace library · fictional prototype data</p>
          <h1 id="projects-title">Prototype workspaces</h1>
          <p>
            Organize screens, routes, one shared device shell, deterministic flows, and review evidence without
            treating screenshot appearance as runtime proof.
          </p>
        </div>
        <div className="page-heading__actions">
          <button className="button button--primary" type="button" onClick={() => setShowCreate(true)}>
            <Plus aria-hidden="true" /> Create workspace
          </button>
        </div>
      </header>

      {currentWorkspace && currentReadiness ? (
        <div className="project-overview surface">
          <div className="project-overview__title">
            <div>
              <span className="badge badge--info">Active review</span>
              <h2>{currentWorkspace.name}</h2>
              <p>{currentWorkspace.purpose}</p>
            </div>
            <div className="project-overview__actions">
              <button className="button" type="button" onClick={() => onNavigate('/screens')}>
                <FolderOpen aria-hidden="true" /> Continue mapping
              </button>
              <button className="button button--primary" type="button" onClick={() => onNavigate('/stage')}>
                <Play aria-hidden="true" /> Open stage
              </button>
            </div>
          </div>
          <div className="metric-strip project-overview__metrics">
            <div className="metric">
              <div className="metric__label">Screens ready</div>
              <div className="metric__value">
                {currentReadiness.workspaceScreens.filter((item) => ['ready', 'tested', 'approved'].includes(item.status)).length}/
                {currentReadiness.workspaceScreens.length}
              </div>
              <div className="metric__detail">registered ScreenDefinitions</div>
            </div>
            <div className="metric">
              <div className="metric__label">Valid transitions</div>
              <div className="metric__value">
                {currentReadiness.validTransitions.length}/{currentReadiness.workspaceTransitions.length}
              </div>
              <div className="metric__detail">stored route edges</div>
            </div>
            <div className="metric">
              <div className="metric__label">Passed flows</div>
              <div className="metric__value">
                {currentReadiness.passedFlows.length}/{currentReadiness.workspaceFlows.length}
              </div>
              <div className="metric__detail">latest deterministic run</div>
            </div>
            <div className="metric">
              <div className="metric__label">Blocking findings</div>
              <div className="metric__value">{currentReadiness.highFindings.length}</div>
              <div className="metric__detail">open P0 + P1 evidence</div>
            </div>
          </div>
          <div className="readiness-breakdown">
            <div className="readiness-breakdown__lead">
              {currentReadiness.highFindings.length ? (
                <CircleAlert aria-hidden="true" />
              ) : (
                <ShieldCheck aria-hidden="true" />
              )}
              <div>
                <strong>
                  {currentReadiness.highFindings.length
                    ? 'Review is blocked by current evidence'
                    : 'Current evidence is ready for review'}
                </strong>
                <span>
                  Readiness combines mapped screens, valid transitions, passed flows, open findings, and one declared
                  limitation—not a single unexplained score.
                </span>
              </div>
            </div>
            <button className="button button--quiet" type="button" onClick={() => onNavigate('/qa')}>
              Inspect {currentReadiness.openFindings.length} findings <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="section-heading">
        <div>
          <h2>Recent workspaces</h2>
          <p>Local, offline-capable records. Seeded content is explicitly fictional.</p>
        </div>
      </div>

      {visibleWorkspaces.length ? (
        <div className="workspace-grid">
          {visibleWorkspaces.map((workspace) => {
            const readiness = readinessFor(workspace, screens, transitions, flows, findings, qaRuns);
            const device = deviceProfiles.find((item) => item.id === workspace.deviceProfileId);
            return (
              <article className="workspace-card surface" key={workspace.id}>
                <header>
                  <div className="workspace-card__glyph" aria-hidden="true">
                    <MonitorSmartphone />
                  </div>
                  <div className="workspace-card__status">
                    <span className={`badge ${readiness.highFindings.length ? 'badge--danger' : 'badge--success'}`}>
                      {workspace.state.replaceAll('_', ' ')}
                    </span>
                  </div>
                </header>
                <div className="workspace-card__copy">
                  <p className="eyebrow mono">{workspace.id}</p>
                  <h3>{workspace.name}</h3>
                  <p>{workspace.productLabel}</p>
                </div>
                <dl className="workspace-card__facts">
                  <div>
                    <dt>Device</dt>
                    <dd>{device?.name ?? 'Missing profile'}</dd>
                  </div>
                  <div>
                    <dt>Registry</dt>
                    <dd>{readiness.workspaceScreens.length} screens</dd>
                  </div>
                  <div>
                    <dt>Routes</dt>
                    <dd>
                      {readiness.validTransitions.length}/{readiness.workspaceTransitions.length} valid
                    </dd>
                  </div>
                  <div>
                    <dt>Last QA</dt>
                    <dd>{readiness.latestRun?.state.replaceAll('_', ' ') ?? 'Not run'}</dd>
                  </div>
                </dl>
                <div className="workspace-card__readiness">
                  <span>
                    <strong>{readiness.highFindings.length}</strong> open P0/P1
                  </span>
                  <span>
                    <strong>{readiness.passedFlows.length}</strong> passed flow
                  </span>
                  <span>
                    <strong>1</strong> limitation
                  </span>
                </div>
                <div className="workspace-card__device-select field">
                  <label htmlFor={`device-${workspace.id}`}>Device profile</label>
                  <select
                    id={`device-${workspace.id}`}
                    value={workspace.deviceProfileId}
                    onChange={(event) => onChangeDevice(workspace.id, event.target.value)}
                  >
                    {deviceProfiles.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.name} · {profile.viewportWidth}×{profile.viewportHeight}
                      </option>
                    ))}
                  </select>
                </div>
                <footer>
                  <button
                    className="button button--primary"
                    type="button"
                    onClick={() => {
                      onOpenWorkspace(workspace.id);
                      onNavigate('/stage');
                    }}
                  >
                    Open workspace <ExternalLink aria-hidden="true" />
                  </button>
                  <div className="workspace-card__menu" aria-label={`${workspace.name} actions`}>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Duplicate ${workspace.name} structure`}
                      title="Duplicate structure"
                      onClick={() => onDuplicateWorkspace(workspace.id)}
                    >
                      <Copy aria-hidden="true" />
                    </button>
                    <button
                      className="icon-button"
                      type="button"
                      aria-label={`Archive ${workspace.name}`}
                      title="Archive workspace"
                      onClick={() => onArchiveWorkspace(workspace.id)}
                    >
                      <Archive aria-hidden="true" />
                    </button>
                    <button
                      className="icon-button workspace-card__delete"
                      type="button"
                      aria-label={`Delete ${workspace.name}`}
                      title="Delete workspace"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Delete “${workspace.name}”? This removes its screens, routes, flows, boards, QA history, and export references from the local demo.`,
                          )
                        ) {
                          onDeleteWorkspace(workspace.id);
                        }
                      }}
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-message surface">
          <div>
            <PackageOpen aria-hidden="true" />
            <h3>No prototype workspaces</h3>
            <p>Create a workspace to register screens, connect routes, and review one shared mobile runtime.</p>
            <button className="button button--primary" type="button" onClick={() => setShowCreate(true)}>
              <Plus aria-hidden="true" /> Create workspace
            </button>
          </div>
        </div>
      )}

      {showCreate ? (
        <div className="dialog-backdrop" role="presentation" onMouseDown={() => setShowCreate(false)}>
          <section
            className="dialog surface"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-workspace-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="dialog__header">
              <div>
                <p className="eyebrow">New local workspace</p>
                <h2 id="create-workspace-title">Create prototype workspace</h2>
              </div>
              <button className="button button--quiet" type="button" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
            </header>
            <form className="dialog__body stack" onSubmit={submitCreate}>
              <div className="field">
                <label htmlFor="workspace-name">Workspace name</label>
                <input
                  autoFocus
                  id="workspace-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="product-label">Product label</label>
                <input id="product-label" value={productLabel} onChange={(event) => setProductLabel(event.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="workspace-device">Device profile</label>
                <select id="workspace-device" value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>
                  {deviceProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name} · {profile.viewportWidth}×{profile.viewportHeight}
                    </option>
                  ))}
                </select>
              </div>
              <div className="notice">
                <CheckCircle2 aria-hidden="true" />
                The new workspace uses a shared device shell and empty screen registry. No external upload or device
                compilation is performed.
              </div>
              <footer className="dialog__footer">
                <button className="button" type="button" onClick={() => setShowCreate(false)}>
                  Cancel
                </button>
                <button className="button button--primary" type="submit">
                  Create workspace
                </button>
              </footer>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}
