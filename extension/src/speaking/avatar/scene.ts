/** The interview room in three.js. Loaded only when an interview starts, because it is large. */

import {
  AgXToneMapping,
  DataTexture,
  DirectionalLight,
  EquirectangularReflectionMapping,
  LinearFilter,
  MathUtils,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import type { InterviewerAction } from "../../app/types";
import type { PersonId } from "../people";
import { loadPerson, type Person, type ReadFile } from "./person";
import { pose } from "./pose";

/** The light of the photographed office that is also the background. */
async function roomLight(renderer: WebGLRenderer, readFile: ReadFile) {
  const { data, width, height, type } = new HDRLoader().parse(await readFile("light.hdr"));
  const picture = new DataTexture(data, width, height, undefined, type, EquirectangularReflectionMapping);
  picture.minFilter = picture.magFilter = LinearFilter;
  picture.flipY = true;
  picture.needsUpdate = true;
  return new PMREMGenerator(renderer).fromEquirectangular(picture).texture;
}

/** From the window on the left, for the shadows that the light of the room alone does not have. */
function windowLight() {
  const light = new DirectionalLight("#fff1e0", 2.6);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 50, far: 450 });
  light.shadow.radius = 5;
  light.shadow.blurSamples = 12;
  light.shadow.normalBias = 0.4;
  light.shadow.bias = -0.0005;
  return light;
}

/** Everyone sits at the same place in the picture, however tall they are. */
function aimAt(person: Person, camera: PerspectiveCamera, light: DirectionalLight) {
  const { x, y, z } = person.head.getWorldPosition(new Vector3());
  camera.position.set(x, y + 3, z + 155);
  camera.lookAt(x, y - 1, z);
  light.position.set(x - 170, y + 95, z + 170);
  light.target.position.set(x, y - 5, z);
  light.target.updateMatrixWorld();
}

/** Shows people on a transparent canvas, one at a time. */
export async function createStage(canvas: HTMLCanvasElement, readFile: ReadFile) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  const scene = new Scene();
  scene.environment = await roomLight(renderer, readFile);
  scene.environmentIntensity = 0.75;
  const light = windowLight();
  const camera = new PerspectiveCamera(20, 16 / 9, 10, 1000);
  scene.add(light, light.target);

  let person: Person | undefined;
  const shown = { nod: 0, turn: 0, tilt: 0, breath: 0, lookX: 0, lookY: 0 };
  const strengths = new Map<string, number>();

  function fitCanvas() {
    const width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (!width || canvas.width === width) return;
    renderer.setSize(width, Math.round((width * 9) / 16), false);
  }

  function setFace({ meshes }: Person, shapes: Record<string, number>, step: number) {
    for (const mesh of meshes) {
      for (const [shape, index] of Object.entries(mesh.morphTargetDictionary ?? {})) {
        const key = `${mesh.name} ${shape}`;
        const strength = MathUtils.damp(strengths.get(key) ?? 0, shapes[shape] ?? 0, 28, step);
        strengths.set(key, strength);
        mesh.morphTargetInfluences![index] = strength;
      }
    }
  }

  return {
    async show(id: PersonId) {
      const next = await loadPerson(id, readFile);
      if (person) scene.remove(person.scene);
      person?.dispose();
      person = next;
      aimAt(person, camera, light);
      scene.add(person.scene);
    },
    /** `step` is the time since the last picture, in seconds. */
    draw(time: number, step: number, action: InterviewerAction) {
      if (!person) return;
      fitCanvas();
      const { shapes, ...next } = pose(time, action);
      // Easing towards the pose keeps a change of action from looking like a cut. Eyes jump, heads do not.
      for (const key of Object.keys(shown) as (keyof typeof shown)[]) {
        shown[key] = MathUtils.damp(shown[key], next[key], key.startsWith("look") ? 40 : 6, step);
      }
      const { nod, turn, tilt, breath, lookX, lookY } = shown;
      person.turn.chest(breath, turn * 0.15, tilt * 0.2);
      person.turn.neck(nod * 0.4, turn * 0.4, tilt * 0.4);
      person.turn.head(nod * 0.6 - breath, turn * 0.6, tilt * 0.6);
      // The eyes stay on the candidate while the head moves.
      for (const eye of person.turn.eyes) eye(lookY - nod * 0.8, lookX - turn * 0.8, 0);
      setFace(person, shapes, step);
      renderer.render(scene, camera);
    },
  };
}
