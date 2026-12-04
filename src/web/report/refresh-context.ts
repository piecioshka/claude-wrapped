import { createContext, useContext } from 'react';

export interface RefreshControl {
  refreshing: boolean;
  /** The last refresh failed, so the story shows older data. */
  failed: boolean;
  refresh: () => void;
}

export const RefreshContext = createContext<RefreshControl>({
  refreshing: false,
  failed: false,
  refresh: () => undefined,
});

export function useRefresh(): RefreshControl {
  return useContext(RefreshContext);
}
