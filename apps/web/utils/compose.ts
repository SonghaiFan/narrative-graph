export type Intent = 'fiction' | 'source' | 'news';

// A short pasted premise should work just like a typed one. Never infer web search.
export function inferIntent(text: string): Intent {
  const value = text.trim();
  return value.length > 260 || /\n/.test(value) || (value.match(/[。！？]+|[.!?]+(?=\s|$)/g)?.length ?? 0) >= 3
    ? 'source' : 'fiction';
}
