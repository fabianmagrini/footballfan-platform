export interface RankingSignals {
  editorialSignificance: number;
  independentSourceSignal: number;
  officialMaterialUpdate: number;
  validVoteSignal: number;
  meaningfulReplySignal: number;
  novelty: number;
  hoursSinceMaterialUpdate: number;
  editorialBoost?: number;
  abusePenalty?: number;
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function rankStory(signals: RankingSignals): number {
  const importance =
    0.4 * clamp(signals.editorialSignificance) +
    0.35 * clamp(signals.independentSourceSignal) +
    0.25 * clamp(signals.officialMaterialUpdate);
  const community =
    0.75 * clamp(signals.validVoteSignal) + 0.25 * clamp(signals.meaningfulReplySignal);
  const freshness = Math.exp(-Math.max(0, signals.hoursSinceMaterialUpdate) / 24);
  return (
    (0.55 * importance + 0.25 * community + 0.2 * clamp(signals.novelty)) * freshness +
    clamp(signals.editorialBoost ?? 0, 0, 0.15) -
    clamp(signals.abusePenalty ?? 0, 0, 0.3)
  );
}
