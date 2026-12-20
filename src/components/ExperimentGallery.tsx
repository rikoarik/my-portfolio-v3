import { usePortfolio } from '../content/portfolio';
import { ArrowLeft, ArrowRight } from '@phosphor-icons/react';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import ProjectCard from './ProjectCard';
import { useReducedMotion } from './UI';

export default function ExperimentGallery() {
  const { experiments } = usePortfolio();
  const track = useRef<HTMLUListElement>(null);
  const gesture = useRef<{ x: number; left: number; pointer: number; moved: boolean } | null>(null);
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const count = experiments.length;

  function move(next: number) {
    const rail = track.current;
    const child = rail?.children[Math.max(0, Math.min(count - 1, next))] as HTMLElement | undefined;
    if (rail && child) {
      rail.scrollTo({ left: child.offsetLeft - (rail.clientWidth - child.offsetWidth) / 2, behavior: reduced ? 'instant' : 'smooth' });
    }
  }

  function onScroll() {
    const rail = track.current;
    if (!rail) return;
    const midpoint = rail.scrollLeft + rail.clientWidth / 2;
    const offsets = Array.from(rail.children, child => Math.abs((child as HTMLElement).offsetLeft + child.clientWidth / 2 - midpoint));
    setIndex(offsets.indexOf(Math.min(...offsets)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[event.key as 'ArrowLeft'];
    move(target);
  }

  function onPointerDown(event: PointerEvent<HTMLUListElement>) {
    if (reduced || event.pointerType !== 'mouse' || event.button !== 0) return;
    gesture.current = { x: event.clientX, left: event.currentTarget.scrollLeft, pointer: event.pointerId, moved: false };
  }

  function onPointerMove(event: PointerEvent<HTMLUListElement>) {
    const start = gesture.current;
    if (!start || event.pointerId !== start.pointer || !event.buttons) return;
    const distance = event.clientX - start.x;
    if (!start.moved && Math.abs(distance) < 8) return;
    const rail = event.currentTarget;
    if (!start.moved) {
      start.moved = true;
      rail.setPointerCapture(event.pointerId);
      rail.dataset.dragging = 'true';
    }
    rail.scrollLeft = start.left - distance;
  }

  function finish(event: PointerEvent<HTMLUListElement>) {
    const rail = event.currentTarget;
    const moved = gesture.current?.moved;
    delete rail.dataset.dragging;
    gesture.current = null;
    if (moved) move(index);
  }

  return <div className="experiment-gallery" aria-label="Interactive experiment gallery">
    <ul className="experiment-track" ref={track} aria-label="Experiments, use arrow keys or swipe"
      onScroll={onScroll} onKeyDown={onKeyDown} onPointerDown={onPointerDown} onPointerMove={onPointerMove}
      onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} onDragStart={event => event.preventDefault()}>
      {experiments.map((project, position) => <li key={project.slug} data-active={position === index}><ProjectCard project={project} heading="h2" eager={position === 0} /></li>)}
    </ul>
    <div className="experiment-controls">
      <button className="icon-button" type="button" aria-label="Previous experiment" disabled={index <= 0} onClick={() => move(index - 1)}><ArrowLeft size={22} /></button>
      <p aria-live="polite">{index + 1} of {count}</p>
      <button className="icon-button" type="button" aria-label="Next experiment" disabled={index >= count - 1} onClick={() => move(index + 1)}><ArrowRight size={22} /></button>
    </div>
  </div>;
}
