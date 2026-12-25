/** Loads an interviewer: the model, its skin, its clothes, and its hair. */

import {
  type BufferGeometry,
  DoubleSide,
  Euler,
  type Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  ShaderChunk,
  SkinnedMesh,
  SRGBColorSpace,
  Texture,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { PersonId } from "../people";

/** Reads a file of the extension's people folder. */
export type ReadFile = (path: string) => Promise<ArrayBuffer>;

/** From memory, not from a URL: Google Docs' page policy may block those for the userscript. */
async function readTexture(data: Promise<ArrayBuffer>, isColor: boolean) {
  const result = new Texture(await createImageBitmap(new Blob([await data], { type: "image/webp" })));
  if (isColor) result.colorSpace = SRGBColorSpace;
  result.anisotropy = 8;
  result.needsUpdate = true;
  return result;
}

const SHINE = 0.45;

/** Light goes a little way into skin and comes out red, which softens the edge of shadows. */
function letLightIn(material: MeshPhysicalMaterial) {
  const lights = ShaderChunk.lights_physical_pars_fragment;
  // From here on three.js uses the light for the skin's color. Reflections before it stay as they are.
  const reflection = "reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;";
  const soft = `const vec3 depth = vec3(0.32, 0.12, 0.07);
    irradiance = saturate((dot(geometryNormal, directLight.direction) + depth) / (1.0 + depth)) * directLight.color;`;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_pars_fragment>",
      lights.replace(reflection, `${reflection}\n${soft}`),
    );
  };
}

async function skin(read: ReadFile) {
  const [map, normalMap, roughnessMap] = await Promise.all([
    readTexture(read("head/color.webp"), true),
    readTexture(read("head/normal.webp"), false),
    readTexture(read("head/roughness.webp"), false),
  ]);
  const material = new MeshPhysicalMaterial({ map, normalMap, roughnessMap, roughness: 1, specularIntensity: SHINE });
  material.normalScale.setScalar(1.4);
  letLightIn(material);
  return material;
}

async function clothes(read: ReadFile) {
  const [map, normalMap] = await Promise.all([
    readTexture(read("body/color.webp"), true),
    readTexture(read("body/normal.webp"), false),
  ]);
  return new MeshStandardMaterial({ map, normalMap, roughness: 0.92 });
}

async function hair(read: ReadFile) {
  const map = await readTexture(read("hair/color.webp"), true);
  // Shines like the skin, because part of the hair is painted on the head.
  const material = new MeshPhysicalMaterial({
    map,
    roughness: 0.74,
    specularIntensity: SHINE,
    alphaTest: 0.6,
    side: DoubleSide,
  });
  letLightIn(material);
  return material;
}

/** Draws the thin ends of the hair over its solid part. In one go, thin hair would hide the hair behind it. */
function thinHair(hair: SkinnedMesh<BufferGeometry, Material>) {
  const thin = hair.clone();
  thin.material = hair.material.clone();
  thin.material.onBeforeCompile = hair.material.onBeforeCompile;
  Object.assign(thin.material, { transparent: true, depthWrite: false, alphaTest: 0.02 });
  thin.castShadow = false;
  return thin;
}

/** The parts of a model by name. Not everyone has separate hair. */
const MATERIALS: Record<string, (read: ReadFile) => Promise<Material>> = { head: skin, body: clothes, hair };

async function readModel(data: ArrayBuffer) {
  const unzipped = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new GLTFLoader().parseAsync(await new Response(unzipped).arrayBuffer(), "");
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

export type Person = Awaited<ReturnType<typeof loadPerson>>;

export async function loadPerson(id: PersonId, readFile: ReadFile) {
  const read: ReadFile = (path) => readFile(`${id}/${path}`);
  const { scene } = await readModel(await read("model.glb.gz"));
  const meshes: SkinnedMesh<BufferGeometry, Material>[] = [];
  scene.traverse((part) => {
    if (part instanceof SkinnedMesh) meshes.push(part);
  });
  await Promise.all(
    meshes.map(async (mesh) => {
      mesh.material = await MATERIALS[mesh.name](read);
      mesh.frustumCulled = false; // its bounds do not follow the bones
      mesh.castShadow = mesh.receiveShadow = true;
    }),
  );
  for (const mesh of meshes.filter((part) => part.name === "hair")) {
    const thin = thinHair(mesh);
    mesh.parent?.add(thin);
    meshes.push(thin);
  }
  scene.updateMatrixWorld(true);
  const bone = (name: string) => scene.getObjectByName(`Bip01_${name}`)!;
  return {
    scene,
    meshes,
    head: bone("Head"),
    turn: {
      chest: turnable(bone("Spine2")),
      neck: turnable(bone("Neck")),
      head: turnable(bone("Head")),
      eyes: [turnable(bone("LEye")), turnable(bone("REye"))],
    },
    dispose() {
      for (const { geometry, material } of meshes) {
        geometry.dispose();
        for (const value of Object.values(material)) if (value instanceof Texture) value.dispose();
        material.dispose();
      }
    },
  };
}
