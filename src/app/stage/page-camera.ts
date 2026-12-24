import { Matrix4, PerspectiveCamera } from 'three';
import { SLANT } from './stage.service';

/**
 * Perspective camera that maps the z = 0 plane to CSS pixels one to one.
 * A small shear lets us look slightly under every object, so trays show their front edge
 * while their tops still line up exactly with the HTML.
 */
export class PageCamera extends PerspectiveCamera {
  /** Stops the renderer from fitting this camera on its own. */
  readonly manual = true;
  static readonly distance = 1800;
  private readonly shear = new Matrix4();

  fit(width: number, height: number): void {
    const d = PageCamera.distance;
    this.aspect = width / height;
    this.fov = (2 * Math.atan(height / 2 / d) * 180) / Math.PI;
    this.near = d * 0.5;
    this.far = d * 1.3;
    this.updateProjectionMatrix();
  }

  override updateProjectionMatrix(): void {
    super.updateProjectionMatrix();
    if (!this.shear) return;
    // In view space the page lies at z = -distance: y += slant * (z + distance).
    this.shear.set(1, 0, 0, 0, 0, 1, SLANT, SLANT * PageCamera.distance, 0, 0, 1, 0, 0, 0, 0, 1);
    this.projectionMatrix.multiply(this.shear);
    this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
  }
}
