"use client";

import * as React from "react";

/**
 * Sur mobile, les formulaires ne s'ouvrent plus dans une feuille séparée :
 * le panneau orange du dock se transforme en formulaire. Le dock publie ici la
 * zone où le formulaire doit être rendu, le panneau du CRM (Dialog) y monte son
 * contenu via un portail.
 *
 * Hors du dock (desktop), `host` reste nul : le Dialog garde son panneau latéral.
 */
type DockFormValue = {
  host: HTMLElement | null;
  setHost: (element: HTMLElement | null) => void;
  active: boolean;
  setActive: (value: boolean) => void;
  /** vrai dès qu'un DockFormProvider est monté (pages du back-office) */
  hasProvider: boolean;
};

const DockFormContext = React.createContext<DockFormValue>({
  host: null,
  setHost: () => {},
  active: false,
  setActive: () => {},
  hasProvider: false,
});

export function DockFormProvider({ children }: { children: React.ReactNode }) {
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const [active, setActive] = React.useState(false);
  const value = React.useMemo(
    () => ({ host, setHost, active, setActive, hasProvider: true }),
    [host, active]
  );
  return <DockFormContext.Provider value={value}>{children}</DockFormContext.Provider>;
}

export function useDockForm() {
  return React.useContext(DockFormContext);
}
