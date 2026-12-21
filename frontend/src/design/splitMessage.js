const FALLBACK = 'Something went wrong';

export const splitMessage = (text) => {
  const clean = typeof text === 'string' ? text.trim() : '';
  if (!clean) return [FALLBACK, ''];
  const [, title, help] = clean.match(/^(.+?[.!?])\s+(.+)$/s) || [null, clean, ''];
  return [title.replace(/\.$/, ''), help];
};
