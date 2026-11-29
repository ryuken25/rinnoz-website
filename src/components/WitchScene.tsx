'use client';

import { useEffect, useRef } from 'react';

/**
 * Hero backdrop: drifting fireflies / embers and a slowly turning spell circle,
 * drawn with Three.js on a single canvas.
 *
 * Built to stay out of the way:
 * - `three` is imported dynamically after the page is idle, so it never blocks
 *   first paint or the hero text (the CSS starfield in `Decor` is the fallback).
 * - Skipped entirely for `prefers-reduced-motion`, `Save-Data`, or no WebGL.
 * - Renders only while the hero is on screen and the tab is visible.
 * - Pixel ratio is capped (1.5 desktop / 1.25 mobile) and particle count scales
 *   with viewport width.
 * - Everything is disposed on unmount.
 */
export function WitchScene({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
    if (reduce || nav.connection?.saveData) return;
    // Phones and low-end machines keep the CSS starfield only: three.js is a
    // ~170 KB download plus a WebGL context that competes with scrolling on a
    // mobile GPU, for an effect that is mostly hidden behind the hero card on
    // a narrow screen.
    const phone = window.matchMedia('(max-width: 767px)').matches || (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024);
    const weak = (nav.deviceMemory !== undefined && nav.deviceMemory < 4) || (navigator.hardwareConcurrency || 8) <= 2;
    if (phone || weak) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    const start = async () => {
      if (disposed) return;
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return;

      const THREE = await import('three');
      if (disposed) return;

      const host = canvas.parentElement as HTMLElement;
      const isLight = () => document.documentElement.getAttribute('data-theme') === 'light';
      const small = () => window.innerWidth < 768;

      let renderer: import('three').WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
      } catch {
        return;
      }
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
      camera.position.set(0, 0, 14);

      // ── fireflies ──────────────────────────────────────────────────────────
      const COUNT = small() ? 160 : window.innerWidth < 1280 ? 280 : 380;
      const positions = new Float32Array(COUNT * 3);
      const seeds = new Float32Array(COUNT);
      const sizes = new Float32Array(COUNT);
      const tints = new Float32Array(COUNT * 3);
      const palette = [new THREE.Color('#F3D9A4'), new THREE.Color('#B79BFF'), new THREE.Color('#8FE3C8'), new THREE.Color('#E3B76A')];
      for (let i = 0; i < COUNT; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 30;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 10;
        seeds[i] = Math.random() * 100;
        sizes[i] = 0.6 + Math.random() * 1.8;
        const c = palette[i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : i % 2 === 0 ? 3 : 0];
        tints.set([c.r, c.g, c.b], i * 3);
      }
      const flyGeo = new THREE.BufferGeometry();
      flyGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      flyGeo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
      flyGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      flyGeo.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));

      const flyMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixel: { value: 1 },
          uAlpha: { value: 1 },
        },
        vertexShader: /* glsl */ `
          uniform float uTime; uniform float uPixel;
          attribute float aSeed; attribute float aSize; attribute vec3 aTint;
          varying vec3 vTint; varying float vBlink;
          void main(){
            vec3 p = position;
            float t = uTime * 0.25 + aSeed;
            p.y = mod(p.y + uTime * (0.18 + fract(aSeed) * 0.35) + 9.0, 18.0) - 9.0;
            p.x += sin(t * 1.3) * 0.6 + sin(t * 0.37) * 0.9;
            p.z += cos(t * 0.9) * 0.4;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            vBlink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (0.8 + fract(aSeed * 3.1)) + aSeed * 6.0), 2.0);
            vTint = aTint;
            gl_PointSize = aSize * uPixel * (34.0 / -mv.z);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uAlpha; varying vec3 vTint; varying float vBlink;
          void main(){
            float d = length(gl_PointCoord - 0.5);
            float core = smoothstep(0.5, 0.0, d);
            float a = pow(core, 2.2) * vBlink * uAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(vTint * (0.6 + core), a);
          }`,
      });
      const flies = new THREE.Points(flyGeo, flyMat);
      scene.add(flies);

      // ── spell circle ───────────────────────────────────────────────────────
      const circle = new THREE.Group();
      const lineMat = new THREE.LineBasicMaterial({ color: '#E3B76A', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
      const faintMat = new THREE.LineBasicMaterial({ color: '#B79BFF', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
      const geos: import('three').BufferGeometry[] = [];

      const ring = (r: number, mat: import('three').LineBasicMaterial, seg = 160) => {
        const pts: import('three').Vector3[] = [];
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
        }
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        geos.push(g);
        return new THREE.Line(g, mat);
      };
      const polygram = (r: number, points: number, step: number, mat: import('three').LineBasicMaterial) => {
        const pts: import('three').Vector3[] = [];
        for (let i = 0; i <= points; i++) {
          const a = ((i * step) / points) * Math.PI * 2 + Math.PI / 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
        }
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        geos.push(g);
        return new THREE.Line(g, mat);
      };
      const ticks = (r: number, n: number, len: number, mat: import('three').LineBasicMaterial) => {
        const pts: import('three').Vector3[] = [];
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const l = i % 4 === 0 ? len * 2 : len;
          pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
          pts.push(new THREE.Vector3(Math.cos(a) * (r + l), Math.sin(a) * (r + l), 0));
        }
        const g = new THREE.BufferGeometry().setFromPoints(pts);
        geos.push(g);
        return new THREE.LineSegments(g, mat);
      };

      const outer = new THREE.Group();
      outer.add(ring(5.2, lineMat), ring(4.95, faintMat), ticks(5.2, 72, 0.12, lineMat));
      const middle = new THREE.Group();
      middle.add(ring(3.9, lineMat), polygram(3.9, 7, 3, faintMat), polygram(3.9, 5, 2, lineMat));
      const inner = new THREE.Group();
      inner.add(ring(1.6, lineMat), ring(1.45, faintMat), ticks(1.6, 24, 0.1, faintMat));
      // small orbiting "planets" on the outer ring
      const dotGeo = new THREE.SphereGeometry(0.07, 8, 8);
      geos.push(dotGeo);
      const dotMat = new THREE.MeshBasicMaterial({ color: '#F3D9A4' });
      for (let i = 0; i < 6; i++) {
        const d = new THREE.Mesh(dotGeo, dotMat);
        const a = (i / 6) * Math.PI * 2;
        d.position.set(Math.cos(a) * 4.45, Math.sin(a) * 4.45, 0);
        outer.add(d);
      }
      circle.add(outer, middle, inner);
      circle.rotation.x = -0.95;
      scene.add(circle);

      // ── sizing ─────────────────────────────────────────────────────────────
      const resize = () => {
        const w = host.clientWidth || window.innerWidth;
        const h = host.clientHeight || window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, small() ? 1.25 : 1.5);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        flyMat.uniforms.uPixel.value = dpr;
        // Circle sits behind the artwork on desktop, centred under the title on phones.
        if (w >= 1024) {
          circle.position.set(4.6, -0.6, -2);
          circle.scale.setScalar(1);
        } else {
          circle.position.set(0, -3.2, -3);
          circle.scale.setScalar(w < 640 ? 0.85 : 1);
        }
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      // ── pointer / tilt parallax ────────────────────────────────────────────
      const target = { x: 0, y: 0 };
      const onPointer = (e: PointerEvent) => {
        target.x = (e.clientX / window.innerWidth - 0.5) * 2;
        target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', onPointer, { passive: true });

      // ── loop, paused offscreen / hidden ────────────────────────────────────
      let visible = true;
      let raf = 0;
      let last = performance.now();
      let time = 0;
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf && !document.hidden) loop(performance.now());
      });
      io.observe(host);
      const onVis = () => {
        if (!document.hidden && visible && !raf) {
          last = performance.now();
          loop(last);
        }
      };
      document.addEventListener('visibilitychange', onVis);

      const loop = (now: number) => {
        raf = 0;
        if (!visible || document.hidden || disposed) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        time += dt;

        const light = isLight();
        flyMat.blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
        flyMat.uniforms.uAlpha.value = light ? 0.55 : 1;
        lineMat.opacity = light ? 0.35 : 0.55;
        faintMat.opacity = light ? 0.22 : 0.35;
        lineMat.color.set(light ? '#9A6A1C' : '#E3B76A');
        faintMat.color.set(light ? '#6B45B8' : '#B79BFF');
        dotMat.color.set(light ? '#9A6A1C' : '#F3D9A4');

        // scroll: circle sinks and fades as the hero leaves
        const rect = host.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));

        flyMat.uniforms.uTime.value = time;
        outer.rotation.z += dt * 0.06;
        middle.rotation.z -= dt * 0.1;
        inner.rotation.z += dt * 0.22;
        circle.rotation.x = -0.95 + Math.sin(time * 0.3) * 0.05 + progress * 0.5;
        lineMat.opacity *= 1 - progress * 0.8;
        faintMat.opacity *= 1 - progress * 0.8;

        camera.position.x += (target.x * 0.8 - camera.position.x) * 0.04;
        camera.position.y += (-target.y * 0.5 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      };
      loop(performance.now());
      canvas.classList.add('is-on');

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('visibilitychange', onVis);
        geos.forEach((g) => g.dispose());
        flyGeo.dispose();
        flyMat.dispose();
        lineMat.dispose();
        faintMat.dispose();
        dotMat.dispose();
        renderer.dispose();
      };
    };

    // Safari < 16.4 has no requestIdleCallback.
    const hasIdle = typeof window.requestIdleCallback === 'function';
    const idleId = hasIdle
      ? window.requestIdleCallback(() => void start(), { timeout: 1500 })
      : window.setTimeout(() => void start(), 400);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
      cleanup?.();
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`witch-canvas ${className}`} />;
}
