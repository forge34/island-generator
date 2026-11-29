import { useCallback, useEffect, useState, type RefObject } from 'react';

export interface FullscreenController {
  isFullscreen: boolean;
  supported: boolean;
  enter: () => void;
  exit: () => void;
  toggle: () => void;
}

function isFormField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT';
}

/**
 * Fullscreen control for the 3D viewport.
 *
 * Uses the native Fullscreen API where available and falls back to a CSS
 * fixed-overlay state (useful in browsers/headless environments without it).
 * `F` toggles and leaving the 3D view exits automatically.
 */
export function useFullscreen(
  targetRef: RefObject<HTMLElement | null>,
  enabled: boolean,
): FullscreenController {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      const element = document.fullscreenElement;
      const target = targetRef.current;
      setIsFullscreen(!!element && !!target && (element === target || element.contains(target)));
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [targetRef]);

  const enter = useCallback(() => {
    const element = targetRef.current;
    if (!element) return;
    if (element.requestFullscreen) {
      void element.requestFullscreen().catch(() => setIsFullscreen(true));
    } else {
      setIsFullscreen(true);
    }
  }, [targetRef]);

  const exit = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    setIsFullscreen(false);
  }, []);

  const toggle = useCallback(() => {
    if (isFullscreen) exit();
    else enter();
  }, [isFullscreen, enter, exit]);

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'KeyF' || event.repeat || isFormField(event.target)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, toggle]);

  useEffect(() => {
    if (!enabled && isFullscreen) exit();
  }, [enabled, isFullscreen, exit]);

  return {
    isFullscreen,
    supported: typeof document !== 'undefined' && !!document.documentElement.requestFullscreen,
    enter,
    exit,
    toggle,
  };
}
