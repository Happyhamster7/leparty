import type { ThemePack } from './types';

/** The reindeer, in the order the poem calls them, then enough extras for a full house. */
const SLEIGHS = ['Dasher', 'Dancer', 'Prancer', 'Vixen', 'Comet', 'Cupid', 'Donner', 'Blitzen', 'Rudolph', 'Frosty', 'Jingle', 'Tinsel'];

/**
 * Christmas: the North Pole for words, and a snowy look made entirely
 * in CSS (pine green, berry red, gold, falling snow, candy-cane trim).
 * The stylesheet is in `public/themes/christmas`; it needs no images.
 */
export const CHRISTMAS: ThemePack = {
  key: 'christmas',
  label: 'Christmas',
  copy: {
    deptLabel: 'North Pole',
    hostTitle: 'Santa',
    hostRef: 'Santa',
    hostConsoleLabel: 'Santa’s console',
    attendeeNoun: 'Elf',
    attendeeIdLabel: 'Elf no.',
    photoNoun: 'Portrait',
    photoNounPlural: 'Portraits',
    groupNoun: 'Sleigh',
    groupNounPlural: 'Sleighs',
    groupFlavourLabel: 'Christmas wish',
    bookedLabel: 'On the list',
    bookedPhrase: 'on the nice list',
    declinedLabel: 'Sends regrets',
    declinedNote: 'Maybe next Christmas',
    intakeLabel: 'The list',
    checkinLabel: 'Workshop door',
    rsvpYesLabel: 'Put me on the list',
    nameFieldLabel: 'Name on your stocking',
    seeBookingLabel: 'See your stocking',
    inviteEyebrow: 'A letter from the North Pole',
    inviteTagLabel: 'Special delivery',
    fileLabel: 'Elf no.',
    intakeDoneLabel: 'You’re on the list',
    potluckTitle: 'The Christmas feast',
  },
  // Pine ink on snow, with berry red as the one accent.
  tokens: {
    '--paper': '#f6f8f4',
    '--card': '#ffffff',
    '--ink': '#12302a',
    '--ink-soft': '#1f4a3f',
    '--muted': '#44584f',
    '--muted-2': '#51655c',
    '--line': '#c3d2c6',
    '--line-soft': '#dde8de',
    '--fill': '#e4eee4',
    '--rust': '#b3202a',
    '--rust-dark': '#8a1620',
  },
  skin: {
    href: '/themes/christmas/skin.css',
    card: '/themes/christmas/card.css',
    fonts: 'https://fonts.googleapis.com/css2?family=Mountains+of+Christmas:wght@700&display=swap',
  },
  camera: { lineup: false },
  roster: { bars: false, vacantLabel: 'Open', newestRowLabel: 'Just arrived', rowLabel: 'Row' },
  // Sleigh bells: bright sine tones, high and quick.
  sounds: {
    start: { wave: 'sine', notes: [[659, 110], [659, 110], [659, 220], [659, 110], [659, 110], [659, 220]] },
    reveal: { wave: 'sine', notes: [[1047, 80], [1319, 80], [1568, 240]] },
    open: { wave: 'sine', notes: [[784, 90], [988, 90], [1175, 90], [1568, 220]] },
    drinks: { wave: 'triangle', notes: [[659, 130], [784, 130], [523, 320]] },
    alarm: { wave: 'triangle', notes: [[392, 180], [330, 180], [262, 420]] },
    win: { wave: 'sine', notes: [[659, 110], [784, 110], [523, 110], [587, 110], [659, 440]] },
  },
  gameWords: { shop: 'the Christmas market' },
  groupName: (i) => (i < SLEIGHS.length ? SLEIGHS[i] : `Sleigh ${i + 1}`),
};
