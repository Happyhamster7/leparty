import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { db } from '@/lib/supabase';
import { eventForCohost } from '@/lib/cohosts';
import { potluckTally } from '@/lib/potluck';
import { formatHeldOn, POTLUCK_CATEGORIES } from '@/lib/types';
import { themePack } from '@/themes';
import ThemeStyle from '@/themes/ThemeStyle';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Row = {
  id: string;
  rsvp: 'pending' | 'yes' | 'no';
  potluck_item: string | null;
  potluck_category: string | null;
  dietary_notes: string | null;
  checked_in_at: string | null;
  block_id: string | null;
  people: { display_name: string } | null;
};

/**
 * A cohost's view of one party. Read-only by construction: there is no
 * form, no action and no link into the host console on this page, and
 * it selects none of the things that would let a reader act as someone
 * else (invite links, the TV and bar links, card tokens).
 */
export default async function CohostPage({ params }: { params: { token: string } }) {
  const found = await eventForCohost(params.token);
  if (!found) notFound();
  const { event: ev, cohost } = found;

  const pack = themePack(ev.theme_key);
  const theme = pack.copy;
  const supabase = db();

  const [{ data: participants }, { data: blocks }, tally] = await Promise.all([
    supabase
      .from('participants')
      .select('id, rsvp, potluck_item, potluck_category, dietary_notes, checked_in_at, block_id, people(display_name)')
      .eq('event_id', ev.id)
      .order('created_at', { ascending: true }),
    supabase.from('blocks').select('id, name, colour, in_play').eq('event_id', ev.id).order('name', { ascending: true }),
    potluckTally(ev.id),
  ]);

  const rows = (participants ?? []) as unknown as Row[];
  const teams = (blocks ?? []) as { id: string; name: string; colour: string; in_play: boolean }[];
  const teamName = new Map(teams.map((b) => [b.id, b.name]));
  const nameOf = (r: Row) => r.people?.display_name ?? 'Unknown';

  const yes = rows.filter((r) => r.rsvp === 'yes').length;
  const no = rows.filter((r) => r.rsvp === 'no').length;
  const pending = rows.filter((r) => r.rsvp === 'pending').length;
  const here = rows.filter((r) => r.checked_in_at).length;

  const dietary = rows.filter((r) => r.rsvp !== 'no' && r.dietary_notes);
  const drawn = teams.filter((b) => rows.some((r) => r.block_id === b.id));

  return (
    <>
      <ThemeStyle pack={pack} />
      <div className="shell shell--wide">
        <div className="topbar">
          <span>{cohost.name.toUpperCase()}</span>
          <span>COHOST · VIEW ONLY</span>
        </div>

        <div className="body">
          <p className="eyebrow">{ev.status}</p>
          <h1>{ev.theme_title || ev.name}</h1>
          <p className="lede">
            {[formatHeldOn(ev.held_on, ev.starts_at_label), ev.venue, ev.dress_code].filter(Boolean).join(' · ') ||
              'Date to be announced'}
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
              <p className="label">Checked in</p>
              <p className="value">{here}</p>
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
                {dietary.map((r) => (
                  <div className="meter-row" key={r.id}>
                    <span className="name">{r.dietary_notes}</span>
                    <span className="count">{nameOf(r)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          <h2>Guest list</h2>
          {rows.length > 0 ? (
            <div className="scroller">
              <table className="list">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>RSVP</th>
                    <th>Bringing</th>
                    <th>Notes</th>
                    <th>{theme.groupNoun}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const categoryLabel = POTLUCK_CATEGORIES.find((c) => c.key === r.potluck_category)?.label;
                    return (
                      <tr key={r.id}>
                        <td>
                          <strong>{nameOf(r)}</strong>
                          {r.checked_in_at ? (
                            <div>
                              <span className="pill pill--yes">here</span>
                            </div>
                          ) : null}
                        </td>
                        <td className="tight">
                          <span className={r.rsvp === 'yes' ? 'pill pill--yes' : r.rsvp === 'no' ? 'pill pill--no' : 'pill'}>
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
                        <td className="tight">{(r.block_id && teamName.get(r.block_id)) || '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="box box--quiet">
              <p style={{ margin: 0 }}>Nobody has joined this party yet.</p>
            </div>
          )}

          <h2>{theme.groupNounPlural}</h2>
          {drawn.length > 0 ? (
            <div className="cohost-teams">
              {drawn.map((b) => (
                <div className="box box--quiet cohost-team" key={b.id} style={{ borderLeftColor: b.colour }}>
                  <p className="eyebrow">{b.name}</p>
                  {rows
                    .filter((r) => r.block_id === b.id)
                    .map((r) => (
                      <div key={r.id}>{nameOf(r)}</div>
                    ))}
                </div>
              ))}
            </div>
          ) : (
            <p className="small">Nobody has been drawn into {theme.groupNounPlural.toLowerCase()} yet.</p>
          )}

          <p className="small" style={{ marginTop: 28 }}>
            This page is yours to look at, not to change. Anything that needs changing goes to the host.
          </p>
        </div>
      </div>
    </>
  );
}
