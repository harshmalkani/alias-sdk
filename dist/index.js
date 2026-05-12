// src/index.ts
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
export {
  AliasClient,
  HttpError as AliasHttpError,
  index_default as default
};
