"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { StateThemeConfig } from "@/themes/types";

function ridgeNoise(x: number, z: number): number {
  return (
    Math.sin(x * 0.14 + 0.4) * Math.cos(z * 0.12 - 0.3) * 3.8 +
    Math.sin(x * 0.31 - z * 0.19) * 1.9 +
    Math.cos(x * 0.63 + z * 0.52) * 0.75 +
    Math.sin(x * 1.1 - z * 0.9) * 0.25
  );
}

function buildRidgeGeometry(
  width: number,
  depth: number,
  segX: number,
  segZ: number,
  heightScale: number,
  offsetZ: number,
  plateau?: { cx: number; cz: number; radius: number; height: number }
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geom.rotateX(-Math.PI / 2);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Keep a deeper valley right in front of the camera for dramatic layering.
    const distBias = Math.exp(-Math.pow((z + 4) / 14, 2));
    let h = (ridgeNoise(x, z + offsetZ) + 2.8) * heightScale * (1 - 0.35 * distBias);
    // Raise flanks slightly for natural Western Ghats amphitheatre framing
    h += Math.pow(Math.abs(x) / (width * 0.5), 1.8) * 3.2;

    if (plateau) {
      const d = Math.hypot(x - plateau.cx, z - plateau.cz);
      if (d < plateau.radius * 1.9) {
        const t = THREE.MathUtils.clamp(1 - d / (plateau.radius * 1.9), 0, 1);
        const smooth = t * t * (3 - 2 * t);
        const target = d < plateau.radius ? plateau.height : THREE.MathUtils.lerp(h, plateau.height, smooth);
        h = Math.max(h, target);
      }
    }

    pos.setY(i, h);
  }

  geom.computeVertexNormals();
  return geom;
}

function SkyDome({ topColor, bottomColor }: { topColor: string; bottomColor: string }) {
  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(topColor) },
      uBottom: { value: new THREE.Color(bottomColor) },
    }),
    [topColor, bottomColor]
  );

  useEffect(() => {
    uniforms.uTop.value.set(topColor);
    uniforms.uBottom.value.set(bottomColor);
  }, [topColor, bottomColor, uniforms]);

  return (
    <mesh scale={[140, 140, 140]}>
      <sphereGeometry args={[1, 24, 16]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `}
        fragmentShader={`
          uniform vec3 uTop;
          uniform vec3 uBottom;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float t = clamp(pow(max(h + 0.08, 0.0), 0.65), 0.0, 1.0);
            vec3 col = mix(uBottom, uTop, t);
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}

function SahyadriHillFort({ accent }: { accent: string }) {
  const flagRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(clock.elapsedTime * 2.2) * 0.22;
    }
  });

  return (
    <group position={[11, 8.95, -18]} rotation={[0, -0.32, 0]}>
      {/* Main stone rampart base */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[8.4, 1.8, 4.6]} />
        <meshStandardMaterial color="#342B28" roughness={0.92} metalness={0.05} />
      </mesh>
      {/* Upper watch citadel */}
      <mesh position={[-1.4, 2.2, -0.4]}>
        <boxGeometry args={[3.4, 1.2, 2.4]} />
        <meshStandardMaterial color="#3D322E" roughness={0.9} metalness={0.05} />
      </mesh>
      {/* Corner bastions */}
      {(
        [
          [-4.1, 1.1, 2.2],
          [4.1, 1.1, 2.2],
          [-4.1, 1.1, -2.2],
          [4.1, 1.1, -2.2],
        ] as const
      ).map(([bx, by, bz], idx) => (
        <mesh key={idx} position={[bx, by, bz]}>
          <cylinderGeometry args={[0.95, 1.15, 2.4, 10]} />
          <meshStandardMaterial color="#2E2623" roughness={0.92} metalness={0.04} />
        </mesh>
      ))}
      {/* Subtle arched gatehouse silhouette */}
      <mesh position={[0.8, 0.75, 2.35]}>
        <boxGeometry args={[1.4, 1.4, 0.25]} />
        <meshStandardMaterial color="#191413" roughness={1} />
      </mesh>
      {/* Warm tiny lantern glow at gate */}
      <pointLight position={[0.8, 1.3, 2.8]} color={accent} intensity={5} distance={7} />
      {/* Saffron fort flag */}
      <mesh position={[-1.4, 3.6, -0.4]}>
        <cylinderGeometry args={[0.04, 0.05, 1.9, 6]} />
        <meshStandardMaterial color="#241D1B" />
      </mesh>
      <mesh ref={flagRef} position={[-1.02, 4.25, -0.4]}>
        <boxGeometry args={[0.75, 0.36, 0.04]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function DriftingClouds() {
  const groupRef = useRef<THREE.Group>(null);
  const clouds = useMemo(
    () => [
      { x: -16, y: 12, z: -24, sx: 14, sy: 2.2, sz: 4, op: 0.14 },
      { x: 18, y: 14, z: -32, sx: 16, sy: 2.4, sz: 5, op: 0.11 },
      { x: -4, y: 9.5, z: -15, sx: 12, sy: 1.5, sz: 3.5, op: 0.09 },
      { x: 26, y: 11, z: -22, sx: 13, sy: 1.9, sz: 4, op: 0.12 },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, idx) => {
      const base = clouds[idx]!;
      child.position.x = base.x + Math.sin(clock.elapsedTime * 0.08 + idx * 1.4) * 4.2;
    });
  });

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <mesh key={idx} position={[c.x, c.y, c.z]} scale={[c.sx, c.sy, c.sz]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial
            color="#D9C3B0"
            transparent
            opacity={c.op}
            roughness={1}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function SunGlow({ position, color }: { position: [number, number, number]; color: string }) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
      grad.addColorStop(0, `${color}EE`);
      grad.addColorStop(0.24, `${color}AA`);
      grad.addColorStop(0.5, `${color}38`);
      grad.addColorStop(1, `${color}00`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
    const t = new THREE.CanvasTexture(canvas);
    t.needsUpdate = true;
    return t;
  }, [color]);

  useEffect(() => () => tex.dispose(), [tex]);

  return (
    <sprite position={position} scale={[26, 26, 1]}>
      <spriteMaterial map={tex} transparent depthWrite={false} fog={false} />
    </sprite>
  );
}

function SceneRig({
  theme,
  isMobile,
}: {
  theme: StateThemeConfig;
  isMobile: boolean;
}) {
  const mouseRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef(0);

  const farGeom = useMemo(
    () => buildRidgeGeometry(120, 62, isMobile ? 42 : 76, isMobile ? 22 : 40, 1.55, 8.2),
    [isMobile]
  );
  const nearGeom = useMemo(
    () =>
      buildRidgeGeometry(96, 52, isMobile ? 44 : 78, isMobile ? 22 : 40, 1.1, 1.5, {
        cx: 11,
        cz: -18,
        radius: 5.5,
        height: 9.0,
      }),
    [isMobile]
  );

  useEffect(() => {
    return () => {
      farGeom.dispose();
      nearGeom.dispose();
    };
  }, [farGeom, nearGeom]);

  const camCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.5, 11.5, 22), // Hero
        new THREE.Vector3(2.0, 13.0, 14),  // What you can check
        new THREE.Vector3(9.0, 13.6, 5),   // Choose your state (fort view)
        new THREE.Vector3(15.0, 12.2, 2),  // How facts get checked
        new THREE.Vector3(7.0, 10.8, 12),  // Pune places
        new THREE.Vector3(-2.0, 11.0, 18), // FAQ / Emergency / Footer
      ]),
    []
  );

  const lookTarget = useMemo(() => new THREE.Vector3(7, 8.2, -16), []);
  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollRef.current = THREE.MathUtils.clamp(window.scrollY / max, 0, 1);
    };
    const onMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  useFrame((state, delta) => {
    const cam = state.camera;
    const step = Math.min(delta * 3.2, 0.12);
    camCurve.getPointAt(scrollRef.current, tmpPos);
    const px = mouseRef.current.x * 0.9;
    const py = -mouseRef.current.y * 0.45;
    cam.position.x = THREE.MathUtils.lerp(cam.position.x, tmpPos.x + px, step);
    cam.position.y = THREE.MathUtils.lerp(cam.position.y, tmpPos.y + py, step);
    cam.position.z = THREE.MathUtils.lerp(cam.position.z, tmpPos.z, step);
    lookTarget.set(
      THREE.MathUtils.lerp(5.5, 11, Math.sin(scrollRef.current * Math.PI)),
      7.9 + scrollRef.current * 0.8,
      -17
    );
    cam.lookAt(lookTarget);
  });

  return (
    <>
      <SkyDome topColor={theme.scene.skyTop} bottomColor={theme.scene.skyBottom} />
      <fogExp2 attach="fog" args={[theme.scene.fogColor, 0.017]} />

      {/* Warm low saffron sun with soft atmospheric radial glow (no hard disc edge) */}
      <SunGlow position={[-12, 13.5, -46]} color={theme.scene.sunColor} />

      {/* Atmospheric Dusk Lighting — lifts Western Ghats ridges & fort silhouette */}
      <hemisphereLight args={["#7B8FB2", "#3B2821", 1.35]} />
      <directionalLight position={[-18, 16, -24]} color={theme.scene.sunColor} intensity={2.8} />
      <directionalLight position={[18, 14, 22]} color="#9BB0D4" intensity={1.15} />

      {/* Layered Western Ghats basalt terrain */}
      <mesh geometry={farGeom} position={[0, 1.5, -26]}>
        <meshStandardMaterial color={theme.scene.terrainFar} roughness={0.96} metalness={0.04} />
      </mesh>
      <mesh geometry={nearGeom} position={[0, 0, 0]}>
        <meshStandardMaterial color={theme.scene.terrainNear} roughness={0.92} metalness={0.06} />
      </mesh>

      {/* Sahyadri Hill Fort */}
      <SahyadriHillFort accent={theme.cssVars["--accent"]} />

      {/* Drifting Monsoon Mist / Clouds */}
      <DriftingClouds />
    </>
  );
}

export function GhatsSceneBackground({
  theme,
  shouldAnimate,
}: {
  theme: StateThemeConfig;
  shouldAnimate: boolean;
}) {
  const [webglFailed, setWebglFailed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Still Dusk horizon poster fallback (for no WebGL, reduced motion, or animations off)
  const posterStyle: React.CSSProperties = {
    background: `radial-gradient(ellipse 46% 32% at 24% 38%, ${theme.scene.sunColor}44 0%, transparent 72%), linear-gradient(180deg, ${theme.scene.skyTop} 0%, ${theme.scene.skyBottom} 64%, ${theme.cssVars["--bg"]} 100%)`,
  };

  if (!shouldAnimate || webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={posterStyle}
      >
        {/* Subtle ridge silhouette poster layer */}
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-[48vh] w-full opacity-85"
        >
          <path
            d="M0 240 L180 155 L340 198 L560 112 L780 175 L1020 96 L1120 96 L1160 130 L1320 175 L1440 140 L1440 420 L0 420 Z"
            fill={theme.scene.terrainFar}
          />
          <path
            d="M0 300 L260 220 L520 265 L820 195 L1060 225 L1280 268 L1440 230 L1440 420 L0 420 Z"
            fill={theme.cssVars["--bg"]}
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
      style={posterStyle}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [-4.5, 11.5, 22], fov: 44, near: 0.5, far: 220 }}
        gl={{ antialias: true, powerPreference: "default" }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          canvas.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setWebglFailed(true);
          });
        }}
      >
        <SceneRig theme={theme} isMobile={isMobile} />
      </Canvas>
    </div>
  );
}
