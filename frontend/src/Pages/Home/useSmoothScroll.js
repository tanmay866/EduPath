import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

/**
 * Glides the mouse wheel while the landing page is open. Touch keeps the
 * phone's own scrolling, and reduced motion turns it off.
 *
 * Returns a way to scroll to an element. Everything on the page should use it:
 * the browser's own smooth scroll and this one would pull against each other.
 */
export const useSmoothScroll = () => {
  const scroll = useRef(null);

  useEffect(() => {
    if (!window.matchMedia || !window.ResizeObserver) return undefined;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      scroll.current?.destroy();
      scroll.current = null;
    };
    const sync = () => {
      stop();
      if (reduced.matches) return;
      scroll.current = new Lenis({
        autoRaf: true,
        anchors: true,
        stopInertiaOnNavigate: true,
        lerp: 0.1,
        syncTouch: false,
      });
    };
    sync();
    reduced.addEventListener('change', sync);
    return () => {
      reduced.removeEventListener('change', sync);
      stop();
    };
  }, []);

  return useCallback((element) => {
    if (scroll.current) scroll.current.scrollTo(element);
    else element.scrollIntoView();
  }, []);
};
