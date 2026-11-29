import type Lenis from "lenis";

/** The single smooth-scroll instance (null when reduced motion is on or before mount). */
let instance: Lenis | null = null;

export const setLenis = (l: Lenis | null) => {
  instance = l;
};

/** Pause smooth scrolling (e.g. while a modal is open). */
export const lockScroll = () => {
  instance?.stop();
  document.documentElement.style.overflow = "hidden";
};

export const unlockScroll = () => {
  document.documentElement.style.overflow = "";
  instance?.start();
};

export const scrollToTop = () => {
  if (instance) instance.scrollTo(0, { immediate: true });
  else window.scrollTo({ top: 0 });
};
