/**
 * Serper API (serper.dev) request and response schemas, Zod 4.
 *
 * Source of truth: the Serper playground (serper.dev/playground), checked 2026-12-14.
 * - Request fields, JSON names and option values come from the playground form and its generated cURL.
 * - Response fields come from real playground responses.
 * - A response field is required only if it was present in every observed result; otherwise optional.
 * - Response objects are loose: unknown fields are kept, so new Serper fields do not break parsing.
 *
 * All endpoints: POST, headers `X-API-KEY: <key>` and `Content-Type: application/json`, JSON body.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared request values (playground dropdowns)
// ---------------------------------------------------------------------------

/** `gl`: the 240 country codes in the playground "Country" dropdown. Default `us`. */
export const CountryCode = z.enum([
  "af", "al", "dz", "as", "ad", "ao", "ai", "aq", "ag", "ar", "am", "aw", "au", "at", "az", "bs", "bh", "bd", "bb", "by",
  "be", "bz", "bj", "bm", "bt", "bo", "ba", "bw", "bv", "br", "io", "bn", "bg", "bf", "bi", "kh", "cm", "ca", "cv", "ky",
  "cf", "td", "cl", "cn", "cx", "cc", "co", "km", "cg", "cd", "ck", "cr", "ci", "hr", "cu", "cy", "cz", "dk", "dj", "dm",
  "do", "ec", "eg", "sv", "gq", "er", "ee", "et", "fk", "fo", "fj", "fi", "fr", "gf", "pf", "tf", "ga", "gm", "ge", "de",
  "gh", "gi", "gr", "gl", "gd", "gp", "gu", "gt", "gn", "gw", "gy", "ht", "hm", "va", "hn", "hk", "hu", "is", "in", "id",
  "ir", "iq", "ie", "il", "it", "jm", "jp", "jo", "kz", "ke", "ki", "kp", "kr", "kw", "kg", "la", "lv", "lb", "ls", "lr",
  "ly", "li", "lt", "lu", "mo", "mk", "mg", "mw", "my", "mv", "ml", "mt", "mh", "mq", "mr", "mu", "yt", "mx", "fm", "md",
  "mc", "mn", "me", "ms", "ma", "mz", "mm", "na", "nr", "np", "nl", "an", "nc", "nz", "ni", "ne", "ng", "nu", "nf", "mp",
  "no", "om", "pk", "pw", "ps", "pa", "pg", "py", "pe", "ph", "pn", "pl", "pt", "pr", "qa", "re", "ro", "ru", "rw", "sh",
  "kn", "lc", "pm", "vc", "ws", "sm", "st", "sa", "sn", "rs", "sc", "sl", "sg", "sk", "si", "sb", "so", "za", "gs", "es",
  "lk", "sd", "sr", "sj", "sz", "se", "ch", "sy", "tw", "tj", "tz", "th", "tl", "tg", "tk", "to", "tt", "tn", "tr", "tm",
  "tc", "tv", "ug", "ua", "ae", "gb", "us", "um", "uy", "uz", "vu", "ve", "vn", "vg", "vi", "wf", "eh", "ye", "zm", "zw",
]);

/**
 * `hl`: the 150 language codes in the playground "Language" dropdown. Default `en`.
 * The playground labels for `xx-elmer` and `xx-hacker` end with a space; trimmed here.
 */
export const LanguageCode = z.enum([
  "af", "ak", "sq", "am", "ar", "hy", "az", "eu", "be", "bem", "bn", "bh", "xx-bork", "bs", "br", "bg", "km", "ca", "chr",
  "ny", "zh-cn", "zh-tw", "co", "hr", "cs", "da", "nl", "xx-elmer", "en", "eo", "et", "ee", "fo", "tl", "fi", "fr", "fy",
  "gaa", "gl", "ka", "de", "el", "gn", "gu", "xx-hacker", "ht", "ha", "haw", "iw", "hi", "hu", "is", "ig", "id", "ia", "ga",
  "it", "ja", "jw", "kn", "kk", "rw", "rn", "xx-klingon", "kg", "ko", "kri", "ku", "ckb", "ky", "lo", "la", "lv", "ln",
  "lt", "loz", "lg", "ach", "mk", "mg", "ms", "ml", "mt", "mi", "mr", "mfe", "mo", "mn", "sr-ME", "ne", "pcm", "nso", "no",
  "nn", "oc", "or", "om", "ps", "fa", "xx-pirate", "pl", "pt", "pt-br", "pt-pt", "pa", "qu", "ro", "rm", "nyn", "ru", "gd",
  "sr", "sh", "st", "tn", "crs", "sn", "sd", "si", "sk", "sl", "so", "es", "es-419", "su", "sw", "sv", "tg", "ta", "tt",
  "te", "th", "ti", "to", "lua", "tum", "tr", "tk", "tw", "ug", "uk", "ur", "uz", "vi", "cy", "wo", "xh", "yi", "yo", "zu",
]);

/** `tbs`: past hour / 24 hours / week / month / year. Omit for "Any time". */
export const DateRange = z.enum(["qdr:h", "qdr:d", "qdr:w", "qdr:m", "qdr:y"]);

/** Reviews `sortBy`. Default `mostRelevant`. */
export const ReviewsSortBy = z.enum(["mostRelevant", "newest", "highestRating", "lowestRating"]);

/** Maps `ll` ("GPS position & zoom level"), e.g. `@40.7327048,-73.9816022,13z`. */
export const LatLngZoom = z.string().regex(/^@-?\d+(\.\d+)?,-?\d+(\.\d+)?,\d+(\.\d+)?z$/);

const query = z.string().min(1);
const page = z.int().positive();
const num = z.int().positive();

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export const SearchRequest = z.object({ q: query, gl: CountryCode.optional(), hl: LanguageCode.optional(), tbs: DateRange.optional(), page: page.optional() });
/** "Results" field; playground default 10. */
export const ImagesRequest = SearchRequest.extend({ num: num.optional() });
export const VideosRequest = SearchRequest;
export const NewsRequest = SearchRequest;
export const PlacesRequest = z.object({ q: query, gl: CountryCode.optional(), location: z.string().min(1).optional(), hl: LanguageCode.optional(), page: page.optional() });
export const MapsRequest = z
  .object({ q: query.optional(), ll: LatLngZoom.optional(), placeId: z.string().min(1).optional(), cid: z.string().min(1).optional(), hl: LanguageCode.optional(), page: page.optional() })
  .refine((r) => r.q || r.placeId || r.cid, { message: "Set at least one of q, placeId or cid" })
  // Live API, 2026-12-14: page > 1 without ll gives 400 'Parameter "ll" (GPS location) is required for paginated maps search (page > 1)'.
  .refine((r) => !r.page || r.page === 1 || r.ll, { message: "Set ll when page is greater than 1", path: ["ll"] });
/** Pagination: pass `nextPageToken` from the previous Reviews response. */
export const ReviewsRequest = z
  .object({
    fid: z.string().min(1).optional(),
    cid: z.string().min(1).optional(),
    placeId: z.string().min(1).optional(),
    sortBy: ReviewsSortBy.optional(),
    topicId: z.string().min(1).optional(),
    nextPageToken: z.string().min(1).optional(),
    gl: CountryCode.optional(),
    hl: LanguageCode.optional(),
  })
  .refine((r) => r.fid || r.cid || r.placeId, { message: "Set at least one of fid, cid or placeId" });
/** The playground sends `num: 40` by default. */
export const ShoppingRequest = z.object({ q: query, gl: CountryCode.optional(), hl: LanguageCode.optional(), num: num.optional(), page: page.optional() });
export const LensRequest = z.object({ url: z.url(), gl: CountryCode.optional(), hl: LanguageCode.optional() });
export const ScholarRequest = z.object({ q: query, gl: CountryCode.optional(), hl: LanguageCode.optional(), page: page.optional() });
/** The playground sends `num: 40` by default. */
export const PatentsRequest = z.object({ q: query, num: num.optional(), page: page.optional() });
export const AutocompleteRequest = z.object({ q: query, gl: CountryCode.optional(), hl: LanguageCode.optional() });
export const WebpageRequest = z.object({ url: z.url(), includeMarkdown: z.boolean().optional() });

const ResolveItem = z.looseObject({ title: z.string(), link: z.string() });
/** Any search response; Serper replaces `google.com/goto?url=…` links with the real URLs. */
export const ResolveRequest = z.looseObject({ organic: z.array(ResolveItem).optional() });

/**
 * Mini-batch: the body is a JSON array of up to 100 request objects for one endpoint.
 * The response is an array with one normal response per query. Not offered for Reviews, Webpage or Resolve.
 */
export const batchRequest = <T extends z.ZodType>(request: T) => z.array(request).min(1).max(100);
export const batchResponse = <T extends z.ZodType>(response: T) => z.array(response);

// ---------------------------------------------------------------------------
// Responses
// ---------------------------------------------------------------------------

const credits = z.number().nonnegative();

/**
 * Echo of the request. Only `q`, `type` and `engine` were always present (Reviews and Lens have no `q`).
 * gl, hl, tbs, location, uule, ll: echoed when set (Places adds location and uule); seen in live responses on 2026-12-14.
 */
const searchParameters = <T extends string>(type: T) =>
  z.looseObject({
    q: z.string().optional(),
    gl: z.string().optional(),
    hl: z.string().optional(),
    tbs: z.string().optional(),
    location: z.string().optional(),
    uule: z.string().optional(),
    ll: z.string().optional(),
    type: z.literal(type),
    engine: z.string(),
    num: z.number().optional(),
    page: z.number().optional(),
    allowSuggested: z.boolean().optional(),
    url: z.string().optional(),
    fid: z.string().optional(),
    sortBy: z.string().optional(),
  });

const Sitelink = z.looseObject({ title: z.string(), link: z.string() });

export const OrganicResult = z.looseObject({
  title: z.string(),
  link: z.string(),
  displayedLink: z.string(),
  /** Missing in a live response on 2026-12-14 (q: "eiffel tower height"). */
  snippet: z.string().optional(),
  position: z.number(),
  /** Seen on 1 of 483 live results on 2026-12-14. */
  subtitle: z.string().optional(),
  date: z.string().optional(),
  sitelinks: z.array(Sitelink).optional(),
  rating: z.number().optional(),
  ratingCount: z.number().optional(),
});

export const SearchResponse = z.looseObject({
  searchParameters: searchParameters("search"),
  /** website, rating, ratingCount, attributes: seen on some live responses on 2026-12-14; attributes was always `{}`, so its value type is not confirmed. */
  knowledgeGraph: z
    .looseObject({
      title: z.string(),
      type: z.string().optional(),
      website: z.string().optional(),
      rating: z.number().optional(),
      ratingCount: z.number().optional(),
      attributes: z.record(z.string(), z.string()).optional(),
    })
    .optional(),
  organic: z.array(OrganicResult),
  /** Seen on 1 of 50 live responses on 2026-12-14 (q: "python"), with only `question` per item. */
  peopleAlsoAsk: z.array(z.looseObject({ question: z.string() })).optional(),
  /** Missing in a live response on 2026-12-14 (q: "weather berlin"). */
  relatedSearches: z.array(z.looseObject({ query: z.string() })).optional(),
  credits,
});

export const ImageResult = z.looseObject({
  title: z.string(),
  imageUrl: z.string(),
  imageWidth: z.number(),
  imageHeight: z.number(),
  thumbnailUrl: z.string(),
  thumbnailWidth: z.number(),
  thumbnailHeight: z.number(),
  source: z.string(),
  domain: z.string(),
  link: z.string(),
  googleUrl: z.string(),
  position: z.number(),
  /** Image rights metadata, on some live results on 2026-12-14. */
  creator: z.string().optional(),
  credit: z.string().optional(),
  copyright: z.string().optional(),
});
export const ImagesResponse = z.looseObject({ searchParameters: searchParameters("images"), images: z.array(ImageResult), credits });

/** Optional, because missing in live responses (2026-12-14 sampling): imageUrl, duration, source, channel, date. */
export const VideoResult = z.looseObject({
  title: z.string(),
  link: z.string(),
  snippet: z.string(),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
  duration: z.string().optional(),
  source: z.string().optional(),
  channel: z.string().optional(),
  date: z.string().optional(),
  position: z.number(),
});
export const VideosResponse = z.looseObject({ searchParameters: searchParameters("videos"), videos: z.array(VideoResult), credits });

/** Optional, because missing in live responses (2026-12-14 sampling): address, category, cid, latitude, longitude. */
export const PlaceResult = z.looseObject({
  position: z.number(),
  title: z.string(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  /** rating, ratingCount, phoneNumber, website: missing in live responses on 2026-12-14. */
  rating: z.number().optional(),
  ratingCount: z.number().optional(),
  /** Localized price range, e.g. "200–300 $". */
  priceLevel: z.string().optional(),
  category: z.string().optional(),
  phoneNumber: z.string().optional(),
  website: z.string().optional(),
  cid: z.string().optional(),
});
export const PlacesResponse = z.looseObject({ searchParameters: searchParameters("places"), places: z.array(PlaceResult), credits });

/** Optional, because missing in live responses (2026-12-14 sampling): address, website, openingHours, phoneNumber, thumbnailUrl, rating, ratingCount. */
export const MapsPlaceResult = z.looseObject({
  position: z.number(),
  title: z.string(),
  address: z.string().optional(),
  latitude: z.number(),
  longitude: z.number(),
  rating: z.number().optional(),
  ratingCount: z.number().optional(),
  /** type, types: missing on 1 of 960 live results on 2026-12-14. */
  type: z.string().optional(),
  types: z.array(z.string()).optional(),
  /** Localized price range; seen on 2 of 960 live results on 2026-12-14. */
  priceLevel: z.string().optional(),
  website: z.string().optional(),
  phoneNumber: z.string().optional(),
  description: z.string().optional(),
  /** Keyed by weekday name in the `hl` language ("Monday", "lunedì", "月曜日" …), e.g. "10 AM–3 AM" or "Closed". */
  openingHours: z.record(z.string(), z.string()).optional(),
  bookingLinks: z.array(z.string()).optional(),
  isUnclaimedListing: z.boolean().optional(),
  thumbnailUrl: z.string().optional(),
  cid: z.string(),
  /** Use as `fid` in a Reviews request. */
  fid: z.string(),
  placeId: z.string(),
});
export const MapsResponse = z.looseObject({ searchParameters: searchParameters("maps"), ll: z.string(), places: z.array(MapsPlaceResult), credits });

export const Review = z.looseObject({
  rating: z.number(),
  date: z.string(),
  isoDate: z.string(),
  snippet: z.string().optional(),
  translatedSnippet: z.string().optional(),
  likes: z.number(),
  user: z.looseObject({ name: z.string(), thumbnail: z.string(), link: z.string(), reviews: z.number(), photos: z.number() }),
  /** Only `type: "image"` was observed. */
  media: z.array(z.looseObject({ type: z.string(), imageUrl: z.string(), caption: z.string().optional() })).optional(),
  link: z.string(),
  id: z.string(),
  /** The owner's reply, on some live reviews on 2026-12-14. */
  response: z.looseObject({ date: z.string(), snippet: z.string() }).optional(),
});
export const ReviewsResponse = z.looseObject({
  searchParameters: searchParameters("reviews"),
  reviews: z.array(Review),
  /** Observed on the first page. Optional because a last page cannot have a next one. */
  nextPageToken: z.string().optional(),
  credits,
});

export const NewsResult = z.looseObject({ title: z.string(), link: z.string(), date: z.string(), source: z.string(), imageUrl: z.string(), position: z.number() });
export const NewsResponse = z.looseObject({ searchParameters: searchParameters("news"), news: z.array(NewsResult), credits });

/** Optional, because missing in live responses (2026-12-14 sampling): imageUrl. */
export const ShoppingResult = z.looseObject({
  title: z.string(),
  source: z.string(),
  price: z.string(),
  originalPrice: z.string().optional(),
  discount: z.string().optional(),
  delivery: z.string().optional(),
  returns: z.string().optional(),
  link: z.string().optional(),
  imageUrl: z.string().optional(),
  rating: z.number().optional(),
  ratingCount: z.number().optional(),
  productId: z.string(),
  position: z.number(),
});
export const ShoppingResponse = z.looseObject({ searchParameters: searchParameters("shopping"), shopping: z.array(ShoppingResult), credits });

export const LensResult = z.looseObject({ title: z.string(), source: z.string(), link: z.string(), imageUrl: z.string(), thumbnailUrl: z.string() });
export const LensResponse = z.looseObject({ searchParameters: searchParameters("lens"), organic: z.array(LensResult), credits });

/** Optional, because missing in live responses (2026-12-14 sampling): link, snippet, citedBy, clusterId, year. */
export const ScholarResult = z.looseObject({
  title: z.string(),
  link: z.string().optional(),
  publicationInfo: z.string(),
  snippet: z.string().optional(),
  year: z.number().optional(),
  citedBy: z.number().optional(),
  versions: z.number().optional(),
  pdfUrl: z.string().optional(),
  htmlUrl: z.string().optional(),
  id: z.string(),
  clusterId: z.string().optional(),
});
export const ScholarResponse = z.looseObject({ searchParameters: searchParameters("scholar"), organic: z.array(ScholarResult), credits });

export const PatentResult = z.looseObject({
  title: z.string(),
  snippet: z.string(),
  link: z.string(),
  /** priorityDate, filingDate, grantDate, publicationDate, figures: missing in live responses on 2026-12-14. */
  priorityDate: z.string().optional(),
  filingDate: z.string().optional(),
  grantDate: z.string().optional(),
  publicationDate: z.string().optional(),
  inventor: z.string(),
  assignee: z.string(),
  publicationNumber: z.string(),
  language: z.string(),
  /** thumbnailUrl, pdfUrl, position: missing in live responses on 2026-12-14 (position on every result of q "the beatles", num 40, page 2). */
  thumbnailUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  figures: z.array(z.looseObject({ imageUrl: z.string(), thumbnailUrl: z.string() })).optional(),
  position: z.number().optional(),
});
export const PatentsResponse = z.looseObject({ searchParameters: searchParameters("patents"), organic: z.array(PatentResult), credits });

export const AutocompleteResponse = z.looseObject({
  searchParameters: searchParameters("autocomplete"),
  /** title and subtitle: on place suggestions in live responses on 2026-12-14. */
  suggestions: z.array(z.looseObject({ value: z.string(), title: z.string().optional(), subtitle: z.string().optional() })),
  credits,
});

export const WebpageResponse = z.looseObject({
  text: z.string(),
  /** Present when the request sets `includeMarkdown: true`. */
  markdown: z.string().optional(),
  /** Page meta tags by name, e.g. `title`, `description`, `og:title`. */
  metadata: z.record(z.string(), z.string()),
  /** Parsed JSON-LD, when the page has it. */
  jsonld: z.record(z.string(), z.unknown()).optional(),
  credits,
});

export const ResolveResponse = ResolveRequest.extend({ credits });

// ---------------------------------------------------------------------------
// Endpoint map
// ---------------------------------------------------------------------------

/** `credits`: cost per request as shown in the playground. */
export const endpoints = {
  search: { url: "https://google.serper.dev/search", request: SearchRequest, response: SearchResponse, credits: 1, batch: true },
  images: { url: "https://google.serper.dev/images", request: ImagesRequest, response: ImagesResponse, credits: 1, batch: true },
  videos: { url: "https://google.serper.dev/videos", request: VideosRequest, response: VideosResponse, credits: 1, batch: true },
  places: { url: "https://google.serper.dev/places", request: PlacesRequest, response: PlacesResponse, credits: 1, batch: true },
  maps: { url: "https://google.serper.dev/maps", request: MapsRequest, response: MapsResponse, credits: 3, batch: true },
  reviews: { url: "https://google.serper.dev/reviews", request: ReviewsRequest, response: ReviewsResponse, credits: 1, batch: false },
  news: { url: "https://google.serper.dev/news", request: NewsRequest, response: NewsResponse, credits: 1, batch: true },
  shopping: { url: "https://google.serper.dev/shopping", request: ShoppingRequest, response: ShoppingResponse, credits: 2, batch: true },
  lens: { url: "https://google.serper.dev/lens", request: LensRequest, response: LensResponse, credits: 3, batch: true },
  scholar: { url: "https://google.serper.dev/scholar", request: ScholarRequest, response: ScholarResponse, credits: 1, batch: true },
  patents: { url: "https://google.serper.dev/patents", request: PatentsRequest, response: PatentsResponse, credits: 1, batch: true },
  autocomplete: { url: "https://google.serper.dev/autocomplete", request: AutocompleteRequest, response: AutocompleteResponse, credits: 1, batch: true },
  /** Credits: 2, 6 or 10 per page (the playground does not say which applies when). */
  webpage: { url: "https://scrape.serper.dev", request: WebpageRequest, response: WebpageResponse, credits: 2, batch: false },
  /** Free, with its own rate limit. */
  resolve: { url: "https://google.serper.dev/resolve", request: ResolveRequest, response: ResolveResponse, credits: 0, batch: false },
} as const;

export type Endpoint = keyof typeof endpoints;
export type SerperRequest<E extends Endpoint> = z.input<(typeof endpoints)[E]["request"]>;
export type SerperResponse<E extends Endpoint> = z.output<(typeof endpoints)[E]["response"]>;
