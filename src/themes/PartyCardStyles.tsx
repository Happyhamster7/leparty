import { Fragment } from 'react';
import type { ThemePack } from './types';

/**
 * Loads the card stylesheet (and its font) of every theme in a list of
 * parties, once each. A theme with no card sheet still gets its
 * colours, which the card carries itself (`themeVars`).
 */
export default function PartyCardStyles({ packs }: { packs: ThemePack[] }) {
  const dressed = [...new Map(packs.map((p) => [p.key, p])).values()].filter((p) => p.skin?.card);
  return (
    <>
      {dressed.map((p) => (
        <Fragment key={p.key}>
          {p.skin?.fonts ? <link rel="stylesheet" href={p.skin.fonts} /> : null}
          <link rel="stylesheet" href={p.skin!.card} media="screen" />
        </Fragment>
      ))}
    </>
  );
}
