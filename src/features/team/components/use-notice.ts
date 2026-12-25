import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from "react";

/** How long somebody looks at whoever arrives or taps on them. */
const LOOK_MS = 1500;

/** Those who come into view together look up one after the other. */
const TURN_MS = 130;
const ROW = 5;

const pageLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === "complete") resolve();
    else window.addEventListener("load", () => resolve(), { once: true });
  });

async function fetchPicture(src: string) {
  const picture = new Image();
  picture.src = src;
  await picture.decode();
}

/** Calls back once, when most of the element is on the screen. */
function onceInView(element: Element, arrive: () => void) {
  const view = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      view.disconnect();
      arrive();
    },
    { threshold: 0.7 },
  );
  view.observe(element);
  return () => view.disconnect();
}

/**
 * When a figure looks at the visitor: once on coming into view, under the mouse, and on a tap.
 * `picture` is what the movement needs. Nobody downloads it before the page has loaded.
 * `onLook` runs each time they start to look.
 */
export function useNotice(picture: string, place: number, onLook?: () => void) {
  const ref = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [ready, setReady] = useState(false);
  const [looking, setLooking] = useState(false);

  function look() {
    clearTimeout(timer.current);
    setLooking(true);
    onLook?.();
  }

  function rest() {
    clearTimeout(timer.current);
    setLooking(false);
  }

  function glance() {
    look();
    timer.current = setTimeout(rest, LOOK_MS);
  }

  const greet = useEffectEvent(glance);

  useEffect(() => {
    if (!ref.current) return;
    let gone = false;

    const stopWatching = onceInView(ref.current, async () => {
      try {
        await pageLoaded();
        await fetchPicture(picture);
      } catch {
        return; // Without the picture they stay still.
      }
      if (gone) return;
      setReady(true);

      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer.current = setTimeout(() => greet(), TURN_MS * (1 + (place % ROW)));
    });

    return () => {
      gone = true;
      stopWatching();
      clearTimeout(timer.current);
    };
  }, [picture, place]);

  const isMouse = (event: PointerEvent) => event.pointerType === "mouse";
  const pointer = {
    onPointerEnter: (event: PointerEvent) => isMouse(event) && look(),
    onPointerLeave: (event: PointerEvent) => isMouse(event) && rest(),
    // A finger that scrolls never lifts here, because the browser cancels it.
    onPointerUp: (event: PointerEvent) => isMouse(event) || glance(),
  };

  return { ready, looking, props: { ref, ...pointer } };
}
