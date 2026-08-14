import { useMemo, useState, type ReactNode } from "react";
import {
  Badge,
  Button,
  FictionalDataLabel,
  FormField,
  Icon,
  IconButton,
  Input,
  LiveRegion,
  Select,
  Textarea,
  Toolbar,
  type Tone,
} from "../ui/UI";
import "./QALab.css";

export type QASeverity = "P0" | "P1" | "P2" | "P3";
export type QAFindingState =
  | "open"
  | "inspecting"
  | "repair_planned"
  | "ready_for_retest"
  | "retesting"
  | "passed"
  | "failed"
  | "accepted_limitation"
  | "superseded";
export type QARunState = "queued" | "preparing" | "running" | "passed" | "failed" | "partially_passed" | "interrupted" | "save_failed";
export type InspectorAssistantState =
  | "idle"
  | "preparing"
  | "inspecting"
  | "partial_result"
  | "completed"
  | "low_confidence"
  | "insufficient_evidence"
  | "conflicted"
  | "unavailable"
  | "failed"
  | "accepted_by_user"
  | "edited_by_user"
  | "rejected_by_user";

export type QAFindingType =
  | "duplicate_status_bar"
  | "inconsistent_time"
  | "system_icon_order"
  | "unsafe_top_overlap"
  | "unsafe_bottom_overlap"
  | "duplicated_device_frame"
  | "content_bounds_mismatch"
  | "touch_target_too_small"
  | "text_overflow"
  | "horizontal_overflow"
  | "obscured_control"
  | "broken_route"
  | "dead_control"
  | "missing_state_mutation"
  | "state_reset"
  | "presentation_runtime_divergence"
  | "focus_loss"
  | "reduced_motion_failure"
  | "contrast_failure";

export interface EvidenceItem {
  id: string;
  label: string;
  value: string;
  kind?: "measurement" | "route" | "state" | "visual" | "behavior" | "console";
}

export interface RepairNoteModel {
  id: string;
  authorLabel: string;
  note: string;
  createdAt: string;
  changedStateTo?: QAFindingState;
}

export interface RetestResultModel {
  id: string;
  state: "passed" | "failed" | "interrupted";
  runId: string;
  checkedAt: string;
  summary: string;
  evidence?: EvidenceItem[];
}

export interface QAFindingModel {
  id: string;
  type: QAFindingType;
  severity: QASeverity;
  state: QAFindingState;
  title: string;
  description: string;
  expected: string;
  observed: string;
  screenId?: string;
  screenTitle?: string;
  componentId?: string;
  componentLabel?: string;
  flowId?: string;
  flowTitle?: string;
  inputsUsed: string[];
  detectionRule: string;
  confidence: number;
  unsupportedAssumptions: string[];
  suggestedRepairLocation: string;
  retestChecklist?: string[];
  evidence: EvidenceItem[];
  assistantState?: InspectorAssistantState;
  repairNotes?: RepairNoteModel[];
  latestRetest?: RetestResultModel;
  createdAt?: string;
  fictional?: boolean;
}

export interface QARunModel {
  id: string;
  state: QARunState;
  flowId?: string;
  flowTitle: string;
  deviceLabel: string;
  viewportLabel: string;
  mode: string;
  startedAt: string;
  completedAt?: string;
  passedChecks: number;
  failedChecks: number;
  findingCount: number;
  persistenceResult: string;
  knownLimitations: string[];
  fictional?: boolean;
}

export interface InspectorRule {
  id: QAFindingType;
  label: string;
  inputSummary: string;
  limitation: string;
}

export const DETERMINISTIC_INSPECTOR_RULES: InspectorRule[] = [
  { id: "duplicate_status_bar", label: "One shell-owned status bar", inputSummary: "SystemChrome profile and explicit screen chrome flags", limitation: "Does not infer behavior from image appearance alone." },
  { id: "inconsistent_time", label: "Fixed review time consistency", inputSummary: "Configured review time and modeled screen time", limitation: "Text visible in an unparsed screenshot is unsupported." },
  { id: "system_icon_order", label: "Signal, Wi-Fi, battery order", inputSummary: "Stored SystemChrome icon order", limitation: "Does not certify platform compliance." },
  { id: "unsafe_top_overlap", label: "Top safe-area clearance", inputSummary: "Device inset and stored component bounds", limitation: "Only modeled bounds are measured." },
  { id: "touch_target_too_small", label: "Minimum target bounds", inputSummary: "Stored interaction-target width and height", limitation: "Does not measure native hit slop." },
  { id: "broken_route", label: "Modeled destination exists", inputSummary: "Stored transition and screen registry IDs", limitation: "Never invents an unmodeled destination." },
  { id: "presentation_runtime_divergence", label: "Shared runtime-state parity", inputSummary: "Presentation and immersive state snapshots", limitation: "Only compares supplied deterministic snapshots." },
  { id: "reduced_motion_failure", label: "Reduced Motion task parity", inputSummary: "Stored reduced-motion test result", limitation: "Does not replace assistive-technology testing." },
];

export interface InspectorTargetInput {
  id: string;
  componentId?: string;
  label: string;
  width: number;
  height: number;
  top: number;
  bottom: number;
  hasTransition?: boolean;
  hasStateMutation?: boolean;
  displayOnly?: boolean;
}

export interface DeterministicInspectionInput {
  screenId: string;
  screenTitle: string;
  includesSystemChrome: boolean;
  includesDeviceFrame: boolean;
  chromeMasked: boolean;
  configuredTime: string;
  modeledScreenTime?: string;
  systemIconOrder: string[];
  viewportHeight: number;
  topInset: number;
  bottomInset: number;
  interactionTargets: InspectorTargetInput[];
  explicitBrokenTransitions: Array<{ transitionId: string; targetScreenId: string; destinationExists: boolean; componentId?: string }>;
  presentationStateSnapshot?: string;
  immersiveStateSnapshot?: string;
  reducedMotionPrimaryTasksPass?: boolean;
}

function stableFindingId(screenId: string, type: QAFindingType, suffix = "screen") {
  return `finding-${screenId}-${type}-${suffix}`.replace(/[^a-zA-Z0-9-_]/g, "-").toLowerCase();
}

/** Deterministic, side-effect-free inspector. It only evaluates supplied modeled data. */
export function runDeterministicPrototypeInspection(input: DeterministicInspectionInput): QAFindingModel[] {
  const findings: QAFindingModel[] = [];
  const add = (finding: Omit<QAFindingModel, "id" | "screenId" | "screenTitle" | "fictional"> & { idSuffix?: string }) => {
    findings.push({ ...finding, id: stableFindingId(input.screenId, finding.type, finding.idSuffix), screenId: input.screenId, screenTitle: input.screenTitle, fictional: true });
  };

  if (input.includesSystemChrome && !input.chromeMasked) {
    add({
      type: "duplicate_status_bar", severity: "P0", state: "open", title: "Screen chrome duplicates the shared status bar",
      description: "The active DeviceShell owns SystemChrome, while this screen definition still declares visible status chrome.",
      expected: "Exactly one SystemChrome layer remains mounted in DeviceShell.", observed: "Screen chrome is enabled and no crop or mask is recorded.",
      inputsUsed: ["ScreenDefinition.includesSystemChrome", "screen chrome mask state", "DeviceShell chrome ownership"],
      detectionRule: "includesSystemChrome = true AND chromeMasked = false",
      confidence: 1, unsupportedAssumptions: ["Pixels inside an imported screenshot were not parsed."],
      suggestedRepairLocation: `Screens / ${input.screenTitle} / Content bounds and chrome mask`,
      retestChecklist: ["Apply content crop or status-chrome mask", "Preview inside the shared DeviceShell", "Rerun one-status-bar check"],
      evidence: [{ id: "chrome-flag", label: "includesSystemChrome", value: "true", kind: "state" }, { id: "mask-flag", label: "chromeMasked", value: "false", kind: "state" }],
      assistantState: "completed",
    });
  }

  if (input.modeledScreenTime && input.modeledScreenTime !== input.configuredTime) {
    add({
      type: "inconsistent_time", severity: "P1", state: "open", title: "Modeled screen time differs from review time",
      description: "A screen-specific time conflicts with the shared fixed review time.", expected: `Time remains ${input.configuredTime} across routes.`, observed: `Modeled screen time is ${input.modeledScreenTime}.`,
      inputsUsed: ["SystemChrome.fixedTime", "modeled screen time"], detectionRule: "modeledScreenTime !== configuredTime",
      confidence: 1, unsupportedAssumptions: ["Image text is not OCR evidence."], suggestedRepairLocation: "SystemChrome profile; remove the screen-local time value",
      retestChecklist: ["Remove screen-local time", "Navigate away and back", "Verify fixed SystemChrome remains mounted"],
      evidence: [{ id: "expected-time", label: "Configured", value: input.configuredTime, kind: "state" }, { id: "observed-time", label: "Screen", value: input.modeledScreenTime, kind: "state" }], assistantState: "completed",
    });
  }

  if (input.systemIconOrder.join(",") !== "signal,wifi,battery") {
    add({
      type: "system_icon_order", severity: "P1", state: "open", title: "System icon order differs from workspace contract",
      description: "The shared icon group has a modeled order other than signal, Wi-Fi, battery.", expected: "signal → Wi-Fi → battery", observed: input.systemIconOrder.join(" → "),
      inputsUsed: ["SystemChrome icon-order array"], detectionRule: "iconOrder.join(',') !== 'signal,wifi,battery'", confidence: 1,
      unsupportedAssumptions: ["This validates the DeviceStage workspace contract, not real iOS or Android compliance."], suggestedRepairLocation: "SystemChrome / StatusIconGroup",
      evidence: [{ id: "icon-order", label: "Stored order", value: input.systemIconOrder.join(", "), kind: "state" }], assistantState: "completed",
    });
  }

  if (input.includesDeviceFrame) {
    add({
      type: "duplicated_device_frame", severity: "P0", state: "open", title: "Screen definition includes a second device frame",
      description: "Physical bezel and viewport clipping belong to DeviceFrame, not ScreenContent.", expected: "ScreenContent contains application content only.", observed: "includesDeviceFrame is true.",
      inputsUsed: ["ScreenDefinition.includesDeviceFrame", "layer ownership contract"], detectionRule: "includesDeviceFrame = true", confidence: 1,
      unsupportedAssumptions: ["Visual frame pixels were not automatically removed."], suggestedRepairLocation: `Screens / ${input.screenTitle} / Source crop`,
      evidence: [{ id: "frame-flag", label: "includesDeviceFrame", value: "true", kind: "state" }], assistantState: "completed",
    });
  }

  input.interactionTargets.forEach((target) => {
    if (target.top < input.topInset) {
      add({
        idSuffix: target.id, componentId: target.componentId, componentLabel: target.label,
        type: "unsafe_top_overlap", severity: "P0", state: "open", title: `${target.label} enters the top safe area`,
        description: "Stored component bounds begin above the active device top inset.", expected: `Top ≥ ${input.topInset}px`, observed: `Top = ${target.top}px`,
        inputsUsed: ["DeviceProfile.topInset", "InteractionTarget.bounds.top"], detectionRule: "target.top < topInset", confidence: 1,
        unsupportedAssumptions: ["Transforms not represented in stored bounds are unsupported."], suggestedRepairLocation: `Screens / ${input.screenTitle} / ${target.label} bounds`,
        evidence: [{ id: "top", label: "Target top", value: `${target.top}px`, kind: "measurement" }, { id: "top-inset", label: "Safe inset", value: `${input.topInset}px`, kind: "measurement" }], assistantState: "completed",
      });
    }
    if (target.width < 44 || target.height < 44) {
      add({
        idSuffix: target.id, componentId: target.componentId, componentLabel: target.label,
        type: "touch_target_too_small", severity: "P1", state: "open", title: `${target.label} is below the 44px target minimum`,
        description: "The stored interactive bounds are smaller than the configured prototype-review threshold.", expected: "Width and height are each at least 44px.", observed: `${target.width}×${target.height}px`,
        inputsUsed: ["InteractionTarget.bounds", "workspace minimum target = 44px"], detectionRule: "width < 44 OR height < 44", confidence: 1,
        unsupportedAssumptions: ["Native hit slop is not modeled.", "This is not a claim of real platform certification."], suggestedRepairLocation: `Screens / ${input.screenTitle} / ${target.label} interaction bounds`,
        evidence: [{ id: "target-bounds", label: "Target bounds", value: `${target.width}×${target.height}px`, kind: "measurement" }], assistantState: "completed",
      });
    }
    if (!target.displayOnly && !target.hasTransition && !target.hasStateMutation) {
      add({
        idSuffix: target.id, componentId: target.componentId, componentLabel: target.label,
        type: "dead_control", severity: "P1", state: "open", title: `${target.label} has no modeled outcome`,
        description: "The target is interactive but maps to neither a transition nor a state mutation.", expected: "Interactive targets have a transition, mutation, validation, or explicit display-only role.", observed: "No transition or mutation is stored.",
        inputsUsed: ["InteractionTarget.displayOnly", "transitionId", "stateMutation"], detectionRule: "displayOnly = false AND transition missing AND state mutation missing", confidence: 1,
        unsupportedAssumptions: ["The inspector does not invent a destination."], suggestedRepairLocation: `Screens / ${input.screenTitle} / ${target.label} mapping`,
        evidence: [{ id: "outcome", label: "Stored outcome", value: "none", kind: "behavior" }], assistantState: "completed",
      });
    }
  });

  input.explicitBrokenTransitions.filter((transition) => !transition.destinationExists).forEach((transition) => {
    add({
      idSuffix: transition.transitionId, componentId: transition.componentId,
      type: "broken_route", severity: "P0", state: "open", title: "Stored transition points to a missing screen",
      description: "The route is explicitly modeled, but its targetScreenId is not present in the supplied registry.", expected: "Every stored targetScreenId resolves to a ScreenDefinition.", observed: `${transition.targetScreenId} was not found.`,
      inputsUsed: ["RouteTransition.targetScreenId", "ScreenRegistry IDs"], detectionRule: "modeled destinationExists = false", confidence: 1,
      unsupportedAssumptions: ["No replacement route is inferred or invented."], suggestedRepairLocation: `Flows / transition ${transition.transitionId}`,
      evidence: [{ id: "transition", label: "Transition", value: transition.transitionId, kind: "route" }, { id: "missing-target", label: "Missing target", value: transition.targetScreenId, kind: "route" }], assistantState: "completed",
    });
  });

  if (input.presentationStateSnapshot !== undefined && input.immersiveStateSnapshot !== undefined && input.presentationStateSnapshot !== input.immersiveStateSnapshot) {
    add({
      type: "presentation_runtime_divergence", severity: "P0", state: "open", title: "Presentation and immersive state snapshots diverge",
      description: "The supplied deterministic snapshots do not represent the same runtime state object.", expected: "Presentation and immersive modes preserve the same route, state, history, overlay, and playback position.", observed: "Snapshot values differ.",
      inputsUsed: ["presentation session snapshot", "immersive session snapshot"], detectionRule: "presentationSnapshot !== immersiveSnapshot", confidence: 1,
      unsupportedAssumptions: ["Only supplied serialized state is compared; object identity is not inferred."], suggestedRepairLocation: "StageRuntime mode switch and shared RuntimeSession provider",
      evidence: [{ id: "presentation-hash", label: "Presentation", value: input.presentationStateSnapshot, kind: "state" }, { id: "immersive-hash", label: "Immersive", value: input.immersiveStateSnapshot, kind: "state" }], assistantState: "completed",
    });
  }

  if (input.reducedMotionPrimaryTasksPass === false) {
    add({
      type: "reduced_motion_failure", severity: "P1", state: "open", title: "A primary task fails with Reduced Motion enabled",
      description: "The stored test result reports a functional difference when motion is removed.", expected: "Screen selection, navigation, playback, inspection, repair, retest, and export remain available.", observed: "At least one modeled primary task failed.",
      inputsUsed: ["reduced-motion deterministic task result"], detectionRule: "reducedMotionPrimaryTasksPass = false", confidence: 1,
      unsupportedAssumptions: ["This local simulation does not replace assistive-technology or real-device testing."], suggestedRepairLocation: "Motion preference styles and transition completion handlers",
      evidence: [{ id: "reduced-motion", label: "Primary task result", value: "failed", kind: "behavior" }], assistantState: "completed",
    });
  }

  return findings;
}

function severityTone(severity: QASeverity): Tone { return severity.toLowerCase() as Tone; }
function stateTone(state: QAFindingState | QARunState): Tone {
  if (state === "passed") return "passed";
  if (state === "failed" || state === "save_failed") return "danger";
  if (state === "running" || state === "retesting" || state === "inspecting") return "action";
  if (state === "ready_for_retest" || state === "repair_planned" || state === "partially_passed") return "warning";
  if (state === "accepted_limitation") return "violet";
  return "neutral";
}

export function EvidenceViewer({ items, title = "Evidence used" }: { items: EvidenceItem[]; title?: string }) {
  if (!items.length) return <p className="ds-qa-no-evidence">No comparison artifact or behavior evidence is attached.</p>;
  return (
    <section className="ds-evidence-viewer" aria-label={title}>
      <h4>{title}</h4>
      <dl>{items.map((item) => <div key={item.id}><dt>{item.label}<small>{item.kind ?? "evidence"}</small></dt><dd><code>{item.value}</code></dd></div>)}</dl>
    </section>
  );
}

export function RepairNote({ note }: { note: RepairNoteModel }) {
  return (
    <article className="ds-repair-note">
      <Icon name="edit" size={16} />
      <div><p>{note.note}</p><footer>{note.authorLabel} · {note.createdAt}{note.changedStateTo ? ` · moved to ${note.changedStateTo.replaceAll("_", " ")}` : ""}</footer></div>
    </article>
  );
}

export function RetestResult({ result }: { result: RetestResultModel }) {
  return (
    <article className={`ds-retest-result is-${result.state}`}>
      <Icon name={result.state === "passed" ? "check" : result.state === "failed" ? "warning" : "pause"} />
      <div><header><strong>Retest {result.state}</strong><code>{result.runId}</code></header><p>{result.summary}</p><small>{result.checkedAt}</small></div>
    </article>
  );
}

export interface QARunCardProps {
  run: QARunModel;
  selected?: boolean;
  onOpen: () => void;
  onRerun?: () => void;
  onExport?: () => void;
}

export function QARunCard({ run, selected, onOpen, onRerun, onExport }: QARunCardProps) {
  return (
    <article className={`ds-qa-run-card${selected ? " is-selected" : ""}`}>
      <button type="button" className="ds-qa-run-card__open" onClick={onOpen} aria-label={`Open QA run ${run.id}`}>
        <header><span><Badge tone={stateTone(run.state)}>{run.state.replaceAll("_", " ")}</Badge>{run.fictional !== false ? <FictionalDataLabel /> : null}</span><code>{run.id}</code></header>
        <h3>{run.flowTitle}</h3>
        <p>{run.deviceLabel} · {run.viewportLabel} · {run.mode}</p>
        <dl><div><dt>Passed</dt><dd className="is-passed">{run.passedChecks}</dd></div><div><dt>Failed</dt><dd className={run.failedChecks ? "is-failed" : ""}>{run.failedChecks}</dd></div><div><dt>Findings</dt><dd>{run.findingCount}</dd></div></dl>
        <small>{run.completedAt ?? run.startedAt}</small>
      </button>
      <footer>
        <span title={run.persistenceResult}>{run.persistenceResult}</span>
        <div>{onRerun ? <IconButton size="sm" icon="refresh" label={`Rerun ${run.id}`} onClick={onRerun} /> : null}{onExport ? <IconButton size="sm" icon="download" label={`Export ${run.id}`} onClick={onExport} /> : null}</div>
      </footer>
    </article>
  );
}

export interface QAFindingCardProps {
  finding: QAFindingModel;
  selected?: boolean;
  onInspect: () => void;
  onAddRepairNote?: (note: string) => void;
  onMarkReadyForRetest?: () => void;
  onRetest?: () => void;
  onAcceptLimitation?: () => void;
  onApproveCheckpoint?: () => void;
}

export function QAFindingCard({
  finding,
  selected,
  onInspect,
  onAddRepairNote,
  onMarkReadyForRetest,
  onRetest,
  onAcceptLimitation,
  onApproveCheckpoint,
}: QAFindingCardProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [note, setNote] = useState("");
  const canReady = Boolean(onMarkReadyForRetest) && ["open", "inspecting", "repair_planned", "failed"].includes(finding.state);
  const canRetest = Boolean(onRetest) && finding.state === "ready_for_retest";
  const canApprove = Boolean(onApproveCheckpoint) && finding.state === "passed" && finding.latestRetest?.state === "passed";

  return (
    <article className={`ds-qa-finding-card${selected ? " is-selected" : ""}`} data-severity={finding.severity} data-state={finding.state}>
      <button type="button" className="ds-qa-finding-card__select" onClick={onInspect} aria-label={`Inspect ${finding.title}`}>
        <header>
          <span><Badge tone={severityTone(finding.severity)}>{finding.severity}</Badge><Badge tone={stateTone(finding.state)}>{finding.state.replaceAll("_", " ")}</Badge></span>
          <code>{finding.id}</code>
        </header>
        <h3>{finding.title}</h3>
        <p>{finding.description}</p>
        <dl>
          <div><dt>Screen</dt><dd>{finding.screenTitle ?? finding.screenId ?? "Workspace"}</dd></div>
          <div><dt>Component</dt><dd>{finding.componentLabel ?? finding.componentId ?? "Screen-level"}</dd></div>
          <div><dt>Confidence</dt><dd>{Math.round(finding.confidence * 100)}%</dd></div>
        </dl>
      </button>
      <div className="ds-qa-finding-card__actions">
        <Button size="sm" variant="quiet" icon="inspect" onClick={onInspect}>Inspect</Button>
        {onAddRepairNote ? <Button size="sm" variant="quiet" icon="edit" onClick={() => setEditingNote((value) => !value)}>{editingNote ? "Close note" : "Repair note"}</Button> : null}
        <Button size="sm" variant="outline" onClick={onMarkReadyForRetest} disabled={!canReady}>Ready for retest</Button>
        <Button size="sm" variant={canRetest ? "primary" : "secondary"} icon="refresh" onClick={onRetest} disabled={!canRetest}>Retest</Button>
      </div>
      {editingNote ? (
        <form className="ds-qa-finding-card__note" onSubmit={(event) => { event.preventDefault(); const clean = note.trim(); if (!clean || !onAddRepairNote) return; onAddRepairNote(clean); setNote(""); setEditingNote(false); }}>
          <FormField label="Repair note" hint="A note records the plan. It never marks this finding passed."><Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Describe the repair location and expected change…" /></FormField>
          <div><Button type="button" size="sm" variant="quiet" onClick={() => setEditingNote(false)}>Cancel</Button><Button type="submit" size="sm" variant="primary" disabled={!note.trim()}>Add repair note</Button></div>
        </form>
      ) : null}
      {selected ? (
        <div className="ds-qa-finding-card__detail">
          <div className="ds-qa-comparison"><div><small>Expected</small><p>{finding.expected}</p></div><div><small>Observed</small><p>{finding.observed}</p></div></div>
          <EvidenceViewer items={finding.evidence} />
          {finding.repairNotes?.length ? <section className="ds-qa-finding-card__notes"><h4>Repair history</h4>{finding.repairNotes.map((entry) => <RepairNote key={entry.id} note={entry} />)}</section> : null}
          {finding.latestRetest ? <RetestResult result={finding.latestRetest} /> : null}
          <footer className="ds-qa-finding-card__decision">
            <Button size="sm" variant="quiet" onClick={onAcceptLimitation} disabled={!onAcceptLimitation || finding.severity === "P0"}>Accept known limitation</Button>
            <Button size="sm" variant="primary" icon="check" onClick={onApproveCheckpoint} disabled={!canApprove}>Approve checkpoint</Button>
          </footer>
        </div>
      ) : null}
    </article>
  );
}

export interface PrototypeInspectorProps {
  finding?: QAFindingModel;
  state: InspectorAssistantState;
  onInspect?: () => void;
  onAcceptPlan?: () => void;
  onEditPlan?: () => void;
  onRejectPlan?: () => void;
}

export function PrototypeInspector({ finding, state, onInspect, onAcceptPlan, onEditPlan, onRejectPlan }: PrototypeInspectorProps) {
  const tone: Tone = state === "failed" || state === "conflicted" ? "danger" : state === "low_confidence" || state === "insufficient_evidence" ? "warning" : state === "completed" || state === "accepted_by_user" ? "passed" : "action";
  return (
    <aside className="ds-prototype-inspector" aria-label="Local Prototype Inspector">
      <header>
        <span className="ds-prototype-inspector__mark"><Icon name="spark" /></span>
        <div><small>Deterministic local assistant</small><h2>Prototype Inspector</h2></div>
        <Badge tone={tone}>{state.replaceAll("_", " ")}</Badge>
      </header>
      {!finding ? (
        <div className="ds-prototype-inspector__empty">
          <p>Select a finding to inspect its modeled inputs, rule, confidence, limitations, and suggested repair location.</p>
          <Button variant="primary" icon="inspect" onClick={onInspect} disabled={!onInspect || state === "unavailable"}>Inspect selected scope</Button>
        </div>
      ) : (
        <div className="ds-prototype-inspector__body">
          <div className="ds-prototype-inspector__scope"><Badge tone={severityTone(finding.severity)}>{finding.severity}</Badge><span><strong>{finding.screenTitle ?? "Workspace"}</strong><small>{finding.componentLabel ?? "Screen-level finding"}</small></span></div>
          <section><h3>Inputs used</h3><ul>{finding.inputsUsed.map((input) => <li key={input}>{input}</li>)}</ul></section>
          <section><h3>Detection rule</h3><code>{finding.detectionRule}</code></section>
          <section className="ds-prototype-inspector__confidence"><h3>Confidence</h3><span><i style={{ width: `${Math.round(finding.confidence * 100)}%` }} /></span><output>{Math.round(finding.confidence * 100)}%</output></section>
          <section><h3>Unsupported assumptions</h3><ul>{finding.unsupportedAssumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul></section>
          <section className="ds-prototype-inspector__repair"><h3>Suggested repair location</h3><p>{finding.suggestedRepairLocation}</p></section>
          {finding.retestChecklist?.length ? <section><h3>Draft retest checklist</h3><ol>{finding.retestChecklist.map((item) => <li key={item}>{item}</li>)}</ol></section> : null}
          <div className="ds-prototype-inspector__actions">
            <Button size="sm" variant="primary" onClick={onAcceptPlan} disabled={!onAcceptPlan}>Accept plan</Button>
            <Button size="sm" variant="outline" onClick={onEditPlan} disabled={!onEditPlan}>Edit plan</Button>
            <Button size="sm" variant="quiet" onClick={onRejectPlan} disabled={!onRejectPlan}>Reject</Button>
          </div>
        </div>
      )}
      <footer><Icon name="info" size={15} /><span>Suggestions do not modify baselines, pass findings, or replace human approval. Results are not real iOS or Android compliance certification.</span></footer>
    </aside>
  );
}

export interface QAFilterState {
  query: string;
  severity: "all" | QASeverity;
  state: "all" | QAFindingState;
  type: "all" | QAFindingType;
}

export interface QALabProps {
  runs: QARunModel[];
  findings: QAFindingModel[];
  selectedRunId?: string;
  selectedFindingId?: string;
  inspectorState: InspectorAssistantState;
  runState: QARunState | "idle";
  availableFlows: Array<{ id: string; title: string }>;
  selectedFlowId?: string;
  liveMessage?: string;
  onSelectFlow?: (flowId: string) => void;
  onRunAll?: () => void;
  onRunFlow?: () => void;
  onPauseRun?: () => void;
  onStopRun?: () => void;
  onCompareRuns?: () => void;
  onExportReport?: () => void;
  onOpenRun: (runId: string) => void;
  onRerun?: (runId: string) => void;
  onExportRun?: (runId: string) => void;
  onInspectFinding: (findingId: string) => void;
  onAddRepairNote?: (findingId: string, note: string) => void;
  onMarkReadyForRetest?: (findingId: string) => void;
  onRetest?: (findingId: string) => void;
  onAcceptLimitation?: (findingId: string) => void;
  onApproveCheckpoint?: (findingId: string) => void;
  onRunInspector?: (findingId?: string) => void;
  onAcceptInspectorPlan?: (findingId: string) => void;
  onEditInspectorPlan?: (findingId: string) => void;
  onRejectInspectorPlan?: (findingId: string) => void;
  onFilterChange?: (filters: QAFilterState) => void;
}

const initialFilters: QAFilterState = { query: "", severity: "all", state: "all", type: "all" };

export function QALab({
  runs,
  findings,
  selectedRunId,
  selectedFindingId,
  inspectorState,
  runState,
  availableFlows,
  selectedFlowId,
  liveMessage = "",
  onSelectFlow,
  onRunAll,
  onRunFlow,
  onPauseRun,
  onStopRun,
  onCompareRuns,
  onExportReport,
  onOpenRun,
  onRerun,
  onExportRun,
  onInspectFinding,
  onAddRepairNote,
  onMarkReadyForRetest,
  onRetest,
  onAcceptLimitation,
  onApproveCheckpoint,
  onRunInspector,
  onAcceptInspectorPlan,
  onEditInspectorPlan,
  onRejectInspectorPlan,
  onFilterChange,
}: QALabProps) {
  const [filters, setFilters] = useState<QAFilterState>(initialFilters);
  const selectedFinding = findings.find((finding) => finding.id === selectedFindingId);
  const isRunning = runState === "running" || runState === "preparing" || runState === "queued";
  const updateFilter = <K extends keyof QAFilterState>(key: K, value: QAFilterState[K]) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    onFilterChange?.(next);
  };
  const filteredFindings = useMemo(() => findings.filter((finding) => {
    const search = filters.query.trim().toLowerCase();
    const matchesSearch = !search || [finding.title, finding.id, finding.screenTitle, finding.componentLabel, finding.type].filter(Boolean).some((value) => value!.toLowerCase().includes(search));
    return matchesSearch && (filters.severity === "all" || finding.severity === filters.severity) && (filters.state === "all" || finding.state === filters.state) && (filters.type === "all" || finding.type === filters.type);
  }), [findings, filters]);

  return (
    <section className="ds-qa-lab" aria-labelledby="qa-lab-title">
      <LiveRegion message={liveMessage} assertive={runState === "failed" || selectedFinding?.severity === "P0"} />
      <header className="ds-qa-lab__header">
        <div><span>Validation workspace</span><h1 id="qa-lab-title">QA Lab</h1><p>Inspect modeled layout and behavior evidence, record repairs, and gate approval on current retest results.</p></div>
        <FictionalDataLabel>Fictional QA runs, scores, and findings</FictionalDataLabel>
      </header>
      <div className="ds-qa-lab__runbar">
        <Toolbar label="QA run controls">
          <label className="ds-qa-lab__flow-select"><span>Flow</span><Select value={selectedFlowId ?? ""} onChange={(event) => onSelectFlow?.(event.target.value)} disabled={!onSelectFlow}>
            <option value="">Select a stored flow</option>{availableFlows.map((flow) => <option key={flow.id} value={flow.id}>{flow.title}</option>)}
          </Select></label>
          <Button variant="primary" icon="play" busy={isRunning} onClick={onRunFlow} disabled={!onRunFlow || !selectedFlowId || isRunning}>Run selected flow</Button>
          <Button variant="outline" icon="qa" onClick={onRunAll} disabled={!onRunAll || isRunning}>Run all checks</Button>
          <IconButton icon="pause" label="Pause QA run" onClick={onPauseRun} disabled={!onPauseRun || runState !== "running"} />
          <IconButton icon="stop" label="Stop QA run" onClick={onStopRun} disabled={!onStopRun || !isRunning} />
        </Toolbar>
        <Toolbar label="QA report controls">
          <Button size="sm" variant="quiet" onClick={onCompareRuns} disabled={!onCompareRuns || runs.length < 2}>Compare runs</Button>
          <Button size="sm" variant="outline" icon="download" onClick={onExportReport} disabled={!onExportReport}>Export report</Button>
        </Toolbar>
      </div>

      <div className="ds-qa-lab__workspace">
        <aside className="ds-qa-lab__runs" aria-label="QA run history">
          <header><span><small>Run history</small><strong>{runs.length} saved runs</strong></span><Badge tone={stateTone(runState === "idle" ? "queued" : runState)}>{runState}</Badge></header>
          <div>{runs.map((run) => <QARunCard key={run.id} run={run} selected={run.id === selectedRunId} onOpen={() => onOpenRun(run.id)} onRerun={onRerun ? () => onRerun(run.id) : undefined} onExport={onExportRun ? () => onExportRun(run.id) : undefined} />)}</div>
          {!runs.length ? <p className="ds-qa-lab__empty-list">No QA runs yet. Select a stored flow or run all deterministic checks.</p> : null}
        </aside>

        <main className="ds-qa-lab__findings">
          <div className="ds-qa-filters">
            <FormField label="Find a finding"><Input type="search" value={filters.query} onChange={(event) => updateFilter("query", event.target.value)} placeholder="Screen, component, rule, or ID" /></FormField>
            <FormField label="Severity"><Select value={filters.severity} onChange={(event) => updateFilter("severity", event.target.value as QAFilterState["severity"])}><option value="all">All severities</option><option>P0</option><option>P1</option><option>P2</option><option>P3</option></Select></FormField>
            <FormField label="State"><Select value={filters.state} onChange={(event) => updateFilter("state", event.target.value as QAFilterState["state"])}><option value="all">All states</option>{["open","inspecting","repair_planned","ready_for_retest","retesting","passed","failed","accepted_limitation","superseded"].map((value) => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</Select></FormField>
            <FormField label="Rule"><Select value={filters.type} onChange={(event) => updateFilter("type", event.target.value as QAFilterState["type"])}><option value="all">All rules</option>{DETERMINISTIC_INSPECTOR_RULES.map((rule) => <option key={rule.id} value={rule.id}>{rule.label}</option>)}</Select></FormField>
          </div>
          <div className="ds-qa-findings-summary"><span><strong>{filteredFindings.length}</strong> visible findings</span><span><i className="is-p0" />{filteredFindings.filter((finding) => finding.severity === "P0" && finding.state !== "passed").length} open P0</span><span><i className="is-p1" />{filteredFindings.filter((finding) => finding.severity === "P1" && finding.state !== "passed").length} open P1</span></div>
          <div className="ds-qa-findings-list">
            {filteredFindings.map((finding) => (
              <QAFindingCard
                key={finding.id}
                finding={finding}
                selected={finding.id === selectedFindingId}
                onInspect={() => onInspectFinding(finding.id)}
                onAddRepairNote={onAddRepairNote ? (note) => onAddRepairNote(finding.id, note) : undefined}
                onMarkReadyForRetest={onMarkReadyForRetest ? () => onMarkReadyForRetest(finding.id) : undefined}
                onRetest={onRetest ? () => onRetest(finding.id) : undefined}
                onAcceptLimitation={onAcceptLimitation ? () => onAcceptLimitation(finding.id) : undefined}
                onApproveCheckpoint={onApproveCheckpoint ? () => onApproveCheckpoint(finding.id) : undefined}
              />
            ))}
            {!filteredFindings.length ? <div className="ds-qa-lab__empty-list"><Icon name="search" /><p>No findings match these filters. Existing findings and QA history remain unchanged.</p><Button size="sm" variant="quiet" onClick={() => { setFilters(initialFilters); onFilterChange?.(initialFilters); }}>Clear filters</Button></div> : null}
          </div>
        </main>

        <PrototypeInspector
          finding={selectedFinding}
          state={inspectorState}
          onInspect={onRunInspector ? () => onRunInspector(selectedFindingId) : undefined}
          onAcceptPlan={selectedFinding && onAcceptInspectorPlan ? () => onAcceptInspectorPlan(selectedFinding.id) : undefined}
          onEditPlan={selectedFinding && onEditInspectorPlan ? () => onEditInspectorPlan(selectedFinding.id) : undefined}
          onRejectPlan={selectedFinding && onRejectInspectorPlan ? () => onRejectInspectorPlan(selectedFinding.id) : undefined}
        />
      </div>
      <footer className="ds-qa-lab__disclaimer"><Icon name="info" /><p><strong>Local prototype evidence only.</strong> DeviceStage checks stored bounds, routes, state snapshots, and deterministic playback. It does not claim pixel accuracy without a comparison artifact and does not replace real-device, native accessibility, iOS, or Android testing.</p></footer>
    </section>
  );
}

export default QALab;

