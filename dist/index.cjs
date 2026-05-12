"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  AliasClient: () => AliasClient,
  AliasHttpError: () => HttpError,
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var HttpError = class extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "AliasHttpError";
  }
};
async function request(baseUrl, apiKey, method, path, body, params) {
  const url = new URL(`${baseUrl}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  }
  const res = await fetch(url.toString(), {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Api-Key": apiKey
    },
    body: body !== void 0 ? JSON.stringify(body) : void 0
  });
  const json = await res.json();
  if (!res.ok || !json.success) {
    throw new HttpError(res.status, json.error?.code ?? "UNKNOWN", json.error?.message ?? `HTTP ${res.status}`);
  }
  return json.data;
}
var LinksNamespace = class {
  constructor(_req) {
    this._req = _req;
  }
  /** List links. Paginated — default 10 per page. */
  async list(page = 1, limit = 10) {
    const raw = await this._req("GET", "/links", void 0, { page, limit });
    return {
      links: raw.result,
      total: raw.total,
      totalClicks: raw.total_clicks,
      page: raw.page,
      limit: raw.limit
    };
  }
  /** Delete a link by slug. */
  delete(slug) {
    return this._req("DELETE", `/links/${encodeURIComponent(slug)}`);
  }
  /** Get click analytics for a link. */
  analytics(slug, options) {
    return this._req("GET", `/links/${encodeURIComponent(slug)}/analytics`, void 0, {
      days: options?.days ?? 30
    });
  }
};
var AliasClient = class {
  constructor({ apiKey, baseUrl = "https://alias.live/api/v1" }) {
    if (!apiKey) throw new Error("AliasClient: apiKey is required");
    this._base = baseUrl.replace(/\/$/, "");
    this._key = apiKey;
    this.links = new LinksNamespace(this._req.bind(this));
  }
  _req(method, path, body, params) {
    return request(this._base, this._key, method, path, body, params);
  }
  /**
   * Shorten a single URL.
   *
   * @example
   * const { shortUrl } = await alias.shorten('https://example.com');
   * const { shortUrl } = await alias.shorten('https://example.com', { slug: 'my-link' });
   */
  async shorten(destination, options = {}) {
    const { slug, password, expiresAt } = options;
    const data = await this._req("POST", "/customShort", {
      destination,
      ...slug ? { slug } : {},
      ...password ? { password } : {},
      ...expiresAt ? { expires_at: expiresAt } : {}
    });
    return {
      slug: data.slug,
      shortUrl: `https://alias.live/${data.slug}`,
      destination
    };
  }
  /**
   * Shorten multiple URLs in one request (max 50).
   *
   * @example
   * const results = await alias.bulkShorten([
   *   { destination: 'https://a.com' },
   *   { destination: 'https://b.com', slug: 'b-link' },
   * ]);
   */
  async bulkShorten(items) {
    if (items.length === 0) return [];
    if (items.length > 50) throw new Error("bulkShorten: max 50 items per call");
    const data = await this._req(
      "POST",
      "/links/bulk",
      { links: items }
    );
    return data.results.map((r) => ({
      destination: r.destination,
      slug: r.slug,
      shortUrl: r.short_url,
      error: r.error
    }));
  }
};
var index_default = AliasClient;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AliasClient,
  AliasHttpError
});
