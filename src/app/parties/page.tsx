import Link from 'next/link';
import { redirect } from 'next/navigation';
import { db } from '@/lib/supabase';
import { loadProfile } from '@/lib/profile';
import { formatHeldOn } from '@/lib/types';
import { themePack, themeVars } from '@/themes';
import PartyCardStyles from '@/themes/PartyCardStyles';
import { joinParty } from './actions';
import JoinButton from './JoinButton';

export const dynamic = 'force-dynamic';

type EventRow = {
  id: string;
  name: string;
  theme_key: string | null;
  theme_title: string | null;
  theme_blurb: string | null;
  venue: string | null;
  held_on: string | null;
  starts_at_label: string | null;
};

export default async function PartiesPage() {
  const person = await loadProfile();
  if (!person) redirect('/signup');

  const supabase = db();

  const [{ data: events }, { data: mine }] = await Promise.all([
    supabase
      .from('events')
      .select('id, name, theme_key, theme_title, theme_blurb, venue, held_on, starts_at_label')
      .eq('status', 'open')
      .order('held_on', { ascending: true }),
    supabase.from('participants').select('event_id, rsvp, invite_token').eq('person_id', person.id),
  ]);

  const mineByEvent = new Map((mine ?? []).map((p) => [p.event_id, p]));
  const list = (events ?? []) as EventRow[];

  return (
    <div className="shell">
      <div className="topbar">
        <span>{person.display_name.toUpperCase()}</span>
        <Link href="/signup">MY PROFILE</Link>
      </div>

      <div className="body">
        <PartyCardStyles packs={list.map((e) => themePack(e.theme_key))} />
        <h1>Parties</h1>
        <p className="lede">Pick one you&rsquo;re coming to.</p>

        {list.length > 0 ? (
          list.map((e) => {
            // Each party wears its own theme: its colours, its card and its word for yes.
            const pack = themePack(e.theme_key);
            const mineRow = mineByEvent.get(e.id);
            const going = mineRow?.rsvp === 'yes';
            const join = joinParty.bind(null, e.id);

            return (
              <div className="box party-card" key={e.id} data-party-theme={pack.key} style={themeVars(pack)}>
                <p className="eyebrow">
                  {formatHeldOn(e.held_on, e.starts_at_label) || 'Date TBA'}
                </p>
                <h2>{e.theme_title || e.name}</h2>
                {e.venue ? (
                  <p className="small party-card__venue">
                    {e.venue}
                  </p>
                ) : null}
                {e.theme_blurb ? (
                  <p className="party-card__blurb">{e.theme_blurb}</p>
                ) : null}

                {going ? (
                  <div className="btn-row">
                    <Link
                      className="btn btn--quiet btn--inline"
                      href={`/i/${mineRow?.invite_token}`}
                    >
                      YOU&rsquo;RE GOING — VIEW STATUS
                    </Link>
                  </div>
                ) : (
                  <form action={join}>
                    <JoinButton label={pack.copy.rsvpYesLabel} />
                  </form>
                )}
              </div>
            );
          })
        ) : (
          <div className="box box--quiet">
            <p style={{ margin: 0 }}>No parties open for signup right now.</p>
          </div>
        )}
      </div>
    </div>
  );
}
