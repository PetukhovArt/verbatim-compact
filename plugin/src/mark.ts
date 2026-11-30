export const MARK = 'verbatim-compact';
const LEGACY_MARK = 'claude-compact';
export const MARK_PATTERN = '(?:verbatim|claude)-compact';

export const startsWithMark = (text: string, rest: string): boolean =>
  text.startsWith(`[${MARK}${rest}`) || text.startsWith(`[${LEGACY_MARK}${rest}`);

export const includesMark = (text: string, rest: string): boolean =>
  text.includes(`[${MARK}${rest}`) || text.includes(`[${LEGACY_MARK}${rest}`);
