import {
  createContext,
  memo,
  type CSSProperties,
  type ReactNode,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";
import {
  DEFAULT_PROTOTYPE_STATE,
  PROTOTYPE_SCREEN_DEFINITIONS,
  PrototypeScreenContent,
  resolvePrototypeScreenId,
  toWorkspaceScreenId,
  type PrototypeAction,
  type PrototypeScreenId,
  type SharedPrototypeState,
} from "./PrototypeScreens";
import "./DeviceShell.css";

export type DevicePlatform = "ios_style" | "android_style";
export type DeviceOrientation = "portrait" | "landscape";
export type ChromeAppearance = "light" | "dark";

export interface DeviceProfile {
  id: string;
  name: string;
  platform: DevicePlatform;
  viewportWidth: number;
  viewportHeight: number;
  pixelRatio: number;
  cornerRadius: number;
  topInset: number;
  bottomInset: number;
  leftInset: number;
  rightInset: number;
  systemChromeHeight: number;
  homeIndicatorHeight: number;
  orientation: DeviceOrientation;
  displayScale: number;
}

export const DEVICE_PROFILES: DeviceProfile[] = [
  {
    id: "iphone-style-390",
    name: "iPhone-style · 390 × 844",
    platform: "ios_style",
    viewportWidth: 390,
    viewportHeight: 844,
    pixelRatio: 3,
    cornerRadius: 55,
    topInset: 59,
    bottomInset: 34,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 54,
    homeIndicatorHeight: 5,
    orientation: "portrait",
    displayScale: 0.72,
  },
  {
    id: "iphone-style-430",
    name: "Large iPhone-style · 430 × 932",
    platform: "ios_style",
    viewportWidth: 430,
    viewportHeight: 932,
    pixelRatio: 3,
    cornerRadius: 58,
    topInset: 62,
    bottomInset: 36,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 56,
    homeIndicatorHeight: 5,
    orientation: "portrait",
    displayScale: 0.66,
  },
  {
    id: "android-style-412",
    name: "Android-style · 412 × 915",
    platform: "android_style",
    viewportWidth: 412,
    viewportHeight: 915,
    pixelRatio: 2.625,
    cornerRadius: 38,
    topInset: 36,
    bottomInset: 28,
    leftInset: 0,
    rightInset: 0,
    systemChromeHeight: 36,
    homeIndicatorHeight: 4,
    orientation: "portrait",
    displayScale: 0.68,
  },
];

export interface ResolvedDeviceMetrics {
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  leftInset: number;
  rightInset: number;
  orientation: DeviceOrientation;
}

export interface SafeAreaValue extends ResolvedDeviceMetrics {
  profile: DeviceProfile;
}

const SafeAreaContext = createContext<SafeAreaValue | null>(null);

export function useSafeArea(): SafeAreaValue {
  const context = useContext(SafeAreaContext);
  if (!context) {
    throw new Error("useSafeArea must be used inside SafeAreaProvider");
  }
  return context;
}

function resolveMetrics(
  profile: DeviceProfile,
  orientation: DeviceOrientation,
): ResolvedDeviceMetrics {
  if (orientation === "portrait") {
    return {
      width: profile.viewportWidth,
      height: profile.viewportHeight,
      topInset: profile.topInset,
      bottomInset: profile.bottomInset,
      leftInset: profile.leftInset,
      rightInset: profile.rightInset,
      orientation,
    };
  }

  return {
    width: profile.viewportHeight,
    height: profile.viewportWidth,
    topInset: Math.min(30, profile.systemChromeHeight),
    bottomInset: Math.max(18, profile.homeIndicatorHeight + 12),
    leftInset: Math.max(profile.topInset, 44),
    rightInset: Math.max(profile.topInset, 44),
    orientation,
  };
}

export interface DeviceFrameProps {
  profile: DeviceProfile;
  metrics: ResolvedDeviceMetrics;
  children: ReactNode;
  className?: string;
}

export function DeviceFrame({
  profile,
  metrics,
  children,
  className = "",
}: DeviceFrameProps) {
  return (
    <div
      className={`device-frame ${className}`.trim()}
      data-layer="DeviceFrame"
      data-platform={profile.platform}
      data-orientation={metrics.orientation}
      style={
        {
          "--device-corner-radius": `${profile.cornerRadius}px`,
        } as CSSProperties
      }
    >
      <div className="device-frame__viewport">{children}</div>
      <div className="device-frame__hardware" aria-hidden="true">
        {profile.platform === "ios_style" ? (
          <span className="device-frame__island" />
        ) : (
          <span className="device-frame__camera" />
        )}
      </div>
    </div>
  );
}

export interface StatusTimeProps {
  time?: string;
  hidden?: boolean;
}

export function StatusTime({ time = "9:41", hidden = false }: StatusTimeProps) {
  if (hidden) return null;
  return (
    <time className="status-time" dateTime={time} aria-label={`Review time ${time}`}>
      {time}
    </time>
  );
}

export interface StatusIconGroupProps {
  showSignal?: boolean;
  showWifi?: boolean;
  showBattery?: boolean;
  batteryLevel?: number;
}

export function StatusIconGroup({
  showSignal = true,
  showWifi = true,
  showBattery = true,
  batteryLevel = 82,
}: StatusIconGroupProps) {
  const level = Math.max(0, Math.min(100, batteryLevel));

  return (
    <span
      className="status-icons"
      role="img"
      aria-label={`Signal, Wi-Fi, battery ${level}%`}
    >
      {showSignal && (
        <svg className="status-icons__signal" viewBox="0 0 18 12" aria-hidden="true">
          <rect x="1" y="7.5" width="2.5" height="3.5" rx="1" />
          <rect x="5.3" y="5.5" width="2.5" height="5.5" rx="1" />
          <rect x="9.6" y="3" width="2.5" height="8" rx="1" />
          <rect x="13.9" y="0.5" width="2.5" height="10.5" rx="1" />
        </svg>
      )}
      {showWifi && (
        <svg className="status-icons__wifi" viewBox="0 0 17 13" aria-hidden="true">
          <path d="M1 4.5a11.2 11.2 0 0 1 15 0" />
          <path d="M3.7 7.2a7.2 7.2 0 0 1 9.6 0" />
          <path d="M6.5 10a3.1 3.1 0 0 1 4 0" />
          <circle cx="8.5" cy="11.4" r="1" />
        </svg>
      )}
      {showBattery && (
        <svg className="status-icons__battery" viewBox="0 0 27 13" aria-hidden="true">
          <rect x="0.75" y="1" width="22.5" height="11" rx="3" className="battery-outline" />
          <rect
            x="2.5"
            y="2.7"
            width={Math.max(1.8, 18.9 * (level / 100))}
            height="7.6"
            rx="1.7"
            className="battery-fill"
          />
          <path d="M24.5 4.2v4.6c1.15-.35 1.75-1.05 1.75-2.3s-.6-1.95-1.75-2.3Z" className="battery-cap" />
        </svg>
      )}
    </span>
  );
}

export interface SystemChromeProps extends StatusIconGroupProps {
  fixedTime?: string;
  appearance?: ChromeAppearance;
  hidden?: boolean;
  backgroundBehavior?: "transparent" | "scrim" | "solid";
  state?:
    | "valid"
    | "contrast_warning"
    | "duplicate_detected"
    | "unsafe_overlap"
    | "hidden_by_screen"
    | "invalid";
}

export const SystemChrome = memo(function SystemChrome({
  fixedTime = "9:41",
  appearance = "dark",
  hidden = false,
  backgroundBehavior = "transparent",
  state = "valid",
  ...icons
}: SystemChromeProps) {
  return (
    <header
      className="system-chrome"
      data-layer="SystemChrome"
      data-appearance={appearance}
      data-background={backgroundBehavior}
      data-state={state}
      aria-label="Shared device system status"
      hidden={hidden}
    >
      <StatusTime time={fixedTime} />
      <StatusIconGroup {...icons} />
    </header>
  );
});

export interface HomeIndicatorProps {
  appearance?: ChromeAppearance;
  hidden?: boolean;
}

export function HomeIndicator({
  appearance = "dark",
  hidden = false,
}: HomeIndicatorProps) {
  return (
    <div
      className="home-indicator-region"
      data-layer="HomeIndicator"
      data-appearance={appearance}
      hidden={hidden}
      aria-hidden="true"
    >
      <span className="home-indicator" />
    </div>
  );
}

export interface SafeAreaProviderProps {
  profile: DeviceProfile;
  metrics: ResolvedDeviceMetrics;
  children: ReactNode;
}

export function SafeAreaProvider({
  profile,
  metrics,
  children,
}: SafeAreaProviderProps) {
  const value = useMemo(() => ({ ...metrics, profile }), [metrics, profile]);
  return (
    <SafeAreaContext.Provider value={value}>
      <div className="safe-area-provider" data-layer="SafeAreaProvider">
        {children}
      </div>
    </SafeAreaContext.Provider>
  );
}

export interface AppRuntimeProps {
  children: ReactNode;
  activeOverlay?: ReactNode;
  activeSheet?: ReactNode;
  mode?: "presentation" | "immersive" | "qa_inspection" | "flow_playback";
}

export function AppRuntime({
  children,
  activeOverlay,
  activeSheet,
  mode = "presentation",
}: AppRuntimeProps) {
  return (
    <main className="app-runtime" data-layer="AppRuntime" data-runtime-mode={mode}>
      <div className="app-runtime__screen" data-layer="ScreenContent">
        {children}
      </div>
      {activeOverlay && (
        <div className="app-runtime__overlay" data-layer="AppOverlay">
          {activeOverlay}
        </div>
      )}
      {activeSheet && (
        <div className="app-runtime__sheet" data-layer="AppSheet" role="dialog" aria-modal="true">
          {activeSheet}
        </div>
      )}
    </main>
  );
}

export interface QAOverlayProps {
  active?: boolean;
  inspectionMode?: boolean;
  showSafeAreaGuides?: boolean;
  activeScreenId?: string;
  duplicateChrome?: boolean;
  unsafeTop?: boolean;
  touchTargetIssue?: boolean;
}

export function QAOverlay({
  active = false,
  inspectionMode = false,
  showSafeAreaGuides = true,
  activeScreenId,
  duplicateChrome = false,
  unsafeTop = false,
  touchTargetIssue = false,
}: QAOverlayProps) {
  if (!active && !showSafeAreaGuides) return null;

  return (
    <aside
      className="qa-overlay"
      data-layer="QAOverlay"
      data-active={active ? "true" : "false"}
      data-inspection={inspectionMode ? "true" : "false"}
      aria-label="Prototype QA overlay"
    >
      {showSafeAreaGuides && (
        <>
          <span className="qa-overlay__safe-line qa-overlay__safe-line--top">
            <span>TOP SAFE AREA</span>
          </span>
          <span className="qa-overlay__safe-line qa-overlay__safe-line--bottom">
            <span>BOTTOM SAFE AREA</span>
          </span>
        </>
      )}
      {active && duplicateChrome && activeScreenId === "timeline-editor" && (
        <span className="qa-overlay__finding qa-overlay__finding--duplicate">
          P0 · duplicate system chrome
        </span>
      )}
      {active && unsafeTop && activeScreenId === "ai-assistant" && (
        <span className="qa-overlay__finding qa-overlay__finding--unsafe">
          P1 · content enters top inset
        </span>
      )}
      {active && touchTargetIssue && activeScreenId === "timeline-editor" && (
        <span className="qa-overlay__touch-marker" aria-label="Undersized touch target">
          30 × 30
        </span>
      )}
    </aside>
  );
}

export interface RuntimeRenderContext {
  screenId: string;
  sharedState: SharedPrototypeState;
  navigate: (screenId: PrototypeScreenId | string) => void;
  updateSharedState: (patch: Partial<SharedPrototypeState>) => void;
  emitAction: (action: PrototypeAction) => void;
}

export interface DeviceShellProps {
  deviceProfile?: DeviceProfile | string;
  orientation?: DeviceOrientation;
  displayScale?: number;
  activeScreenId?: PrototypeScreenId | string;
  initialScreenId?: PrototypeScreenId;
  sharedState?: SharedPrototypeState;
  reviewTime?: string;
  timeMode?: "fixed_review_time" | "custom_fixed_time" | "hidden";
  chromeAppearance?: ChromeAppearance | "auto";
  showSystemChrome?: boolean;
  showSignal?: boolean;
  showWifi?: boolean;
  showBattery?: boolean;
  batteryLevel?: number;
  showHomeIndicator?: boolean;
  showSafeAreaGuides?: boolean;
  showQAOverlay?: boolean;
  inspectionMode?: boolean;
  maskDuplicateChrome?: boolean;
  assistantSafeAreaCollision?: boolean;
  runtimeMode?: "presentation" | "immersive" | "qa_inspection" | "flow_playback";
  activeOverlay?: ReactNode;
  activeSheet?: ReactNode;
  screenContent?: ReactNode;
  renderScreen?: (context: RuntimeRenderContext) => ReactNode;
  className?: string;
  ariaLabel?: string;
  onNavigate?: (screenId: PrototypeScreenId | string) => void;
  onSharedStateChange?: (patch: Partial<SharedPrototypeState>) => void;
  onAction?: (action: PrototypeAction) => void;
}

export function DeviceShell({
  deviceProfile = DEVICE_PROFILES[0],
  orientation,
  displayScale,
  activeScreenId,
  initialScreenId = "launch",
  sharedState,
  reviewTime = "9:41",
  timeMode = "fixed_review_time",
  chromeAppearance = "auto",
  showSystemChrome = true,
  showSignal = true,
  showWifi = true,
  showBattery = true,
  batteryLevel = 82,
  showHomeIndicator = true,
  showSafeAreaGuides = false,
  showQAOverlay = false,
  inspectionMode = false,
  maskDuplicateChrome = false,
  assistantSafeAreaCollision = true,
  runtimeMode = "presentation",
  activeOverlay,
  activeSheet,
  screenContent,
  renderScreen,
  className = "",
  ariaLabel = "Interactive fictional mobile prototype",
  onNavigate,
  onSharedStateChange,
  onAction,
}: DeviceShellProps) {
  const [internalScreenId, setInternalScreenId] = useState<PrototypeScreenId>(initialScreenId);
  const [internalSharedState, setInternalSharedState] = useState<SharedPrototypeState>(
    DEFAULT_PROTOTYPE_STATE,
  );
  const shellInstanceId = useId();
  const profile =
    typeof deviceProfile === "string"
      ? DEVICE_PROFILES.find(
          (item) => item.id === deviceProfile || `device-${item.id}` === deviceProfile,
        ) ?? DEVICE_PROFILES[0]
      : deviceProfile;
  const resolvedOrientation = orientation ?? profile.orientation;
  const resolvedScale = Math.max(0.25, Math.min(1.4, displayScale ?? profile.displayScale));
  const metrics = useMemo(
    () => resolveMetrics(profile, resolvedOrientation),
    [profile, resolvedOrientation],
  );
  const currentScreenId = activeScreenId ?? internalScreenId;
  const normalizedScreenId = resolvePrototypeScreenId(String(currentScreenId)) ?? currentScreenId;
  const usesWorkspaceScreenIds = String(currentScreenId).startsWith("screen-");
  const effectiveSharedState = useMemo(
    () => ({ ...internalSharedState, ...(sharedState ?? {}) }),
    [internalSharedState, sharedState],
  );
  const screenDefinition = PROTOTYPE_SCREEN_DEFINITIONS.find(
    (screen) => screen.id === normalizedScreenId,
  );
  const resolvedAppearance: ChromeAppearance =
    chromeAppearance === "auto"
      ? screenDefinition?.chromeAppearance ?? "dark"
      : chromeAppearance;

  const navigate = (nextId: PrototypeScreenId | string) => {
    const normalizedNextId = resolvePrototypeScreenId(String(nextId)) ?? nextId;
    if (activeScreenId === undefined && PROTOTYPE_SCREEN_DEFINITIONS.some((item) => item.id === normalizedNextId)) {
      setInternalScreenId(normalizedNextId as PrototypeScreenId);
    }
    onNavigate?.(usesWorkspaceScreenIds ? toWorkspaceScreenId(normalizedNextId) : normalizedNextId);
  };

  const updateSharedState = (patch: Partial<SharedPrototypeState>) => {
    setInternalSharedState((current) => ({ ...current, ...patch }));
    onSharedStateChange?.(patch);
  };

  const emitAction = (action: PrototypeAction) => {
    onAction?.({ ...action, screenId: currentScreenId });
  };

  const runtimeContext: RuntimeRenderContext = {
    screenId: currentScreenId,
    sharedState: effectiveSharedState,
    navigate,
    updateSharedState,
    emitAction,
  };

  const renderedScreen = screenContent ??
    renderScreen?.(runtimeContext) ?? (
      <PrototypeScreenContent
        screenId={normalizedScreenId}
        sharedState={effectiveSharedState}
        maskDuplicateChrome={maskDuplicateChrome}
        assistantSafeAreaCollision={assistantSafeAreaCollision}
        onNavigate={navigate}
        onSharedStateChange={updateSharedState}
        onAction={emitAction}
      />
    );

  const shellStyle = {
    "--device-width": `${metrics.width}px`,
    "--device-height": `${metrics.height}px`,
    "--device-scale": resolvedScale,
    "--safe-top": `${metrics.topInset}px`,
    "--safe-bottom": `${metrics.bottomInset}px`,
    "--safe-left": `${metrics.leftInset}px`,
    "--safe-right": `${metrics.rightInset}px`,
    "--system-chrome-height": `${profile.systemChromeHeight}px`,
    "--home-indicator-height": `${Math.min(
      profile.platform === "android_style" ? 4 : 5,
      profile.homeIndicatorHeight,
    )}px`,
    width: `${metrics.width * resolvedScale}px`,
    height: `${metrics.height * resolvedScale}px`,
  } as CSSProperties;

  return (
    <section
      className={`device-shell ${className}`.trim()}
      style={shellStyle}
      data-component="DeviceShell"
      data-shell-instance={shellInstanceId}
      data-screen-id={currentScreenId}
      data-internal-width={metrics.width}
      data-internal-height={metrics.height}
      data-display-scale={resolvedScale}
      aria-label={ariaLabel}
    >
      <p className="device-shell__announcement" aria-live="polite" aria-atomic="true">
        Active prototype screen: {screenDefinition?.title ?? currentScreenId}
      </p>
      <div className="device-shell__scaled">
        <DeviceFrame profile={profile} metrics={metrics}>
          <SystemChrome
            fixedTime={reviewTime}
            appearance={resolvedAppearance}
            hidden={!showSystemChrome || timeMode === "hidden"}
            backgroundBehavior="transparent"
            state={
              normalizedScreenId === "timeline-editor" && !maskDuplicateChrome
                ? "duplicate_detected"
                : normalizedScreenId === "ai-assistant" && assistantSafeAreaCollision
                  ? "unsafe_overlap"
                  : "valid"
            }
            showSignal={showSignal}
            showWifi={showWifi}
            showBattery={showBattery}
            batteryLevel={batteryLevel}
          />
          <SafeAreaProvider profile={profile} metrics={metrics}>
            <AppRuntime mode={runtimeMode} activeOverlay={activeOverlay} activeSheet={activeSheet}>
              {renderedScreen}
            </AppRuntime>
          </SafeAreaProvider>
          <HomeIndicator appearance={resolvedAppearance} hidden={!showHomeIndicator} />
          <QAOverlay
            active={showQAOverlay}
            inspectionMode={inspectionMode}
            showSafeAreaGuides={showSafeAreaGuides}
            activeScreenId={normalizedScreenId}
            duplicateChrome={!maskDuplicateChrome}
            unsafeTop={assistantSafeAreaCollision}
            touchTargetIssue
          />
        </DeviceFrame>
      </div>
    </section>
  );
}

export default DeviceShell;
