import * as z from "zod";

/**
 * Google search operators. They are not Serper request fields: they are
 * appended to `q` before the request is sent.
 */
export const SearchOperators = z.object({
  site: z.string().optional().describe("Only results from this domain or URL prefix, e.g. 'github.com' or 'docs.python.org/3'."),
  filetype: z.string().optional().describe("Only files of this type, as an extension, e.g. 'pdf', 'docx', 'xlsx'."),
  inurl: z.string().optional().describe("Only pages whose URL contains this word, e.g. 'pricing'."),
  intitle: z.string().optional().describe("Only pages whose title contains this word or phrase, e.g. 'review'."),
  related: z.string().optional().describe("Sites similar to this domain, e.g. 'notion.so'. Google has retired this operator, so it often returns nothing."),
  cache: z.string().optional().describe("Google's cached copy of this URL. Google has retired this operator, so it often returns nothing: use scrape to read a page."),
  before: z.string().optional().describe("Only pages published before this date, YYYY-MM-DD, e.g. '2025-01-01'."),
  after: z.string().optional().describe("Only pages published after this date, YYYY-MM-DD, e.g. '2024-06-30'. For the last hour, day, week, month or year, tbs is simpler."),
  exact: z.string().optional().describe("Phrase that must appear word for word, e.g. 'model context protocol'."),
  exclude: z.string().optional().describe("Comma-separated terms that must not appear, e.g. 'jobs,careers'."),
  or: z.string().optional().describe("Comma-separated alternatives, at least one must appear, e.g. 'tutorial,guide,course'."),
});

export type SearchQuery = { q: string } & z.infer<typeof SearchOperators>;

/** Builds a Google query string: `q` followed by the operators that are set. */
export function buildAdvancedQuery(params: SearchQuery): string {
  // Normalize spaces in the query
  let query = params.q.trim().replace(/\s+/g, ' ');

  // Add site restriction
  if (params.site) {
    query += ` site:${params.site}`;
  }

  // Add file type filter
  if (params.filetype) {
    query += ` filetype:${params.filetype}`;
  }

  // Add URL word search
  if (params.inurl) {
    query += ` inurl:${params.inurl}`;
  }

  // Add title word search
  if (params.intitle) {
    query += ` intitle:${params.intitle}`;
  }

  // Add related sites search
  if (params.related) {
    query += ` related:${params.related}`;
  }

  // Add cached page view
  if (params.cache) {
    query += ` cache:${params.cache}`;
  }

  // Add date range filters
  if (params.before) {
    query += ` before:${params.before}`;
  }
  if (params.after) {
    query += ` after:${params.after}`;
  }

  // Add exact phrase match
  if (params.exact) {
    query += ` "${params.exact}"`;
  }

  // Add excluded terms
  if (params.exclude) {
    query += params.exclude.split(',').map(term => ` -${term.trim()}`).join('');
  }

  // Add OR terms
  if (params.or) {
    query += ` (${params.or.split(',').map(term => term.trim()).join(' OR ')})`;
  }

  return query.trim();
}
