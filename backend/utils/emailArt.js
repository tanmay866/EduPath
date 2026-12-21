/**
 * The drawings at the top of each email: the app's square-built symbols and
 * bar-per-week strip, as table cells so they need no images and no SVG.
 */
import { COLOR, FONT_MONO, fill } from './emailLayout.js';

/** `#` ink, `o` accent, `.` nothing. */
const SYMBOLS = {
  flag: ['..#ooooo..', '..#oooooo.', '..#ooooo..', '..#.......', '..#.......', '..#.......', '#######...'],
  lock: ['..#####..', '.#.....#.', '.#.....#.', '#########', '####o####', '####o####', '#########'],
  key: ['.####......', '##..##.....', '##..#######', '##..##..o.o', '.####...o.o'],
  shield: ['#########', '#.......#', '#......o#', '#.o...o.#', '.#.o.o.#.', '..#.o.#..', '....#....'],
  gone: ['###.##.o.o.', '#######.o..', '###.##.o..o', '####.#..o..', '##.###.o.o.', '###.#.o...o'],
  envelope: ['###########', '##.......##', '#.#.....#.#', '#..#...#..#', '#...ooo...#', '#.........#', '###########'],
};

const EMPTY = 'style="font-size:0;line-height:0;"';

export const pixelArt = (name, accent = 'green') => {
  const rows = SYMBOLS[name]
    .map((row) => {
      const cells = [...row]
        .map((c) => {
          const attributes = c === '.' ? EMPTY : fill(c === 'o' ? accent : 'ink', 'font-size:0;line-height:0;');
          return `<td width="7" height="7" ${attributes}></td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return `<table role="presentation" cellpadding="0" cellspacing="1" border="0">${rows}</table>`;
};

/** Beyond this the bars are thinner than the gaps between them on a phone. */
const MAX_BARS = 52;
const BAR_HEIGHT = 36;
const CURRENT_HEIGHT = 50;

const caption = (text, align) =>
  `<td align="${align}" class="ep-text-text3" style="padding-top:10px;font-family:${FONT_MONO};font-size:12px;color:${COLOR.text3};">${text}</td>`;

/**
 * One bar per week: finished, this one (taller, in the career colour) and the
 * ones ahead. A longer plan is scaled down to MAX_BARS. Returns nothing when
 * the plan length is unknown.
 */
export const weekStrip = ({ total, current, accent = 'ink' }) => {
  if (!Number.isInteger(total) || total < 1) return '';
  const count = Math.min(total, MAX_BARS);
  const marker = Math.ceil((current * count) / total);
  const bars = Array.from({ length: count }, (_, i) => {
    const bar = i + 1;
    const state = bar < marker ? 'done' : bar === marker ? 'now' : 'ahead';
    const colour = { done: 'ink', now: accent, ahead: 'barEmpty' }[state];
    const height = state === 'now' ? CURRENT_HEIGHT : BAR_HEIGHT;
    return `<td valign="bottom"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td data-week="${state}" height="${height}" ${fill(colour, `height:${height}px;border-radius:2px;font-size:0;line-height:0;`)}>&nbsp;</td></tr></table></td>`;
  }).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="2" border="0"><tr>${bars}</tr></table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${caption('Week 1', 'left')}${caption(`Week ${total}`, 'right')}</tr></table>`;
};
