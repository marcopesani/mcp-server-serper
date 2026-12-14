import { Endpoint, endpoints } from "./serper.schemas.js";

/** Sends one request to a Serper endpoint and returns the parsed JSON body. */
export interface ISerperClient {
  request(endpoint: Endpoint, body: unknown, signal?: AbortSignal): Promise<unknown>;
}

export class SerperClient implements ISerperClient {
  constructor(private readonly apiKey: string) {}

  async request(endpoint: Endpoint, body: unknown, signal?: AbortSignal): Promise<unknown> {
    const response = await fetch(endpoints[endpoint].url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-KEY": this.apiKey },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) {
      throw new Error(`Serper API error: ${response.status} ${response.statusText} - ${await response.text()}`);
    }
    return response.json();
  }
}
