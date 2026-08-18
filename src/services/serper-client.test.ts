import { createServer } from 'node:http';
import { AddressInfo } from 'node:net';
import { SERPER_SEARCH_ENDPOINTS, SerperClient } from './serper-client.js';
import { ISearchParams } from '../types/serper.js';

describe('SerperClient endpoint routing', () => {
  it('routes every supported search type with authentication and parameters', async () => {
    const requests: Array<{ path: string; apiKey: string | undefined; body: unknown }> = [];
    const server = createServer((request, response) => {
      let body = '';
      request.setEncoding('utf8');
      request.on('data', chunk => {
        body += chunk;
      });
      request.on('end', () => {
        requests.push({
          path: request.url || '',
          apiKey: request.headers['x-api-key'] as string | undefined,
          body: JSON.parse(body),
        });
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end('{}');
      });
    });

    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));

    try {
      const address = server.address() as AddressInfo;
      const client = new SerperClient('test-key', `http://127.0.0.1:${address.port}`);

      for (const endpoint of SERPER_SEARCH_ENDPOINTS) {
        await client.searchByType(endpoint, { q: 'test query', gl: 'at', hl: 'de' });
      }

      expect(requests.map(request => request.path)).toEqual(
        SERPER_SEARCH_ENDPOINTS.map(endpoint => `/${endpoint}`)
      );
      expect(requests).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            apiKey: 'test-key',
            body: { q: 'test query', gl: 'at', hl: 'de' },
          }),
        ])
      );
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close(error => error ? reject(error) : resolve());
      });
    }
  });
});

describe('SerperClient Query Building', () => {
  let client: SerperClient;

  beforeEach(() => {
    client = new SerperClient('test-key');
  });

  describe('buildAdvancedQuery', () => {
    const testCases = [
      {
        name: 'basic query without operators',
        input: {
          q: 'test query'
        },
        expected: 'test query'
      },
      {
        name: 'query with site operator',
        input: {
          q: 'test query',
          site: 'example.com'
        },
        expected: 'test query site:example.com'
      },
      {
        name: 'query with multiple operators',
        input: {
          q: 'test query',
          site: 'example.com',
          filetype: 'pdf',
          after: '2023-01-01'
        },
        expected: 'test query site:example.com filetype:pdf after:2023-01-01'
      },
      {
        name: 'query with exact phrase',
        input: {
          q: 'test',
          exact: 'exact phrase'
        },
        expected: 'test "exact phrase"'
      },
      {
        name: 'query with exclude terms',
        input: {
          q: 'test',
          exclude: 'spam,unwanted'
        },
        expected: 'test -spam -unwanted'
      },
      {
        name: 'query with OR terms',
        input: {
          q: 'test',
          or: 'option1,option2'
        },
        expected: 'test (option1 OR option2)'
      },
      {
        name: 'complex query with multiple operators',
        input: {
          q: 'search term',
          site: 'github.com',
          filetype: 'pdf',
          inurl: 'docs',
          intitle: 'guide',
          before: '2024-01-01',
          after: '2023-01-01',
          exclude: 'draft',
          or: 'tutorial,documentation'
        },
        expected: 'search term site:github.com filetype:pdf inurl:docs intitle:guide before:2024-01-01 after:2023-01-01 -draft (tutorial OR documentation)'
      }
    ];

    testCases.forEach(({ name, input, expected }) => {
      it(name, () => {
        expect(client['buildAdvancedQuery'](input)).toBe(expected);
      });
    });

    // Edge cases
    describe('edge cases', () => {
      it('should handle empty query', () => {
        const params: ISearchParams = { q: '' };
        expect(client['buildAdvancedQuery'](params)).toBe('');
      });

      it('should handle query with only spaces', () => {
        const params: ISearchParams = { q: '   ' };
        expect(client['buildAdvancedQuery'](params)).toBe('');
      });

      it('should handle special characters in query', () => {
        const params: ISearchParams = {
          q: 'test & query + more',
          site: 'example.com'
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test & query + more site:example.com');
      });

      it('should handle empty strings for exclude/or parameters', () => {
        const params: ISearchParams = {
          q: 'test',
          exclude: '',
          or: ''
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test');
      });

      it('should handle unicode characters', () => {
        const params: ISearchParams = {
          q: '测试',
          site: 'example.com'
        };
        expect(client['buildAdvancedQuery'](params)).toBe('测试 site:example.com');
      });

      it('should handle multiple consecutive spaces', () => {
        const params: ISearchParams = {
          q: 'test    query',
          site: 'example.com'
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test query site:example.com');
      });
    });

    // Error cases
    describe('error cases', () => {
      it('should handle invalid date format gracefully', () => {
        const params: ISearchParams = {
          q: 'test',
          before: 'invalid-date'
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test before:invalid-date');
      });

      it('should handle malformed URLs in site parameter', () => {
        const params: ISearchParams = {
          q: 'test',
          site: 'not a url!'
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test site:not a url!');
      });

      it('should handle undefined optional parameters', () => {
        const params: ISearchParams = {
          q: 'test',
          site: undefined,
          filetype: undefined,
          exclude: undefined,
          or: undefined
        };
        expect(client['buildAdvancedQuery'](params)).toBe('test');
      });
    });
  });
});
