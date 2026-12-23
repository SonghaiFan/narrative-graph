export type Intent = 'fiction' | 'source';
export type Composer = { input:string; choice:Intent|null; search?:boolean };

export function restoreComposer(saved: Composer | {input:string; choice:'news'}): Composer {
  return saved.choice === 'news' ? {input:saved.input, choice:null, search:true} : saved;
}

export function resolveMode({input,choice,search}: Composer) {
  return search ? 'news' : choice ?? inferIntent(input);
}

// A short pasted premise should work just like a typed one. Never infer web search.
export function inferIntent(text: string): Intent {
  const value = text.trim();
  if (/^(?:请|帮我|请帮我)?(?:创作|续写|虚构|编写|写一|构思)|^(?:please\s+)?(?:write|invent|imagine|create|continue)\b/i.test(value)) return 'fiction';
  if (/^(?:原文|正文|摘录|原文如下|source text|excerpt)\s*[:：]/i.test(value)) return 'source';
  return value.length > 260 || /\n/.test(value) || (value.match(/[。！？]+|[.!?]+(?=\s|$)/g)?.length ?? 0) >= 3
    ? 'source' : 'fiction';
}
