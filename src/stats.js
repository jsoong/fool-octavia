export const PLACE = ({ x, y }) =>
  `${y > 1.6 ? 'high' : 'low'} ${x < -1.35 ? 'left' : x > 1.35 ? 'right' : 'center'}`;

export function reading(log, last) {
  let values = log.map((shot) => shot.read).filter(Number.isFinite);
  if (last !== undefined) {
    if (last <= 0) return null;
    values = values.slice(-last);
  }
  if (!values.length) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 100);
}

const times = (count) => (count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`),
  countOf = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export function report(log, won) {
  const shots = log.length,
    active = log.filter((shot) => shot.kind !== 'late'),
    n = active.length,
    goals = log.filter((shot) => shot.kind === 'goal').length,
    stars = log.filter((shot) => shot.star === true).length,
    late = log.filter((shot) => shot.kind === 'late').length,
    reads = reading(log),
    used = active.map((shot) => shot.used).filter(Number.isFinite),
    average = used.length ? used.reduce((sum, value) => sum + value, 0) / used.length : null,
    fakeShots = active.filter((shot) => shot.fake === true),
    fakeGoals = fakeShots.filter((shot) => shot.kind === 'goal').length,
    misses = active.filter((shot) => shot.kind === 'miss').length,
    bodySaves = active.filter((shot) => shot.kind === 'save' && shot.by === -1).length,
    places = new Map(),
    savePlaces = new Map();
  let streak = 0,
    bestStreak = 0;
  for (const shot of log) {
    if (shot.kind === 'goal') {
      streak++;
      bestStreak = Math.max(bestStreak, streak);
    } else streak = 0;
  }
  for (const shot of active) {
    const place = PLACE(shot),
      entry = places.get(place) || { count: 0 };
    entry.count++;
    places.set(place, entry);
    const saved = savePlaces.get(place) || { count: 0, total: 0 };
    saved.total++;
    if (shot.kind === 'save') {
      saved.count++;
    }
    savePlaces.set(place, saved);
  }
  let mostPlace = '',
    mostCount = 0;
  for (const [place, entry] of places) {
    if (entry.count > mostCount) {
      mostPlace = place;
      mostCount = entry.count;
    }
  }
  const cornerShots = active.filter(
      (shot) => Math.abs(shot.x) > 2.3 && (shot.y < 1.05 || shot.y > 2.05),
    ).length,
    gaps = log.filter((shot) => shot.kind === 'goal' && Number.isFinite(shot.gap)).map((shot) => shot.gap),
    closest = gaps.length ? `${Math.max(1, Math.round(Math.min(...gaps) * 91))} cm` : 'None',
    rows = [
      ['Shots scored', `${goals} of ${shots}`],
      ['Best streak', `${bestStreak}`],
      ['She read you', reads === null ? 'Not yet' : `${reads}%`],
      ['Fakes that worked', fakeShots.length ? `${fakeGoals} of ${fakeShots.length}` : 'None tried'],
      ['Average shot', average === null ? 'None' : `${average.toFixed(1)} s`],
      ['Closest call', closest],
    ];
  let type;
  if (won) type = ['Octopus Tamer', 'You beat all eight gloves.'];
  else if (n < 5) type = ['Warming Up', 'A few more shots and she will work you out.'];
  else {
    const candidates = [
      {
        name: 'Creature of Habit',
        strength: mostCount / n / 0.38,
        reason: `You went ${mostPlace} ${countOf(mostCount, 'time')} in ${n} shots.`,
      },
      {
        name: 'The Unreadable',
        strength: reads === null ? 0 : (100 - reads) / 48,
        reason: 'She could hardly guess where you were going.',
      },
      {
        name: 'The Trickster',
        strength: fakeGoals / n / 0.62,
        reason: `${fakeGoals} of your fakes fooled her.`,
      },
      {
        name: 'Quick Draw',
        strength: average ? 0.85 / average : 0,
        reason: `You took ${average === null ? '0.0' : average.toFixed(1)} seconds a shot.`,
      },
      {
        name: 'Star Chaser',
        strength: stars / n / 0.16,
        reason: `You hit ${stars} of her stars.`,
      },
      {
        name: 'Corner Hunter',
        strength: cornerShots / n / 0.6,
        reason: `${cornerShots} of your ${n} shots went for the corners.`,
      },
    ];
    let best = null;
    for (const candidate of candidates) if (!best || candidate.strength > best.strength) best = candidate;
    type =
      best.strength < 1 ? ['The Improviser', 'No single habit gives you away.'] : [best.name, best.reason];
  }
  const told = active.filter((shot) => shot.told !== null && shot.told !== undefined),
    toldTrue = told.filter((shot) => shot.told === true).length,
    saveTip = [...savePlaces.entries()].reduce((best, entry) => {
      const [place, saved] = entry,
        share = saved.count / saved.total;
      return saved.count >= 2 && (!best || share > best.share) ? { place, ...saved, share } : best;
    }, null);
  let tip;
  if (late >= 2) tip = `The clock beat you ${times(late)}. Any shot is better than none.`;
  else if (told.length >= 4 && toldTrue / told.length >= 0.6)
    tip = `Your aim gave away ${toldTrue} shots. Point somewhere else, then flick.`;
  else if (type[0] === 'Creature of Habit') tip = 'Try the opposite side and she has to start over.';
  else if (mostCount >= 4 && mostCount / n >= 0.36)
    tip = `You went ${mostPlace} ${times(mostCount)}. She noticed.`;
  else if (misses >= 2) tip = `${misses} shots missed the goal. Aim just inside the post.`;
  else if (bodySaves >= 2) tip = `${bodySaves} shots went straight at her. Go around.`;
  else if (saveTip && saveTip.share >= 0.4)
    tip = `She stopped ${saveTip.count} of your ${saveTip.total} shots ${saveTip.place}.`;
  else if (stars === 0 && n >= 8) tip = 'Three stars win back a heart. Go get them.';
  else if (fakeShots.length < 2 && n >= 6)
    tip = 'You hardly faked. Hover over one corner, then shoot at another.';
  else tip = 'Watch her eyes just before you shoot.';
  return { type, tip, read: reads, streak: bestStreak, goals, shots, rows };
}
