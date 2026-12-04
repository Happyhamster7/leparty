'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { Countdown, Do, Feed, RoundHead, Standings, TeamChip, useGame } from './common';
import { PlayPublic, PlayTeam } from './Plays';
import { fill } from '../messages';
import { quoteDrinks } from '../engine/quote';
import type { teamView } from '../engine/views';

type View = ReturnType<typeof teamView>;
type Round = NonNullable<View['round']>;

/**
 * The team's phone. One screen that shows what this team needs right
 * now and changes by itself as the round moves on.
 */
export default function Team() {
  const { view, v } = useGame<View>();
  const me = view.teamId;
  const mine = view.teams.find((t) => t.id === me);
  const round = view.round;
  const live = round && round.phase !== 'done' ? round : null;
  const teams = view.teams.map((t) => t.id);

  if (!mine) return <div className="notice">Your {v.group} isn’t in the game yet. It joins as soon as someone on it is checked in.</div>;

  return (
    <div className="g-team">
      <div className="stat-row">
        <div className="stat">
          <p className="label">Cash</p>
          <p className="value">{v.money(mine.money)}</p>
        </div>
        <div className="stat">
          <p className="label">Points</p>
          <p className="value">{mine.points}</p>
        </div>
      </div>
      <RoundHead round={round} />

      {view.winner ? (
        <div className="box box--dark">
          <p className="eyebrow">That’s the night</p>
          <h2>{view.winner.teamId === me ? 'You won.' : `${v.team(view.winner.teamId)} won.`}</h2>
        </div>
      ) : null}

      {(mine.pickpockets ?? 0) > 0 ? <Pickpocket teams={teams.filter((t) => t !== me)} /> : null}
      {live?.phase === 'game' ? <Game round={live} me={me} teams={teams} /> : null}
      {live?.phase === 'results' ? <div className="box box--dark">The game’s over. {v.host.charAt(0).toUpperCase() + v.host.slice(1)} is entering the results.</div> : null}
      {live?.phase === 'drinks' ? <Drinks round={live} me={me} /> : null}
      {view.shopOpen ? <Shop round={live} me={me} teams={teams} /> : live?.phase === 'spending' ? null : !live ? <p className="small">{v.shop.charAt(0).toUpperCase() + v.shop.slice(1)} is closed between rounds.</p> : null}

      <Extras me={me} />

      <h2>Standings</h2>
      <Standings teams={view.teams} pointsAsOf={view.pointsAsOf} incomeStep={view.settings.streamStep} />
      <Feed feed={view.feed} limit={8} />
    </div>
  );
}

function Game({ round, me, teams }: { round: Round; me: string; teams: string[] }) {
  const { view, send, busy, v, person, membersOf } = useGame<View>();
  const [picked, setPicked] = useState<string[]>([]);
  const game = view.games.find((g) => g.id === round.gameId);
  const rules = game?.rules ? <p className="small">{fill(game.rules, v)}</p> : null;

  if (round.play) {
    return (
      <>
        {rules}
        {round.play.done ? <PlayPublic play={round.play} teams={teams} /> : <PlayTeam play={round.play} teams={teams} me={me} />}
      </>
    );
  }
  if (round.isGroup) {
    return (
      <div className="box box--dark">
        <p className="eyebrow">Everyone plays</p>
        {rules}
      </div>
    );
  }
  if (round.revealedAt) {
    return (
      <div className="box box--dark">
        <p className="eyebrow">Playing {round.gameName}</p>
        <ul className="g-reveal">
          {teams.map((id) => (
            <li key={id}>
              <TeamChip id={id} /> {(round.picks[id] || []).map(person).join(', ') || 'nobody'}
            </li>
          ))}
        </ul>
        {rules}
      </div>
    );
  }
  const mine = round.picks[me];
  if (mine) {
    return (
      <div className="box box--dark">
        <p className="eyebrow">Locked in</p>
        <p style={{ margin: 0 }}>{mine.map(person).join(', ') || 'Nobody is free to play.'} Everyone’s picks show together once the last {v.group} is in.</p>
      </div>
    );
  }
  const need = Math.min(round.playersNeeded, round.eligible.length);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < need ? [...p, id] : need === 1 ? [id] : p));
  return (
    <div className="box box--dark">
      <p className="eyebrow">
        Pick {need} to play {round.gameName} <Countdown until={round.pickDeadline} />
      </p>
      {rules}
      <div className="g-people">
        {membersOf(me).map((m) => {
          const out = !round.eligible.includes(m.id);
          return (
            <button key={m.id} type="button" className={`g-person${picked.includes(m.id) ? ' on' : ''}`} disabled={out} onClick={() => toggle(m.id)}>
              {m.name}
              <span className="small">{out ? 'played recently' : `${view.played[m.id] || 0} played`}</span>
            </button>
          );
        })}
      </div>
      <button className="btn g-big" type="button" disabled={busy || picked.length !== need} onClick={() => send('pick', { playerIds: picked })}>
        Lock in
      </button>
      <p className="small">If time runs out, whoever has played least is picked for you.</p>
    </div>
  );
}

function Drinks({ round, me }: { round: Round; me: string }) {
  const { v, film } = useGame<View>();
  const serves = round.serves;
  const mine = serves.find((s) => s.teamId === me);
  if (!mine) return <div className="box box--dark">Safe this round: nobody sent you anything.</div>;
  const ahead = serves.filter((s) => !s.servedAt).findIndex((s) => s.teamId === me);
  return (
    <div className="box box--dark">
      <p className="eyebrow">Drinks</p>
      {mine.finishedAt ? (
        <p style={{ margin: 0 }}>
          {mine.failed ? 'Couldn’t finish: points and drink income lost.' : mine.missed ? 'Out of time. That’s an extra shot next round.' : `Done in time: +${v.money(mine.reward)}.`}
        </p>
      ) : mine.servedAt ? (
        <>
          <h2>You’re up: {mine.drinks} to drink.</h2>
          {mine.neat ? <p className="g-tag">{mine.neat} taken neat, no chaser</p> : null}
          <p className="g-bar__clock">{mine.timerEndsAt ? <Countdown until={mine.timerEndsAt} /> : 'The clock starts once they’re poured.'}</p>
        </>
      ) : (
        <p style={{ margin: 0 }}>
          {mine.drinks} coming your way. {ahead > 0 ? `${ahead} ${ahead === 1 ? v.group : v.groups} ahead of you at the bar.` : 'You’re next at the bar.'}
        </p>
      )}
      {/* Filming is for the drinking itself: offered once the team is called up, until the round ends. */}
      {mine.servedAt && film ? <div className="g-film">{film}</div> : null}
    </div>
  );
}

function Pickpocket({ teams }: { teams: string[] }) {
  const { view, v } = useGame<View>();
  return (
    <div className="box box--dark">
      <p className="eyebrow">You have a Pickpocket</p>
      <p className="small">Take half of one {v.group}’s cash, whenever you like.</p>
      <div className="btn-row">
        {teams.map((id) => (
          <Do key={id} type="pickpocket" args={{ targetTeamId: id }} quiet confirm={`Rob ${v.team(id)}?`}>
            ROB {v.team(id).toUpperCase()} ({v.money(view.teams.find((t) => t.id === id)?.money ?? 0)})
          </Do>
        ))}
      </div>
    </div>
  );
}

/** The first sentence of a description, for a shelf row. */
const firstSentence = (t: string) => {
  const first = t.split(/(?<=[.!?])\s/)[0];
  return first.length > 70 ? `${first.slice(0, 68)}…` : first;
};

/**
 * The shop: a shelf of rows by category, and a sheet that slides up
 * from the bottom to pick who gets it and how many.
 */
function Shop({ round, me, teams }: { round: Round | null; me: string; teams: string[] }) {
  const { view, send, busy, v, teamColour, membersOf } = useGame<View>();
  const [cat, setCat] = useState<'drinks' | 'power'>('drinks');
  const [itemId, setItemId] = useState<string | null>(null);
  const [target, setTarget] = useState('');
  const [qty, setQty] = useState(1);
  const [stake, setStake] = useState(0);
  const [note, setNote] = useState('');
  const mine = view.teams.find((t) => t.id === me);
  const cash = mine?.money ?? 0;
  const points = mine?.points ?? 0;
  const s = view.settings;
  const shelves = (
    [
      ['drinks', '🍺 Drinks', view.items.filter((i) => i.type === 'drink')],
      ['power', '⚡ Power-ups', view.items.filter((i) => i.type !== 'drink')],
    ] as const
  ).filter(([, , list]) => list.length);
  const shelf = shelves.find(([k]) => k === cat) || shelves[0];
  const item = view.items.find((i) => i.id === itemId) || null;
  const others = teams.filter((t) => t !== me);

  const open = (id: string) => {
    const it = view.items.find((i) => i.id === id);
    setItemId(id);
    setTarget('');
    setQty(1);
    if (it?.type === 'bounty') setStake(Math.max(s.bountyMinStake, Math.min(10, s.bountyMaxStake, points)));
  };
  const close = () => setItemId(null);

  useEffect(() => {
    if (!itemId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setItemId(null);
    window.addEventListener('keydown', onKey);
    // The page behind stays put while the sheet is up.
    const was = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = was;
    };
  }, [itemId]);

  const buy = async () => {
    if (!item) return;
    const out = await send('buy', { itemId: item.id, targetTeamId: target, qty, stake });
    if (!out.ok) return;
    const r = out.result as { mystery?: { kind: string; amount?: number; qty?: number; targetTeamId?: string } } | null;
    const m = r?.mystery;
    setNote(
      m
        ? m.kind === 'jackpot'
          ? `Jackpot: +${v.money(m.amount)}.`
          : m.kind === 'pickpocket'
            ? 'A Pickpocket. Use it whenever you like.'
            : m.kind === 'reflect'
              ? 'A Reflect for next round. Keep it quiet.'
              : `${m.qty} drinks, landing on ${m.kind === 'self' ? 'your own ' + v.group : v.team(m.targetTeamId)}.`
        : item.type === 'drink'
          ? `Sent ${qty}× ${item.name} to ${v.team(target)}.`
          : `Bought ${item.name}.`,
    );
    close();
  };

  // What the sheet's button says, and whether it can be pressed.
  const isDrink = item?.type === 'drink';
  const isBounty = item?.type === 'bounty';
  const quote = item && isDrink ? quoteDrinks(item, qty) : null;
  const cost = quote ? quote.cost : isBounty ? 0 : (item?.price ?? 0);
  const mult = item?.bounty === 'winner' ? s.winnerMultiplier : s.bountyMultiplier;
  const topStake = Math.min(s.bountyMaxStake, points);
  const blocked = !item
    ? ''
    : isDrink && !target
      ? `Pick a ${v.group} first`
      : isBounty && points < s.bountyMinStake
        ? `Needs ${s.bountyMinStake} points to stake`
        : cost > cash
          ? 'Not enough cash'
          : '';
  const action = !item ? '' : isDrink ? `Send for ${v.money(cost)}` : isBounty ? `Stake ${stake} point${stake === 1 ? '' : 's'}` : `Buy for ${v.money(cost)}`;

  return (
    <div className="g-shop">
      <h2>
        {v.shop.charAt(0).toUpperCase() + v.shop.slice(1)} <Countdown until={round?.shopDeadline} label="closes in" />
      </h2>
      {note ? <div className="notice" onClick={() => setNote('')}>{note}</div> : null}
      <p className="eyebrow">Send drinks: they score when they’re served</p>
      <div className="g-cats" role="tablist">
        {shelves.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={k === shelf?.[0]} className={k === shelf?.[0] ? 'on' : ''} onClick={() => setCat(k)}>
            {label}
          </button>
        ))}
      </div>
      <div className="g-shelf">
        {(shelf ? shelf[2] : []).map((d) => {
          const broke = d.type !== 'bounty' && d.price > cash;
          return (
            <button key={d.id} type="button" className={`g-item${broke ? ' g-item--broke' : ''}`} onClick={() => open(d.id)}>
              <span className="g-item__e" aria-hidden="true">{d.emoji}</span>
              <span className="g-item__main">
                <span className="g-item__name">{d.name}</span>
                <span className="g-item__hint">
                  {d.type === 'drink' && d.bundles.length ? `Deals: ${d.bundles.map((b) => `${b.qty} for ${v.money(b.cost)}`).join(' · ')}` : firstSentence(fill(d.desc, v))}
                </span>
              </span>
              <span className="g-item__price">
                <b>{d.type === 'bounty' ? '★ stake' : v.money(d.price)}</b>
                {d.type === 'drink' ? <small>★{d.points} each</small> : d.type === 'bounty' ? <small>wins {d.bounty === 'winner' ? s.winnerMultiplier : s.bountyMultiplier}×</small> : null}
              </span>
            </button>
          );
        })}
      </div>

      {item ? (
        <>
          <div className="g-sheet-bg" onClick={close} />
          <div className="g-sheet g-buy" role="dialog" aria-modal="true" aria-label={`${isDrink ? 'Send' : 'Buy'} ${item.name}`}>
            <div className="g-sheet__body">
            <div className="g-sheet__head">
              <span className="g-sheet__e" aria-hidden="true">{item.emoji}</span>
              <div>
                <h2>{item.name}</h2>
                <p className="small">{fill(item.desc, v)}</p>
              </div>
            </div>

            {isDrink ? (
              <>
                <p className="field">Send to</p>
                <div className="g-targets">
                  {others.map((id) => (
                    <button key={id} type="button" className={`g-person g-target${target === id ? ' on' : ''}`} style={{ '--c': teamColour(id) } as CSSProperties} onClick={() => setTarget(id)}>
                      <span className="g-target__name">
                        <i aria-hidden="true" />
                        {v.team(id)}
                      </span>
                      {target === id ? <small>{membersOf(id).map((m) => m.name).join(', ') || 'Nobody yet'}</small> : null}
                    </button>
                  ))}
                </div>
                <p className="field">How many</p>
                <div className="g-qty">
                  <button type="button" className="btn btn--quiet btn--inline" disabled={qty <= 1} onClick={() => setQty(qty - 1)} aria-label="One fewer">
                    −
                  </button>
                  <b className="g-qty__n" aria-live="polite">{qty}</b>
                  <button type="button" className="btn btn--inline" disabled={qty >= 10} onClick={() => setQty(qty + 1)} aria-label="One more">
                    +
                  </button>
                  {item.bundles.map((b) => (
                    <button key={b.qty} type="button" className={`g-deal${qty === b.qty ? ' on' : ''}`} onClick={() => setQty(b.qty)}>
                      {b.qty} for {v.money(b.cost)}
                    </button>
                  ))}
                </div>
                <div className="g-total">
                  <span>
                    {qty}× {item.name}
                    {quote?.bundle ? <em>deal</em> : null}
                  </span>
                  <span>
                    <b>{v.money(cost)}</b> · <b>★ {quote?.points}</b>
                  </span>
                </div>
                <p className="small">The {v.group} you send them to decides who drinks.</p>
              </>
            ) : null}

            {isBounty && points >= s.bountyMinStake ? (
              <>
                <p className="field">Points to stake</p>
                <div className="g-qty">
                  <button type="button" className="btn btn--quiet btn--inline" disabled={stake <= s.bountyMinStake} onClick={() => setStake(Math.max(s.bountyMinStake, stake - 5))} aria-label="Five fewer">
                    −5
                  </button>
                  <b className="g-qty__n" aria-live="polite">{stake}</b>
                  <button type="button" className="btn btn--inline" disabled={stake >= topStake} onClick={() => setStake(Math.min(topStake, stake + 5))} aria-label="Five more">
                    +5
                  </button>
                  {[5, 10, 20, 30]
                    .filter((n) => n >= s.bountyMinStake && n <= topStake)
                    .map((n) => (
                      <button key={n} type="button" className={`g-deal${stake === n ? ' on' : ''}`} onClick={() => setStake(n)}>
                        {n}
                      </button>
                    ))}
                </div>
                <div className="g-total">
                  <span>Hit it and win</span>
                  <span>
                    <b>★ {stake * mult}</b> ({mult}× {stake})
                  </span>
                </div>
              </>
            ) : null}

            <p className="small g-sheet__foot">
              {v.team(me)} has {v.money(cash)}
              {isBounty ? ` and ${points} point${points === 1 ? '' : 's'}` : ''}.
            </p>
            </div>
            <div className="g-sheet__actions">
              <button className="btn btn--quiet" type="button" onClick={close}>
                Cancel
              </button>
              <button className="btn" type="button" disabled={busy || !!blocked} onClick={buy}>
                {blocked || action}
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function Extras({ me }: { me: string }) {
  const { view, v } = useGame<View>();
  const active = view.bounties.filter((b) => b.status === 'active');
  const sent = view.orders.filter((o) => o.type === 'drink' && o.fromTeamId === me && !o.origin).slice(0, 8);
  const incoming = view.orders.filter((o) => o.type === 'drink' && o.targetTeamId === me && o.status === 'pending');
  const owed = view.penaltiesOwed.filter((p) => p.teamId === me);
  const KIND: Record<string, string> = { reflect: 'Reflect', eyespy: 'Eye Spy', bounty: 'Your bounty starts counting' };
  if (!active.length && !view.pending.length && !view.eyeSpy && !sent.length && !incoming.length && !owed.length && !view.activeReflect) return null;
  return (
    <div className="g-extras">
      {view.activeReflect ? <div className="notice">Reflect is on this round: every drink aimed at you goes back to whoever sent it.</div> : null}
      {owed.map((p, i) => (
        <div className="notice" key={i}>
          You owe {p.qty} extra next round: {p.reason === 'missed_bounty' ? 'a missed bounty' : 'ran out of time at the bar'}.
        </div>
      ))}
      {active.map((b) => (
        <p key={b.id}>
          <strong>{b.kind === 'winner' ? 'Winner’s' : 'Open'} Bounty:</strong> {b.sent} of {view.bountyRules.target} drinks sent, {b.stake} points staked, by the end of round {b.deadlineRound}.
        </p>
      ))}
      {view.pending.map((p, i) => (
        <p key={i} className="small">
          {KIND[p.kind] || p.kind}: from round {p.round}.
        </p>
      ))}
      {incoming.length ? (
        <p>
          <strong>Coming your way:</strong>{' '}
          {incoming.map((o) => (
            <span key={o.id}>
              {o.qty}× {o.emoji} {o.name} from {o.origin ? (o.origin === 'penalty' ? 'a penalty' : o.origin === 'admin' ? v.host : 'the game') : <TeamChip id={o.fromTeamId} />}
              {o.noChaser ? ' (neat)' : ''};{' '}
            </span>
          ))}
        </p>
      ) : null}
      {sent.length ? (
        <p className="small">
          Sent:{' '}
          {sent.map((o) => (
            <span key={o.id}>
              {o.qty}× {o.name} → {v.team(o.originalTargetTeamId || o.targetTeamId)}
              {o.reflected ? ' (bounced back)' : ''}
              {o.status === 'cancelled' ? ' (cancelled)' : ''};{' '}
            </span>
          ))}
        </p>
      ) : null}
      {view.eyeSpy ? (
        <details className="g-fold">
          <summary>Eye Spy: who has sent what to whom</summary>
          <div className="scroller"><table className="list">
            <tbody>
              {view.eyeSpy.rows.map((r, i) => (
                <tr key={i}>
                  <td className="mono">{r.round ? `Round ${r.round}` : 'waiting'}</td>
                  <td>
                    <TeamChip id={r.from === 'anonymous' ? null : r.from} /> → <TeamChip id={r.to} />
                  </td>
                  <td className="mono">{r.qty}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </details>
      ) : null}
    </div>
  );
}
