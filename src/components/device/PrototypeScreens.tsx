import { type CSSProperties, type ReactNode, useMemo, useState } from "react";
import "./PrototypeScreens.css";

export type PrototypeScreenId =
  | "launch"
  | "guest-import"
  | "media-picker"
  | "journey-classification"
  | "ai-analysis"
  | "highlight-folder"
  | "storyline-builder"
  | "music-beat"
  | "timeline-editor"
  | "ai-assistant"
  | "export-settings"
  | "export-receipt";

export interface PrototypeScreenDefinition {
  id: PrototypeScreenId;
  stableName: string;
  title: string;
  routePath: string;
  chromeAppearance: "light" | "dark";
  background: "dark" | "light";
  qaState?: "duplicate_status_bar" | "unsafe_top_overlap" | "broken_route";
}

export const PROTOTYPE_SCREEN_DEFINITIONS: PrototypeScreenDefinition[] = [
  {
    id: "launch",
    stableName: "LaunchScreen",
    title: "Launch",
    routePath: "/launch",
    chromeAppearance: "light",
    background: "dark",
  },
  {
    id: "guest-import",
    stableName: "GuestImportScreen",
    title: "Guest Import",
    routePath: "/guest/import",
    chromeAppearance: "dark",
    background: "light",
  },
  {
    id: "media-picker",
    stableName: "MediaPickerScreen",
    title: "Media Picker",
    routePath: "/media/picker",
    chromeAppearance: "dark",
    background: "light",
  },
  {
    id: "journey-classification",
    stableName: "JourneyClassificationScreen",
    title: "Journey Classification",
    routePath: "/journey/classification",
    chromeAppearance: "dark",
    background: "light",
  },
  {
    id: "ai-analysis",
    stableName: "AIAnalysisScreen",
    title: "AI Analysis",
    routePath: "/analysis/run",
    chromeAppearance: "light",
    background: "dark",
  },
  {
    id: "highlight-folder",
    stableName: "HighlightFolderScreen",
    title: "Highlight Folder",
    routePath: "/highlights",
    chromeAppearance: "dark",
    background: "light",
  },
  {
    id: "storyline-builder",
    stableName: "StorylineBuilderScreen",
    title: "Storyline Builder",
    routePath: "/storyline",
    chromeAppearance: "dark",
    background: "light",
  },
  {
    id: "music-beat",
    stableName: "MusicBeatScreen",
    title: "Music and Beat",
    routePath: "/music",
    chromeAppearance: "light",
    background: "dark",
  },
  {
    id: "timeline-editor",
    stableName: "TimelineEditorScreen",
    title: "Timeline Editor",
    routePath: "/timeline",
    chromeAppearance: "light",
    background: "dark",
    qaState: "duplicate_status_bar",
  },
  {
    id: "ai-assistant",
    stableName: "AIAssistantScreen",
    title: "AI Assistant",
    routePath: "/timeline/assistant",
    chromeAppearance: "light",
    background: "dark",
    qaState: "unsafe_top_overlap",
  },
  {
    id: "export-settings",
    stableName: "ExportSettingsScreen",
    title: "Export Settings",
    routePath: "/export/settings",
    chromeAppearance: "dark",
    background: "light",
    qaState: "broken_route",
  },
  {
    id: "export-receipt",
    stableName: "ExportReceiptScreen",
    title: "Export Receipt",
    routePath: "/export/receipt",
    chromeAppearance: "light",
    background: "dark",
  },
];

export function resolvePrototypeScreenId(value: string): PrototypeScreenId | undefined {
  const routeParts = value.split("/").filter(Boolean);
  const routeTail = routeParts[routeParts.length - 1] ?? value;
  const withoutPrefix = routeTail.startsWith("screen-") ? routeTail.slice(7) : routeTail;
  const normalized = withoutPrefix === "music-and-beat" ? "music-beat" : withoutPrefix;
  return PROTOTYPE_SCREEN_DEFINITIONS.some((screen) => screen.id === normalized)
    ? (normalized as PrototypeScreenId)
    : undefined;
}

export function toWorkspaceScreenId(value: PrototypeScreenId | string): string {
  const normalized = resolvePrototypeScreenId(String(value)) ?? value;
  return `screen-${normalized === "music-beat" ? "music-and-beat" : normalized}`;
}

export interface ExportConfiguration {
  resolution: "1080p" | "4K";
  frameRate: 24 | 30 | 60;
  ratio: "9:16" | "16:9" | "1:1";
}

export interface SharedPrototypeState extends Record<string, unknown> {
  guestMode?: boolean;
  importedClipIds?: string[];
  importSession?: "idle" | "local_only" | "complete";
  journeyLocations?: string[];
  analysisProgress?: number;
  acceptedHighlightIds?: string[];
  storyBeatIds?: string[];
  selectedMusicId?: string;
  selectedTimelineClipId?: string;
  timelinePlaying?: boolean;
  aiSuggestionStatus?: "awaiting_approval" | "approved" | "rejected";
  exportConfiguration?: ExportConfiguration;
  exportDestinationFixed?: boolean;
  exportCompleted?: boolean;
}

export const DEFAULT_PROTOTYPE_STATE: SharedPrototypeState = {
  guestMode: false,
  importedClipIds: ["clip-alps", "clip-market", "clip-lake"],
  importSession: "idle",
  journeyLocations: ["Paris", "Annecy", "Chamonix"],
  analysisProgress: 68,
  acceptedHighlightIds: ["hero-arrival", "motion-market", "emotion-lake", "detail-train"],
  storyBeatIds: ["arrival", "discovery", "ascent", "reflection"],
  selectedMusicId: "soft-horizon",
  selectedTimelineClipId: "clip-market",
  timelinePlaying: false,
  aiSuggestionStatus: "awaiting_approval",
  exportConfiguration: { resolution: "1080p", frameRate: 30, ratio: "9:16" },
  exportDestinationFixed: false,
  exportCompleted: false,
};

export interface PrototypeAction {
  type:
    | "interaction"
    | "state_mutation"
    | "route_transition"
    | "broken_destination"
    | "qa_evidence";
  screenId: PrototypeScreenId | string;
  targetId: string;
  label: string;
  payload?: Record<string, unknown>;
}

export interface PrototypeScreenContentProps {
  screenId: PrototypeScreenId | string;
  sharedState?: SharedPrototypeState;
  maskDuplicateChrome?: boolean;
  assistantSafeAreaCollision?: boolean;
  onNavigate?: (screenId: PrototypeScreenId | string) => void;
  onSharedStateChange?: (patch: Partial<SharedPrototypeState>) => void;
  onAction?: (action: PrototypeAction) => void;
}

type IconName =
  | "arrow-left"
  | "arrow-right"
  | "camera"
  | "check"
  | "chevron-down"
  | "chevron-up"
  | "download"
  | "film"
  | "folder"
  | "image"
  | "music"
  | "pause"
  | "play"
  | "scissors"
  | "sparkles"
  | "wand"
  | "waveform";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    "arrow-left": <path d="m15 18-6-6 6-6" />,
    "arrow-right": <path d="m9 18 6-6-6-6" />,
    camera: (
      <>
        <path d="M14.5 5 13 3h-2L9.5 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Z" />
        <circle cx="12" cy="12" r="3.2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    "chevron-down": <path d="m8 10 4 4 4-4" />,
    "chevron-up": <path d="m8 14 4-4 4 4" />,
    download: (
      <>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </>
    ),
    film: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M7 5v14M17 5v14M3 9h4M17 9h4M3 15h4M17 15h4" />
      </>
    ),
    folder: <path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
    image: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9" r="1.5" />
        <path d="m4 17 5-5 4 4 2-2 5 4" />
      </>
    ),
    music: (
      <>
        <path d="M9 18V5l10-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="16" cy="16" r="3" />
      </>
    ),
    pause: (
      <>
        <path d="M8 5v14" />
        <path d="M16 5v14" />
      </>
    ),
    play: <path d="m8 5 11 7-11 7Z" />,
    scissors: (
      <>
        <circle cx="6" cy="7" r="3" />
        <circle cx="6" cy="17" r="3" />
        <path d="m8.7 8.4 10.3 6M8.7 15.6 19 9" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2Z" />
        <path d="m5 14 .8 2.2L8 17l-2.2.8L5 20l-.8-2.2L2 17l2.2-.8ZM19 13l.7 1.8 1.8.7-1.8.7L19 18l-.7-1.8-1.8-.7 1.8-.7Z" />
      </>
    ),
    wand: (
      <>
        <path d="m4 20 10-10" />
        <path d="m12 4 .7 2.3L15 7l-2.3.7L12 10l-.7-2.3L9 7l2.3-.7Z" />
        <path d="m18 11 .5 1.5 1.5.5-1.5.5L18 15l-.5-1.5L16 13l1.5-.5Z" />
      </>
    ),
    waveform: <path d="M4 12h2l2-6 3 12 3-14 3 8h3" />,
  };

  return (
    <svg
      className="travel-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

interface ScreenHeaderProps {
  title: string;
  eyebrow?: string;
  dark?: boolean;
  onBack?: () => void;
  action?: ReactNode;
}

function ScreenHeader({ title, eyebrow, dark = false, onBack, action }: ScreenHeaderProps) {
  return (
    <header className="travel-screen-header" data-tone={dark ? "dark" : "light"}>
      <div className="travel-screen-header__leading">
        {onBack && (
          <button className="travel-icon-button" type="button" onClick={onBack} aria-label="Go back">
            <Icon name="arrow-left" />
          </button>
        )}
        <div>
          {eyebrow && <p className="travel-eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
        </div>
      </div>
      {action}
    </header>
  );
}

interface ActionButtonProps {
  children: ReactNode;
  onClick: () => void;
  icon?: IconName;
  variant?: "primary" | "secondary" | "dark" | "ghost";
  disabled?: boolean;
  qaTarget?: string;
}

function ActionButton({
  children,
  onClick,
  icon,
  variant = "primary",
  disabled = false,
  qaTarget,
}: ActionButtonProps) {
  return (
    <button
      className="travel-action-button"
      data-variant={variant}
      data-qa-target={qaTarget}
      type="button"
      onClick={onClick}
      disabled={disabled}
    >
      <span>{children}</span>
      {icon && <Icon name={icon} />}
    </button>
  );
}

function FictionalLabel({ dark = false }: { dark?: boolean }) {
  return (
    <span className="fictional-label" data-tone={dark ? "dark" : "light"}>
      FICTIONAL PROTOTYPE DATA
    </span>
  );
}

interface ScreenProps {
  state: SharedPrototypeState;
  navigate: (screenId: PrototypeScreenId | string) => void;
  update: (patch: Partial<SharedPrototypeState>) => void;
  action: (targetId: string, label: string, payload?: Record<string, unknown>) => void;
}

function LaunchScreen({ navigate, update, action }: ScreenProps) {
  const start = () => {
    update({ guestMode: true });
    action("launch-start", "Start as guest", { guestMode: true });
    navigate("guest-import");
  };

  return (
    <article className="prototype-screen prototype-screen--launch">
      <div className="launch-atmosphere" aria-hidden="true">
        <span className="launch-orbit launch-orbit--one" />
        <span className="launch-orbit launch-orbit--two" />
        <span className="launch-pin launch-pin--one" />
        <span className="launch-pin launch-pin--two" />
        <span className="launch-pin launch-pin--three" />
      </div>
      <div className="launch-brand">
        <FictionalLabel dark />
        <span className="launch-brand__mark"><Icon name="sparkles" size={22} /></span>
        <p>STORY PLANET</p>
      </div>
      <div className="launch-copy">
        <p className="travel-eyebrow">AI TRAVEL DIRECTOR</p>
        <h1>Turn a journey<br />into a story.</h1>
        <p>Shape three travel clips into a cinematic vertical film—locally simulated for review.</p>
      </div>
      <div className="launch-actions">
        <ActionButton onClick={start} icon="arrow-right">Create as guest</ActionButton>
        <button
          type="button"
          className="launch-link"
          onClick={() => action("launch-sample", "Preview seeded journey")}
        >
          Preview seeded journey
        </button>
      </div>
    </article>
  );
}

function GuestImportScreen({ state, navigate, update, action }: ScreenProps) {
  const clipCount = state.importedClipIds?.length ?? 0;
  const openPicker = () => {
    update({ importSession: "local_only" });
    action("guest-import-open", "Choose local media", { localOnly: true });
    navigate("media-picker");
  };

  return (
    <article className="prototype-screen prototype-screen--light">
      <ScreenHeader
        title="New travel film"
        eyebrow="GUEST WORKSPACE"
        onBack={() => navigate("launch")}
        action={<FictionalLabel />}
      />
      <section className="import-hero">
        <div className="import-hero__visual" aria-hidden="true">
          <span className="import-card import-card--back" />
          <span className="import-card import-card--middle" />
          <span className="import-card import-card--front"><Icon name="image" size={30} /></span>
        </div>
        <h2>Bring in the moments that moved you.</h2>
        <p>Files stay on this device. This fictional review build does not process real media.</p>
      </section>
      <ol className="import-steps" aria-label="Import workflow">
        <li><span>1</span><div><strong>Select clips</strong><small>Photos and videos</small></div></li>
        <li><span>2</span><div><strong>Group the journey</strong><small>Places, moments, people</small></div></li>
        <li><span>3</span><div><strong>Build a first cut</strong><small>Review every AI choice</small></div></li>
      </ol>
      <div className="screen-bottom-action">
        <p className="local-note"><Icon name="folder" size={16} /> {clipCount} seeded clips ready</p>
        <ActionButton onClick={openPicker} icon="arrow-right">Choose local media</ActionButton>
      </div>
    </article>
  );
}

const MEDIA_ITEMS = [
  { id: "clip-alps", label: "Alpine train", duration: "0:08", tone: "alps" },
  { id: "clip-market", label: "Market walk", duration: "0:12", tone: "market" },
  { id: "clip-lake", label: "Lake arrival", duration: "0:09", tone: "lake" },
  { id: "clip-cafe", label: "Morning café", duration: "0:06", tone: "cafe" },
  { id: "clip-rooftop", label: "Paris rooftop", duration: "0:10", tone: "rooftop" },
  { id: "clip-detail", label: "Ticket detail", duration: "0:04", tone: "detail" },
];

function MediaPickerScreen({ state, navigate, update, action }: ScreenProps) {
  const selected = state.importedClipIds ?? [];
  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    update({ importedClipIds: next });
    action(`media-${id}`, "Toggle media selection", { selected: next.includes(id) });
  };
  const continueFlow = () => {
    update({ importSession: "complete" });
    action("media-continue", "Add selected clips", { clipCount: selected.length });
    navigate("journey-classification");
  };

  return (
    <article className="prototype-screen prototype-screen--light">
      <ScreenHeader
        title="Choose moments"
        eyebrow={`${selected.length} SELECTED`}
        onBack={() => navigate("guest-import")}
        action={
          <div className="screen-header-actions">
            <FictionalLabel />
            <button type="button" className="text-action" onClick={() => update({ importedClipIds: [] })}>Clear</button>
          </div>
        }
      />
      <div className="media-filter-row" role="group" aria-label="Media filters">
        <button type="button" className="filter-chip is-active">All</button>
        <button type="button" className="filter-chip" onClick={() => action("media-filter-video", "Filter videos")}>Video</button>
        <button type="button" className="filter-chip" onClick={() => action("media-filter-photo", "Filter photos")}>Photo</button>
        <button type="button" className="filter-chip" onClick={() => action("media-filter-favorites", "Filter favorites")}>Favorites</button>
      </div>
      <div className="media-grid" aria-label="Seeded local media">
        {MEDIA_ITEMS.map((item, index) => {
          const isSelected = selected.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="media-tile"
              data-tone={item.tone}
              data-selected={isSelected ? "true" : "false"}
              onClick={() => toggle(item.id)}
              aria-pressed={isSelected}
              aria-label={`${item.label}, ${item.duration}${isSelected ? ", selected" : ""}`}
            >
              <span className="media-tile__index">{isSelected ? selected.indexOf(item.id) + 1 : index + 1}</span>
              <span className="media-tile__duration">{item.duration}</span>
              <span className="media-tile__label">{item.label}</span>
            </button>
          );
        })}
      </div>
      <div className="selection-summary">
        <div><strong>{selected.length} moments</strong><span>00:{String(selected.length * 9).padStart(2, "0")} total</span></div>
        <ActionButton onClick={continueFlow} icon="arrow-right" disabled={selected.length === 0}>Add to journey</ActionButton>
      </div>
    </article>
  );
}

const LOCATION_GROUPS = [
  { id: "Paris", date: "May 12", count: 1, color: "#246BDE" },
  { id: "Annecy", date: "May 14", count: 1, color: "#2E95AE" },
  { id: "Chamonix", date: "May 16", count: 1, color: "#D28B34" },
];

function JourneyClassificationScreen({ state, navigate, update, action }: ScreenProps) {
  const locations = state.journeyLocations ?? [];
  const toggle = (location: string) => {
    const next = locations.includes(location)
      ? locations.filter((item) => item !== location)
      : [...locations, location];
    update({ journeyLocations: next });
    action(`location-${location}`, "Toggle journey location", { included: next.includes(location) });
  };

  return (
    <article className="prototype-screen prototype-screen--light">
      <ScreenHeader
        title="Shape the journey"
        eyebrow="AUTO-GROUPED · REVIEW"
        onBack={() => navigate("media-picker")}
        action={<FictionalLabel />}
      />
      <section className="route-map" aria-label="Journey route from Paris to Chamonix">
        <div className="route-map__terrain" aria-hidden="true" />
        <svg viewBox="0 0 330 138" role="img" aria-label="Fictional route line">
          <path className="route-map__path-shadow" d="M34 98C82 20 138 118 185 62s88-39 112-8" />
          <path className="route-map__path" d="M34 98C82 20 138 118 185 62s88-39 112-8" />
          <circle cx="34" cy="98" r="6" /><circle cx="185" cy="62" r="6" /><circle cx="297" cy="54" r="6" />
        </svg>
        <span className="route-map__distance">482 km · 3 chapters</span>
      </section>
      <div className="location-list">
        {LOCATION_GROUPS.map((item) => {
          const isIncluded = locations.includes(item.id);
          return (
            <button
              className="location-card"
              key={item.id}
              type="button"
              onClick={() => toggle(item.id)}
              aria-pressed={isIncluded}
            >
              <span className="location-card__dot" style={{ "--location-color": item.color } as CSSProperties} />
              <span className="location-card__copy"><strong>{item.id}</strong><small>{item.date} · {item.count} clip</small></span>
              <span className="location-card__check" data-checked={isIncluded ? "true" : "false"}><Icon name="check" size={15} /></span>
            </button>
          );
        })}
      </div>
      <div className="screen-bottom-action screen-bottom-action--inline">
        <span><strong>{locations.length}</strong> places included</span>
        <ActionButton onClick={() => navigate("ai-analysis")} icon="arrow-right" disabled={!locations.length}>Analyze journey</ActionButton>
      </div>
    </article>
  );
}

function AIAnalysisScreen({ state, navigate, update, action }: ScreenProps) {
  const progress = Number(state.analysisProgress ?? 68);
  const finish = () => {
    update({ analysisProgress: 100 });
    action("analysis-finish", "Complete deterministic analysis", { progress: 100 });
    navigate("highlight-folder");
  };

  return (
    <article className="prototype-screen prototype-screen--analysis">
      <ScreenHeader
        title="Understanding your trip"
        eyebrow="LOCAL QA SIMULATION"
        dark
        onBack={() => navigate("journey-classification")}
        action={<FictionalLabel dark />}
      />
      <section className="analysis-orbit" aria-label={`Analysis ${progress}% complete`}>
        <div className="analysis-orbit__ring" style={{ "--analysis-progress": `${progress * 3.6}deg` } as CSSProperties}>
          <div><strong>{progress}%</strong><span>journey mapped</span></div>
        </div>
        <span className="analysis-orbit__spark analysis-orbit__spark--one" />
        <span className="analysis-orbit__spark analysis-orbit__spark--two" />
      </section>
      <div className="analysis-steps">
        <div className="analysis-step is-complete"><Icon name="check" /><span><strong>Scene quality</strong><small>3 clips indexed</small></span></div>
        <div className="analysis-step is-complete"><Icon name="check" /><span><strong>Camera language</strong><small>4 highlight ranges</small></span></div>
        <div className="analysis-step is-active"><span className="analysis-step__pulse" /><span><strong>Narrative rhythm</strong><small>Arranging a 34 sec story</small></span></div>
      </div>
      <div className="analysis-note"><Icon name="sparkles" size={18} /><p><strong>Current read</strong><span>Quiet arrival → vivid discovery → mountain release</span></p></div>
      <div className="screen-bottom-action screen-bottom-action--dark">
        <p>Deterministic preview · no media processed</p>
        <ActionButton onClick={finish} icon="arrow-right">Review 4 highlights</ActionButton>
      </div>
    </article>
  );
}

const HIGHLIGHTS = [
  { id: "hero-arrival", label: "Train window reveal", type: "HERO SHOT", duration: "0:06", tone: "train" },
  { id: "motion-market", label: "Market walk-through", type: "MOTION", duration: "0:08", tone: "market" },
  { id: "emotion-lake", label: "First lake reaction", type: "EMOTION", duration: "0:05", tone: "lake" },
  { id: "detail-train", label: "Ticket in hand", type: "DETAIL", duration: "0:03", tone: "ticket" },
];

function HighlightFolderScreen({ state, navigate, update, action }: ScreenProps) {
  const accepted = state.acceptedHighlightIds ?? [];
  const toggle = (id: string) => {
    const next = accepted.includes(id) ? accepted.filter((item) => item !== id) : [...accepted, id];
    update({ acceptedHighlightIds: next });
    action(`highlight-${id}`, "Toggle accepted highlight", { accepted: next.includes(id) });
  };

  return (
    <article className="prototype-screen prototype-screen--light">
      <ScreenHeader
        title="Highlight folder"
        eyebrow="HIGH RECALL · HUMAN REVIEW"
        onBack={() => navigate("ai-analysis")}
        action={<div className="screen-header-actions"><FictionalLabel /><span className="screen-count">{accepted.length}/4</span></div>}
      />
      <div className="highlight-summary">
        <div><Icon name="sparkles" /><span><strong>Four moments found</strong><small>Tap any card to include or remove it.</small></span></div>
        <span>22 sec</span>
      </div>
      <div className="highlight-list">
        {HIGHLIGHTS.map((item, index) => {
          const isAccepted = accepted.includes(item.id);
          return (
            <button
              key={item.id}
              className="highlight-card"
              type="button"
              onClick={() => toggle(item.id)}
              aria-pressed={isAccepted}
            >
              <span className="highlight-card__thumb" data-tone={item.tone}><span>{String(index + 1).padStart(2, "0")}</span><Icon name="play" size={18} /></span>
              <span className="highlight-card__copy"><small>{item.type}</small><strong>{item.label}</strong><span>{item.duration} · confidence {92 - index * 4}%</span></span>
              <span className="highlight-card__check" data-checked={isAccepted ? "true" : "false"}><Icon name="check" size={16} /></span>
            </button>
          );
        })}
      </div>
      <div className="screen-bottom-action screen-bottom-action--inline">
        <span><strong>{accepted.length}</strong> accepted</span>
        <ActionButton onClick={() => navigate("storyline-builder")} icon="arrow-right" disabled={!accepted.length}>Build storyline</ActionButton>
      </div>
    </article>
  );
}

const STORY_BEATS = [
  { id: "arrival", title: "A window opens", place: "Paris → Annecy", duration: "06s", color: "#246BDE" },
  { id: "discovery", title: "Follow the city pulse", place: "Annecy market", duration: "08s", color: "#2E95AE" },
  { id: "ascent", title: "Climb into silence", place: "Chamonix", duration: "09s", color: "#D28B34" },
  { id: "reflection", title: "Hold the last light", place: "Lac Blanc", duration: "07s", color: "#7569C7" },
];

function StorylineBuilderScreen({ state, navigate, update, action }: ScreenProps) {
  const order = state.storyBeatIds ?? STORY_BEATS.map((beat) => beat.id);
  const orderedBeats = order.map((id) => STORY_BEATS.find((item) => item.id === id)).filter(Boolean) as typeof STORY_BEATS;
  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= orderedBeats.length) return;
    const next = [...orderedBeats];
    [next[index], next[target]] = [next[target], next[index]];
    update({ storyBeatIds: next.map((item) => item.id) });
    action(`story-beat-${orderedBeats[index].id}`, "Reorder story beat", { from: index, to: target });
  };

  return (
    <article className="prototype-screen prototype-screen--light">
      <ScreenHeader
        title="Storyline"
        eyebrow="4 BEATS · 30 SECONDS"
        onBack={() => navigate("highlight-folder")}
        action={<div className="screen-header-actions"><FictionalLabel /><button className="text-action" type="button" onClick={() => action("story-preview", "Preview storyline")}>Preview</button></div>}
      />
      <section className="story-intro"><span>THEME</span><h2>From motion<br />to stillness</h2><p>AI draft · every beat remains editable</p></section>
      <ol className="story-beat-list">
        {orderedBeats.map((beat, index) => (
          <li key={beat.id} className="story-beat" style={{ "--beat-color": beat.color } as CSSProperties}>
            <span className="story-beat__number">{String(index + 1).padStart(2, "0")}</span>
            <span className="story-beat__line" />
            <span className="story-beat__copy"><small>{beat.place}</small><strong>{beat.title}</strong><span>{beat.duration}</span></span>
            <span className="story-beat__controls">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move ${beat.title} up`}><Icon name="chevron-up" size={17} /></button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === orderedBeats.length - 1} aria-label={`Move ${beat.title} down`}><Icon name="chevron-down" size={17} /></button>
            </span>
          </li>
        ))}
      </ol>
      <div className="screen-bottom-action">
        <ActionButton onClick={() => navigate("music-beat")} icon="arrow-right">Choose the rhythm</ActionButton>
      </div>
    </article>
  );
}

const MUSIC_TRACKS = [
  { id: "soft-horizon", title: "Soft Horizon", artist: "Field Notes", bpm: 92, color: "#82C4D1" },
  { id: "night-rail", title: "Night Rail", artist: "Lumen Club", bpm: 108, color: "#7C77C8" },
  { id: "alpine-air", title: "Alpine Air", artist: "Mara Vale", bpm: 84, color: "#E0A55C" },
];

function MusicBeatScreen({ state, navigate, update, action }: ScreenProps) {
  const selected = state.selectedMusicId ?? "soft-horizon";
  const choose = (id: string) => {
    update({ selectedMusicId: id });
    action(`music-${id}`, "Select music track", { trackId: id });
  };

  return (
    <article className="prototype-screen prototype-screen--music">
      <ScreenHeader
        title="Find the rhythm"
        eyebrow="MUSIC & BEAT"
        dark
        onBack={() => navigate("storyline-builder")}
        action={<FictionalLabel dark />}
      />
      <section className="music-feature">
        <span className="music-feature__art"><Icon name="waveform" size={40} /></span>
        <p>SELECTED FOR YOUR STORY</p>
        <h2>{MUSIC_TRACKS.find((track) => track.id === selected)?.title}</h2>
        <span>{MUSIC_TRACKS.find((track) => track.id === selected)?.artist} · {MUSIC_TRACKS.find((track) => track.id === selected)?.bpm} BPM</span>
        <div className="music-wave" aria-label="Fictional audio waveform">
          {Array.from({ length: 42 }, (_, index) => <i key={index} style={{ height: `${8 + ((index * 13) % 28)}px` }} />)}
        </div>
      </section>
      <div className="music-track-list">
        {MUSIC_TRACKS.map((track) => (
          <button key={track.id} className="music-track" type="button" onClick={() => choose(track.id)} aria-pressed={selected === track.id}>
            <span className="music-track__art" style={{ "--track-color": track.color } as CSSProperties}><Icon name={selected === track.id ? "pause" : "play"} size={17} /></span>
            <span><strong>{track.title}</strong><small>{track.artist} · {track.bpm} BPM</small></span>
            <span className="music-track__selected" data-selected={selected === track.id ? "true" : "false"}><Icon name="check" size={15} /></span>
          </button>
        ))}
      </div>
      <div className="screen-bottom-action screen-bottom-action--dark">
        <p>Beat markers align to the 4 story beats</p>
        <ActionButton onClick={() => navigate("timeline-editor")} icon="arrow-right">Open timeline</ActionButton>
      </div>
    </article>
  );
}

function SuppliedStatusChrome() {
  return (
    <div className="supplied-status-chrome" data-qa="duplicate_status_bar" aria-label="Supplied screenshot status bar, duplicated">
      <time>9:42</time>
      <span className="supplied-status-chrome__island" />
      <span className="supplied-status-chrome__icons" aria-label="Battery, Wi-Fi, signal in incorrect order">
        <i className="mini-battery" /><i className="mini-wifi">⌁</i><i className="mini-signal">▥</i>
      </span>
    </div>
  );
}

const TIMELINE_CLIPS = [
  { id: "clip-alps", width: 88, color: "#4C8BE8", label: "Train" },
  { id: "clip-market", width: 116, color: "#38A0A7", label: "Market" },
  { id: "clip-lake", width: 96, color: "#D39544", label: "Lake" },
];

function TimelineEditorScreen({
  state,
  navigate,
  update,
  action,
  maskDuplicateChrome,
}: ScreenProps & { maskDuplicateChrome: boolean }) {
  const playing = Boolean(state.timelinePlaying);
  const selected = state.selectedTimelineClipId ?? "clip-market";
  return (
    <article className="prototype-screen prototype-screen--timeline">
      {!maskDuplicateChrome && <SuppliedStatusChrome />}
      <div className="timeline-toolbar">
        <button type="button" className="travel-icon-button travel-icon-button--dark" onClick={() => navigate("music-beat")} aria-label="Go back"><Icon name="arrow-left" /></button>
        <span><strong>Alpine arrival</strong><small>FICTIONAL · 00:18 / 00:30</small></span>
        <button type="button" className="timeline-export" onClick={() => navigate("export-settings")}>Export</button>
      </div>
      <section className="timeline-preview" aria-label="Fictional timeline preview">
        <div className="timeline-preview__scene"><span className="timeline-preview__sun" /><span className="timeline-preview__mountain timeline-preview__mountain--back" /><span className="timeline-preview__mountain timeline-preview__mountain--front" /><small>CHAMONIX · DAY 03</small></div>
        <button
          className="timeline-play"
          type="button"
          onClick={() => {
            update({ timelinePlaying: !playing });
            action("timeline-playback", playing ? "Pause preview" : "Play preview", { playing: !playing });
          }}
          aria-label={playing ? "Pause preview" : "Play preview"}
        >
          <Icon name={playing ? "pause" : "play"} size={23} />
        </button>
      </section>
      <div className="timeline-ruler" aria-hidden="true"><span>00:12</span><span>00:18</span><span>00:24</span></div>
      <section className="timeline-tracks" aria-label="Video editing tracks">
        <span className="timeline-playhead" aria-hidden="true" />
        <div className="timeline-track timeline-track--video">
          {TIMELINE_CLIPS.map((clip) => (
            <button
              key={clip.id}
              type="button"
              className="timeline-clip"
              data-selected={selected === clip.id ? "true" : "false"}
              style={{ width: clip.width, "--clip-color": clip.color } as CSSProperties}
              onClick={() => {
                update({ selectedTimelineClipId: clip.id });
                action(`timeline-${clip.id}`, "Select timeline clip", { clipId: clip.id });
              }}
            ><span>{clip.label}</span></button>
          ))}
        </div>
        <div className="timeline-track timeline-track--audio"><Icon name="music" size={14} /><span className="audio-wave-mini">▂▅▃▆▂▇▃▅▂▆▃▅▂▇▃▆▂</span></div>
        <div className="timeline-track timeline-track--beat"><span>•</span><span>•</span><span>•</span><span>•</span><span>•</span></div>
      </section>
      <div className="timeline-tools" role="toolbar" aria-label="Timeline tools">
        <button
          type="button"
          className="timeline-tool timeline-tool--undersized"
          data-qa="touch_target_too_small"
          onClick={() => action("timeline-split", "Split selected clip")}
          aria-label="Split selected clip"
        ><Icon name="scissors" size={16} /><span>Split</span></button>
        <button type="button" className="timeline-tool" onClick={() => action("timeline-speed", "Open speed controls")}><span>1×</span><small>Speed</small></button>
        <button type="button" className="timeline-tool" onClick={() => action("timeline-audio", "Open audio controls")}><Icon name="waveform" size={18} /><small>Audio</small></button>
        <button type="button" className="timeline-tool is-accent" onClick={() => navigate("ai-assistant")}><Icon name="wand" size={18} /><small>Ask AI</small></button>
      </div>
    </article>
  );
}

function AIAssistantScreen({
  state,
  navigate,
  update,
  action,
  collision,
}: ScreenProps & { collision: boolean }) {
  const suggestionStatus = state.aiSuggestionStatus ?? "awaiting_approval";
  const approve = () => {
    update({ aiSuggestionStatus: "approved" });
    action("assistant-approve", "Approve AI edit suggestion", { status: "approved" });
  };

  return (
    <article className="prototype-screen prototype-screen--assistant" data-safe-collision={collision ? "true" : "false"}>
      <header className="assistant-header" data-qa={collision ? "unsafe_top_overlap" : undefined}>
        <button type="button" className="travel-icon-button travel-icon-button--dark" onClick={() => navigate("timeline-editor")} aria-label="Close AI assistant"><Icon name="arrow-left" /></button>
        <span><small>TIMELINE COPILOT</small><strong>AI Assistant</strong></span>
        <FictionalLabel dark />
      </header>
      <div className="assistant-context">
        <span><Icon name="film" size={16} /> Selected clip</span>
        <strong>Market walk-through · 0:08</strong>
      </div>
      <section className="assistant-conversation" aria-label="Fictional AI editing conversation">
        <div className="assistant-message assistant-message--user">Make the middle feel more energetic without changing the story.</div>
        <div className="assistant-message assistant-message--ai">
          <span className="assistant-avatar"><Icon name="sparkles" size={17} /></span>
          <p>I found a cleaner rhythm: trim 0.7 sec from the market entry and move the reaction shot to the next downbeat.</p>
        </div>
        <article className="assistant-suggestion" data-status={suggestionStatus}>
          <header><span>EDIT PLAN 01</span><strong>{suggestionStatus === "approved" ? "Applied to draft" : "Awaiting approval"}</strong></header>
          <div className="assistant-cut-compare"><span>BEFORE <b>8.0s</b></span><i /><span>AFTER <b>7.3s</b></span></div>
          <ul><li>Trim entry by 0.7 sec</li><li>Move reaction to beat 12</li><li>Preserve original audio</li></ul>
          <div className="assistant-suggestion__actions">
            <button type="button" onClick={() => { update({ aiSuggestionStatus: "rejected" }); action("assistant-reject", "Reject AI edit suggestion"); }}>Keep original</button>
            <button type="button" onClick={approve} disabled={suggestionStatus === "approved"}><Icon name="check" size={16} />{suggestionStatus === "approved" ? "Approved" : "Approve edit"}</button>
          </div>
        </article>
      </section>
      <div className="assistant-composer">
        <button type="button" aria-label="Add editing context"><span>+</span></button>
        <span>Ask about this edit…</span>
        <button type="button" aria-label="Send prompt" onClick={() => action("assistant-send", "Send editing prompt")}><Icon name="arrow-right" size={18} /></button>
      </div>
      <button type="button" className="assistant-next" onClick={() => navigate("export-settings")}>Continue to export <Icon name="arrow-right" size={17} /></button>
    </article>
  );
}

function ExportSettingsScreen({ state, navigate, update, action }: ScreenProps) {
  const [routeError, setRouteError] = useState(false);
  const config = state.exportConfiguration ?? DEFAULT_PROTOTYPE_STATE.exportConfiguration!;
  const setConfig = (patch: Partial<ExportConfiguration>) => {
    update({ exportConfiguration: { ...config, ...patch } });
    action("export-config", "Change export configuration", patch);
  };
  const exportFilm = () => {
    if (!state.exportDestinationFixed) {
      setRouteError(true);
      action("export-primary", "Export route has no valid destination", { expectedDestination: "export-receipt" });
      return;
    }
    setRouteError(false);
    update({ exportCompleted: true });
    action("export-primary", "Create fictional local export", { configuration: config });
    navigate("export-receipt");
  };

  return (
    <article className="prototype-screen prototype-screen--light prototype-screen--export">
      <ScreenHeader
        title="Export film"
        eyebrow="FINAL REVIEW"
        onBack={() => navigate("ai-assistant")}
        action={<FictionalLabel />}
      />
      <section className="export-preview">
        <div className="export-preview__poster"><span className="export-preview__mountain" /><small>FROM MOTION<br />TO STILLNESS</small><b>00:30</b></div>
        <div><strong>Alpine arrival</strong><span>4 chapters · 3 clips</span><small>No real media processing</small></div>
      </section>
      <fieldset className="export-options">
        <legend>Resolution</legend>
        <div className="segmented-control">
          {(["1080p", "4K"] as const).map((value) => <button key={value} type="button" data-selected={config.resolution === value ? "true" : "false"} onClick={() => setConfig({ resolution: value })}>{value}</button>)}
        </div>
      </fieldset>
      <fieldset className="export-options">
        <legend>Frame rate</legend>
        <div className="segmented-control">
          {([24, 30, 60] as const).map((value) => <button key={value} type="button" data-selected={config.frameRate === value ? "true" : "false"} onClick={() => setConfig({ frameRate: value })}>{value} fps</button>)}
        </div>
      </fieldset>
      <fieldset className="export-options">
        <legend>Canvas</legend>
        <div className="ratio-options">
          {(["9:16", "16:9", "1:1"] as const).map((value) => <button key={value} type="button" data-selected={config.ratio === value ? "true" : "false"} onClick={() => setConfig({ ratio: value })}><span data-ratio={value} />{value}</button>)}
        </div>
      </fieldset>
      <div className="export-estimate"><span>Estimated package</span><strong>48 MB</strong></div>
      {routeError && (
        <div className="export-route-error" role="alert" data-qa="broken_route">
          <strong>Export destination is not connected.</strong>
          <span>Repair transition RT-EXP-12 in the Flow workspace, then retest.</span>
        </div>
      )}
      <div className="screen-bottom-action">
        <ActionButton onClick={exportFilm} icon="download" qaTarget="broken_destination">Export locally</ActionButton>
      </div>
    </article>
  );
}

function ExportReceiptScreen({ state, navigate, action, update }: ScreenProps) {
  const config = state.exportConfiguration ?? DEFAULT_PROTOTYPE_STATE.exportConfiguration!;
  return (
    <article className="prototype-screen prototype-screen--receipt">
      <div className="receipt-top"><FictionalLabel dark /><span className="receipt-check"><Icon name="check" size={30} /></span><p>EXPORT CHECKPOINT</p><h1>Ready for review.</h1><span>Your fictional local package was created without processing media.</span></div>
      <dl className="receipt-details">
        <div><dt>Title</dt><dd>Alpine arrival</dd></div>
        <div><dt>Format</dt><dd>{config.resolution} · {config.frameRate} fps</dd></div>
        <div><dt>Canvas</dt><dd>{config.ratio}</dd></div>
        <div><dt>Checkpoint</dt><dd>CP-TRAVEL-012</dd></div>
      </dl>
      <div className="receipt-actions">
        <ActionButton
          variant="primary"
          icon="download"
          onClick={() => {
            update({ reviewManifestPrepared: true });
            action("receipt-manifest", "Prepare fictional local review manifest", { validation: "local-export-ready" });
          }}
        >Review manifest</ActionButton>
        <ActionButton variant="ghost" onClick={() => navigate("launch")}>Return to launch</ActionButton>
      </div>
    </article>
  );
}

function UnknownScreen({ navigate }: { navigate: (screenId: PrototypeScreenId | string) => void }) {
  return (
    <article className="prototype-screen prototype-screen--light unknown-screen">
      <FictionalLabel />
      <span className="unknown-screen__icon"><Icon name="film" size={28} /></span>
      <h1>Screen source unavailable</h1>
      <p>This screen definition exists, but its local preview needs to be relinked.</p>
      <ActionButton onClick={() => navigate("launch")} icon="arrow-left">Return to launch</ActionButton>
    </article>
  );
}

export function PrototypeScreenContent({
  screenId,
  sharedState = DEFAULT_PROTOTYPE_STATE,
  maskDuplicateChrome = false,
  assistantSafeAreaCollision = true,
  onNavigate,
  onSharedStateChange,
  onAction,
}: PrototypeScreenContentProps) {
  const resolvedScreenId = resolvePrototypeScreenId(String(screenId)) ?? screenId;
  const state = useMemo(() => {
    const importedClips = Array.isArray(sharedState.importedClips)
      ? (sharedState.importedClips as Array<{ id?: string }>).map((clip) => clip.id).filter(Boolean) as string[]
      : undefined;
    const analysisJob = sharedState.analysisJob as { progress?: number } | undefined;
    const highlightRanges = Array.isArray(sharedState.highlightRanges)
      ? sharedState.highlightRanges as Array<{ id?: string; accepted?: boolean }>
      : undefined;
    const selectedTrack = sharedState.selectedMusicTrack as { id?: string } | undefined;
    const aiSuggestion = sharedState.aiEditingSuggestion as { status?: SharedPrototypeState["aiSuggestionStatus"] } | undefined;
    const storedExport = sharedState.exportConfiguration as
      | (Partial<ExportConfiguration> & { aspectRatio?: ExportConfiguration["ratio"] })
      | undefined;
    const normalizedExport: ExportConfiguration = {
      ...DEFAULT_PROTOTYPE_STATE.exportConfiguration!,
      ...(storedExport ?? {}),
      ratio:
        storedExport?.ratio ??
        storedExport?.aspectRatio ??
        DEFAULT_PROTOTYPE_STATE.exportConfiguration!.ratio,
    };

    return {
      ...DEFAULT_PROTOTYPE_STATE,
      ...(importedClips ? { importedClipIds: importedClips } : {}),
      ...(typeof analysisJob?.progress === "number" ? { analysisProgress: analysisJob.progress } : {}),
      ...(highlightRanges
        ? { acceptedHighlightIds: highlightRanges.filter((range) => range.accepted).map((range) => range.id).filter(Boolean) as string[] }
        : {}),
      ...(Array.isArray(sharedState.storyBeatSequence) ? { storyBeatIds: sharedState.storyBeatSequence as string[] } : {}),
      ...(selectedTrack?.id ? { selectedMusicId: selectedTrack.id } : {}),
      ...(typeof sharedState.selectedTimelineClip === "string" ? { selectedTimelineClipId: sharedState.selectedTimelineClip } : {}),
      ...(aiSuggestion?.status ? { aiSuggestionStatus: aiSuggestion.status } : {}),
      ...sharedState,
      exportConfiguration: normalizedExport,
    };
  }, [sharedState]);
  const navigate = (target: PrototypeScreenId | string) => {
    onAction?.({ type: "route_transition", screenId: resolvedScreenId, targetId: String(target), label: `Navigate to ${target}` });
    onNavigate?.(target);
  };
  const update = (patch: Partial<SharedPrototypeState>) => {
    onAction?.({ type: "state_mutation", screenId: resolvedScreenId, targetId: "shared-app-state", label: "Update shared app state", payload: patch });
    onSharedStateChange?.(patch);
  };
  const action = (targetId: string, label: string, payload?: Record<string, unknown>) => {
    onAction?.({
      type: targetId === "export-primary" && !state.exportDestinationFixed ? "broken_destination" : "interaction",
      screenId: resolvedScreenId,
      targetId,
      label,
      payload,
    });
  };
  const common: ScreenProps = { state, navigate, update, action };

  switch (resolvedScreenId) {
    case "launch": return <LaunchScreen {...common} />;
    case "guest-import": return <GuestImportScreen {...common} />;
    case "media-picker": return <MediaPickerScreen {...common} />;
    case "journey-classification": return <JourneyClassificationScreen {...common} />;
    case "ai-analysis": return <AIAnalysisScreen {...common} />;
    case "highlight-folder": return <HighlightFolderScreen {...common} />;
    case "storyline-builder": return <StorylineBuilderScreen {...common} />;
    case "music-beat": return <MusicBeatScreen {...common} />;
    case "timeline-editor": return <TimelineEditorScreen {...common} maskDuplicateChrome={maskDuplicateChrome} />;
    case "ai-assistant": return <AIAssistantScreen {...common} collision={assistantSafeAreaCollision} />;
    case "export-settings": return <ExportSettingsScreen {...common} />;
    case "export-receipt": return <ExportReceiptScreen {...common} />;
    default: return <UnknownScreen navigate={navigate} />;
  }
}

export default PrototypeScreenContent;
