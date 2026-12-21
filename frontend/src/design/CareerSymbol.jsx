import React, { useEffect, useRef } from 'react';
import { careerLineId } from './careerLine';
import { STENCIL, symbolPoints, assignTargets } from './symbols';

const PARTICLES = 1500;
const PARTICLE_SIZE = 5;
const DAMPING = 0.8;
const PUSH_RADIUS = 0.016;
const SWEEP_MS = 3400;
const SWEEP_WIDTH = 0.05;
const FAR_AWAY = -9;

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

const makeParticles = (count) => Array.from({ length: count }, () => ({
  x: Math.random(), y: Math.random(), vx: 0, vy: 0, tx: 0.5, ty: 0.5, pull: 0.035 + Math.random() * 0.05,
}));

/* Particles are moved in place: sixty copies a second of 1500 objects is
   garbage the browser would stop to collect mid-animation. */
const step = (p, pointer) => {
  p.vx = (p.vx + (p.tx - p.x) * p.pull) * DAMPING;
  p.vy = (p.vy + (p.ty - p.y) * p.pull) * DAMPING;
  const dx = p.x - pointer.x;
  const dy = p.y - pointer.y;
  const distance = dx * dx + dy * dy;
  if (distance < PUSH_RADIUS) {
    const force = ((PUSH_RADIUS - distance) * 0.55) / (Math.sqrt(distance) + 0.01);
    p.vx += dx * force;
    p.vy += dy * force;
  }
  p.x += p.vx;
  p.y += p.vy;
};

/**
 * A career drawn in particles that rearrange when the career changes, move
 * out of the cursor's way, and carry a sweep of the career's colour. It is
 * decoration, so it is hidden from screen readers, stops when off screen, and
 * is a still picture for anyone who asks for less motion.
 */
export const CareerSymbol = ({ role, className = '', particles: count = PARTICLES }) => {
  const canvasRef = useRef(null);
  const engine = useRef(null);
  const id = careerLineId(role) || 'mern';

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) return undefined;

    const still = prefersStill();
    const particles = makeParticles(count);
    const pointer = { x: FAR_AWAY, y: FAR_AWAY };
    const started = performance.now();
    let width = 0;
    let frame = 0;
    let visible = true;

    let ink = '#171717';
    let accent = ink;

    // Read once per career, not once per frame.
    const readColours = () => {
      const style = getComputedStyle(canvas);
      ink = style.getPropertyValue('--color-ink').trim() || ink;
      accent = style.getPropertyValue('--line').trim() || ink;
    };
    const draw = (now) => {
      const size = (width / STENCIL) * PARTICLE_SIZE;
      const sweep = (((now - started) / SWEEP_MS) % 1) * 1.7 - 0.35;
      ctx.clearRect(0, 0, width, width);
      particles.forEach((p) => {
        if (!still) step(p, pointer);
        const lit = !still && Math.abs((p.x + 1 - p.y) / 1.35 - sweep) < SWEEP_WIDTH;
        ctx.fillStyle = lit ? accent : ink;
        ctx.fillRect(p.x * width - size / 2, p.y * width - size / 2, size, size);
      });
    };
    const loop = (now) => { if (visible) { draw(now); frame = requestAnimationFrame(loop); } };

    const resize = () => {
      width = canvas.clientWidth;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * ratio;
      canvas.height = width * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (still) draw(started);
    };
    const aim = (next) => {
      readColours();
      assignTargets(symbolPoints(next), particles.length).forEach(([x, y], i) => {
        Object.assign(particles[i], { tx: x, ty: y }, still ? { x, y } : null);
      });
      if (still) draw(started);
    };
    const onMove = (event) => {
      const box = canvas.getBoundingClientRect();
      pointer.x = (event.clientX - box.left) / box.width;
      pointer.y = (event.clientY - box.top) / box.height;
    };
    const onLeave = () => { pointer.x = FAR_AWAY; pointer.y = FAR_AWAY; };

    engine.current = { aim };
    resize();
    if (!still) frame = requestAnimationFrame(loop);
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerleave', onLeave);
    const observer = 'IntersectionObserver' in window && !still
      ? new IntersectionObserver(([entry]) => {
        const was = visible;
        visible = entry.isIntersecting;
        if (!visible || was) return;
        // The old frame may still be waiting; two loops would run at double speed.
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(loop);
      })
      : null;
    observer?.observe(canvas);

    return () => {
      visible = false;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      engine.current = null;
    };
  }, [count]);

  useEffect(() => { engine.current?.aim(id); }, [id, count]);

  return <canvas ref={canvasRef} className={`symbol ${className}`} data-line={careerLineId(role) || undefined} aria-hidden="true" />;
};

export default CareerSymbol;
