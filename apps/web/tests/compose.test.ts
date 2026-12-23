import { expect, it } from 'vitest';
import { inferIntent } from '../utils/compose';

it('keeps a short premise in fiction, even when pasted', () => {
  expect(inferIntent('两位陌生人各持半张地图。')).toBe('fiction');
  expect(inferIntent('An astronaut finds a letter. It is dated tomorrow.')).toBe('fiction');
});
it('maps existing passages without inventing new events', () => {
  expect(inferIntent('风停了。船靠岸了。码头却空无一人。')).toBe('source');
  expect(inferIntent('First paragraph.\nSecond paragraph.')).toBe('source');
  expect(inferIntent('a'.repeat(261))).toBe('source');
});
it('never sends a topic to web search by inference', () => {
  expect(inferIntent('Search the news for the latest election results')).toBe('fiction');
});
