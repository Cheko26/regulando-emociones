import { createContext, useContext } from 'react';

export interface AppShellValue {
  /** Cubre la app al instante con una pantalla neutra (Modo Discreto). */
  enterDiscreet: () => void;
}

export const AppShellContext = createContext<AppShellValue>({
  enterDiscreet: () => undefined,
});

export function useAppShell(): AppShellValue {
  return useContext(AppShellContext);
}
