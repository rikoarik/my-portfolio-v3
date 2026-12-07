import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';

type ImageItem = string | { src: string; alt?: string };

interface PhotoTunnelProps {
  images: ImageItem[];
  /** 0 → 1 as the hero scrolls past. Drives the whole tunnel. */
  progress: { current: number };
  /** How many planes are in flight at once. */
  visibleCount?: number;
  /** World depth of the tunnel. */
  depth?: number;
  /** Complete tunnel passes across one hero scroll. */
  cycles?: number;
  /** Stops the render loop when the hero is offscreen. */
  active?: boolean;
  /** Narrow layouts centre the tunnel and lift it above the headline. */
  compact?: boolean;
  className?: string;
}

interface Frame {
  x: number;
  y: number;
  tilt: number;
  size: number;
}

interface PlaneState {
  base: number;
  image: number;
  prevT: number;
  x: number;
  y: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (edge0: number, edge1: number, value: number) => {
  const x = clamp01((value - edge0) / (edge1 - edge0));
  return x * x * (3 - 2 * x);
};

const createClothMaterial = () => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: {
    map: { value: null },
    opacity: { value: 1 },
    blurAmount: { value: 0 },
    scrollForce: { value: 0 },
    time: { value: 0 },
    isHovered: { value: 0 },
    fade: { value: 0 },
    texel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
  },
  vertexShader: `
    uniform float scrollForce;
    uniform float time;
    uniform float isHovered;
    varying vec2 vUv;

    void main() {
      vUv = uv;

      vec3 pos = position;

      // The sheet bows with the scroll, like a print catching air.
      float curveIntensity = scrollForce * 0.35;
      float distanceFromCenter = length(pos.xy);
      float curve = distanceFromCenter * distanceFromCenter * curveIntensity;

      float ripple1 = sin(pos.x * 2.0 + scrollForce * 3.0) * 0.02;
      float ripple2 = sin(pos.y * 2.5 + scrollForce * 2.0) * 0.015;
      float clothEffect = (ripple1 + ripple2) * abs(curveIntensity) * 2.0;

      // Hovering a print sets it waving from the free edge.
      float flagWave = 0.0;
      if (isHovered > 0.5) {
        float dampening = smoothstep(-0.5, 0.5, pos.x);
        flagWave += sin(pos.x * 3.0 + time * 8.0) * 0.1 * dampening;
        flagWave += sin(pos.x * 5.0 + time * 12.0) * 0.03 * dampening;
      }

      pos.z -= (curve + clothEffect + flagWave);

      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D map;
    uniform float opacity;
    uniform float blurAmount;
    uniform float fade;
    uniform vec2 texel;
    varying vec2 vUv;

    void main() {
      vec4 color = texture2D(map, vUv);

      if (blurAmount > 0.01) {
        vec4 sum = vec4(0.0);
        float total = 0.0;
        for (int x = -1; x <= 1; x++) {
          for (int y = -1; y <= 1; y++) {
            vec2 offset = vec2(float(x), float(y)) * texel * blurAmount;
            float weight = 1.0 / (1.0 + length(vec2(float(x), float(y))));
            sum += texture2D(map, vUv + offset) * weight;
            total += weight;
          }
        }
        color = sum / total;
      }

      // Sink toward the dark before leaving, so bright skies never ghost.
      color.rgb *= 1.0 - fade * 0.88;
      gl_FragColor = vec4(color.rgb, color.a * opacity);
    }
  `,
});

/**
 * Deterministic layout: frames sit on a golden-angle spiral, pushed off-centre
 * so the tunnel opens on the right and leaves the headline column quiet.
 */
function frameLayout(count: number, offsetX: number, spread: number, lift: number, scale = 1): Frame[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = index * 2.61803398875;
    const ring = 0.42 + ((index * 0.37) % 1) * 0.58;
    const radius = spread * ring;
    const jitter = Math.sin(index * 7.13) * spread * 0.12;
    return {
      x: offsetX + Math.cos(angle) * radius + jitter,
      y: lift + Math.sin(angle) * radius * 0.62,
      tilt: Math.sin(angle * 1.7) * 0.05,
      size: (4.7 + ((index * 0.61) % 1) * 2.1) * scale,
    };
  });
}

function GalleryScene({
  images,
  progress,
  visibleCount = 8,
  depth = 46,
  cycles = 1.35,
  compact = false,
}: Omit<PhotoTunnelProps, 'className' | 'active'> & { compact?: boolean }) {
  const sources = useMemo(
    () => images.map(image => typeof image === 'string' ? image : image.src),
    [images],
  );
  const textures = useTexture(sources) as THREE.Texture[];

  const materials = useMemo(
    () => Array.from({ length: visibleCount }, createClothMaterial),
    [visibleCount],
  );
  const group = useRef<THREE.Group>(null);
  const meshes = useRef<Array<THREE.Mesh | null>>([]);
  const travel = useRef(0);
  const force = useRef(0);
  const nextImage = useRef(visibleCount);
  const layout = useMemo(
    () => frameLayout(
      visibleCount,
      compact ? 0.2 : 6.2,
      compact ? 7.2 : 12.4,
      compact ? 1.2 : 1.6,
      compact ? 0.88 : 1,
    ),
    [visibleCount, compact],
  );

  const planes = useRef<PlaneState[]>(Array.from({ length: visibleCount }, (_, index) => ({
    base: index / visibleCount,
    image: index,
    prevT: index / visibleCount,
    x: layout[index]?.x ?? 0,
    y: layout[index]?.y ?? 0,
  })));

  useEffect(() => () => {
    materials.forEach(material => material.dispose());
  }, [materials]);

  useFrame((state, delta) => {
    const total = textures.length;
    if (!total) return;

    const step = Math.min(delta, 0.05);
    const clock = state.clock.elapsedTime;
    const target = progress.current * cycles + clock * 0.014;
    const gap = target - travel.current;
    travel.current += gap * Math.min(1, step * 7);

    const nextForce = THREE.MathUtils.clamp((gap / Math.max(step, 0.001)) * 0.012, -1.6, 1.6);
    force.current += (nextForce - force.current) * 0.08;

    planes.current.forEach((plane, index) => {
      const mesh = meshes.current[index];
      const material = materials[index];
      if (!mesh || !material) return;

      const frame = layout[index];
      const t = ((plane.base + travel.current) % 1 + 1) % 1;

      if (t < plane.prevT - 0.5) {
        // Wrapped at the far end: take the next print in the queue.
        plane.image = nextImage.current % total;
        nextImage.current += 1;
      } else if (t > plane.prevT + 0.5) {
        plane.image = (plane.image - 1 + total) % total;
      }
      plane.prevT = t;

      const texture = textures[plane.image];
      if (texture) {
        if (material.uniforms.map.value !== texture) {
          material.uniforms.map.value = texture;
          const image = texture.image as { width: number; height: number };
          material.uniforms.texel.value.set(1 / image.width, 1 / image.height);
          const aspect = image.width / image.height;
          const size = frame?.size ?? 1.5;
          if (aspect > 1) {
            mesh.scale.set(size * aspect, size, 1);
          } else {
            mesh.scale.set(size, size / aspect, 1);
          }
        }
      }

      const wander = Math.sin(clock * 0.21 + index * 1.37);
      mesh.position.set(
        (frame?.x ?? 0) + wander * 0.35,
        (frame?.y ?? 0) + Math.cos(clock * 0.17 + index * 0.9) * 0.28,
        -depth * (1 - t),
      );
      mesh.rotation.z = (frame?.tilt ?? 0) + Math.sin(clock * 0.13 + index) * 0.012;

      // Prints keep their density, then dissolve quickly before reaching the lens.
      const near = smoothstep(0.62, 0.68, t);
      material.uniforms.opacity.value = smoothstep(0.02, 0.14, t) * (1 - near);
      material.uniforms.fade.value = smoothstep(0.48, 0.64, t);
      material.uniforms.blurAmount.value =
        5.5 * (1 - smoothstep(0.06, 0.26, t)) + 2.6 * near;
      material.uniforms.scrollForce.value = force.current;
      material.uniforms.time.value = clock;
    });

    if (group.current) {
      group.current.rotation.y = Math.sin(clock * 0.11) * 0.028;
      group.current.rotation.x = Math.cos(clock * 0.09) * 0.018;
    }
  });

  if (!textures.length) return null;

  return <group ref={group}>
    {materials.map((material, index) => {
      return <mesh
        key={index}
        ref={node => { meshes.current[index] = node; }}
        material={material}
        onPointerEnter={() => { material.uniforms.isHovered.value = 1; }}
        onPointerLeave={() => { material.uniforms.isHovered.value = 0; }}
      >
        <planeGeometry args={[1, 1, 32, 32]} />
      </mesh>;
    })}
  </group>;
}

/**
 * The 3D photo tunnel used as the My Interest cover.
 * Prints drift toward the camera as the page scrolls, fading in from the
 * far end and dissolving before they cross the lens.
 */
export default function PhotoTunnel({
  images,
  progress,
  visibleCount = 8,
  depth = 46,
  cycles = 1.35,
  active = true,
  compact = false,
  className,
}: PhotoTunnelProps) {
  if (!images.length) return null;

  return <div className={className} aria-hidden="true">
    <Canvas
      camera={{ position: [0, 0, 0], fov: 55 }}
      dpr={[1, 1.6]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      flat
    >
      <Suspense fallback={null}>
        <GalleryScene
          images={images}
          progress={progress}
          visibleCount={visibleCount}
          depth={depth}
          cycles={cycles}
          compact={compact}
        />
      </Suspense>
    </Canvas>
  </div>;
}
