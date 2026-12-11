/**
 * A theme pack: everything that makes a party feel like one theme, and
 * nothing about how any game works. An event picks one with
 * `events.theme_key`; games read their words and colours from it.
 *
 * Add a theme by writing a pack and registering it in `index.ts`. A pack
 * is code, not database rows, because it will grow sprites, fonts and
 * sounds that need a developer anyway.
 */
export type ThemePack = {
  key: string;
  /** What the host sees in the theme picker. */
  label: string;
  copy: ThemeCopy;
  /**
   * CSS custom properties that override the defaults in `globals.css`,
   * for example `{ '--rust': '#1d4ed8' }`.
   */
  tokens: Record<`--${string}`, string>;
  /** How the camera frame is dressed when a guest takes their photo. */
  camera: {
    /** Draw a police line-up: a height chart and an example to copy. */
    lineup: boolean;
  };
  /** How the "who's going" wall is dressed. */
  roster: {
    /** Draw bars across each photo. */
    bars: boolean;
    /** Label on an empty slot: "Vacant". */
    vacantLabel: string;
    /** Label on the newest row, or null for no row labels: "Fresh meat". */
    newestRowLabel: string | null;
    /** Prefix for older rows, numbered from 1: "Level". */
    rowLabel: string | null;
  };
  /**
   * A stylesheet (and the fonts it needs) that dresses the app's
   * ordinary components in this theme's art. Served from `public/`.
   * Screen only: printed cards stay plain.
   */
  skin?: {
    href: string;
    fonts?: string;
    /**
     * A second, small stylesheet that dresses one party's card where
     * parties of different themes are listed together. The skin itself
     * can't be used there: it styles the whole page. Every rule in it
     * starts with `.party-card[data-party-theme='<key>']`.
     */
    card?: string;
  };
  /**
   * This theme's own versions of the TV's sound cues. Optional, and
   * any cue left out plays the default. See `src/lib/sounds.ts`.
   */
  sounds?: import('../lib/sounds').SoundSet;
  /**
   * What this theme calls things only games talk about. Optional: a
   * game falls back to its own neutral word for anything left out.
   */
  gameWords?: {
    /** Where teams spend: "the commissary". Lower case, with its article. */
    shop?: string;
  };
  /** Default name for the nth group (0-based) when an event is created. */
  groupName: (index: number) => string;
};

/**
 * The structural nouns the app itself uses. Not the party's own flavour
 * text (theme_title and theme_blurb, written per event): what to call
 * the host, a photo, a small group, an attendee's number.
 *
 * Plain strings only, so the whole object can be passed to client
 * components.
 */
export type ThemeCopy = {
  /** Small label in the top bar: "Dept. of Corrections". */
  deptLabel: string;
  /** "Warden". */
  hostTitle: string;
  /** The host mid-sentence: "the Warden", "the host". */
  hostRef: string;
  /** "Warden's console". */
  hostConsoleLabel: string;
  /** "Inmate". */
  attendeeNoun: string;
  /** Printed before an attendee's number: "Inmate 4012". */
  attendeeIdLabel: string;
  /** "Mugshot". */
  photoNoun: string;
  photoNounPlural: string;
  /** "Block". */
  groupNoun: string;
  /** "Cell blocks". */
  groupNounPlural: string;
  /** Label for a group's one-line flavour text: "The charge". */
  groupFlavourLabel: string;
  /** Stamp on a finished signup: "Booked". */
  bookedLabel: string;
  /** Finishes "You're …" and "Sam …": "booked in". */
  bookedPhrase: string;
  /** Stamp on a declined invite: "Excused". */
  declinedLabel: string;
  /** Top-bar note on a declined invite: "Released without charge". */
  declinedNote: string;
  /** "Intake". */
  intakeLabel: string;
  /** "Intake desk". */
  checkinLabel: string;
  /** The yes button on an invite: "Report for intake". */
  rsvpYesLabel: string;
  /** Label on the name field: "Name on your paperwork". */
  nameFieldLabel: string;
  /** Link to a finished signup: "See your paperwork". */
  seeBookingLabel: string;
  /** Small line above the party's name on an invite: "Notice of detainment". */
  inviteEyebrow: string;
  /** Top-bar tag on an invite: "Form 1-A". */
  inviteTagLabel: string;
  /** Printed before the attendee's number on a finished signup: "File". */
  fileLabel: string;
  /** Top bar of a finished signup: "Intake complete". */
  intakeDoneLabel: string;
  /** Heading of the page that asks what you're bringing: "Mess hall duty". */
  potluckTitle: string;
};
