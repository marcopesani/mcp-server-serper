import { beforeAll, describe, expect, it } from 'vitest';
import { SerperClient } from './client.js';
import { endpoints } from './serper.schemas.js';

// Calls the real Serper API and spends credits. Run with `npm run test:integration`.
describe('SerperClient against the Serper API', () => {
  const apiKey = process.env.SERPER_API_KEY ?? '';
  let client: SerperClient;

  beforeAll(() => {
    if (!apiKey) throw new Error('SERPER_API_KEY environment variable is required for integration tests');
    client = new SerperClient(apiKey);
  });

  it('search response matches the schema', async () => {
    const body = await client.request('search', { q: 'OpenAI ChatGPT' });
    expect(endpoints.search.response.safeParse(body).error?.issues).toBeUndefined();
  }, 10000);

  it('webpage response matches the schema', async () => {
    const body = await client.request('webpage', { url: 'https://www.microsoft.com', includeMarkdown: true });
    expect(endpoints.webpage.response.safeParse(body).error?.issues).toBeUndefined();
  }, 20000);

  it('rejects an invalid API key', async () => {
    await expect(new SerperClient('invalid-key').request('search', { q: 'test query' })).rejects.toThrow(/Serper API error: 40/);
  }, 10000);
});
