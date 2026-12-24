import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PMREMGenerator, Scene, SphereGeometry } from 'three';
import type { Texture, WebGLRenderer } from 'three';

/** Photo studio with soft boxes, used only for reflections. Objects look towards +z. */
export function makeStudio(gl: WebGLRenderer): { texture: Texture; dispose: () => void } {
  const scene = new Scene();
  const box = new BoxGeometry(1, 1, 1);
  const add = (color: string, power: number, x: number, y: number, z: number, w: number, h: number, d: number) => {
    const mesh = new Mesh(box, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  scene.add(new Mesh(new SphereGeometry(20, 24, 16), new MeshBasicMaterial({ color: '#8f9ab3', side: BackSide })));
  add('#ffffff', 5.5, -5, 7, 8, 7, 4, 0.2);
  add('#fff1dd', 3.2, 8, 2, 6, 2, 8, 0.2);
  add('#dfe9ff', 2.6, -9, -3, 4, 2, 7, 0.2);
  add('#ffffff', 2.2, 2, -9, 5, 9, 1.6, 0.2);
  add('#ffffff', 1.25, 1, -1, 12, 8, 6, 0.2);
  const pmrem = new PMREMGenerator(gl);
  const target = pmrem.fromScene(scene, 0.025);
  pmrem.dispose();
  scene.traverse((o) => {
    if (o instanceof Mesh) {
      o.geometry.dispose();
      (o.material as MeshBasicMaterial).dispose();
    }
  });
  return { texture: target.texture, dispose: () => target.dispose() };
}
