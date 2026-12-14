import * as z from "zod";

/**
 * Google search operators. They are not Serper request fields: they are
 * appended to `q` before the request is sent.
 */
export const SearchOperators = z.object({
  site: z.string().optional().describe("Limit results to specific domain (e.g., 'github.com', 'wikipedia.org')"),
  filetype: z.string().optional().describe("Limit to specific file types (e.g., 'pdf', 'doc', 'xls')"),
  inurl: z.string().optional().describe("Search for pages with word in URL (e.g., 'download', 'tutorial')"),
  intitle: z.string().optional().describe("Search for pages with word in title (e.g., 'review', 'how to')"),
  related: z.string().optional().describe("Find similar websites (e.g., 'github.com', 'stackoverflow.com')"),
  cache: z.string().optional().describe("View Google's cached version of a specific URL (e.g., 'example.com/page')"),
  before: z.string().optional().describe("Date before in YYYY-MM-DD format (e.g., '2024-01-01')"),
  after: z.string().optional().describe("Date after in YYYY-MM-DD format (e.g., '2023-01-01')"),
  exact: z.string().optional().describe("Exact phrase match (e.g., 'machine learning', 'quantum computing')"),
  exclude: z.string().optional().describe("Terms to exclude from search results as comma-separated string (e.g., 'spam,ads', 'beginner,basic')"),
  or: z.string().optional().describe("Alternative terms as comma-separated string (e.g., 'tutorial,guide,course', 'documentation,manual')"),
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
