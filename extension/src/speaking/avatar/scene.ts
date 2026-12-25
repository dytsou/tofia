/** The interviewer in three.js. Loaded only when an interview starts, because it is large. */

import {
  ACESFilmicToneMapping,
  type BufferGeometry,
  DirectionalLight,
  DoubleSide,
  type Material,
  MathUtils,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Euler,
  Scene,
  SkinnedMesh,
  SRGBColorSpace,
  Texture,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { InterviewerAction } from "../../app/types";
import bodyNormal from "./textures/body/normal.webp";
import bodyColor from "./textures/body/color.webp";
import hairColor from "./textures/hair/color.webp";
import headNormal from "./textures/head/normal.webp";
import headColor from "./textures/head/color.webp";
import model from "./interviewer.glb.gz";
import { pose } from "./pose";

type Bytes = Uint8Array<ArrayBuffer>;

/** From memory, not from a URL: Google Docs' page policy may block those for the userscript. */
async function texture(bytes: Bytes, isColor: boolean) {
  const image = await createImageBitmap(new Blob([bytes], { type: "image/webp" }));
  const result = new Texture(image);
  if (isColor) result.colorSpace = SRGBColorSpace;
  result.anisotropy = 8;
  result.needsUpdate = true;
  return result;
}

async function createMaterials(): Promise<Record<string, Material>> {
  const [head, headBumps, body, bodyBumps, hair] = await Promise.all([
    texture(headColor, true),
    texture(headNormal, false),
    texture(bodyColor, true),
    texture(bodyNormal, false),
    texture(hairColor, true),
  ]);
  return {
    head: new MeshStandardMaterial({ map: head, normalMap: headBumps, roughness: 0.62 }),
    body: new MeshStandardMaterial({ map: body, normalMap: bodyBumps, roughness: 0.85 }),
    hair: new MeshStandardMaterial({
      map: hair,
      roughness: 0.6,
      transparent: true,
      alphaTest: 0.15,
      side: DoubleSide,
    }),
  };
}

async function loadModel() {
  const unzipped = new Blob([model]).stream().pipeThrough(new DecompressionStream("gzip"));
  const [{ scene }, materials] = await Promise.all([
    new Response(unzipped).arrayBuffer().then((data) => new GLTFLoader().parseAsync(data, "")),
    createMaterials(),
  ]);
  const meshes: SkinnedMesh<BufferGeometry, Material>[] = [];
  scene.traverse((part) => {
    if (part instanceof SkinnedMesh) meshes.push(part);
  });
  for (const mesh of meshes) {
    mesh.material = materials[mesh.name];
    mesh.frustumCulled = false; // its bounds do not follow the bones
    mesh.castShadow = mesh.receiveShadow = true;
  }
  return { scene, meshes };
}

/** Turns a bone around the axes of the room, whatever its own axes are. */
function turnable(bone: Object3D) {
  const rest = bone.getWorldQuaternion(new Quaternion());
  const toLocal = bone.parent!.getWorldQuaternion(new Quaternion()).invert();
  return (nod: number, turn: number, tilt: number) => {
    const turned = new Quaternion().setFromEuler(new Euler(nod, turn, tilt)).multiply(rest);
    bone.quaternion.copy(toLocal).multiply(turned);
  };
}

function createScene(renderer: WebGLRenderer, person: Object3D, head: Vector3) {
  const scene = new Scene();
  scene.add(person);
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture;
  scene.environmentIntensity = 0.75;
  // From the window on the left of the room.
  const sun = new DirectionalLight("#fff1de", 2);
  sun.position.set(head.x - 160, head.y + 90, head.z + 190);
  sun.target = person;
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 190, bottom: -20, far: 600 });
  sun.shadow.radius = 6;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);
  return scene;
}

/** Shows the person on a transparent canvas. */
export async function createAvatar(canvas: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const { scene: person, meshes } = await loadModel();
  person.updateMatrixWorld(true);
  const bone = (name: string) => person.getObjectByName(`Bip01_${name}`)!;
  const head = bone("Head").getWorldPosition(new Vector3());
  const [turnNeck, turnHead] = [turnable(bone("Neck")), turnable(bone("Head"))];
  const scene = createScene(renderer, person, head);
  const camera = new PerspectiveCamera(20, 16 / 9, 10, 1000);
  camera.position.set(head.x, head.y + 3, head.z + 155);
  camera.lookAt(head.x, head.y - 1, head.z);

  const shown = { nod: 0, turn: 0, tilt: 0 };
  const strengths = new Map<string, number>();

  function fitCanvas() {
    const ratio = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    if (!width || canvas.width === width) return;
    renderer.setSize(width, Math.round((width * 9) / 16), false);
  }

  /** `step` is the time since the last picture, in seconds. */
  return (time: number, step: number, action: InterviewerAction) => {
    fitCanvas();
    const next = pose(time, action);
    // Easing towards the pose keeps a change of action from looking like a cut.
    for (const key of ["nod", "turn", "tilt"] as const) {
      shown[key] = MathUtils.damp(shown[key], next[key], 6, step);
    }
    turnNeck(shown.nod * 0.4, shown.turn * 0.4, shown.tilt * 0.4);
    turnHead(shown.nod * 0.6, shown.turn * 0.6, shown.tilt * 0.6);
    for (const mesh of meshes) {
      for (const [shape, index] of Object.entries(mesh.morphTargetDictionary ?? {})) {
        const key = `${mesh.name} ${shape}`;
        const strength = MathUtils.damp(strengths.get(key) ?? 0, next.shapes[shape] ?? 0, 28, step);
        strengths.set(key, strength);
        mesh.morphTargetInfluences![index] = strength;
      }
    }
    renderer.render(scene, camera);
  };
}
