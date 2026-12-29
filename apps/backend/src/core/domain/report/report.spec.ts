import { EntityError } from '../errors';
import { Report, REPORT_COMMENT_MAX_LENGTH } from './report';

const aReport = (
  overrides: Partial<Parameters<typeof Report.create>[0]> = {},
) =>
  Report.create({
    reporterId: 'adopter-1',
    target: { type: 'pet', id: 'pet-1' },
    reason: 'fake_or_scam',
    ...overrides,
  });

describe('Report Entity', () => {
  it('records who reported what and why', () => {
    const report = aReport({ comment: 'Asked me for a deposit' });

    expect(report.reporterId).toBe('adopter-1');
    expect(report.target).toEqual({ type: 'pet', id: 'pet-1' });
    expect(report.reason).toBe('fake_or_scam');
    expect(report.comment).toBe('Asked me for a deposit');
    expect(report.createdAt).toBeInstanceOf(Date);
  });

  it.each([
    'inappropriate_content',
    'selling_or_asking_money',
    'fake_or_scam',
    'offensive_behaviour',
    'other',
  ])('accepts the %s reason', (reason) => {
    expect(aReport({ reason }).reason).toBe(reason);
  });

  it('rejects an unknown reason', () => {
    expect(() => aReport({ reason: 'boring' })).toThrow(EntityError);
  });

  it('rejects a target that is neither a pet nor a user', () => {
    expect(() =>
      aReport({ target: { type: 'request' as 'pet', id: 'req-1' } }),
    ).toThrow(EntityError);
  });

  it('rejects a target without an id', () => {
    expect(() => aReport({ target: { type: 'user', id: '' } })).toThrow(
      EntityError,
    );
  });

  it('rejects a user reporting themselves', () => {
    expect(() =>
      aReport({ target: { type: 'user', id: 'adopter-1' } }),
    ).toThrow(EntityError);
  });

  it.each([undefined, null, '', '   '])(
    'stores no comment when given %p',
    (comment) => {
      expect(aReport({ comment }).comment).toBeNull();
    },
  );

  it('rejects a comment that is not text', () => {
    expect(() => aReport({ comment: 123 as unknown as string })).toThrow(
      EntityError,
    );
  });

  it('trims the comment', () => {
    expect(aReport({ comment: '  rude  ' }).comment).toBe('rude');
  });

  it('accepts a comment at the length limit', () => {
    const comment = 'a'.repeat(REPORT_COMMENT_MAX_LENGTH);

    expect(aReport({ comment }).comment).toBe(comment);
  });

  it('rejects a comment over the length limit', () => {
    expect(() =>
      aReport({ comment: 'a'.repeat(REPORT_COMMENT_MAX_LENGTH + 1) }),
    ).toThrow(EntityError);
  });
});
