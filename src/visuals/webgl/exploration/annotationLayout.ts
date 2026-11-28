import * as THREE from "three";
import { annotationsFor, financialStage } from "./campaignRecords";
/** Stable screen lanes keep every record readable; each leader retains its own world anchor. */
export function layoutAnnotations(
  host: HTMLDivElement,
  camera: THREE.Camera,
  width: number,
  height: number,
  progress: number,
) {
  const stage = financialStage(progress),
    mobile = width <= 800;
  for (const annotation of annotationsFor(progress)) {
    const card = host.querySelector<HTMLElement>(
      `[data-site-card="${annotation.id}"]`,
    );
    if (!card) continue;
    const w = card.offsetWidth,
      h = card.offsetHeight,
      lane = annotation.lane;
    let left: number, top: number;
    if (mobile) {
      if (stage === 0) {
        left = width - w - 12;
        top = 14;
      } else if (stage === 1 || stage === 2) {
        left = 12 + (lane * (width - 24)) / 3;
        top = 14;
      } else if (lane < 3) {
        left = 12 + (lane * (width - 24)) / 3;
        top = 14;
      } else if (lane < 5) {
        left = 12 + ((lane - 3) * (width - 24)) / 2;
        top = height - h - 12;
      } else {
        left = width - w - 12;
        const bottomRowHeight = Math.max(
          ...["INV-213", "INV-214"].map(
            (id) =>
              host.querySelector<HTMLElement>(`[data-site-card="${id}"]`)
                ?.offsetHeight ?? 0,
          ),
        );
        top = height - h - bottomRowHeight - 24;
      }
    } else if (stage === 0) {
      left = width - w - 32;
      top = 40;
    } else if (stage === 1) {
      left = [32, width * 0.5 - w / 2, width - w - 32][lane];
      top = [42, 28, 42][lane];
    } else if (stage === 2) {
      left = width - w - 32;
      top = 34 + lane * (h + 24);
    } else if (lane < 3) {
      left = 28;
      top = 24 + lane * (h + 12);
    } else if (lane < 5) {
      left = width - w - 28;
      top = 24 + (lane - 3) * (h + 18);
    } else {
      left = width - w - 28;
      top = height - h - 34;
    }
    left = Math.max(8, Math.min(width - w - 8, left));
    top = Math.max(8, Math.min(height - h - 8, top));
    card.style.transform = `translate(${left}px,${top}px)`;
    const projected = new THREE.Vector3(...annotation.anchor).project(camera);
    const x = (projected.x * 0.5 + 0.5) * width,
      y = (-projected.y * 0.5 + 0.5) * height;
    // Pick the nearest edge of the annotation, avoiding a leader across its text.
    const cx = left + w / 2,
      cy = top + h / 2,
      dx = x - cx,
      dy = y - cy;
    const scale = Math.min(
      w / 2 / Math.max(0.001, Math.abs(dx)),
      h / 2 / Math.max(0.001, Math.abs(dy)),
    );
    const sx = cx + dx * scale,
      sy = cy + dy * scale;
    host
      .querySelector(`[data-site-leader="${annotation.id}"]`)
      ?.setAttribute("d", `M ${sx} ${sy} L ${x} ${y}`);
    const pin = host.querySelector(`[data-site-pin="${annotation.id}"]`);
    pin?.setAttribute("cx", String(x));
    pin?.setAttribute("cy", String(y));
  }
  host.dataset.positioned = "true";
}
