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

/**
 * Descriptions of the request fields that mean the same in every tool. A tool's `params`
 * override them; every listed field must end up with a description (a test checks it).
 * gl and hl are long enums in the Serper schemas: tools list them as short strings, and the handler still validates the full enum.
 */
const PARAMS: Record<string, string> = {
  gl: "Country to search from, ISO 3166-1 alpha-2 in lower case (e.g. 'us', 'gb', 'de'). Changes ranking and local results. Default 'us'.",
  hl: "Language of the results, as a Google language code (e.g. 'en', 'es', 'pt-br', 'zh-cn'). Default 'en'.",
  tbs: "Only results from the past hour ('qdr:h'), 24 hours ('qdr:d'), week ('qdr:w'), month ('qdr:m') or year ('qdr:y'). Omit for any time.",
  page: "Result page, from 1 (default). Each page is a separate paid call: ask for page 2 only when page 1 was not enough.",
  num: "Number of results to return.",
};
const listedLocale = { gl: z.string().optional(), hl: z.string().optional() };

interface ToolSpec {
  name: string;
  title: string;
  description: string;
  /** Tool-specific field descriptions; they win over PARAMS. */
  params: Record<string, string>;
}

const TOOLS: Record<Exclude<Endpoint, "resolve">, ToolSpec> = {
  search: {
    name: "google_search",
    title: "Google Search",
    description:
      "Google web search. Returns organic results (title, link, snippet) and, when Google shows them, the knowledge graph, people also ask and related searches. Use it for general questions and to find pages. For news, images, videos, places, products, papers or patents use the matching google_* tool; to read a page, use scrape. Narrow the search with the operator fields (site, filetype, exact, before, after...) instead of typing operators into q.",
    params: { q: "What to search for, as you would type it into Google, e.g. 'best open source vector database'. Put operators in their own fields, not here." },
  },
  images: {
    name: "google_images",
    title: "Google Images",
    description:
      "Google Images search. Returns image URLs with width and height, a thumbnail, and the source page and domain. Use it when the user wants pictures of something. To find where a given image appears, use google_lens.",
    params: { q: "What the images should show, e.g. 'golden gate bridge at night'.", num: "Number of images to return. Default 10." },
  },
  videos: {
    name: "google_videos",
    title: "Google Videos",
    description:
      "Google Videos search across YouTube and other video sites. Returns title, link, snippet and, when known, channel, duration, date and thumbnail. Use it when the user wants videos, tutorials or talks.",
    params: { q: "What the videos should be about, e.g. 'how to replace a bike chain'." },
  },
  news: {
    name: "google_news",
    title: "Google News",
    description:
      "Google News search. Returns articles with title, link, source, date and image. Use it for current events and recent coverage rather than google_search. Set tbs to keep only recent articles (e.g. 'qdr:d' for the past 24 hours).",
    params: { q: "News topic, person, company or event, e.g. 'ECB interest rate decision'." },
  },
  places: {
    name: "google_places",
    title: "Google Places",
    description:
      "Local business search, like the place list in Google results. Returns each place's name, address, coordinates, rating, category, phone, website and cid. Use it to find businesses in an area; it is cheaper than google_maps. For opening hours, one place by ID, or the fid and placeId that google_maps_reviews needs, use google_maps.",
    params: {
      q: "Type or name of business, optionally with the area, e.g. 'vegan restaurants' or 'pharmacy in Lyon'.",
      location: "Area to search in, as a place name, e.g. 'Austin, Texas, United States'. Use it instead of putting the area in q.",
    },
  },
  maps: {
    name: "google_maps",
    title: "Google Maps",
    description:
      "Google Maps search. Returns places with address, coordinates, rating, type, opening hours, website, phone and the IDs fid, cid and placeId. Search with q, or get one known place with placeId or cid. To read a place's reviews, pass its fid, cid or placeId to google_maps_reviews. For a simple business list, google_places is cheaper.",
    params: {
      q: "Place or business to search for, e.g. 'coffee near Times Square'. Not needed when placeId or cid is set.",
      ll: "Map center and zoom as '@latitude,longitude,zoomz', e.g. '@40.7327,-73.9816,14z'. Required when page is greater than 1.",
      placeId: "Google place ID of one place (starts with 'ChIJ'), from an earlier google_maps result. Returns only that place.",
      cid: "Google Maps customer ID of one place (a long number, as a string), from an earlier google_maps or google_places result. Returns only that place.",
      page: "Result page, from 1 (default). Pages after the first need ll. Each page is a separate paid call.",
    },
  },
  reviews: {
    name: "google_maps_reviews",
    title: "Google Maps Reviews",
    description:
      "Reviews of one Google Maps place: rating, date, text, author, photos and the owner's reply. Identify the place with fid, cid or placeId, taken from google_maps (or cid from google_places); call google_maps first if you only have a name. The response has nextPageToken when there are more reviews: pass it back to get the next page.",
    params: {
      fid: "Google Maps feature ID of the place (e.g. '0x89c259ab...:0x...'), from google_maps. Set one of fid, cid or placeId.",
      cid: "Google Maps customer ID of the place (a long number, as a string), from google_maps or google_places. Set one of fid, cid or placeId.",
      placeId: "Google place ID of the place (starts with 'ChIJ'), from google_maps. Set one of fid, cid or placeId.",
      sortBy: "Review order: 'mostRelevant' (default), 'newest', 'highestRating' or 'lowestRating'.",
      topicId: "Google Maps review topic ID, to get only the reviews about that topic. Omit for all reviews.",
      nextPageToken: "nextPageToken from the previous google_maps_reviews response, to get the next page. Omit for the first page.",
    },
  },
  shopping: {
    name: "google_shopping",
    title: "Google Shopping",
    description:
      "Google Shopping product search. Returns offers with title, price, merchant (source), rating, delivery and link. Use it to compare prices or find where to buy a product.",
    params: { q: "Product to search for, as specific as possible, e.g. 'sony wh-1000xm5 headphones'." },
  },
  lens: {
    name: "google_lens",
    title: "Google Lens",
    description:
      "Reverse image search with Google Lens. Takes the URL of an image and returns web pages that show the same or a similar image, with title, source and thumbnails. Use it to identify what an image shows or where it comes from. To search for images by text, use google_images.",
    params: { url: "Public URL of the image to search with, e.g. 'https://example.com/photo.jpg'." },
  },
  scholar: {
    name: "google_scholar",
    title: "Google Scholar",
    description:
      "Google Scholar search for academic literature. Returns papers with title, publication info (authors, venue, year), snippet, citation count and PDF or HTML links. Use it for research papers and citations rather than google_search.",
    params: { q: "Topic, paper title or author, e.g. 'retrieval augmented generation evaluation'." },
  },
  patents: {
    name: "google_patents",
    title: "Google Patents",
    description:
      "Google Patents search. Returns patents with title, snippet, inventor, assignee, publication number, language, priority, filing and grant dates, and PDF link when available.",
    params: { q: "Invention topic, patent title, inventor or assignee, e.g. 'solid-state battery electrolyte'." },
  },
  autocomplete: {
    name: "google_autocomplete",
    title: "Google Autocomplete",
    description:
      "Google autocomplete suggestions for the start of a query. Returns suggestion strings only, not search results. Use it to see how people phrase a search or to find related keywords.",
    params: { q: "Start of a query to complete, e.g. 'how to learn'." },
  },
  webpage: {
    name: "scrape",
    title: "Scrape Web Page",
    description:
      "Read one web page. Returns its text, its head meta tags (title, description, Open Graph...) and its JSON-LD data when present. Use it to read a page you already have the URL of, for example a result from google_search; it does not search. Set includeMarkdown only when you need headings, lists or links.",
    params: {
      url: "Full URL of the page, with http or https, e.g. 'https://example.com/blog/post'.",
      includeMarkdown: "Also return the page as markdown, with headings, lists and links. Makes the response larger. Default false.",
    },
  },
};

/** The fields a tool lists: each one described, with gl and hl as short strings. */
function listedShape<T extends Record<string, z.ZodType>>(shape: T, params: Record<string, string>): T {
  return Object.fromEntries(
    Object.entries(shape).map(([key, field]) => {
      const listed: z.ZodType = listedLocale[key as keyof typeof listedLocale] ?? field;
      return [key, listed.describe(params[key] ?? PARAMS[key])];
    })
  ) as T;
}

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
    const shape = listedShape(request.shape, tool.params);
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
