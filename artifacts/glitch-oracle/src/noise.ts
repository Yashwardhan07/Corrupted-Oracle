/**
 * NoiseOverlay — reusable canvas static + CRT scanline effect
 *
 * API:
 *   import { noiseOverlay } from './noise';
 *   noiseOverlay.enable();
 *   noiseOverlay.disable();
 *   noiseOverlay.toggle();
 *   noiseOverlay.setIntensity(0.0 – 1.0);   // controls opacity of both layers
 *   noiseOverlay.setScanlineIntensity(0–1);  // controls scanline darkness independently
 *   noiseOverlay.isEnabled: boolean          // read current state
 */

export class NoiseOverlay {
  // Render to a small canvas and let CSS scale it — far cheaper than full-res
  private static readonly TILE_W = 256;
  private static readonly TILE_H = 200;

  private noiseCanvas: HTMLCanvasElement;
  private noiseCtx: CanvasRenderingContext2D;
  private scanlineDiv: HTMLDivElement;

  private _enabled  = false;
  private _intensity = 0.08;        // noise opacity ceiling
  private _scanlineIntensity = 0.5; // scanline opacity multiplier
  private _rafId: number | null = null;
  private _frame = 0;
  private _nextRedraw = 0; // frame threshold for next static redraw

  constructor() {
    // ── Noise canvas ────────────────────────────────────────────────────────
    this.noiseCanvas = document.createElement("canvas");
    this.noiseCanvas.width  = NoiseOverlay.TILE_W;
    this.noiseCanvas.height = NoiseOverlay.TILE_H;
    Object.assign(this.noiseCanvas.style, {
      position:      "fixed",
      top:           "0",
      left:          "0",
      width:         "100%",
      height:        "100%",
      pointerEvents: "none",
      zIndex:        "9996",
      opacity:       "0",
      mixBlendMode:  "overlay",
      imageRendering: "pixelated",
      willChange:    "opacity",
      transition:    "opacity 0.4s",
    });
    document.body.appendChild(this.noiseCanvas);
    this.noiseCtx = this.noiseCanvas.getContext("2d")!;

    // ── Scanline overlay ─────────────────────────────────────────────────────
    this.scanlineDiv = document.createElement("div");
    Object.assign(this.scanlineDiv.style, {
      position:      "fixed",
      top:           "0",
      left:          "0",
      width:         "100%",
      height:        "100%",
      pointerEvents: "none",
      zIndex:        "9995",
      opacity:       "0",
      background:    "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 4px)",
      willChange:    "opacity",
      transition:    "opacity 0.4s",
    });
    document.body.appendChild(this.scanlineDiv);
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  /** Fill the noise canvas with random grey pixels at varying alpha. */
  private _drawNoise() {
    const { TILE_W, TILE_H } = NoiseOverlay;
    const imgData = this.noiseCtx.createImageData(TILE_W, TILE_H);
    const d = imgData.data;

    for (let i = 0; i < d.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      d[i]     = v;
      d[i + 1] = v;
      d[i + 2] = v;
      // Alpha drives the per-pixel intensity; vary it widely so some pixels
      // are bright sparks and most are nearly invisible.
      d[i + 3] = (Math.random() * Math.random() * 200) | 0;
    }

    this.noiseCtx.putImageData(imgData, 0, 0);
  }

  /** Apply a random flicker to the canvas opacity for an organic feel. */
  private _flicker() {
    // Most of the time: quiet flicker around base intensity
    // Occasionally: dramatic dip or spike (simulates tube discharge)
    const roll = Math.random();
    let scale: number;
    if (roll < 0.04) {
      scale = 0.0;                           // full black-out
    } else if (roll < 0.10) {
      scale = 1.8 + Math.random() * 1.2;    // bright spike
    } else {
      scale = 0.4 + Math.random() * 0.9;    // normal range
    }
    this.noiseCanvas.style.opacity = String(
      Math.min(1, this._intensity * scale)
    );
  }

  private _loop = () => {
    this._frame++;

    if (this._frame >= this._nextRedraw) {
      this._drawNoise();
      this._flicker();
      // Schedule next redraw in 1–5 frames for irregular cadence
      this._nextRedraw = this._frame + 1 + ((Math.random() * 4) | 0);
    }

    this._rafId = requestAnimationFrame(this._loop);
  };

  // ── Public API ────────────────────────────────────────────────────────────

  get isEnabled() { return this._enabled; }

  enable() {
    if (this._enabled) return;
    this._enabled = true;
    this._frame = 0;
    this._nextRedraw = 0;
    this._drawNoise();
    this.noiseCanvas.style.opacity  = String(this._intensity);
    this.scanlineDiv.style.opacity  = String(this._scanlineIntensity);
    this._rafId = requestAnimationFrame(this._loop);
  }

  disable() {
    if (!this._enabled) return;
    this._enabled = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.noiseCanvas.style.opacity = "0";
    this.scanlineDiv.style.opacity = "0";
  }

  toggle() {
    this._enabled ? this.disable() : this.enable();
  }

  /**
   * Set overall noise intensity (0 = invisible, 1 = maximum).
   * Can be called while enabled — takes effect immediately.
   */
  setIntensity(v: number) {
    this._intensity = Math.max(0, Math.min(1, v));
    if (this._enabled) {
      this.noiseCanvas.style.opacity = String(this._intensity);
    }
  }

  /**
   * Control the CRT scanline darkness independently of noise.
   * 0 = scanlines off, 1 = full darkness.
   */
  setScanlineIntensity(v: number) {
    this._scanlineIntensity = Math.max(0, Math.min(1, v));
    if (this._enabled) {
      this.scanlineDiv.style.opacity = String(this._scanlineIntensity);
    }
  }
}

/** Singleton — import this directly rather than instantiating yourself. */
export const noiseOverlay = new NoiseOverlay();
