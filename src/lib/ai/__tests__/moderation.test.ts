import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({ query: vi.fn(), queryOne: vi.fn() }));
vi.mock('@/lib/db', () => db);
const bedrock = vi.hoisted(() => ({ generateJson: vi.fn() }));
vi.mock('../bedrock', () => bedrock);

import { flagForReview, refusal, screenContent } from '../moderation';
import { allowAiCall } from '../limits';

describe('AI safety screen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
  });

  it('is off unless switched on, and fails open', async () => {
    expect(await screenContent('post', 'Pay £200 to get your visa job')).toBeNull();
    expect(bedrock.generateJson).not.toHaveBeenCalled();
    expect(refusal(null)).toBeNull();
  });

  it('refuses blocked content with a 422 and files borderline content for review', async () => {
    vi.stubEnv('AI_MODERATION_ENABLED', 'true');
    bedrock.generateJson.mockResolvedValue({ verdict: 'block', category: 'scam', reason: 'Asks for a fee for a job' });
    const r = await screenContent('job advert', 'Pay £200 registration fee');
    expect(refusal(r)?.status).toBe(422);

    await flagForReview({ verdict: 'review', category: 'none', reason: 'Odd' }, 'post', 'p1');
    expect(db.query).toHaveBeenCalledWith(expect.stringMatching(/content_reports/), ['post', 'p1', 'other', 'Flagged automatically: Odd']);

    await flagForReview({ verdict: 'allow', category: 'none', reason: '' }, 'post', 'p2');
    expect(db.query).toHaveBeenCalledTimes(1);
  });

  it('rate-limits AI writing calls per member', () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(allowAiCall('m', 3, t + i)).toBe(true);
    expect(allowAiCall('m', 3, t + 10)).toBe(false);
    expect(allowAiCall('m', 3, t + 60 * 60 * 1000 + 1)).toBe(true);
  });
});
