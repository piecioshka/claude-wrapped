import type { ReactNode } from 'react';
import type { ArchetypeId } from '../../shared/report.ts';

/** Two-ink drawings on a 400 x 400 sheet; `paper` cuts back to the field. */
const MARKS: Record<ArchetypeId, ReactNode> = {
  // An owl with the moon behind it and a crescent in each eye.
  'night-owl': (
    <>
      <circle className="fill-accent" cx="268" cy="132" r="128" />
      <path
        className="fill-ink"
        d="M62 46L132 92H268L338 46V236A138 138 0 0 1 62 236Z"
      />
      <circle className="fill-paper" cx="137" cy="176" r="58" />
      <circle className="fill-paper" cx="263" cy="176" r="58" />
      <path
        className="fill-ink"
        d="M150 136A42 42 0 1 0 176 190A34 34 0 1 1 150 136ZM276 136A42 42 0 1 0 302 190A34 34 0 1 1 276 136Z"
      />
      <path className="fill-accent" d="M200 206L224 236L200 276L176 236Z" />
      <path
        className="line-paper"
        d="M116 290q14 18 28 0M186 306q14 18 28 0M256 290q14 18 28 0M152 330q14 18 28 0M220 330q14 18 28 0"
      />
      <path className="fill-ink" d="M10 378H390V396H10Z" />
      <path className="line-accent" d="M160 366V386M240 366V386" />
    </>
  ),
  // A bird that beat the sun to the worm.
  'early-bird': (
    <>
      <path className="fill-accent" d="M14 350A186 186 0 0 1 386 350Z" />
      <path className="fill-ink" d="M0 350H400V372H0Z" />
      <path className="line-ink" d="M168 300V352M212 300V352" />
      <path
        className="fill-ink"
        d="M8 118L96 158A112 112 0 1 1 90 254L34 204L64 190Z"
      />
      <path className="fill-ink" d="M276 128L384 158L290 176Z" />
      <path className="fill-ink" d="M288 184L352 196L282 218Z" />
      <path className="line-ink" d="M350 164q22 16 4 34t4 34t-2 30" />
      <circle className="fill-paper" cx="238" cy="150" r="32" />
      <circle className="fill-ink" cx="248" cy="144" r="14" />
      <path
        className="fill-paper"
        d="M84 196C150 180 206 196 226 226C196 284 112 272 84 196Z"
      />
    </>
  ),
  // An octopus: one conductor, many arms at work.
  conductor: (
    <>
      <circle className="fill-accent" cx="200" cy="180" r="158" />
      <path
        className="arms-ink"
        d="M140 216C96 262 34 240 38 168M260 216C304 262 366 240 362 168M150 226C130 306 50 322 22 276M250 226C270 306 350 322 378 276M172 232C176 330 110 366 62 346M228 232C224 330 290 366 338 346M192 236C196 320 186 372 146 384M208 236C204 320 214 372 254 384"
      />
      <path className="line-ink" d="M44 190L10 52M356 190L390 52" />
      <path
        className="fill-ink"
        d="M96 132A104 104 0 0 1 304 132C304 190 276 250 200 250S96 190 96 132Z"
      />
      <circle className="fill-paper" cx="156" cy="140" r="36" />
      <circle className="fill-paper" cx="244" cy="140" r="36" />
      <circle className="fill-ink" cx="164" cy="130" r="15" />
      <circle className="fill-ink" cx="252" cy="130" r="15" />
      <path className="line-paper" d="M180 190q20 18 40 0" />
      <path
        className="fill-paper"
        d="M200 238L162 218V260ZM200 238L238 218V260Z"
      />
    </>
  ),
  // A tortoise in a headband: never fast, always on the way.
  marathoner: (
    <>
      <path
        className="fill-accent"
        d="M0 84H400V116H0ZM0 150H400V182H0ZM0 216H400V248H0Z"
      />
      <path
        className="limb-ink"
        d="M76 290L52 338M112 290L130 338M196 290L178 338M234 290L262 338M248 280L322 190"
      />
      <path className="line-ink" d="M300 124L246 98M300 126L240 132" />
      <circle className="fill-ink" cx="338" cy="152" r="54" />
      <path className="band-paper" d="M280 134L396 112" />
      <circle className="fill-paper" cx="354" cy="158" r="21" />
      <circle className="fill-ink" cx="360" cy="153" r="9" />
      <path className="line-paper" d="M338 188q18 8 36 -4" />
      <path
        className="fill-ink"
        d="M0 300L22 264A134 134 0 0 1 290 264L300 302H30Z"
      />
      <path
        className="line-paper"
        d="M20 264H292M116 188L156 160L196 188V230L156 258L116 230ZM116 230L74 262M196 230L238 262M116 188L60 170M196 188L252 170M156 160V126"
      />
      <path className="fill-ink" d="M0 358H400V376H0Z" />
    </>
  ),
  // A cat in a box, because it had to see inside.
  explorer: (
    <>
      <path className="fill-ink" d="M92 30L150 78H250L308 30V270H92Z" />
      <circle className="fill-paper" cx="152" cy="144" r="42" />
      <circle className="fill-paper" cx="248" cy="144" r="42" />
      <path
        className="fill-ink"
        d="M164 108a14 36 0 0 1 0 72a14 36 0 0 1 0 -72ZM260 108a14 36 0 0 1 0 72a14 36 0 0 1 0 -72Z"
      />
      <path className="fill-accent" d="M182 188H218L200 208Z" />
      <path
        className="line-paper"
        d="M92 190L136 196M92 216L136 212M308 190L264 196M308 216L264 212"
      />
      <path
        className="fill-accent"
        d="M52 236H348V392H52ZM58 236L6 182L34 158L106 236ZM342 236L394 182L366 158L294 236Z"
      />
      <path
        className="fill-ink"
        d="M106 222H162V262A28 28 0 0 1 106 262ZM238 222H294V262A28 28 0 0 1 238 262Z"
      />
      <path
        className="line-paper"
        d="M126 264V288M144 264V288M258 264V288M274 264V288M284 374V330M270 344L284 328L298 344M318 374V330M304 344L318 328L332 344M262 376H340"
      />
    </>
  ),
};

export function ArchetypeMark({ id }: { id: ArchetypeId }) {
  return (
    <svg className="mark print" viewBox="0 0 400 400" aria-hidden="true">
      {MARKS[id]}
    </svg>
  );
}
