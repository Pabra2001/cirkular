import {
  ACESFilmicToneMapping, AmbientLight, Box3, BufferAttribute, BufferGeometry, DirectionalLight, DRACOLoader, GLTFLoader, Group, LoadingManager, Mesh,
  MeshStandardMaterial, OrthographicCamera, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer,
} from './vendor/archive-three.min.js?rev=three-met';

const sourceVertex = '#include <begin_vertex>';
const surfaceVertex = 'varying vec3 vArchiveSurface;\n';
const VIEW_HALF_HEIGHT = 1.29;
const MIN_ASPECT = 4 / 5;
const EDGE_CLEARANCE = .92;
const PREVIEW_WIDTH = 320;
const PREVIEW_HEIGHT = 435;
export const modelOrbit = {x: .15, y: .10, scale: .045};

function fitModel(root) {
  let radiusSquared = 0;
  const point = new Vector3();
  root.updateMatrixWorld(true);
  root.traverse(part => {
    if (!part.isMesh) return;
    if (part.isInstancedMesh) {
      const {min, max} = new Box3().setFromObject(part);
      point.set(Math.max(Math.abs(min.x), Math.abs(max.x)),
        Math.max(Math.abs(min.y), Math.abs(max.y)), Math.max(Math.abs(min.z), Math.abs(max.z)));
      radiusSquared = Math.max(radiusSquared, point.lengthSq());
      return;
    }
    const count = part.geometry.getAttribute('position').count;
    for (let i = 0; i < count; i++) {
      part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld);
      radiusSquared = Math.max(radiusSquared, point.lengthSq());
    }
  });
  // A radius about the rotation pivot fits at every angle without scaling mid-turn.
  const room = Math.min(VIEW_HALF_HEIGHT * MIN_ASPECT * EDGE_CLEARANCE - modelOrbit.x,
    VIEW_HALF_HEIGHT * EDGE_CLEARANCE - modelOrbit.y);
  return Math.min(.98, room / (Math.sqrt(radiusSquared) * (1 + modelOrbit.scale)));
}

const archiveDither = `
varying vec3 vArchiveSurface;
uniform float archiveGreen;
uniform float archiveDitherDensity;
uniform float archiveSurfaceGamma;

float bayer2(vec2 cell) {
  return cell.x * 2.0 + cell.y * (3.0 - 4.0 * cell.x);
}

float ditherThreshold(vec2 surface) {
  vec2 grain = floor(surface * 146.0 * archiveDitherDensity);
  vec2 cell = mod(grain, 4.0);
  float ordered = (4.0 * bayer2(mod(cell, 2.0)) + bayer2(floor(cell / 2.0)) + .5) / 16.0;
  float scattered = fract(52.9829189 * fract(dot(grain, vec2(.06711056, .00583715))));
  return mix(ordered, scattered, .78);
}

vec3 ditherStone(vec3 color) {
  color = pow(clamp(color, 0.0, 1.0), vec3(archiveSurfaceGamma));
  vec3 axis = abs(normalize(cross(dFdx(vArchiveSurface), dFdy(vArchiveSurface))));
  vec2 surface = axis.x > axis.y && axis.x > axis.z ? vArchiveSurface.zy :
    (axis.y > axis.z ? vArchiveSurface.xz : vArchiveSurface.xy);
  float threshold = ditherThreshold(surface);
  if (archiveGreen > .5) {
    float value = step(threshold, dot(color, vec3(.299, .587, .114)));
    return mix(vec3(.024,.027,.020), vec3(.675,1.0,.027), value);
  }
  vec3 dithered = floor(color * 3.0 + threshold) / 3.0;
  float lightness = dot(dithered, vec3(.299, .587, .114));
  return mix(vec3(lightness), dithered, .58);
}
`;

async function readGeometry(asset) {
  const response = await fetch(asset, { signal: AbortSignal.timeout(8000) });
  if (!response.ok || !response.body) throw new Error('Archive model unavailable');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).arrayBuffer();
  const [points, indices] = new Uint32Array(data, 0, 2);
  const geometry = new BufferGeometry();
  let offset = 8;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const values = new Float32Array(data, offset, points * size);
    geometry.setAttribute(name, new BufferAttribute(values, size));
    offset += values.byteLength;
  }
  geometry.setIndex(new BufferAttribute(new Uint32Array(data, offset, indices), 1));
  offset += indices * Uint32Array.BYTES_PER_ELEMENT;
  if (offset < data.byteLength) {
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(data, offset, points * 3), 3));
  }
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  const extent = Math.max(max.y - min.y, (max.x - min.x) * 1.16, (max.z - min.z) * 1.16);
  return geometry.center().scale(2 / extent, 2 / extent, 2 / extent);
}

export function createArchiveModelRenderer() {
  const loader = new TextureLoader();
  const green = { value: 0 };
  const fitted = new WeakMap();
  let draco;
  function applyDither(material, density = 1, gamma = 1) {
    material.onBeforeCompile = shader => {
      shader.uniforms.archiveGreen = green;
      shader.uniforms.archiveDitherDensity = { value: density };
      shader.uniforms.archiveSurfaceGamma = { value: gamma };
      shader.vertexShader = surfaceVertex +
        shader.vertexShader.replace(sourceVertex, sourceVertex + '\nvArchiveSurface = position;');
      shader.fragmentShader = archiveDither + shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        'gl_FragColor.rgb = ditherStone(gl_FragColor.rgb);',
      );
    };
  }
  async function loadLibrary(asset) {
    const manager = new LoadingManager();
    const base = new URL('.', asset.gltf);
    manager.setURLModifier(value => {
      if (value === asset.gltf || value.startsWith('blob:') || value.startsWith('data:')) return value;
      if (!value.startsWith(base.href)) throw new Error('Unexpected library URL');
      const path = value.slice(base.href.length);
      if (!Object.hasOwn(asset.resources, path)) throw new Error('Unexpected library resource');
      return asset.resources[path];
    });
    const gltf = new GLTFLoader(manager);
    if (asset.draco) {
      draco ??= new DRACOLoader().setDecoderPath('/vendor/archive-draco/').setWorkerLimit(1);
      gltf.setDRACOLoader(draco);
    }
    const { scene } = await gltf.loadAsync(asset.gltf);
    const bounds = new Box3().setFromObject(scene);
    const extent = bounds.getSize(new Vector3());
    const largest = Math.max(extent.x * 1.16, extent.y, extent.z * 1.16);
    if (!largest) throw new Error('Empty library model');
    scene.position.sub(bounds.getCenter(new Vector3()));
    scene.traverse(part => {
      if (part.isMesh) {
        const materials = Array.isArray(part.material) ? part.material : [part.material];
        materials.forEach(material => {
          if (asset.metalnessCap !== undefined && material.isMeshStandardMaterial) {
            material.metalness = Math.min(material.metalness, asset.metalnessCap);
          }
          applyDither(material, asset.draco ? 2 / largest : 1, asset.surfaceGamma);
        });
      }
    });
    const fit = new Group();
    fit.add(scene);
    fit.scale.setScalar(2 / largest);
    const object = new Group();
    object.rotation.order = 'YXZ';
    object.add(fit);
    return object;
  }
  async function load(asset) {
    const mesh = await (asset.gltf ? loadLibrary(asset) : loadScan(asset));
    fitted.set(mesh, fitModel(mesh));
    return mesh;
  }

  async function loadScan(asset) {
    const [geometry, map, aoMap] = await Promise.all([
      readGeometry(asset.mesh), ...asset.textures.map(url => loader.loadAsync(url)),
    ]);
    if (map) map.colorSpace = SRGBColorSpace;
    for (const texture of [map, aoMap]) if (texture) texture.flipY = false;
    const material = new MeshStandardMaterial({
      map, aoMap, vertexColors: geometry.hasAttribute('color'), roughness: .82, metalness: 0,
    });
    applyDither(material);
    const mesh = new Mesh(geometry, material);
    mesh.rotation.order = 'YXZ';
    return mesh;
  }

  let model;
  const scene = new Scene();
  scene.add(new AmbientLight(0xfff4df, 1.33));
  const key = new DirectionalLight(0xfff3de, 2.1);
  key.position.set(-3, 4, 5);
  const fill = new DirectionalLight(0xfffafa, 1.28);
  fill.position.set(4, 1, -4);
  const bounce = new DirectionalLight(0xf1f5ff, .55);
  bounce.position.set(1, -2, 3);
  scene.add(key, fill, bounce);

  const camera = new OrthographicCamera(-1, 1, VIEW_HALF_HEIGHT, -VIEW_HALF_HEIGHT, .1, 20);
  camera.position.z = 5;
  const renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setClearColor(0, 0);
  const canvas = renderer.domElement;
  canvas.className = 'archive-model-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  let width = 0, height = 0;


  function draw(next, w = canvas.clientWidth, h = canvas.clientHeight) {
    if (!model || !w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      const aspect = width / height;
      const halfHeight = VIEW_HALF_HEIGHT * Math.max(1, MIN_ASPECT / aspect);
      camera.left = -halfHeight * aspect;
      camera.right = halfHeight * aspect;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }
    model.position.set(next.x, next.y, 0);
    model.rotation.set(next.pitch, next.yaw, next.roll);
    model.scale.setScalar(next.scale * fitted.get(model));
    renderer.render(scene, camera);

  }
  function use(mesh) {
    if (model === mesh) return;
    if (model) scene.remove(model);
    model = mesh;
    if (mesh) scene.add(mesh);
  }

  function preview(mesh, pose, displayedPose) {
    const previous = model;
    const previousGreen = green.value;
    use(mesh);
    const layers = {};
    try {
      for (const layer of ['color', 'green']) {
        const image = document.createElement('canvas');
        image.width = PREVIEW_WIDTH;
        image.height = PREVIEW_HEIGHT;
        green.value = Number(layer === 'green');
        draw(pose, image.width, image.height);
        image.getContext('2d').drawImage(canvas, 0, 0, image.width, image.height);
        layers[layer] = image;
      }
    } finally {
      use(previous);
      green.value = previousGreen;
      if (displayedPose) draw(displayedPose);
    }
    return layers;
  }

  return {
    canvas, draw, load, use, preview,
    setGreen(value) { green.value = Number(value); },
  };
}
