import { describe, expect, it } from "vitest";
import fixtures from "./fixtures.json" with { type: "json" };
import { batchRequest, batchResponse, endpoints, MapsRequest, MapsResponse, ReviewsRequest, SearchRequest, SearchResponse } from "./serper.schemas";

// Recorded playground responses (strings shortened, types unchanged), keyed by endpoint.
const recorded: [keyof typeof endpoints, unknown][] = [
  ["search", fixtures.search],
  ["search", fixtures.search2],
  ["images", fixtures.images],
  ["videos", fixtures.videos],
  ["news", fixtures.news],
  ["scholar", fixtures.scholar],
  ["patents", fixtures.patents],
  ["autocomplete", fixtures.autocomplete],
  ["shopping", fixtures.shopping],
  ["places", fixtures.places],
  ["maps", fixtures.maps],
  ["reviews", fixtures.reviews],
  ["lens", fixtures.lens],
  ["webpage", fixtures.webpage],
  ["webpage", fixtures.webpage2],
  ["resolve", fixtures.resolve],
];

describe("recorded playground responses", () => {
  it.each(recorded)("%s response parses", (endpoint, body) => {
    const result = endpoints[endpoint].response.safeParse(body);
    expect(result.error?.issues).toBeUndefined();
  });

  it("mini-batch response parses as an array of Search responses", () => {
    expect(batchResponse(SearchResponse).safeParse(fixtures.batch).success).toBe(true);
  });
});

describe("request validation", () => {
  it("rejects an unknown date range", () => {
    expect(SearchRequest.safeParse({ q: "x", tbs: "qdr:x" }).success).toBe(false);
  });

  it("rejects Reviews without fid, cid or placeId", () => {
    expect(ReviewsRequest.safeParse({ sortBy: "newest" }).success).toBe(false);
  });

  it("rejects an unknown Reviews sortBy", () => {
    expect(ReviewsRequest.safeParse({ fid: "f", sortBy: "oldest" }).success).toBe(false);
  });

  it("rejects unknown country and language codes", () => {
    expect(SearchRequest.safeParse({ q: "x", gl: "zz" }).success).toBe(false);
    expect(SearchRequest.safeParse({ q: "x", hl: "english" }).success).toBe(false);
  });

  it("requires ll for Maps page 2 and later, as the live API does", () => {
    expect(MapsRequest.safeParse({ q: "park", page: 2 }).success).toBe(false);
    expect(MapsRequest.safeParse({ q: "park", page: 2, ll: "@52.52,13.405,14z" }).success).toBe(true);
    expect(MapsRequest.safeParse({ q: "park", page: 1 }).success).toBe(true);
  });

  it("rejects a mini-batch of more than 100 queries", () => {
    expect(batchRequest(SearchRequest).safeParse(Array.from({ length: 101 }, () => ({ q: "x" }))).success).toBe(false);
  });
});

describe("response strictness", () => {
  it("rejects a Maps place without title", () => {
    const { title: _, ...place } = fixtures.maps.places[0];
    expect(MapsResponse.safeParse({ ...fixtures.maps, places: [place] }).success).toBe(false);
  });

  it("keeps unknown response fields", () => {
    const parsed = SearchResponse.parse({ ...fixtures.search, answerBox: { answer: "42" } });
    expect(parsed).toHaveProperty("answerBox", { answer: "42" });
  });
});
