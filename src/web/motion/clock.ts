import { createContext } from 'react';

/**
 * Milliseconds since the slide appeared, when someone else keeps the time.
 * The export sets it to print a slide frame by frame; the story leaves it null.
 */
export const SlideClock = createContext<number | null>(null);
