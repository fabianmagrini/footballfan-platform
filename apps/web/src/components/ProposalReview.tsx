import { useState, useRef } from 'react';
import { runResult, latestRun } from '@footballfan/contracts';
import { Button } from './ui/button';

interface Props {
  storyId: string;
  revision: number;
  busy: boolean;
  call: (path: string, body?: string, key?: string) => Promise<unknown>;
  run: (task: () => Promise<void>) => Promise<void>;
}
export function ProposalReview({ storyId, revision, busy, call, run }: Props) {
  const [result, setResult] = useState<ReturnType<typeof runResult.parse>>();
  const [empty, setEmpty] = useState(false);
  const retry = useRef('');
  const base = 'stories/' + encodeURIComponent(storyId) + '/';
  async function load(create: boolean) {
    setEmpty(false);
    setResult(undefined);
    if (create) {
      retry.current ||= crypto.randomUUID();
      setResult(
        runResult.parse(await call(base + 'proposals', JSON.stringify({ revision }), retry.current))
      );
      retry.current = '';
    } else {
      const { run: row } = latestRun.parse(await call(base + 'proposals/' + revision));
      setResult(row ?? undefined);
      setEmpty(!row);
    }
  }
  async function record(data: FormData) {
    const body = JSON.stringify({
      revision,
      runId: result?.id,
      verdict: data.get('verdict'),
      reason: data.get('reason')
    });
    setResult(undefined);
    setResult(runResult.parse(await call(base + 'proposal-reviews', body, crypto.randomUUID())));
  }
  return (
    <details>
      <summary>AI proposal review</summary>
      <p>
        Private assessment only. Check the original evidence before making a separate editorial
        decision.
      </p>
      <Button disabled={busy} onClick={() => void run(() => load(true))}>
        Generate proposal
      </Button>
      <Button disabled={busy} variant="outline" onClick={() => void run(() => load(false))}>
        Load latest assessment
      </Button>
      {empty && <p>No current assessment.</p>}
      {result && (
        <>
          <p>
            {result.model} · {result.prompt} · {result.policy}
          </p>
          <p>
            Assessment · {result.assessment.decision} · Supported claims{' '}
            {result.assessment.supported}/{result.assessment.total}
          </p>
          <p>{result.assessment.findings.join(', ')}</p>
          {result.output && (
            <>
              <h3>{result.output.headline.text}</h3>
              {result.output.claims.map((c) => (
                <p key={c.id}>
                  {c.text} · {c.status} ·{' '}
                  {c.citations.map((r) => r.sourceId + ' / ' + r.locator).join(', ')}
                </p>
              ))}
            </>
          )}
          {result.verdict ? (
            <p>
              Feedback · {result.verdict} · {result.reason}
            </p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget);
                void run(() => record(data));
              }}
            >
              <label>
                Assessment feedback
                <select name="verdict" required defaultValue="">
                  <option disabled value="">
                    Select feedback
                  </option>
                  <option value="agree">Agree</option>
                  <option value="reject">Reject</option>
                </select>
              </label>
              <label>
                Feedback reason
                <textarea name="reason" required maxLength={600} />
              </label>
              <Button disabled={busy} type="submit">
                Record feedback
              </Button>
            </form>
          )}
        </>
      )}
    </details>
  );
}
