import {
  useEffect,
  useId,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Badge,
  Button,
  FictionalDataLabel,
  Icon,
  IconButton,
  LiveRegion,
  Select,
  Toolbar,
  type Tone,
} from "../ui/UI";
import "./Stage.css";

export type StageLayoutMode =
  | "center_device_with_side_sheets"
  | "horizontal_flow"
  | "grid"
  | "single_device"
  | "comparison";

export type PlaybackState = "idle" | "running" | "paused" | "completed" | "failed" | "interrupted";

export type SheetPreviewKind =
  | "launch"
  | "import"
  | "media"
  | "classification"
  | "analysis"
  | "highlights"
  | "storyline"
  | "music"
  | "timeline"
  | "assistant"
  | "export"
  | "receipt"
  | "generic";

export interface StageScreenSheet {
  id: string;
  title: string;
  routePath: string;
  stableName?: string;
  status?: string;
  statusTone?: Tone;
  previewKind?: SheetPreviewKind;
  previewImageUrl?: string;
  sourceLabel?: string;
  annotations?: Array<{ id: string; label: string; x: number; y: number; severity?: "P0" | "P1" | "P2" | "P3" }>;
  missingSource?: boolean;
  invalid?: boolean;
}

export interface FlowPlaybackModel {
  state: PlaybackState;
  title: string;
  currentStep: number;
  totalSteps: number;
  currentAction?: string;
  failureMessage?: string;
}

export interface StageControlsProps {
  activeScreenTitle: string;
  activeRoutePath: string;
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  layoutMode: StageLayoutMode;
  showRouteLabels: boolean;
  showAnnotations: boolean;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  onOpenScreen?: () => void;
  onEnterImmersive?: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onFit?: () => void;
  onPan?: (direction: "left" | "right" | "up" | "down") => void;
  onLayoutChange?: (layout: StageLayoutMode) => void;
  onToggleRouteLabels?: () => void;
  onToggleAnnotations?: () => void;
  onAddSheet?: () => void;
  immersiveTriggerRef?: RefObject<HTMLButtonElement>;
}

export interface PresentationCanvasProps extends StageControlsProps {
  boardTitle: string;
  boardState?: string;
  sheets: StageScreenSheet[];
  activeScreenId: string;
  activeDevice: ReactNode;
  immersive: boolean;
  cleanPresentation?: boolean;
  playback: FlowPlaybackModel;
  panPosition?: { x: number; y: number };
  onSelectSheet: (screenId: string) => void;
  onMoveSheet?: (screenId: string, direction: "before" | "after") => void;
  onRemoveSheet?: (screenId: string) => void;
  onOpenSheetDetail?: (screenId: string) => void;
  onExitImmersive: () => void;
  onStartPlayback?: () => void;
  onPausePlayback?: () => void;
  onResetPlayback?: () => void;
  onStopPlayback?: () => void;
  layerInspector?: ReactNode;
  liveMessage?: string;
}

function StaticScreenPreview({ kind = "generic" }: { kind?: SheetPreviewKind }) {
  return (
    <div className={`ds-sheet-preview ds-sheet-preview--${kind}`} aria-hidden="true">
      <span className="ds-sheet-preview__status"><i /><i /><i /></span>
      <span className="ds-sheet-preview__hero" />
      <span className="ds-sheet-preview__line is-long" />
      <span className="ds-sheet-preview__line" />
      <span className="ds-sheet-preview__content">
        {Array.from({ length: kind === "timeline" ? 7 : 4 }, (_, index) => <i key={index} />)}
      </span>
      <span className="ds-sheet-preview__action" />
      {kind === "timeline" ? <span className="ds-sheet-preview__playhead" /> : null}
    </div>
  );
}

export interface ScreenSheetProps {
  sheet: StageScreenSheet;
  selected: boolean;
  active: boolean;
  index: number;
  total: number;
  showRouteLabel: boolean;
  showAnnotations: boolean;
  onSelect: () => void;
  onMoveBefore?: () => void;
  onMoveAfter?: () => void;
  onRemove?: () => void;
  onOpenDetail?: () => void;
}

export function ScreenSheet({
  sheet,
  selected,
  active,
  index,
  total,
  showRouteLabel,
  showAnnotations,
  onSelect,
  onMoveBefore,
  onMoveAfter,
  onRemove,
  onOpenDetail,
}: ScreenSheetProps) {
  const labelId = useId();
  const state = sheet.missingSource ? "missing-source" : sheet.invalid ? "invalid" : selected ? "selected" : active ? "active" : "flat";
  return (
    <article className={`ds-screen-sheet is-${state}`} aria-labelledby={labelId} data-sheet-state={state}>
      <button className="ds-screen-sheet__select" type="button" onClick={onSelect} aria-label={`Load ${sheet.title} into the active device`}>
        <span className="ds-screen-sheet__paper">
          {sheet.previewImageUrl && !sheet.missingSource ? (
            <img src={sheet.previewImageUrl} alt="" loading="lazy" decoding="async" />
          ) : sheet.missingSource ? (
            <span className="ds-screen-sheet__missing"><Icon name="warning" /><b>Relink required</b><small>Flat preview unavailable</small></span>
          ) : (
            <StaticScreenPreview kind={sheet.previewKind} />
          )}
          {showAnnotations && sheet.annotations?.length ? (
            <span className="ds-screen-sheet__annotations" aria-label={`${sheet.annotations.length} annotations`}>
              {sheet.annotations.map((annotation) => (
                <i
                  key={annotation.id}
                  className={`is-${annotation.severity?.toLowerCase() ?? "p3"}`}
                  style={{ "--annotation-x": `${annotation.x}%`, "--annotation-y": `${annotation.y}%` } as CSSProperties}
                  title={annotation.label}
                >{annotation.severity ?? "•"}</i>
              ))}
            </span>
          ) : null}
        </span>
      </button>
      <div className="ds-screen-sheet__meta">
        <div>
          <span className="ds-screen-sheet__index">{String(index + 1).padStart(2, "0")}</span>
          <span><strong id={labelId}>{sheet.title}</strong>{showRouteLabel ? <code>{sheet.routePath}</code> : <small>{sheet.sourceLabel ?? "Screen definition"}</small>}</span>
        </div>
        <Badge tone={sheet.statusTone ?? (sheet.invalid ? "p0" : selected ? "selection" : "neutral")}>{sheet.status ?? state}</Badge>
      </div>
      <div className="ds-screen-sheet__actions" role="group" aria-label={`Arrange ${sheet.title}`}>
        <IconButton size="sm" icon="chevron-left" label={`Move ${sheet.title} earlier`} onClick={onMoveBefore} disabled={!onMoveBefore || index === 0} />
        <IconButton size="sm" icon="chevron-right" label={`Move ${sheet.title} later`} onClick={onMoveAfter} disabled={!onMoveAfter || index === total - 1} />
        {onOpenDetail ? <IconButton size="sm" icon="external" label={`Open ${sheet.title} details`} onClick={onOpenDetail} /> : null}
        {onRemove ? <IconButton size="sm" icon="close" label={`Remove ${sheet.title} from board`} onClick={onRemove} /> : null}
      </div>
    </article>
  );
}

export function StageControls({
  activeScreenTitle,
  activeRoutePath,
  zoom,
  minZoom = 0.5,
  maxZoom = 1.4,
  layoutMode,
  showRouteLabels,
  showAnnotations,
  canGoPrevious = true,
  canGoNext = true,
  onPrevious,
  onNext,
  onOpenScreen,
  onEnterImmersive,
  onZoomIn,
  onZoomOut,
  onFit,
  onPan,
  onLayoutChange,
  onToggleRouteLabels,
  onToggleAnnotations,
  onAddSheet,
  immersiveTriggerRef,
}: StageControlsProps) {
  return (
    <div className="ds-stage-controls">
      <div className="ds-stage-controls__identity">
        <small>Active runtime</small><strong>{activeScreenTitle}</strong><code>{activeRoutePath}</code>
      </div>
      <Toolbar label="Screen navigation" className="ds-stage-controls__group">
        <IconButton icon="chevron-left" label="Previous presentation screen" onClick={onPrevious} disabled={!onPrevious || !canGoPrevious} />
        <IconButton icon="chevron-right" label="Next presentation screen" onClick={onNext} disabled={!onNext || !canGoNext} />
        <Button size="sm" variant="outline" icon="external" onClick={onOpenScreen} disabled={!onOpenScreen}>Open screen</Button>
        <Button ref={immersiveTriggerRef} size="sm" variant="primary" icon="device" onClick={onEnterImmersive} disabled={!onEnterImmersive}>Immersive</Button>
      </Toolbar>
      <Toolbar label="Canvas display controls" className="ds-stage-controls__group is-display">
        <IconButton icon="chevron-left" label="Pan canvas left" onClick={onPan ? () => onPan("left") : undefined} disabled={!onPan} />
        <span className="ds-stage-controls__vertical-pan">
          <IconButton size="sm" icon="arrow-up" label="Pan canvas up" onClick={onPan ? () => onPan("up") : undefined} disabled={!onPan} />
          <IconButton size="sm" icon="arrow-down" label="Pan canvas down" onClick={onPan ? () => onPan("down") : undefined} disabled={!onPan} />
        </span>
        <IconButton icon="chevron-right" label="Pan canvas right" onClick={onPan ? () => onPan("right") : undefined} disabled={!onPan} />
        <span className="ds-stage-controls__divider" />
        <IconButton icon="minus" label="Zoom out" onClick={onZoomOut} disabled={!onZoomOut || zoom <= minZoom} />
        <output aria-label={`Canvas zoom ${Math.round(zoom * 100)} percent`}>{Math.round(zoom * 100)}%</output>
        <IconButton icon="plus" label="Zoom in" onClick={onZoomIn} disabled={!onZoomIn || zoom >= maxZoom} />
        <Button size="sm" variant="quiet" onClick={onFit} disabled={!onFit}>Fit</Button>
      </Toolbar>
      <Toolbar label="Board options" className="ds-stage-controls__group is-options">
        <label className="ds-stage-controls__select"><span className="ds-sr-only">Board layout</span><Select value={layoutMode} onChange={(event) => onLayoutChange?.(event.target.value as StageLayoutMode)} disabled={!onLayoutChange}>
          <option value="center_device_with_side_sheets">Center + sheets</option>
          <option value="horizontal_flow">Horizontal flow</option>
          <option value="grid">Grid</option>
          <option value="single_device">Single device</option>
          <option value="comparison">Comparison</option>
        </Select></label>
        <button type="button" className={`ds-stage-toggle${showRouteLabels ? " is-active" : ""}`} aria-pressed={showRouteLabels} onClick={onToggleRouteLabels} disabled={!onToggleRouteLabels}>Routes</button>
        <button type="button" className={`ds-stage-toggle${showAnnotations ? " is-active" : ""}`} aria-pressed={showAnnotations} onClick={onToggleAnnotations} disabled={!onToggleAnnotations}>Notes</button>
        <IconButton icon="plus" label="Add screen sheet" onClick={onAddSheet} disabled={!onAddSheet} />
      </Toolbar>
    </div>
  );
}

export function ImmersiveControls({ screenTitle, routePath, onExit }: { screenTitle: string; routePath: string; onExit: () => void }) {
  return (
    <div className="ds-immersive-controls" role="toolbar" aria-label="Immersive runtime controls">
      <span><small>Immersive runtime · same shared session</small><strong>{screenTitle}</strong><code>{routePath}</code></span>
      <Button variant="outline" icon="close" onClick={onExit}>Exit immersive</Button>
    </div>
  );
}

export function FlowPlaybackControls({
  playback,
  onStart,
  onPause,
  onReset,
  onStop,
}: {
  playback: FlowPlaybackModel;
  onStart?: () => void;
  onPause?: () => void;
  onReset?: () => void;
  onStop?: () => void;
}) {
  const progress = playback.totalSteps ? Math.min(100, Math.round((playback.currentStep / playback.totalSteps) * 100)) : 0;
  const tone: Tone = playback.state === "failed" ? "p0" : playback.state === "completed" ? "passed" : playback.state === "running" ? "action" : "neutral";
  return (
    <div className="ds-flow-playback" data-playback-state={playback.state}>
      <div className="ds-flow-playback__identity"><Icon name="route" /><span><small>Deterministic flow playback</small><strong>{playback.title}</strong></span><Badge tone={tone}>{playback.state}</Badge></div>
      <div className="ds-flow-playback__progress">
        <span><i style={{ width: `${progress}%` }} /></span>
        <output>{playback.currentStep} / {playback.totalSteps}</output>
        <small>{playback.failureMessage ?? playback.currentAction ?? "Ready to replay stored transitions"}</small>
      </div>
      <div className="ds-flow-playback__actions">
        {playback.state === "running" ? <IconButton icon="pause" label="Pause flow playback" onClick={onPause} disabled={!onPause} /> : <IconButton icon="play" label={playback.state === "paused" ? "Resume flow playback" : "Start flow playback"} variant="primary" onClick={onStart} disabled={!onStart} />}
        <IconButton icon="stop" label="Stop flow playback" onClick={onStop} disabled={!onStop || playback.state === "idle"} />
        <IconButton icon="refresh" label="Reset flow playback" onClick={onReset} disabled={!onReset} />
      </div>
    </div>
  );
}

export function PresentationCanvas({
  boardTitle,
  boardState = "active",
  sheets,
  activeScreenId,
  activeDevice,
  immersive,
  cleanPresentation = false,
  playback,
  panPosition = { x: 0, y: 0 },
  onSelectSheet,
  onMoveSheet,
  onRemoveSheet,
  onOpenSheetDetail,
  onExitImmersive,
  onStartPlayback,
  onPausePlayback,
  onResetPlayback,
  onStopPlayback,
  layerInspector,
  liveMessage = "",
  ...controls
}: PresentationCanvasProps) {
  const activeSheet = sheets.find((sheet) => sheet.id === activeScreenId) ?? sheets[0];
  const leftSheets = sheets.filter((_, index) => index % 2 === 0 && _.id !== activeScreenId);
  const rightSheets = sheets.filter((_, index) => index % 2 === 1 && _.id !== activeScreenId);
  const immersiveTriggerRef = useRef<HTMLButtonElement>(null);
  const wasImmersive = useRef(immersive);

  useEffect(() => {
    if (wasImmersive.current && !immersive) {
      window.requestAnimationFrame(() => immersiveTriggerRef.current?.focus());
    }
    wasImmersive.current = immersive;
  }, [immersive]);

  const sheetProps = (sheet: StageScreenSheet) => {
    const index = sheets.findIndex((candidate) => candidate.id === sheet.id);
    return {
      sheet,
      index,
      total: sheets.length,
      selected: sheet.id === activeScreenId,
      active: sheet.id === activeScreenId,
      showRouteLabel: controls.showRouteLabels,
      showAnnotations: controls.showAnnotations && !cleanPresentation,
      onSelect: () => onSelectSheet(sheet.id),
      onMoveBefore: onMoveSheet ? () => onMoveSheet(sheet.id, "before" as const) : undefined,
      onMoveAfter: onMoveSheet ? () => onMoveSheet(sheet.id, "after" as const) : undefined,
      onRemove: onRemoveSheet ? () => onRemoveSheet(sheet.id) : undefined,
      onOpenDetail: onOpenSheetDetail ? () => onOpenSheetDetail(sheet.id) : undefined,
    };
  };

  return (
    <section
      className={`ds-presentation-canvas${immersive ? " is-immersive" : ""}${cleanPresentation ? " is-clean" : ""}`}
      data-layout={controls.layoutMode}
      aria-label={`${boardTitle} presentation board`}
    >
      <LiveRegion message={liveMessage} />
      <header className="ds-presentation-canvas__header">
        <div><span>Presentation board / {boardState.replaceAll("_", " ")}</span><h1>{boardTitle}</h1></div>
        <FictionalDataLabel>Fictional board and screen data</FictionalDataLabel>
      </header>
      <div className="ds-presentation-canvas__toolbar">
        <StageControls
          {...controls}
          activeScreenTitle={activeSheet?.title ?? controls.activeScreenTitle}
          activeRoutePath={activeSheet?.routePath ?? controls.activeRoutePath}
          immersiveTriggerRef={immersiveTriggerRef}
        />
        <p className="ds-stage-live-status" role="status">
          {liveMessage || "Presentation navigation and application navigation use separate controls."}
        </p>
      </div>
      <ImmersiveControls screenTitle={activeSheet?.title ?? controls.activeScreenTitle} routePath={activeSheet?.routePath ?? controls.activeRoutePath} onExit={onExitImmersive} />
      <div
        className="ds-presentation-canvas__viewport"
        style={{ "--stage-zoom": controls.zoom, "--stage-pan-x": `${panPosition.x}px`, "--stage-pan-y": `${panPosition.y}px` } as CSSProperties}
      >
        <div className="ds-presentation-canvas__ruler is-horizontal" aria-hidden="true" />
        <div className="ds-presentation-canvas__ruler is-vertical" aria-hidden="true" />
        <div className="ds-presentation-canvas__board">
          <div className="ds-sheet-rail is-left" aria-label="Earlier flat screen sheets">
            {leftSheets.map((sheet) => <ScreenSheet key={sheet.id} {...sheetProps(sheet)} />)}
          </div>
          <article className="ds-active-device" aria-label={`Interactive device showing ${activeSheet?.title ?? controls.activeScreenTitle}`}>
            <div className="ds-active-device__label">
              <span><i aria-hidden="true" />Interactive device · shared runtime</span>
              <strong>{activeSheet?.title ?? controls.activeScreenTitle}</strong>
              {controls.showRouteLabels ? <code>{activeSheet?.routePath ?? controls.activeRoutePath}</code> : null}
            </div>
            <div className="ds-active-device__slot">{activeDevice}</div>
          </article>
          <div className="ds-sheet-rail is-right" aria-label="Later flat screen sheets">
            {rightSheets.map((sheet) => <ScreenSheet key={sheet.id} {...sheetProps(sheet)} />)}
          </div>
        </div>
      </div>
      <aside className="ds-presentation-canvas__inspector" aria-label="Runtime layer inspector">{layerInspector}</aside>
      <footer className="ds-presentation-canvas__playback">
        <FlowPlaybackControls playback={playback} onStart={onStartPlayback} onPause={onPausePlayback} onReset={onResetPlayback} onStop={onStopPlayback} />
      </footer>
    </section>
  );
}

export const Stage = PresentationCanvas;
export default PresentationCanvas;
