'use client';

import { Component, type ReactNode, type RefObject } from 'react';
import { gleite, misseOrte, type Orte, wenigBewegung } from './useWandern';

type Eigenschaften = {
  kasten: RefObject<HTMLElement | null>;
  /** Wechselt dieser Wert, gleiten die Reihen (`data-wandert`) von ihrem alten an den neuen Platz */
  anlass: string;
  /** Vor dem Gleiten, z. B. um nachzuscrollen. Rückgabe: um wie viele Pixel die Seite dabei scrollte. */
  vorher?: (orte: Orte) => number;
  children?: ReactNode;
};

/**
 * Wie `useWandern`, aber ohne `merke` im Ereignis: für Änderungen, die von außen kommen (Seitenwechsel, geöffnetes Fach, neue
 * Reihenfolge vom Server). Eine Klasse, weil nur `getSnapshotBeforeUpdate` die Orte unmittelbar vor der Änderung kennt.
 */
export class Wandern extends Component<Eigenschaften> {
  getSnapshotBeforeUpdate(alt: Eigenschaften): Orte | null {
    const k = this.props.kasten.current;
    return k && alt.anlass !== this.props.anlass ? misseOrte(k) : null;
  }
  componentDidUpdate(_alt: Eigenschaften, _zustand: unknown, orte: Orte | null) {
    const k = this.props.kasten.current;
    if (!k || !orte) return;
    const versatz = this.props.vorher?.(orte) ?? 0;
    if (!wenigBewegung()) gleite(k, { orte, oben: null }, versatz);
  }
  render() {
    return this.props.children;
  }
}
