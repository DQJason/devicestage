import { useMemo, useRef, useState } from 'react';
import {
  Archive,
  BoxSelect,
  Check,
  ChevronRight,
  Component,
  Crop,
  ImagePlus,
  Link2,
  MousePointer2,
  Plus,
  Search,
  ShieldAlert,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ComponentRecord,
  InteractionTarget,
  PresentationBoard,
  PrototypeFlow,
  QAFinding,
  RouteTransition,
  ScreenDefinition,
} from '../domain/types';

interface ScreensPageProps {
  workspaceId: string;
  screens: ScreenDefinition[];
  components: ComponentRecord[];
  targets: InteractionTarget[];
  transitions: RouteTransition[];
  flows: PrototypeFlow[];
  boards: PresentationBoard[];
  findings: QAFinding[];
  selectedScreenId: string | null;
  noScreens?: boolean;
  onNavigate: (path: string) => void;
  onSelectScreen: (screenId: string) => void;
  onAddSeededScreen: () => void;
  onImportFile: (file: File, kind: 'image' | 'manifest') => void;
  onUpdateScreen: (screenId: string, patch: Partial<ScreenDefinition>) => void;
  onMaskChrome: (screenId: string) => void;
  onAddComponent: (screenId: string) => void;
  onAddInteraction: (screenId: string) => void;
  onLinkTransition: (screenId: string) => void;
  onArchiveScreen: (screenId: string) => void;
  onDeleteScreen: (screenId: string) => void;
}

function statusBadge(status: string) {
  if (['ready', 'tested', 'approved', 'mapped'].includes(status)) return 'badge--success';
  if (['chrome_conflict', 'invalid', 'failed', 'broken_destination'].includes(status)) return 'badge--danger';
  if (['needs_bounds_review', 'route_incomplete', 'behavior_incomplete', 'undersized'].includes(status)) {
    return 'badge--warning';
  }
  return 'badge--info';
}

export function ScreensPage({
  workspaceId,
  screens,
  components,
  targets,
  transitions,
  flows,
  boards,
  findings,
  selectedScreenId,
  noScreens,
  onNavigate,
  onSelectScreen,
  onAddSeededScreen,
  onImportFile,
  onUpdateScreen,
  onMaskChrome,
  onAddComponent,
  onAddInteraction,
  onLinkTransition,
  onArchiveScreen,
  onDeleteScreen,
}: ScreensPageProps) {
  const imageInput = useRef<HTMLInputElement>(null);
  const manifestInput = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const visibleScreens = noScreens ? [] : screens.filter((screen) => screen.workspaceId === workspaceId && screen.status !== 'archived');
  const filteredScreens = visibleScreens.filter((screen) => {
    const matchesQuery = `${screen.title} ${screen.stableName} ${screen.routePath}`.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === 'all' || screen.status === statusFilter;
    return matchesQuery && matchesStatus;
  });
  const selected =
    visibleScreens.find((screen) => screen.id === selectedScreenId) ?? visibleScreens.find((screen) => screen.id === 'screen-timeline') ?? visibleScreens[0];
  const selectedComponents = selected ? components.filter((item) => item.screenId === selected.id) : [];
  const selectedTargets = selected ? targets.filter((item) => item.screenId === selected.id) : [];
  const selectedTransitions = selected ? transitions.filter((item) => item.sourceScreenId === selected.id) : [];

  const routeCoverage = useMemo(() => {
    const routed = visibleScreens.filter((screen) => screen.routePath && transitions.some((item) => item.sourceScreenId === screen.id));
    return `${routed.length}/${visibleScreens.length}`;
  }, [visibleScreens, transitions]);

  function select(screenId: string) {
    onSelectScreen(screenId);
    onNavigate(`/screens/${screenId}`);
  }

  function handleImport(event: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'manifest') {
    const file = event.target.files?.[0];
    if (file) onImportFile(file, kind);
    event.target.value = '';
  }

  function deleteSummary(screen: ScreenDefinition) {
    const routeCount = transitions.filter((item) => item.sourceScreenId === screen.id || item.targetScreenId === screen.id).length;
    const flowCount = flows.filter((flow) =>
      transitions.some(
        (transition) =>
          (transition.sourceScreenId === screen.id || transition.targetScreenId === screen.id) && transition.workspaceId === flow.workspaceId,
      ),
    ).length;
    const boardCount = boards.filter((board) => board.screenSheetIds.includes(screen.id) || board.activeDeviceScreenId === screen.id).length;
    const findingCount = findings.filter((finding) => finding.screenId === screen.id).length;
    return `${routeCount} route references, ${flowCount} flow references, ${boardCount} board references, and ${findingCount} QA records remain affected.`;
  }

  return (
    <section aria-labelledby="screens-title">
      <header className="page-heading">
        <div>
          <p className="eyebrow">Screen registry · {routeCoverage} route coverage</p>
          <h1 id="screens-title">Screens and interaction targets</h1>
          <p>
            A ScreenDefinition owns only application content. Device frame, system chrome, safe areas, and home
            indicator remain in the shared DeviceShell.
          </p>
        </div>
        <div className="page-heading__actions">
          <button className="button" type="button" onClick={() => manifestInput.current?.click()}>
            <Upload aria-hidden="true" /> Import manifest
          </button>
          <button className="button button--primary" type="button" onClick={() => imageInput.current?.click()}>
            <ImagePlus aria-hidden="true" /> Import screenshot
          </button>
          <input
            ref={imageInput}
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => handleImport(event, 'image')}
          />
          <input
            ref={manifestInput}
            className="sr-only"
            type="file"
            accept="application/json,.json"
            onChange={(event) => handleImport(event, 'manifest')}
          />
        </div>
      </header>

      <div className="registry-toolbar surface">
        <div className="registry-toolbar__filters">
          <div className="search-field">
            <Search aria-hidden="true" />
            <label className="sr-only" htmlFor="screen-search">
              Search screens
            </label>
            <input
              id="screen-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, route, or stable ID"
            />
          </div>
          <div className="field">
            <label className="sr-only" htmlFor="screen-status-filter">
              Filter screen status
            </label>
            <select id="screen-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All states</option>
              <option value="ready">Ready</option>
              <option value="chrome_conflict">Chrome conflict</option>
              <option value="needs_bounds_review">Bounds review</option>
              <option value="route_incomplete">Route incomplete</option>
              <option value="tested">Tested</option>
            </select>
          </div>
        </div>
        <div className="registry-toolbar__actions">
          <button className="button button--small" type="button" onClick={onAddSeededScreen}>
            <Plus aria-hidden="true" /> Add seeded screen
          </button>
          <button className="button button--small" type="button" onClick={() => onNavigate('/flows')}>
            <Link2 aria-hidden="true" /> Route workspace
          </button>
        </div>
      </div>

      {visibleScreens.length ? (
        <div className="screen-registry-layout">
          <div className="screen-table-card surface">
            <div className="panel-header">
              <h2>{filteredScreens.length} screen definitions</h2>
              <span className="badge badge--info">Fictional prototype data</span>
            </div>
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Screen</th>
                    <th>Source</th>
                    <th>Content bounds</th>
                    <th>Chrome</th>
                    <th>Targets</th>
                    <th>Route</th>
                    <th>Test</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredScreens.map((screen) => {
                    const screenTargets = targets.filter((item) => item.screenId === screen.id);
                    const route = transitions.find((item) => item.sourceScreenId === screen.id);
                    return (
                      <tr
                        key={screen.id}
                        aria-selected={selected?.id === screen.id}
                        tabIndex={0}
                        onClick={() => select(screen.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') select(screen.id);
                        }}
                      >
                        <td>
                          <div className="cell-title">{screen.title}</div>
                          <div className="cell-subtitle">{screen.routePath || 'Route missing'}</div>
                        </td>
                        <td className="mono">{screen.sourceType.replaceAll('_', ' ')}</td>
                        <td className="mono">
                          {screen.contentBounds.x},{screen.contentBounds.y} · {screen.contentBounds.width}×{screen.contentBounds.height}
                        </td>
                        <td>
                          <span className={`badge ${screen.includesSystemChrome && !screen.chromeMasked ? 'badge--danger' : 'badge--success'}`}>
                            {screen.includesSystemChrome ? (screen.chromeMasked ? 'masked' : 'included') : 'shell owned'}
                          </span>
                        </td>
                        <td className="mono">{screenTargets.length}</td>
                        <td>
                          <span className={`badge ${statusBadge(route?.status ?? 'draft')}`}>
                            {route?.status.replaceAll('_', ' ') ?? 'no transition'}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${statusBadge(screen.status)}`}>{screen.status.replaceAll('_', ' ')}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selected ? (
            <aside className="screen-inspector surface" aria-label={`Screen inspector for ${selected.title}`}>
              <div className="screen-inspector__hero">
                <span className={`badge ${statusBadge(selected.status)}`}>{selected.status.replaceAll('_', ' ')}</span>
                <h2>{selected.title}</h2>
                <p>{selected.id}</p>
              </div>
              {selected.includesSystemChrome && !selected.chromeMasked ? (
                <div className="notice notice--danger" style={{ margin: 14, marginBottom: 0 }}>
                  <ShieldAlert aria-hidden="true" />
                  Screenshot chrome conflicts with the shared SystemChrome. Mask or crop it before runtime approval.
                </div>
              ) : null}
              <div className="screen-inspector__section stack">
                <h3>Identity and route</h3>
                <div className="field">
                  <label htmlFor="screen-title-field">Screen title</label>
                  <input
                    id="screen-title-field"
                    value={selected.title}
                    onChange={(event) => onUpdateScreen(selected.id, { title: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="screen-route-field">Stable route</label>
                  <input
                    className="mono"
                    id="screen-route-field"
                    value={selected.routePath}
                    onChange={(event) => onUpdateScreen(selected.id, { routePath: event.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="state-owner">Initial state</label>
                  <select id="state-owner" defaultValue="screen_local">
                    <option value="shared_app">Shared app state</option>
                    <option value="route">Route state</option>
                    <option value="screen_local">Screen-local state</option>
                    <option value="component_local">Component-local state</option>
                  </select>
                  <span className="field__help">State ownership is recorded on each component and interaction target.</span>
                </div>
              </div>
              <div className="screen-inspector__section">
                <h3>Content bounds · internal device coordinates</h3>
                <div className="bounds-preview" aria-label="Content and safe-area bounds preview">
                  <span className="bounds-preview__safe" />
                  <span className="bounds-preview__content" />
                </div>
                <div className="field-grid field-grid--4">
                  {(['x', 'y', 'width', 'height'] as const).map((field) => (
                    <div className="field" key={field}>
                      <label htmlFor={`bound-${field}`}>{field.toUpperCase()}</label>
                      <input
                        className="mono"
                        id={`bound-${field}`}
                        type="number"
                        min={0}
                        value={selected.contentBounds[field]}
                        onChange={(event) =>
                          onUpdateScreen(selected.id, {
                            contentBounds: { ...selected.contentBounds, [field]: Number(event.target.value) },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="screen-inspector__section stack">
                <h3>Layer ownership</h3>
                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={selected.includesSystemChrome}
                    onChange={(event) =>
                      onUpdateScreen(selected.id, {
                        includesSystemChrome: event.target.checked,
                        status: event.target.checked ? 'chrome_conflict' : 'ready',
                      })
                    }
                  />
                  Supplied source contains a status bar
                </label>
                <label className="inline-check">
                  <input
                    type="checkbox"
                    checked={selected.includesDeviceFrame}
                    onChange={(event) =>
                      onUpdateScreen(selected.id, {
                        includesDeviceFrame: event.target.checked,
                        status: event.target.checked ? 'invalid' : selected.status,
                      })
                    }
                  />
                  Supplied source contains a device frame
                </label>
                {selected.includesSystemChrome ? (
                  <button className="button" type="button" onClick={() => onMaskChrome(selected.id)}>
                    <Crop aria-hidden="true" /> {selected.chromeMasked ? 'Chrome masked' : 'Mask supplied chrome'}
                  </button>
                ) : null}
              </div>
              <div className="screen-inspector__section">
                <div className="panel-header" style={{ padding: 0, borderBottom: 0, minHeight: 30 }}>
                  <h3>Components · {selectedComponents.length}</h3>
                  <button className="button button--quiet button--small" type="button" onClick={() => onAddComponent(selected.id)}>
                    <Plus aria-hidden="true" /> Add
                  </button>
                </div>
                <div className="item-list">
                  {selectedComponents.slice(0, 5).map((component) => (
                    <div className="item-row" key={component.id}>
                      <Component aria-hidden="true" />
                      <div className="item-row__copy">
                        <strong>{component.stableName}</strong>
                        <span>{component.stateOwnership} · {component.role}</span>
                      </div>
                      {component.displayOnly ? <span className="badge">display only</span> : <Check aria-hidden="true" />}
                    </div>
                  ))}
                </div>
              </div>
              <div className="screen-inspector__section">
                <div className="panel-header" style={{ padding: 0, borderBottom: 0, minHeight: 30 }}>
                  <h3>Targets · {selectedTargets.length}</h3>
                  <button className="button button--quiet button--small" type="button" onClick={() => onAddInteraction(selected.id)}>
                    <Plus aria-hidden="true" /> Add
                  </button>
                </div>
                <div className="item-list">
                  {selectedTargets.slice(0, 5).map((target) => (
                    <button
                      type="button"
                      className="item-row"
                      key={target.id}
                      onClick={() => onNavigate(`/flows?target=${target.id}`)}
                    >
                      <MousePointer2 aria-hidden="true" />
                      <div className="item-row__copy">
                        <strong>{target.label}</strong>
                        <span>{target.bounds.width}×{target.bounds.height} · {target.status}</span>
                      </div>
                      <ChevronRight aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="screen-inspector__section">
                <div className="inspector-actions">
                  <button className="button button--primary" type="button" onClick={() => onNavigate(`/stage?screen=${selected.id}`)}>
                    <Smartphone aria-hidden="true" /> Preview in device
                  </button>
                  <button className="button" type="button" onClick={() => onLinkTransition(selected.id)}>
                    <Link2 aria-hidden="true" /> Link transition
                  </button>
                  <button className="button" type="button" onClick={() => onArchiveScreen(selected.id)}>
                    <Archive aria-hidden="true" /> Archive
                  </button>
                  <button
                    className="button button--danger"
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete “${selected.title}”? ${deleteSummary(selected)} Exported artifacts may become stale.`)) {
                        onDeleteScreen(selected.id);
                      }
                    }}
                  >
                    <Trash2 aria-hidden="true" /> Delete
                  </button>
                </div>
              </div>
              <div className="screen-inspector__section">
                <span className="badge badge--info">{selectedTransitions.length} outgoing transition</span>
              </div>
            </aside>
          ) : null}
        </div>
      ) : (
        <div className="empty-message surface">
          <div>
            <BoxSelect aria-hidden="true" />
            <h3>No screen definitions</h3>
            <p>Add a seeded React screen, import a local screenshot, or load a structured manifest. Device chrome stays separate.</p>
            <button className="button button--primary" type="button" onClick={onAddSeededScreen}>
              <Plus aria-hidden="true" /> Add seeded screen
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
