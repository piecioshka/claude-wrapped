import { useState } from 'react';

export const PROJECTS_STORAGE_KEY = 'claude-wrapped:projects';

function readShown(): boolean {
  try {
    return localStorage.getItem(PROJECTS_STORAGE_KEY) === 'shown';
  } catch {
    return false;
  }
}

/** Project names stay hidden until the person shows them, and the choice stays. */
export function useProjectNames(): [boolean, () => void] {
  const [shown, setShown] = useState(readShown);
  const toggle = () => {
    const next = !shown;
    setShown(next);
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, next ? 'shown' : 'hidden');
    } catch {
      // Private windows may refuse to store; the switch still works for now.
    }
  };
  return [shown, toggle];
}
