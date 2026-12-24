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
  let streakEnd = null;
  if (bestStreak >= 10) {
    let run = 0;
    for (const shot of log) {
      if (shot.kind === 'goal') run++;
      else {
        if (run === bestStreak) {
          streakEnd = shot;
          break;
        }
        run = 0;
      }
    }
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
    closestCm = gaps.length ? Math.max(1, Math.round(Math.min(...gaps) * 91)) : null,
    closest = closestCm === null ? 'None' : `${closestCm} cm`,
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
  else {
    const tips = [],
      h = Math.floor(n / 2),
      byTime = active
        .map((shot, index) => ({ shot, index }))
        .sort((a, b) => a.shot.used - b.shot.used || a.index - b.index),
      quickGoals = byTime.slice(0, h).filter(({ shot }) => shot.kind === 'goal').length,
      slowGoals = byTime.slice(-h).filter(({ shot }) => shot.kind === 'goal').length,
      earlyRead = h >= 5 ? reading(active.slice(0, h)) : null,
      laterRead = h >= 5 ? reading(active.slice(-h)) : null,
      unusedPlace = ['high left', 'high right', 'low left', 'low right', 'high center'].find(
        (place) => !places.has(place),
      );
    if (type[0] === 'Creature of Habit') tips.push('Try the opposite side and she has to start over.');
    if (type[0] !== 'Creature of Habit' && mostCount >= 4 && mostCount / n >= 0.36)
      tips.push(`You went ${mostPlace} ${times(mostCount)}. She noticed.`);
    if (misses >= 2) tips.push(`${misses} shots missed the goal. Aim just inside the post.`);
    if (bodySaves >= 2) tips.push(`${bodySaves} shots went straight at her. Go around.`);
    if (saveTip && saveTip.share >= 0.4)
      tips.push(`She stopped ${saveTip.count} of your ${saveTip.total} shots ${saveTip.place}.`);
    if (streakEnd?.kind === 'save')
      tips.push(`She ended your run of ${bestStreak} goals ${PLACE(streakEnd)}.`);
    else if (streakEnd?.kind === 'miss') tips.push(`A wide shot ended your run of ${bestStreak} goals.`);
    else if (streakEnd?.kind === 'late') tips.push(`The clock ended your run of ${bestStreak} goals.`);
    if (fakeShots.length >= 2 && fakeGoals === fakeShots.length && fakeShots.length < n / 2)
      tips.push(`All ${fakeShots.length} of your fakes worked. Use more of them.`);
    if (fakeShots.length < 2 && n >= 6)
      tips.push('You hardly faked. Hover over one corner, then shoot at another.');
    if (n >= 10 && unusedPlace) tips.push(`You never shot ${unusedPlace}. She never had to guard it.`);
    if (h >= 5 && slowGoals - quickGoals >= h * 0.25)
      tips.push(
        `You scored ${slowGoals} of ${h} when you took your time, and ${quickGoals} of ${h} when you rushed.`,
      );
    if (h >= 5 && earlyRead !== null && laterRead !== null && laterRead - earlyRead >= 10)
      tips.push(`She read you ${earlyRead}% at first and ${laterRead}% later. Change it up.`);
    if (stars === 0 && n >= 8) tips.push('Three stars win back a heart. Go get them.');
    if (closestCm !== null && closestCm <= 4) tips.push(`One goal missed her glove by ${closestCm} cm.`);
    tip = tips.length ? tips[log.length % tips.length] : 'Watch her eyes just before you shoot.';
  }
  return { type, tip, read: reads, streak: bestStreak, goals, shots, rows };
}
