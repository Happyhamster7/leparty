import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { db, siteUrl } from '@/lib/supabase';
import { isHost } from '@/lib/host';
import { getTheme } from '@/themes';
import { potluckTally } from '@/lib/potluck';
import { formatHeldOn, POTLUCK_CATEGORIES, type EventRow } from '@/lib/types';
import BlocksForm, { type BlockEditRow } from './BlocksForm';
import CopyLink from './CopyLink';
import CopyAll from './CopyAll';
import { MODULES, moduleFor } from '@/modules';
import { sessions } from '@/lib/sessions/server';
import { startGame, endGame } from './gameActions';
import { liveTally, showingPoll } from '@/lib/polls/polls';
import { closeCostumeVote, hideCostumeVote, openCostumeVote } from './pollActions';
import { listClips } from '@/lib/clips/clips';
import { hideClip } from './clipActions';
import { listCohosts } from '@/lib/cohosts';
import { removeCohost } from './cohostActions';
import CohostForm from './CohostForm';

export const dynamic = 'force-dynamic';

type Row = {
  id: string;
  invite_token: string;
  rsvp: 'pending' | 'yes' | 'no';
  potluck_item: string | null;
  potluck_category: string | null;
  dietary_notes: string | null;
  photo_path: string | null;
  inmate_number: number | null;
  signup_completed_at: string | null;
  checked_in_at: string | null;
  person_id: string;
  people: { display_name: string; capacity_band: number | null } | null;
};

export default async function EventPage({ params }: { params: { eventId: string } }) {
  if (!isHost()) redirect('/host');

  const supabase = db();

  const { data: event } = await supabase
    .from('events')
    .select('*')
    .eq('id', params.eventId)
    .maybeSingle();

  if (!event) notFound();
  const ev = event as EventRow;
  const theme = getTheme(ev.theme_key);
  const game = await sessions.store.activeForEvent(params.eventId);
  const poll = await showingPoll(params.eventId);
  const clips = await listClips(params.eventId, { liveOnly: false, limit: 30 });
  const cohosts = await listCohosts(params.eventId);
  const count = poll?.status === 'open' ? await liveTally(poll) : poll?.results ?? null;

  const [{ data: participants }, { data: blocks }, tally, { data: allParts }] =
    await Promise.all([
      supabase
        .from('participants')
        .select(
          'id, invite_token, rsvp, potluck_item, potluck_category, dietary_notes, photo_path, inmate_number, signup_completed_at, checked_in_at, person_id, people(display_name, capacity_band)'
        )
        .eq('event_id', params.eventId)
        .order('created_at', { ascending: true }),
      supabase
        .from('blocks')
        .select('id, name, colour, charge, join_code, in_play')
        .eq('event_id', params.eventId)
        .order('name', { ascending: true }),
      potluckTally(params.eventId),
      supabase.from('participants').select('person_id, block_id'),
    ]);

  const rows = (participants ?? []) as unknown as Row[];
  const base = siteUrl();

  const yes = rows.filter((r) => r.rsvp === 'yes').length;
  const no = rows.filter((r) => r.rsvp === 'no').length;
  const pending = rows.filter((r) => r.rsvp === 'pending').length;
  const complete = rows.filter((r) => r.signup_completed_at).length;
  const photos = rows.filter((r) => r.photo_path).length;

  const attending = rows.filter((r) => r.rsvp === 'yes');
  const capacitySum = attending.reduce((n, r) => n + (r.people?.capacity_band ?? 0), 0);
  const blockCount = ev.config?.block_count ?? 8;
  const perBlock = attending.length > 0 ? capacitySum / blockCount : 0;

  const blockByPerson = new Map<string, string | null>();
  for (const p of (allParts ?? []) as { person_id: string; block_id: string | null }[]) {
    blockByPerson.set(p.person_id, p.block_id);
  }

  const blockRows: BlockEditRow[] = ((blocks ?? []) as {
    id: string;
    name: string;
    colour: string;
    charge: string | null;
    join_code: string;
    in_play: boolean;
  }[]).map((b) => ({
    ...b,
    members: rows.filter((r) => blockByPerson.get(r.person_id) === b.id).length,
  }));

  // Aggregated dietary notes, which is what you actually need while cooking.
  const dietary = rows
    .filter((r) => r.rsvp !== 'no' && r.dietary_notes)
    .map((r) => ({ name: r.people?.display_name ?? 'Unknown', note: r.dietary_notes as string }));

  const allLinks = rows.map(
    (r) => `${r.people?.display_name ?? 'Unknown'}: ${base}/i/${r.invite_token}`
  );

  return (
    <div className="shell shell--wide">
      <div className="topbar">
        <span>{theme.hostConsoleLabel.toUpperCase()}</span>
        <Link href="/host">ALL PARTIES</Link>
      </div>

      <div className="body">
        <p className="eyebrow">{ev.status}</p>
        <h1>{ev.name}</h1>
        <p className="lede">
          {[ev.theme_title, formatHeldOn(ev.held_on, ev.starts_at_label), ev.venue]
            .filter(Boolean)
            .join(' · ')}
        </p>

        <div className="btn-row" style={{ marginBottom: 24 }}>
          <Link className="btn btn--inline" href={`/host/${params.eventId}/checkin`}>
            Check-in desk
          </Link>
          <Link className="btn btn--quiet btn--inline" href={`/host/${params.eventId}/draw`}>
            THE DRAW
          </Link>
          <Link className="btn btn--quiet btn--inline" href={`/host/${params.eventId}/cards`}>
            {theme.groupNoun.toUpperCase()} CARDS
          </Link>
          <Link className="btn btn--quiet btn--inline" href={`/host/${params.eventId}/edit`}>
            EDIT PARTY
          </Link>
        </div>

        <p className="small" style={{ marginTop: -12, marginBottom: 24 }}>
          Screens that aren&rsquo;t yours open with their own link, not your passcode:{' '}
          <CopyLink url={`${base}/tv/${ev.display_token}`} label="COPY TV LINK" />{' '}
          <CopyLink url={`${base}/bar/${ev.bar_token}`} label="COPY BAR LINK" />
        </p>

        <div className="stat-row">
          <div className="stat">
            <p className="label">Coming</p>
            <p className="value">{yes}</p>
          </div>
          <div className="stat">
            <p className="label">No reply</p>
            <p className="value">{pending}</p>
          </div>
          <div className="stat">
            <p className="label">Can&rsquo;t make it</p>
            <p className="value">{no}</p>
          </div>
          <div className="stat">
            <p className="label">Signup done</p>
            <p className="value">{complete}</p>
          </div>
          <div className="stat">
            <p className="label">{theme.photoNounPlural}</p>
            <p className="value">{photos}</p>
          </div>
          <div className="stat">
            <p className="label">Capacity / {theme.groupNoun.toLowerCase()}</p>
            <p className="value">{perBlock.toFixed(1)}</p>
          </div>
        </div>

        <h2>Potluck</h2>
        <div className="box box--quiet">
          {tally.map((t) => (
            <div className="meter-row" key={t.key}>
              <span className="name">{t.label}</span>
              <span className="count">{t.count}</span>
            </div>
          ))}
        </div>

        {dietary.length > 0 ? (
          <>
            <h2>Allergies and won&rsquo;t-eats</h2>
            <div className="box box--quiet">
              {dietary.map((d) => (
                <div className="meter-row" key={d.name}>
                  <span className="name">{d.note}</span>
                  <span className="count">{d.name}</span>
                </div>
              ))}
            </div>
          </>
        ) : null}

        <h2>Guest list</h2>
        <p className="small" style={{ marginBottom: 14 }}>
          Guests add themselves — share{' '}
          <Link href="/signup">{base.replace(/^https?:\/\//, '')}/signup</Link> to let anyone
          create a profile and pick this party from the open list. Remove anyone below who
          shouldn&rsquo;t be on it.
        </p>

        <div style={{ margin: '18px 0 14px' }}>
          <CopyAll lines={allLinks} />
        </div>

        {rows.length > 0 ? (
          <div className="scroller">
            <table className="list">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>No.</th>
                  <th>Cap</th>
                  <th>RSVP</th>
                  <th>Bringing</th>
                  <th>Notes</th>
                  <th>Photo</th>
                  <th>Invite</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const categoryLabel = POTLUCK_CATEGORIES.find(
                    (c) => c.key === r.potluck_category
                  )?.label;
                  return (
                    <tr key={r.id}>
                      <td>
                        <Link href={`/host/${params.eventId}/guest/${r.id}`}>
                          <strong>{r.people?.display_name ?? 'Unknown'}</strong>
                        </Link>
                        <div>
                          {r.checked_in_at ? <span className="pill pill--yes">here</span> : null}{' '}
                          {r.signup_completed_at ? (
                            <span className="pill pill--done">booked</span>
                          ) : null}
                        </div>
                      </td>
                      <td className="tight mono">{r.inmate_number ?? '—'}</td>
                      <td className="tight mono">{r.people?.capacity_band ?? '—'}</td>
                      <td className="tight">
                        <span
                          className={
                            r.rsvp === 'yes'
                              ? 'pill pill--yes'
                              : r.rsvp === 'no'
                                ? 'pill pill--no'
                                : 'pill'
                          }
                        >
                          {r.rsvp}
                        </span>
                      </td>
                      <td>
                        {r.potluck_item ? (
                          <>
                            {r.potluck_item}
                            {categoryLabel ? <div className="small">{categoryLabel}</div> : null}
                          </>
                        ) : (
                          <span className="small">—</span>
                        )}
                      </td>
                      <td className="small">{r.dietary_notes || '—'}</td>
                      <td className="tight">{r.photo_path ? 'yes' : '—'}</td>
                      <td className="tight">
                        <CopyLink url={`${base}/i/${r.invite_token}`} />
                      </td>
                      <td className="tight">
                        <Link
                          className="copy-link"
                          href={`/host/${params.eventId}/guest/${r.id}`}
                          style={{ color: 'var(--muted-2)' }}
                        >
                          EDIT
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="box box--quiet">
            <p style={{ margin: 0 }}>
              Nobody on the list yet. Add names above, then copy every link out in one go.
            </p>
          </div>
        )}

        <h2>Cohosts</h2>
        <p className="small" style={{ marginBottom: 14 }}>
          A cohost gets their own link to a read-only page for this party: who&rsquo;s coming, the
          potluck, allergies and the {theme.groupNounPlural.toLowerCase()}. They can&rsquo;t change
          anything, can&rsquo;t see your other parties, and never need your passcode. Remove one and
          their link stops working.
        </p>
        {cohosts.length > 0 ? (
          <div className="box box--quiet cohost-list">
            {cohosts.map((c) => (
              <div className="cohost-list__row" key={c.id}>
                <strong className="cohost-list__name">{c.name}</strong>
                <CopyLink url={`${base}/cohost/${c.token}`} label="COPY THEIR LINK" />
                <form action={removeCohost.bind(null, params.eventId, c.id)}>
                  <button className="copy-link" type="submit" aria-label={`Remove ${c.name}`}>
                    REMOVE
                  </button>
                </form>
              </div>
            ))}
          </div>
        ) : null}
        <CohostForm eventId={params.eventId} />

        <h2>Games</h2>
        {game ? (
          <div className="box box--quiet" style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px' }}>
              <strong>{moduleFor(game.moduleKey)?.name ?? game.moduleKey}</strong> is running for this
              party. The bar and the TV use the links above; each {theme.groupNoun.toLowerCase()}&rsquo;s
              phone uses its card.
            </p>
            <div className="btn-row" style={{ marginBottom: 12 }}>
              <Link className="btn btn--inline" href={`/host/${params.eventId}/game`}>
                Run the game
              </Link>
            </div>
            <form action={endGame.bind(null, params.eventId, game.id)}>
              <button className="btn btn--quiet btn--inline" type="submit">
                END THIS GAME
              </button>
            </form>
          </div>
        ) : (
          <div style={{ marginBottom: 24 }}>
            <p className="small" style={{ marginBottom: 14 }}>
              A party works with no game at all. Add one to run it on the night; it uses this
              party&rsquo;s {theme.groupNounPlural.toLowerCase()} and takes its words from the theme.
            </p>
            <div className="btn-row">
              {Object.values(MODULES).map((m) => (
                <form key={m.key} action={startGame.bind(null, params.eventId, m.key)}>
                  <button className="btn btn--quiet btn--inline" type="submit">
                    ADD {m.name.toUpperCase()}
                  </button>
                </form>
              ))}
            </div>
          </div>
        )}

        <h2>Costume vote</h2>
        {!poll ? (
          <div style={{ marginBottom: 24 }}>
            <p className="small" style={{ marginBottom: 14 }}>
              Puts a code on the TV. Everyone scans it and picks their three best and three worst costumes on their
              own phone, one vote per phone.{game ? ' When you close it, the best costume’s ' + theme.groupNoun.toLowerCase() + ' scores 10 points and the worst owes a shot.' : ''}
            </p>
            <form action={openCostumeVote.bind(null, params.eventId)}>
              <button className="btn btn--quiet btn--inline" type="submit">
                OPEN THE COSTUME VOTE
              </button>
            </form>
          </div>
        ) : (
          <div className="box box--quiet" style={{ marginBottom: 24 }}>
            <p style={{ margin: '0 0 10px' }}>
              {poll.status === 'open' ? (
                <>
                  <strong>Voting is open</strong> and the code is on the TV. {count?.voters ?? 0} voted so far.{' '}
                  <CopyLink url={`${base}/vote/${poll.id}`} label="COPY VOTE LINK" />
                </>
              ) : (
                <>
                  <strong>Voting is closed</strong> and the results are on the TV. {count?.voters ?? 0} voted.
                </>
              )}
            </p>
            {count && (count.best.length || count.worst.length) ? (
              <div className="grid-2" style={{ marginBottom: 12 }}>
                {(['best', 'worst'] as const).map((k) => (
                  <div key={k}>
                    <p className="eyebrow">{k === 'best' ? 'Best' : 'Worst'}</p>
                    {count[k].slice(0, 5).map((c) => (
                      <div key={c.id} style={{ fontSize: 14 }}>
                        <span className="mono">{c.votes}</span> {c.name}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : null}
            {poll.results?.awards?.some((a) => a.includes(':')) ? (
              <p className="small">
                The game couldn&rsquo;t take part of the result ({poll.results.awards.filter((a) => a.includes(':')).join(', ')}). Award it by hand
                from the game&rsquo;s rulings.
              </p>
            ) : null}
            <form action={(poll.status === 'open' ? closeCostumeVote : hideCostumeVote).bind(null, params.eventId, poll.id)}>
              <button className="btn btn--inline" type="submit">
                {poll.status === 'open' ? 'Close voting and show the results' : 'Take it off the TV'}
              </button>
            </form>
          </div>
        )}

        <h2>Clips</h2>
        {clips.length ? (
          <div className="clip-grid" style={{ marginBottom: 24 }}>
            {clips.map((c) => (
              <div key={c.id} className="box box--quiet">
                {c.url ? <video src={c.url} controls preload="metadata" muted playsInline /> : null}
                <p className="small" style={{ margin: '6px 0' }}>
                  {blockRows.find((b) => b.id === c.blockId)?.name ?? 'Unknown'}
                  {c.caption ? ` — ${c.caption}` : ''} {c.status === 'hidden' ? '(off the TV)' : ''}
                </p>
                <form action={hideClip.bind(null, params.eventId, c.id, c.status !== 'hidden')}>
                  <button className="btn btn--quiet btn--inline" type="submit">
                    {c.status === 'hidden' ? 'PUT BACK ON THE TV' : 'TAKE OFF THE TV'}
                  </button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <p className="small" style={{ marginBottom: 24 }}>
            None yet. Each {theme.groupNoun.toLowerCase()}&rsquo;s phone has a Film a clip button; clips loop on the TV, muted.
          </p>
        )}

        <h2>{theme.groupNounPlural}</h2>
        <p className="small" style={{ marginBottom: 14 }}>
          Created with the party so cards can be printed before anyone replies. The draw only
          fills rosters.
        </p>

        <BlocksForm
          eventId={params.eventId}
          blocks={blockRows}
          groupNoun={theme.groupNoun}
          flavourLabel={theme.groupFlavourLabel}
        />
      </div>
    </div>
  );
}
