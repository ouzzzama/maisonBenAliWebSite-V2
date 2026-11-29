"use client";

import { Card } from "@/components/ui/card";
import { formatMAD } from "@/lib/utils";

/* Palette de l'anneau, sur fond orange. */
const SEGMENTS = ["#122b43", "#ffffff", "#15483d", "#ffd9c2", "#ef453b", "#0c2136"];
/* Segment tramé (hachures), comme sur la référence. */
const HATCHED = 2;

const SIZE = 208;
const RADIUS = 76;
const THICKNESS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
/* Part minimum d'un secteur : 1 % du cercle, comme un point sur l'anneau. */
const MIN_SHARE = 0.01;
/* Au-delà, le secteur est assez large pour des bouts arrondis sans se chevaucher. */
const ROUND_FROM = 0.075;

/**
 * Anneau « répartition circulaire » : chaque secteur vaut son pourcentage exact
 * du cercle ; un secteur sous 1 % est ramené à 1 % (le minimum lisible) et les
 * autres se partagent le reste. Les petits secteurs ont des bouts droits, les
 * grands des bouts arrondis, pour qu'aucun trait ne se superpose à son voisin.
 */
export function StreamsChart({ data }: { data: { name: string; value: number }[] }) {
  const total = data.reduce((sum, entry) => sum + Math.max(0, entry.value), 0) || 1;

  /* Part brute de chaque secteur. */
  const raw = data.map((entry) => Math.max(0, entry.value) / total);
  const smallCount = raw.filter((share) => share > 0 && share < MIN_SHARE).length;
  const restSum = raw.reduce((sum, share) => sum + (share >= MIN_SHARE ? share : 0), 0);
  /* Les petits secteurs prennent 1 % chacun ; le reste est réparti au prorata. */
  const restScale = restSum > 0 ? Math.max(0, 1 - smallCount * MIN_SHARE) / restSum : 0;

  let cursor = 0;
  const arcs = data.map((entry, index) => {
    const share = raw[index];
    const display = share <= 0 ? 0 : share < MIN_SHARE ? MIN_SHARE : share * restScale;
    const full = display * CIRCUMFERENCE;
    const rounded = display >= ROUND_FROM;
    /* Un bout arrondi déborde de 13 px de chaque côté : on retire cette longueur
       du trait et on décale son départ d'autant, si bien que l'arc peint occupe
       exactement sa part du cercle, sans mordre sur le secteur voisin. */
    const cap = rounded ? THICKNESS : 0;
    const gap = rounded ? 4 : 2;
    /* Sous 7,5 %, un trait de quelques pixels de long ressemblerait à une
       encoche, pas à un secteur : on le dessine en pastille ronde (longueur
       quasi nulle + bouts arrondis = un cercle de l'épaisseur de l'anneau),
       centrée sur sa part du cercle. */
    const dot = display > 0 && !rounded;
    /* Chaque secteur est posé par rotation, jamais par décalage de motif :
       un dashoffset négatif ferait réapparaître un morceau de trait au début
       du cercle, par-dessus le secteur suivant. */
    const arc = {
      ...entry,
      index,
      display,
      rounded,
      dot,
      visible: display > 0,
      length: dot ? 0.01 : Math.max(0.8, full - cap - gap),
      angle:
        ((cursor + (dot ? full / 2 : cap / 2)) / CIRCUMFERENCE) * 360,
    };
    cursor += full;
    return arc;
  });

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="h-[188px] w-[188px]"
        role="img"
        aria-label="Répartition des revenus par activité"
      >
        <defs>
          <pattern
            id="streams-hatch"
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line x1="0" y1="0" x2="0" y2="7" stroke="#122b43" strokeWidth="3" />
          </pattern>
        </defs>
        <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
          {arcs
            .filter((arc) => arc.visible)
            /* les pastilles sont dessinées en dernier : une pastille de 1 %
               déborde forcément sur ses voisins, on la garde donc visible */
            .sort((a, b) => Number(a.dot) - Number(b.dot))
            .map((arc) => (
              <circle
                key={arc.name}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                fill="none"
                stroke={
                  arc.index === HATCHED && arc.rounded
                    ? "url(#streams-hatch)"
                    : SEGMENTS[arc.index % SEGMENTS.length]
                }
                strokeWidth={THICKNESS}
                strokeLinecap={arc.dot ? "round" : "butt"}
                strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                transform={`rotate(${arc.angle} ${SIZE / 2} ${SIZE / 2})`}
              />
            ))}
        </g>
      </svg>

      <ul className="mt-5 grid w-full grid-cols-2 gap-x-4 gap-y-2">
        {/* les activités à 0,00 n'ont pas de secteur sur l'anneau : on ne les
            liste pas non plus */}
        {data
          .map((entry, index) => ({ entry, index }))
          .filter(({ entry }) => Math.max(0, entry.value) > 0)
          .map(({ entry, index }) => (
            <li
              key={entry.name}
              className="flex min-w-0 items-center gap-2 text-[11.5px] text-white/90"
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={
                  index === HATCHED && arcs[index]?.rounded
                    ? {
                        backgroundImage:
                          "repeating-linear-gradient(45deg, #122b43 0 2px, rgba(255,255,255,0.85) 2px 4px)",
                      }
                    : { background: SEGMENTS[index % SEGMENTS.length] }
                }
              />
              <span className="truncate">{entry.name}</span>
              <span className="ml-auto shrink-0 font-semibold text-white">
                {formatMAD(entry.value)}
              </span>
              <span className="w-9 shrink-0 text-right text-[10.5px] text-white/60">
                {arcs[index] ? `${Math.round(arcs[index].display * 1000) / 10} %` : "0 %"}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

/** Carte orange qui porte l'anneau sur le tableau de bord. */
export function StreamsCard({ data }: { data: { name: string; value: number }[] }) {
  return (
    <Card className="overflow-hidden border-0 bg-[radial-gradient(125%_125%_at_15%_0%,#ff8348_0%,#f4632b_42%,#d9431b_100%)] text-white shadow-[0_20px_44px_-26px_rgba(217,67,27,0.85)]">
      <div className="flex items-start justify-between gap-3 px-5 pt-5">
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight text-white">Répartition des revenus</h3>
          <p className="mt-1 text-xs text-white/75">D&apos;après les dossiers du CRM</p>
        </div>
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full border border-white/45 text-[15px] leading-none text-white/85"
        >
          +
        </span>
      </div>
      <div className="px-5 pb-5 pt-4">
        <StreamsChart data={data} />
      </div>
    </Card>
  );
}
