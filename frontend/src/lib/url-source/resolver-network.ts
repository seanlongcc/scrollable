import { get as getHttp, type IncomingMessage } from "node:http";
import { get as getHttps } from "node:https";
import type { LookupFunction } from "node:net";
import { Readable } from "node:stream";

import {
  BlockedUrlError,
  lookupPublicHost,
  publicHostname,
} from "./public-url";
import type { FetchLike } from "./resolver-types";

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 8000;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);

export function createResolverFetch(fetcher?: FetchLike): FetchLike {
  return async (input, init = {}) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      return await followRedirects(
        input,
        {
          ...init,
          cache: "no-store",
          redirect: "manual",
          signal: controller.signal,
        },
        fetcher,
      );
    } finally {
      clearTimeout(timeout);
    }
  };
}

async function followRedirects(
  input: RequestInfo | URL,
  init: RequestInit,
  fetcher?: FetchLike,
) {
  let url = new URL(input instanceof Request ? input.url : input);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    publicHostname(url);
    const response = fetcher
      ? await fetcher(hop === 0 ? input : url, init)
      : await requestPublicUrl(url, init);
    const location = response.headers.get("location");
    if (!location || !REDIRECTS.has(response.status)) {
      return boundedResponse(response, init.method);
    }

    await response.body?.cancel();
    if (!URL.canParse(location, url)) {
      throw new BlockedUrlError("url_source_invalid_redirect");
    }
    const next = new URL(location, url);
    if (next.origin !== url.origin) {
      const accept = new Headers(init.headers).get("accept");
      init = { ...init, headers: accept ? { Accept: accept } : {} };
    }
    if (init.method === "POST" && [301, 302, 303].includes(response.status)) {
      init = { ...init, method: "GET" };
    }
    url = next;
  }
  throw new BlockedUrlError("url_source_redirect_limit");
}

async function boundedResponse(response: Response, method?: string) {
  if (!response.body) return response;
  if (method === "HEAD" || !response.ok) {
    await response.body.cancel();
    return response;
  }
  if (Number(response.headers.get("content-length")) > MAX_BODY_BYTES) {
    await response.body.cancel();
    throw new Error("url_source_response_too_large");
  }
  const chunks: Uint8Array[] = [];
  const reader = response.body.getReader();
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new Error("url_source_response_too_large");
    }
    chunks.push(value);
  }
  return new Response(Buffer.concat(chunks), response);
}

// Validate the addresses actually passed to the socket, including on redirects.
const publicLookup: LookupFunction = (host, options, callback) => {
  lookupPublicHost(host).then(
    (addresses) => {
      if (options.all) callback(null, addresses);
      else callback(null, addresses[0].address, addresses[0].family);
    },
    (error) => callback(error, ""),
  );
};

async function requestPublicUrl(url: URL, init: RequestInit) {
  const get = url.protocol === "https:" ? getHttps : getHttp;
  const message = await new Promise<IncomingMessage>((resolve, reject) => {
    get(
      url,
      {
        method: init.method,
        signal: init.signal ?? undefined,
        headers: Object.fromEntries(new Headers(init.headers)),
        lookup: publicLookup,
        agent: false,
      },
      resolve,
    ).on("error", reject);
  });
  try {
    return toResponse(message, init.method);
  } catch (error) {
    message.destroy();
    throw error;
  }
}

function toResponse(message: IncomingMessage, method?: string) {
  const status = message.statusCode ?? 502;
  const headers = new Headers();
  for (const [name, value] of Object.entries(message.headers)) {
    if (typeof value === "string") headers.set(name, value);
  }
  const empty = method === "HEAD" || [204, 205, 304].includes(status);
  if (empty) message.resume();
  const body = empty
    ? null
    : (Readable.toWeb(message) as ReadableStream<Uint8Array>);
  return new Response(body, { status, headers });
}
