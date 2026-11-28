import { Canvas, useThree } from "@react-three/fiber";
import {
  Component,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildJourney, type JourneyAppearance } from "./journeyModel";
import {
  journeyStops,
  sampleJourney,
  phase,
  type Vector3,
} from "./journeyPath";
import "./journey.css";
import { SiteCards } from "./SiteCards";
import { layoutAnnotations } from "./annotationLayout";
export type JourneySettings = JourneyAppearance & {
  backgroundColor: string;
  fov: number;
  showPoints: boolean;
  showWire: boolean;
  showConnections: boolean;
  cameras: { eye: Vector3; look: Vector3 }[];
};
const noop = () => {};
function Content({
  progress,
  config,
  editing,
  onCameraChange,
  host,
  onLost,
  cards,
}: {
  progress: number;
  config: JourneySettings;
  editing: boolean;
  onCameraChange: (eye: Vector3, look: Vector3) => void;
  host: RefObject<HTMLDivElement | null>;
  onLost: () => void;
  cards: RefObject<HTMLDivElement | null>;
}) {
  const { camera, gl, size, invalidate } = useThree();
  const model = useMemo(
    () => buildJourney(config),
    [config.pointCount, config.terrainColor, config.accentColor],
  );
  useEffect(() => () => model.dispose(), [model]);
  useEffect(() => {
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => gl.domElement.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  useLayoutEffect(() => {
    const p = Math.max(0, Math.min(3, progress)),
      pose = sampleJourney(config.cameras, p);
    if (!editing) {
      camera.position.copy(pose.eye);
      if (size.width < 600)
        camera.position.sub(pose.look).multiplyScalar(1.4).add(pose.look);
      camera.lookAt(pose.look);
    }
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov =
        size.width < 600 ? Math.min(80, config.fov + 14) : config.fov;
      camera.setViewOffset(
        size.width,
        size.height,
        size.width > 800
          ? size.width *
              0.06 *
              phase(p, 1.25, 1.85) *
              (1 - phase(p, 2.25, 2.85))
          : 0,
        0,
        size.width,
        size.height,
      );
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    host.current?.setAttribute("data-camera-projection", camera instanceof THREE.PerspectiveCamera ? "perspective" : "orthographic");
    model.display(
      config.showWire,
      config.showPoints,
      config.pointSize * gl.getPixelRatio(),
    );
    const state = model.update(p, camera, config.showConnections);
    host.current?.setAttribute(
      "data-camera-position",
      camera.position
        .toArray()
        .map((n) => n.toFixed(3))
        .join(","),
    );
    host.current?.setAttribute("data-physical-state", JSON.stringify(state));
    host.current?.setAttribute("data-render-progress", p.toFixed(3));
    if (cards.current)
      layoutAnnotations(cards.current, camera, size.width, size.height, p);
    invalidate();
  }, [
    progress,
    config,
    editing,
    camera,
    size,
    model,
    gl,
    host,
    cards,
    invalidate,
  ]);
  useEffect(() => {
    if (!editing) return;
    const controls = new OrbitControls(camera, gl.domElement);
    controls.target.copy(sampleJourney(config.cameras, progress).look);
    controls.minDistance = 0.3;
    controls.maxDistance = 100;
    const change = () => {
      onCameraChange(
        camera.position.toArray() as Vector3,
        controls.target.toArray() as Vector3,
      );
      invalidate();
    };
    controls.addEventListener("change", change);
    return () => {
      controls.removeEventListener("change", change);
      controls.dispose();
    };
  }, [editing, camera, gl, invalidate, onCameraChange]);
  return (
    <>
      <color attach="background" args={[config.backgroundColor]} />
      <fog attach="fog" args={[config.backgroundColor, 65, 150]} />
      <primitive object={model.root} />
    </>
  );
}
class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFailure();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function capable() {
  try {
    const c = document.createElement("canvas"),
      gl = c.getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}
export function JourneyCanvas({
  progress,
  config,
  fallback,
  editing = false,
  onCameraChange = noop,
}: {
  progress: number;
  config: JourneySettings;
  fallback: ReactNode;
  editing?: boolean;
  onCameraChange?: (eye: Vector3, look: Vector3) => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    cards = useRef<HTMLDivElement>(null),
    [lost, setLost] = useState(() => !capable()),
    [active, setActive] = useState(true),
    [inStory, setInStory] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    setInStory(Boolean(host.current.closest(".exp-desktop-story")));
    const observer = new IntersectionObserver(([e]) =>
      setActive(e.isIntersecting),
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const beat = journeyStops.reduce((v, s, i) => (progress >= s.at ? i : v), 0);
  return (
    <div
      ref={host}
      className="exploration-scene journey-canvas"
      data-campaign-scene
      data-progress={progress.toFixed(3)}
      data-beat={beat}
      data-webgl-unavailable={lost ? "true" : undefined}
    >
      <Boundary fallback={fallback} onFailure={() => setLost(true)}>
        {lost ? (
          fallback
        ) : (
          <Canvas
            frameloop={active ? "demand" : "never"}
            dpr={[1, 1.5]}
            camera={{ position: [-35, 30, 34], fov: 56, near: 0.08, far: 160 }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            fallback={fallback}
            onCreated={({ gl }) =>
              gl.domElement.setAttribute("aria-hidden", "true")
            }
          >
            <Content
              progress={progress}
              config={config}
              editing={editing}
              onCameraChange={onCameraChange}
              host={host}
              cards={cards}
              onLost={() => setLost(true)}
            />
          </Canvas>
        )}
      </Boundary>
      <SiteCards
        progress={progress}
        host={cards}
        visible={inStory && !lost && config.showConnections && !editing}
      />
    </div>
  );
}
