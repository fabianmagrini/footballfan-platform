// Independent observer clock. Evaluate on every tick, including when there is no series.
export function watch() {
  let since, previous;
  return (now, up, sampled) => {
    if (!Number.isSafeInteger(now) || now < 0 || now <= previous)
      throw Error('Non-monotonic observer');
    previous = now;
    if (
      up === 1 &&
      Number.isSafeInteger(sampled) &&
      sampled >= 0 &&
      sampled <= now &&
      now - sampled <= 180000
    ) {
      since = undefined;
      return 'healthy';
    }
    since ??= now;
    return now - since >= 60000 ? 'firing' : 'pending';
  };
}
