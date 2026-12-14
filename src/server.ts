import { createRequire } from "node:module";
import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";
import { ISerperClient } from "./serper/client.js";
import { buildAdvancedQuery, SearchOperators } from "./serper/query.js";
import { Endpoint, endpoints } from "./serper/serper.schemas.js";
import { registerPrompts } from "./prompts/index.js";

const { version } = createRequire(import.meta.url)("../package.json") as { version: string };

const INSTRUCTIONS = `Google results and web page scraping through the Serper API.
- google_search is the general web search. Use the operator arguments (site, filetype, before, after, exact, exclude, or) instead of writing operators into q.
- Use the specialised tools when the user wants that kind of result: google_news, google_images, google_videos, google_scholar, google_patents, google_shopping, google_places, google_maps (then google_maps_reviews with a place's fid, cid or placeId), google_lens (search by image URL), google_autocomplete.
- Use scrape to read the text of one page you already have the URL of. Set includeMarkdown only when you need the page structure.
- Every call spends Serper credits (the cost is in each tool description): prefer one precise call over many broad ones.
- Results that point to web pages are also returned as resource links.`;

/** gl and hl are long enums in the Serper schemas. Tools list them as short strings; the handler still validates the full enum. */
const listedLocale = {
  gl: z.string().optional().describe("Country code, ISO 3166-1 alpha-2, lower case (e.g. 'us', 'gb', 'de'). Default 'us'."),
  hl: z.string().optional().describe("Language code (e.g. 'en', 'es', 'pt-br', 'zh-cn'). Default 'en'."),
};

interface ToolSpec {
  name: string;
  title: string;
  description: string;
}

const TOOLS: Record<Exclude<Endpoint, "resolve">, ToolSpec> = {
  search: {
    name: "google_search",
    title: "Google Search",
    description: "Web search: organic results, knowledge graph, people also ask and related searches.",
  },
  images: { name: "google_images", title: "Google Images", description: "Image search: image and thumbnail URLs, sizes and source pages." },
  videos: { name: "google_videos", title: "Google Videos", description: "Video search: title, link, channel, duration and date." },
  news: { name: "google_news", title: "Google News", description: "News search: articles with source and date. Use tbs for recent news." },
  places: {
    name: "google_places",
    title: "Google Places",
    description: "Local business search: address, coordinates, rating, phone, website and cid.",
  },
  maps: {
    name: "google_maps",
    title: "Google Maps",
    description:
      "Google Maps search by query, or one place by placeId or cid. Returns opening hours, rating, fid, cid and placeId (use them with google_maps_reviews). Optional ll sets position and zoom.",
  },
  reviews: {
    name: "google_maps_reviews",
    title: "Google Maps Reviews",
    description:
      "Reviews of one Google Maps place, identified by fid, cid or placeId (from google_maps). For the next page, pass nextPageToken from the previous response.",
  },
  shopping: { name: "google_shopping", title: "Google Shopping", description: "Product search: price, source, rating and delivery." },
  lens: { name: "google_lens", title: "Google Lens", description: "Visual search: pages that show the image at the given URL." },
  scholar: {
    name: "google_scholar",
    title: "Google Scholar",
    description: "Academic search: publication info, year, citation count and PDF links.",
  },
  patents: {
    name: "google_patents",
    title: "Google Patents",
    description: "Patent search: inventor, assignee, dates, publication number and PDF.",
  },
  autocomplete: { name: "google_autocomplete", title: "Google Autocomplete", description: "Google query suggestions for a partial query." },
  webpage: {
    name: "scrape",
    title: "Scrape Web Page",
    description:
      "Scrape a webpage and retrieve the text and, optionally, the markdown content. Also returns the JSON-LD metadata and the head metadata.",
  },
};

/** One resource link for every result item that has a `link` and a `title`, so clients can show or open the pages. */
function resourceLinks(result: Record<string, unknown>) {
  return Object.values(result)
    .filter(Array.isArray)
    .flat()
    .filter((item): item is { link: string; title: string; snippet?: unknown } =>
      typeof item?.link === "string" && typeof item?.title === "string" && URL.canParse(item.link)
    )
    .map((item) => ({
      type: "resource_link" as const,
      uri: item.link,
      name: item.title,
      ...(typeof item.snippet === "string" ? { description: item.snippet } : {}),
    }));
}

function issuesText(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.join(".") || "(root)";
      // The gl/hl enums have hundreds of values: name a few instead of all of them.
      if (issue.code === "invalid_value" && issue.values.length > 10) {
        return `${path}: not an accepted value (${issue.values.length} accepted, e.g. ${issue.values.slice(0, 5).join(", ")})`;
      }
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}

/**
 * Builds the MCP server. Both the stdio and the HTTP entry points call this
 * factory; it holds no per-client state.
 */
export function createServer(client: ISerperClient): McpServer {
  const server = new McpServer({ name: "Serper MCP Server", version }, { instructions: INSTRUCTIONS });

  for (const [endpoint, tool] of Object.entries(TOOLS) as [Exclude<Endpoint, "resolve">, ToolSpec][]) {
    const { request, response, credits } = endpoints[endpoint];
    const shape = { ...request.shape, ...("gl" in request.shape ? listedLocale : {}) };
    const isSearch = endpoint === "search";

    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: `${tool.description} Costs ${credits} Serper credit${credits === 1 ? "" : "s"} per call.`,
        inputSchema: isSearch ? z.object({ ...shape, ...SearchOperators.shape }) : z.object(shape),
        outputSchema: response,
        annotations: { readOnlyHint: true, openWorldHint: true },
      },
      async (args: Record<string, unknown>, ctx) => {
        let body = args;
        if (isSearch) {
          const { q, gl, hl, tbs, page, ...operators } = args;
          body = { q: buildAdvancedQuery({ q: q as string, ...operators }), gl, hl, tbs, page };
        }
        const parsedRequest = request.safeParse(body);
        if (!parsedRequest.success) {
          return { content: [{ type: "text", text: `Invalid arguments: ${issuesText(parsedRequest.error)}` }], isError: true };
        }

        const result = await client.request(endpoint, parsedRequest.data, ctx.mcpReq.signal);
        const parsed = response.safeParse(result);
        const text = JSON.stringify(result, null, 2);
        if (!parsed.success) {
          return {
            content: [{ type: "text", text: `Serper returned an unexpected response shape (${issuesText(parsed.error)}). Raw response:\n${text}` }],
            isError: true,
          };
        }
        return {
          content: [{ type: "text", text }, ...resourceLinks(parsed.data)],
          structuredContent: parsed.data,
        };
      }
    );
  }

  registerPrompts(server);
  return server;
}
