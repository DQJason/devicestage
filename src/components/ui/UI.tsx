import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import "./UI.css";

export type Tone =
  | "neutral"
  | "action"
  | "selection"
  | "passed"
  | "warning"
  | "danger"
  | "p0"
  | "p1"
  | "p2"
  | "p3"
  | "violet";

export type IconName =
  | "projects"
  | "screens"
  | "flows"
  | "stage"
  | "qa"
  | "exports"
  | "plus"
  | "minus"
  | "chevron-left"
  | "chevron-right"
  | "arrow-up"
  | "arrow-down"
  | "close"
  | "more"
  | "check"
  | "warning"
  | "info"
  | "play"
  | "pause"
  | "stop"
  | "refresh"
  | "download"
  | "inspect"
  | "edit"
  | "archive"
  | "trash"
  | "device"
  | "route"
  | "spark"
  | "wifi-off"
  | "undo"
  | "menu"
  | "search"
  | "external";

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className,
  };

  const paths: Record<IconName, ReactNode> = {
    projects: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M8 5V3h8v2M3 10h18" /></>,
    screens: <><rect x="5" y="2.5" width="14" height="19" rx="3" /><path d="M10 18.5h4" /></>,
    flows: <><circle cx="5" cy="6" r="2" /><circle cx="19" cy="18" r="2" /><path d="M7 6h5a3 3 0 0 1 3 3v6a3 3 0 0 0 3 3" /><path d="m10 3 3 3-3 3" /></>,
    stage: <><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M8 22h8M12 18v4M7 9h10" /></>,
    qa: <><path d="m12 3 8 3v5c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10V6l8-3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></>,
    exports: <><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M5 19v2h14v-2" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    minus: <path d="M5 12h14" />,
    "chevron-left": <path d="m15 18-6-6 6-6" />,
    "chevron-right": <path d="m9 18 6-6-6-6" />,
    "arrow-up": <><path d="m6 10 6-6 6 6M12 4v16" /></>,
    "arrow-down": <><path d="m6 14 6 6 6-6M12 20V4" /></>,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    warning: <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v4m0 3h.01" /></>,
    info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v6m0-10h.01" /></>,
    play: <path d="m8 5 11 7-11 7V5Z" />,
    pause: <path d="M8 5v14m8-14v14" />,
    stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
    refresh: <><path d="M20 7v5h-5" /><path d="M19 12a7 7 0 1 0-2 5" /></>,
    download: <><path d="M12 3v12m0 0 4-4m-4 4-4-4" /><path d="M4 19v2h16v-2" /></>,
    inspect: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5M10.5 7v7m-3.5-3.5h7" /></>,
    edit: <><path d="m4 20 4-.8L19 8.2 15.8 5 4.8 16 4 20Z" /><path d="m14 6.8 3.2 3.2" /></>,
    archive: <><path d="M4 7h16v13H4V7Zm-1-4h18v4H3V3Z" /><path d="M9 11h6" /></>,
    trash: <><path d="M5 7h14M9 7V4h6v3m2 0-1 14H8L7 7m3 4v6m4-6v6" /></>,
    device: <><rect x="6" y="2" width="12" height="20" rx="3" /><path d="M10 18.5h4" /></>,
    route: <><circle cx="6" cy="6" r="2" /><circle cx="18" cy="18" r="2" /><path d="M8 6h4a4 4 0 0 1 4 4v6" /></>,
    spark: <><path d="m12 2 1.7 5.3L19 9l-5.3 1.7L12 16l-1.7-5.3L5 9l5.3-1.7L12 2Z" /><path d="m19 15 .7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z" /></>,
    "wifi-off": <><path d="M2 8.8A15 15 0 0 1 7 6m4.5-.9A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 5-2.3m4.5.4a10 10 0 0 1 4.5 1.9M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" /></>,
    undo: <><path d="m9 7-5 5 5 5" /><path d="M4 12h9a6 6 0 0 1 6 6" /></>,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    external: <><path d="M14 4h6v6m0-6-9 9" /><path d="M19 14v6H4V5h6" /></>,
  };

  return <svg {...common}>{paths[name]}</svg>;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "quiet" | "danger" | "outline";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  trailingIcon?: IconName;
  busy?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "secondary", size = "md", icon, trailingIcon, busy, className = "", children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`ds-button ds-button--${variant} ds-button--${size} ${className}`}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...props}
    >
      {busy ? <span className="ds-button__spinner" aria-hidden="true" /> : icon ? <Icon name={icon} /> : null}
      <span>{children}</span>
      {trailingIcon ? <Icon name={trailingIcon} /> : null}
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  label: string;
  variant?: "quiet" | "outline" | "primary" | "danger";
  size?: "sm" | "md";
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, variant = "quiet", size = "md", className = "", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      className={`ds-icon-button ds-icon-button--${variant} ds-icon-button--${size} ${className}`}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon name={icon} size={size === "sm" ? 16 : 18} />
    </button>
  );
});

export function Badge({ tone = "neutral", children, className = "" }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={`ds-badge ds-badge--${tone} ${className}`}>{children}</span>;
}

export function StatusDot({ tone = "neutral", label }: { tone?: Tone; label: string }) {
  return <span className={`ds-status-dot ds-status-dot--${tone}`}><span aria-hidden="true" />{label}</span>;
}

export interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  badge?: string | number;
  disabled?: boolean;
}

export interface NavigationProps {
  items: NavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  ariaLabel?: string;
}

function NavButton({ item, active, onNavigate, compact = false }: { item: NavItem; active: boolean; onNavigate: (id: string) => void; compact?: boolean }) {
  return (
    <button
      type="button"
      className={`ds-nav__item${active ? " is-active" : ""}${compact ? " is-compact" : ""}`}
      aria-current={active ? "page" : undefined}
      onClick={() => onNavigate(item.id)}
      disabled={item.disabled}
    >
      <span className="ds-nav__icon"><Icon name={item.icon} /></span>
      <span className="ds-nav__label">{item.label}</span>
      {item.badge !== undefined ? <span className="ds-nav__badge" aria-label={`${item.badge} items`}>{item.badge}</span> : null}
    </button>
  );
}

export function BottomNavigation({ items, activeId, onNavigate, ariaLabel = "Primary navigation" }: NavigationProps) {
  return (
    <nav className="ds-bottom-nav" aria-label={ariaLabel}>
      {items.map((item) => <NavButton key={item.id} item={item} active={item.id === activeId} onNavigate={onNavigate} compact />)}
    </nav>
  );
}

export function NavigationRail({ items, activeId, onNavigate, ariaLabel = "Primary navigation" }: NavigationProps) {
  return (
    <nav className="ds-nav-rail" aria-label={ariaLabel}>
      {items.map((item) => <NavButton key={item.id} item={item} active={item.id === activeId} onNavigate={onNavigate} compact />)}
    </nav>
  );
}

export interface AppShellProps extends NavigationProps {
  productName?: string;
  productMark?: ReactNode;
  workspaceLabel?: string;
  headerActions?: ReactNode;
  children: ReactNode;
  statusRegion?: ReactNode;
}

export function AppShell({
  productName = "DeviceStage",
  productMark,
  workspaceLabel,
  headerActions,
  items,
  activeId,
  onNavigate,
  children,
  statusRegion,
}: AppShellProps) {
  return (
    <div className="ds-app-shell">
      <aside className="ds-sidebar">
        <div className="ds-brand">
          <span className="ds-brand__mark" aria-hidden="true">{productMark ?? <Icon name="stage" size={20} />}</span>
          <span><strong>{productName}</strong><small>Prototype runtime QA</small></span>
        </div>
        {workspaceLabel ? <p className="ds-sidebar__eyebrow">{workspaceLabel}</p> : null}
        <NavigationRail items={items} activeId={activeId} onNavigate={onNavigate} />
        {statusRegion ? <div className="ds-sidebar__status">{statusRegion}</div> : null}
      </aside>
      <header className="ds-mobile-header">
        <div className="ds-brand ds-brand--mobile">
          <span className="ds-brand__mark" aria-hidden="true">{productMark ?? <Icon name="stage" size={18} />}</span>
          <strong>{productName}</strong>
        </div>
        {headerActions}
      </header>
      <main className="ds-main" id="main-content" tabIndex={-1}>{children}</main>
      <BottomNavigation items={items} activeId={activeId} onNavigate={onNavigate} />
    </div>
  );
}

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactElement<{ id?: string; "aria-describedby"?: string; "aria-invalid"?: boolean }>;
  className?: string;
}

export function FormField({ label, hint, error, required, children, className = "" }: FieldProps) {
  const generatedId = useId();
  const inputId = children.props.id ?? `field-${generatedId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const description = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const field = isValidElement(children)
    ? cloneElement(children, { id: inputId, "aria-describedby": description, "aria-invalid": Boolean(error) })
    : children;
  return (
    <div className={`ds-field ${error ? "has-error" : ""} ${className}`}>
      <label htmlFor={inputId}>{label}{required ? <span aria-hidden="true"> *</span> : null}</label>
      {field}
      {hint ? <small id={hintId} className="ds-field__hint">{hint}</small> : null}
      {error ? <small id={errorId} className="ds-field__error" role="alert">{error}</small> : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className = "", ...props }, ref) {
  return <input ref={ref} className={`ds-input ${className}`} {...props} />;
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select({ className = "", children, ...props }, ref) {
  return <select ref={ref} className={`ds-select ${className}`} {...props}>{children}</select>;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className = "", ...props }, ref) {
  return <textarea ref={ref} className={`ds-textarea ${className}`} {...props} />;
});

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="ds-segmented">
      <legend className="ds-sr-only">{label}</legend>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={value === option.value ? "is-active" : ""}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >{option.label}</button>
      ))}
    </fieldset>
  );
}

export interface WorkspaceCardProps {
  name: string;
  productLabel: string;
  deviceLabel: string;
  stateLabel: string;
  stateTone?: Tone;
  screenCount: number;
  routeCoverage: string;
  openCriticalFindings: number;
  readinessSummary: string;
  saveState: string;
  lastEdited: string;
  onOpen: () => void;
  actions?: ReactNode;
  fictional?: boolean;
}

export function WorkspaceCard({
  name,
  productLabel,
  deviceLabel,
  stateLabel,
  stateTone = "neutral",
  screenCount,
  routeCoverage,
  openCriticalFindings,
  readinessSummary,
  saveState,
  lastEdited,
  onOpen,
  actions,
  fictional = true,
}: WorkspaceCardProps) {
  return (
    <article className="ds-workspace-card">
      <div className="ds-workspace-card__topline">
        <Badge tone={stateTone}>{stateLabel}</Badge>
        {fictional ? <span className="ds-fiction-label">Fictional prototype data</span> : null}
      </div>
      <div className="ds-workspace-card__heading">
        <div><p>{productLabel}</p><h3>{name}</h3></div>
        <Button variant="primary" onClick={onOpen} trailingIcon="chevron-right">Open workspace</Button>
      </div>
      <dl className="ds-workspace-card__metrics">
        <div><dt>Device</dt><dd>{deviceLabel}</dd></div>
        <div><dt>Screens</dt><dd>{screenCount}</dd></div>
        <div><dt>Route coverage</dt><dd>{routeCoverage}</dd></div>
        <div><dt>Open P0 / P1</dt><dd className={openCriticalFindings ? "is-risk" : ""}>{openCriticalFindings}</dd></div>
      </dl>
      <p className="ds-workspace-card__summary">{readinessSummary}</p>
      <footer><span>{saveState} · {lastEdited}</span>{actions ? <div className="ds-workspace-card__actions">{actions}</div> : null}</footer>
    </article>
  );
}

export interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
  details?: ReactNode;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  onCancel,
  details,
}: ConfirmationDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    const frame = window.requestAnimationFrame(() => cancelRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])")).filter((node) => !node.hasAttribute("disabled"));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      previousFocus.current?.focus();
    };
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="ds-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) onCancel(); }}>
      <div ref={dialogRef} className="ds-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <div className={`ds-dialog__symbol ds-dialog__symbol--${tone}`}><Icon name={tone === "danger" ? "warning" : "info"} /></div>
        <div className="ds-dialog__copy"><h2 id={titleId}>{title}</h2><div id={descriptionId}>{description}</div></div>
        {details ? <div className="ds-dialog__details">{details}</div> : null}
        <div className="ds-dialog__actions">
          <Button ref={cancelRef} variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={tone === "danger" ? "danger" : "primary"} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}

export function Toast({
  message,
  detail,
  tone = "neutral",
  action,
  onDismiss,
}: {
  message: string;
  detail?: string;
  tone?: Tone;
  action?: ReactNode;
  onDismiss?: () => void;
}) {
  const liveMode = tone === "danger" || tone === "p0" ? "assertive" : "polite";
  return (
    <div className={`ds-toast ds-toast--${tone}`} role={liveMode === "assertive" ? "alert" : "status"} aria-live={liveMode}>
      <span className="ds-toast__icon"><Icon name={tone === "passed" ? "check" : tone === "danger" || tone === "p0" ? "warning" : "info"} /></span>
      <span className="ds-toast__copy"><strong>{message}</strong>{detail ? <small>{detail}</small> : null}</span>
      {action}
      {onDismiss ? <IconButton icon="close" label="Dismiss notification" onClick={onDismiss} /> : null}
    </div>
  );
}

export function UndoToast({ message, onUndo, onDismiss }: { message: string; onUndo: () => void; onDismiss?: () => void }) {
  return <Toast message={message} action={<Button variant="quiet" size="sm" icon="undo" onClick={onUndo}>Undo</Button>} onDismiss={onDismiss} />;
}

export function EmptyState({
  icon = "screens",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <section className="ds-state-card ds-state-card--empty">
      <span className="ds-state-card__icon"><Icon name={icon} size={24} /></span>
      <h2>{title}</h2><p>{description}</p>{action ? <div>{action}</div> : null}
    </section>
  );
}

export function ErrorState({
  title,
  description,
  recoveryLabel = "Try again",
  onRecover,
  evidence,
}: {
  title: string;
  description: string;
  recoveryLabel?: string;
  onRecover?: () => void;
  evidence?: string;
}) {
  return (
    <section className="ds-state-card ds-state-card--error" role="alert">
      <span className="ds-state-card__icon"><Icon name="warning" size={24} /></span>
      <h2>{title}</h2><p>{description}</p>
      {evidence ? <code>{evidence}</code> : null}
      {onRecover ? <Button variant="primary" icon="refresh" onClick={onRecover}>{recoveryLabel}</Button> : null}
    </section>
  );
}

export function Skeleton({ lines = 3, className = "", label = "Loading content" }: { lines?: number; className?: string; label?: string }) {
  return (
    <div className={`ds-skeleton ${className}`} role="status" aria-label={label}>
      <span className="ds-skeleton__title" />
      {Array.from({ length: lines }, (_, index) => <span key={index} className="ds-skeleton__line" style={{ "--line-index": index } as CSSProperties} />)}
    </div>
  );
}

export function OfflineBanner({ queuedCount = 0, onDismiss }: { queuedCount?: number; onDismiss?: () => void }) {
  return (
    <div className="ds-offline-banner" role="status" aria-live="polite">
      <Icon name="wifi-off" />
      <span><strong>Working offline</strong><small>Routes, QA, notes, and exports remain local.{queuedCount ? ` ${queuedCount} metadata update${queuedCount === 1 ? "" : "s"} queued.` : ""}</small></span>
      {onDismiss ? <IconButton icon="close" label="Dismiss offline notice" onClick={onDismiss} /> : null}
    </div>
  );
}

export type PermissionStatus = "not_requested" | "requesting" | "granted" | "denied" | "unavailable";

export function PermissionState({ status, onRequest }: { status: PermissionStatus; onRequest?: () => void }) {
  const copy: Record<PermissionStatus, { title: string; detail: string; tone: Tone }> = {
    not_requested: { title: "Local files not requested", detail: "Files stay on this device and are never uploaded.", tone: "neutral" },
    requesting: { title: "Waiting for file selection", detail: "Cancel safely to keep the seeded workspace unchanged.", tone: "action" },
    granted: { title: "Local file selected", detail: "Only the chosen preview is available to this workspace.", tone: "passed" },
    denied: { title: "File selection cancelled", detail: "No file was uploaded. Existing screens and QA history are unchanged.", tone: "warning" },
    unavailable: { title: "Local files unavailable", detail: "Seeded screens and editable manifests remain usable.", tone: "warning" },
  };
  const state = copy[status];
  return (
    <div className="ds-permission-state">
      <Badge tone={state.tone}>{status.replaceAll("_", " ")}</Badge>
      <span><strong>{state.title}</strong><small>{state.detail}</small></span>
      {onRequest && (status === "not_requested" || status === "denied") ? <Button size="sm" onClick={onRequest}>Choose local file</Button> : null}
    </div>
  );
}

export interface TestStateOption {
  id: string;
  label: string;
  group?: string;
  description?: string;
}

export function TestStateMenu({
  options,
  value,
  onChange,
  label = "Preview test state",
}: {
  options: TestStateOption[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  const grouped = options.reduce<Record<string, TestStateOption[]>>((groups, option) => {
    const group = option.group ?? "General";
    (groups[group] ??= []).push(option);
    return groups;
  }, {});
  const selected = options.find((option) => option.id === value);
  return (
    <div className="ds-test-state-menu">
      <label><Icon name="inspect" size={16} />{label}</label>
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-describedby="test-state-description">
        {Object.entries(grouped).map(([group, entries]) => (
          <optgroup key={group} label={group}>{entries.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</optgroup>
        ))}
      </select>
      <small id="test-state-description">{selected?.description ?? "Changes only the visible demo state."}</small>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="ds-section-heading">
      <div>{eyebrow ? <p>{eyebrow}</p> : null}<h1>{title}</h1>{description ? <span>{description}</span> : null}</div>
      {actions ? <div className="ds-section-heading__actions">{actions}</div> : null}
    </header>
  );
}

export function Panel({ children, className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={`ds-panel ${className}`} {...props}>{children}</section>;
}

export function Toolbar({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  return <div className={`ds-toolbar ${className}`} role="toolbar" aria-label={label}>{Children.toArray(children)}</div>;
}

export function FictionalDataLabel({ children = "Fictional prototype data" }: { children?: ReactNode }) {
  return <span className="ds-fiction-label"><Icon name="info" size={13} />{children}</span>;
}

export function LiveRegion({ message, assertive = false }: { message: string; assertive?: boolean }) {
  return <div className="ds-sr-only" role={assertive ? "alert" : "status"} aria-live={assertive ? "assertive" : "polite"}>{message}</div>;
}
