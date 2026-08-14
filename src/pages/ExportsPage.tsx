import {
  Box,
  CheckCircle2,
  Download,
  FileArchive,
  FileJson,
  FileText,
  Layers3,
  RefreshCcw,
  Settings2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { PrototypeWorkspace, QAFinding, QARun } from '../domain/types';

export type ExportKind =
  | 'device_manifest'
  | 'screen_manifest'
  | 'flow_report'
  | 'presentation_package'
  | 'qa_report'
  | 'workspace_backup';

interface ExportsPageProps {
  workspace: PrototypeWorkspace;
  findings: QAFinding[];
  qaRuns: QARun[];
  offline: boolean;
  exportBlocked?: boolean;
  onExport: (kind: ExportKind) => void;
  onTogglePreference: (key: 'cleanPresentation' | 'showRouteLabels' | 'reducedMotion', value: boolean) => void;
  onResetDemo: () => void;
}

const EXPORTS: Array<{
  kind: ExportKind;
  title: string;
  description: string;
  format: string;
  Icon: typeof FileJson;
}> = [
  {
    kind: 'device_manifest',
    title: 'Device manifest',
    description: 'Active device profile, safe-area values, chrome settings, scale, and orientation.',
    format: 'JSON · traceable IDs',
    Icon: Smartphone,
  },
  {
    kind: 'screen_manifest',
    title: 'Screen manifest',
    description: 'Screen definitions, content bounds, components, targets, states, and source status.',
    format: 'JSON · local references only',
    Icon: Layers3,
  },
  {
    kind: 'flow_report',
    title: 'Flow report',
    description: 'Stored transitions, ordered steps, mutations, checkpoints, and latest playback evidence.',
    format: 'Markdown · reviewer readable',
    Icon: FileText,
  },
  {
    kind: 'presentation_package',
    title: 'Presentation package',
    description: 'Portable board manifest with flat-sheet order and one active-runtime configuration.',
    format: 'JSON · no QA overlays in clean mode',
    Icon: Box,
  },
  {
    kind: 'qa_report',
    title: 'QA report',
    description: 'Runs, findings, evidence, repair notes, retests, approvals, and declared limitations.',
    format: 'Markdown · fictional test data labeled',
    Icon: ShieldCheck,
  },
  {
    kind: 'workspace_backup',
    title: 'Portable review manifest',
    description: 'Complete local workspace record for offline review or deterministic demo restoration.',
    format: 'JSON · devicestage.portable-review v1',
    Icon: FileArchive,
  },
];

export function ExportsPage({
  workspace,
  findings,
  qaRuns,
  offline,
  exportBlocked,
  onExport,
  onTogglePreference,
  onResetDemo,
}: ExportsPageProps) {
  const workspaceFindings = findings.filter((item) => item.workspaceId === workspace.id);
  const latestRuns = qaRuns
    .filter((item) => item.workspaceId === workspace.id)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, 3);
  const blocking = workspaceFindings.filter(
    (item) =>
      (item.severity === 'P0' || item.severity === 'P1') &&
      !['passed', 'superseded', 'accepted_limitation'].includes(item.state),
  );

  return (
    <section aria-labelledby="exports-title">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Local artifacts · fictional prototype evidence</p>
          <h1 id="exports-title">Exports and handoff</h1>
          <p>
            Download traceable local manifests and human-readable reports. Exports do not compile a mobile app,
            upload screenshots, or claim real iOS or Android compliance.
          </p>
        </div>
        <div className="page-heading__actions">
          <button
            className="button button--primary"
            type="button"
            disabled={exportBlocked}
            onClick={() => onExport('workspace_backup')}
          >
            <Download aria-hidden="true" /> Export review package
          </button>
        </div>
      </header>

      {exportBlocked ? (
        <div className="notice notice--danger" style={{ marginBottom: 14 }}>
          Export is blocked by the active test state. Existing workspace data remains intact; switch test states or
          recover local storage to continue.
        </div>
      ) : blocking.length ? (
        <div className="notice notice--warning" style={{ marginBottom: 14 }}>
          <FileText aria-hidden="true" />
          Reports remain available, but approval is blocked by {blocking.length} open P0/P1 finding{blocking.length === 1 ? '' : 's'}.
          Exported evidence preserves this status.
        </div>
      ) : (
        <div className="notice" style={{ marginBottom: 14 }}>
          <CheckCircle2 aria-hidden="true" /> Current review package has no open P0/P1 findings.
        </div>
      )}

      <div className="export-grid">
        {EXPORTS.map(({ kind, title, description, format, Icon }) => (
          <article className="export-card surface" key={kind}>
            <div className="export-card__icon" aria-hidden="true"><Icon /></div>
            <div className="export-card__copy">
              <h3>{title}</h3>
              <p>{description}</p>
              <span>{format}</span>
            </div>
            <button className="button button--small" type="button" disabled={exportBlocked} onClick={() => onExport(kind)}>
              <Download aria-hidden="true" /> Export
            </button>
          </article>
        ))}
      </div>

      <div className="export-footer-grid">
        <section className="surface">
          <div className="panel-header">
            <h2>Presentation export settings</h2>
            <Settings2 aria-hidden="true" />
          </div>
          <div className="settings-list">
            <label className="settings-row">
              <span>
                <strong>Clean presentation</strong>
                <span>Hide QA annotations and measurement overlays in presentation exports.</span>
              </span>
              <input
                type="checkbox"
                checked={workspace.presentationPreferences.cleanPresentation}
                onChange={(event) => onTogglePreference('cleanPresentation', event.target.checked)}
              />
            </label>
            <label className="settings-row">
              <span>
                <strong>Include route labels</strong>
                <span>Include stable route paths beneath flat ScreenSheets.</span>
              </span>
              <input
                type="checkbox"
                checked={workspace.presentationPreferences.showRouteLabels}
                onChange={(event) => onTogglePreference('showRouteLabels', event.target.checked)}
              />
            </label>
            <label className="settings-row">
              <span>
                <strong>Reduced Motion preference</strong>
                <span>Exports record the preference; all primary tasks remain available.</span>
              </span>
              <input
                type="checkbox"
                checked={workspace.presentationPreferences.reducedMotion}
                onChange={(event) => onTogglePreference('reducedMotion', event.target.checked)}
              />
            </label>
            <div className="settings-row">
              <span>
                <strong>Network state</strong>
                <span>{offline ? 'Offline: local exports remain available.' : 'Online: no remote service is used.'}</span>
              </span>
              <span className={`badge ${offline ? 'badge--warning' : 'badge--success'}`}>{offline ? 'offline' : 'local ready'}</span>
            </div>
          </div>
        </section>

        <section className="surface">
          <div className="panel-header">
            <h2>Recent fictional artifacts</h2>
            <span className="badge badge--info">local only</span>
          </div>
          <div className="export-history">
            {latestRuns.length ? latestRuns.map((run) => (
              <div className="export-history__row" key={run.id}>
                <div>
                  <strong>QA report · {run.mode.replaceAll('_', ' ')}</strong>
                  <span>{run.id} · {new Date(run.startedAt).toLocaleString()}</span>
                </div>
                <span className={`badge ${run.state === 'passed' ? 'badge--success' : 'badge--danger'}`}>{run.state}</span>
              </div>
            )) : (
              <div className="empty-message" style={{ minHeight: 140 }}><p>No QA artifacts yet. Run deterministic checks first.</p></div>
            )}
          </div>
          <div className="panel-body">
            <button
              className="button button--danger"
              type="button"
              onClick={() => {
                if (window.confirm('Reset DeviceStage demo? Local edits, repair notes, retests, and created workspaces will be replaced by the fictional seed data.')) {
                  onResetDemo();
                }
              }}
            >
              <RefreshCcw aria-hidden="true" /> Reset DeviceStage demo
            </button>
          </div>
        </section>
      </div>
    </section>
  );
}
