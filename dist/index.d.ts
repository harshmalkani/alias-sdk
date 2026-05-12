/**
 * Alias URL Shortener — Official JavaScript / TypeScript SDK
 *
 * @example
 * ```ts
 * import { AliasClient } from 'alias-sdk';
 *
 * const alias = new AliasClient({ apiKey: 'alias_xxxx' });
 *
 * const { shortUrl } = await alias.shorten('https://example.com');
 * const { shortUrl } = await alias.shorten('https://example.com', { slug: 'my-link' });
 * const results      = await alias.bulkShorten([{ destination: 'https://a.com' }]);
 * const { links }    = await alias.links.list();
 * await alias.links.delete('my-link');
 * const analytics    = await alias.links.analytics('my-link');
 * ```
 */
interface AliasClientOptions {
    /** API key from aliasurlshortener.com/account */
    apiKey: string;
    /** Override the API base URL (default: https://alias.live/api/v1) */
    baseUrl?: string;
}
interface ShortenOptions {
    /** Custom slug (letters, numbers, _ or - ; max 40 chars) */
    slug?: string;
    /** Password to protect the link */
    password?: string;
    /** Expiry as an ISO-8601 datetime string */
    expiresAt?: string;
}
interface ShortenResult {
    slug: string;
    shortUrl: string;
    destination: string;
}
interface BulkItem {
    destination: string;
    slug?: string;
}
interface BulkResult {
    destination: string;
    slug?: string;
    shortUrl?: string;
    error?: string;
}
interface Link {
    slug: string;
    destination: string;
    view_count: number;
    created_at: string;
    expires_at?: string | null;
    has_password: boolean;
    created_via: string;
}
interface LinksPage {
    links: Link[];
    total: number;
    totalClicks: number;
    page: number;
    limit: number;
}
interface Analytics {
    total_clicks: number;
    daily: {
        date: string;
        clicks: number;
    }[];
    countries: {
        country: string;
        count: number;
    }[];
    devices: {
        device: string;
        count: number;
    }[];
    browsers: {
        browser: string;
        count: number;
    }[];
    referrers: {
        referrer: string;
        count: number;
    }[];
}
declare class HttpError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string, message: string);
}
declare class LinksNamespace {
    private readonly _req;
    constructor(_req: <T>(m: string, p: string, b?: unknown, q?: Record<string, string | number>) => Promise<T>);
    /** List links. Paginated — default 10 per page. */
    list(page?: number, limit?: number): Promise<LinksPage>;
    /** Delete a link by slug. */
    delete(slug: string): Promise<void>;
    /** Get click analytics for a link. */
    analytics(slug: string, options?: {
        days?: number;
    }): Promise<Analytics>;
}
declare class AliasClient {
    private readonly _base;
    private readonly _key;
    /** Namespaced link operations: list, delete, analytics. */
    readonly links: LinksNamespace;
    constructor({ apiKey, baseUrl }: AliasClientOptions);
    private _req;
    /**
     * Shorten a single URL.
     *
     * @example
     * const { shortUrl } = await alias.shorten('https://example.com');
     * const { shortUrl } = await alias.shorten('https://example.com', { slug: 'my-link' });
     */
    shorten(destination: string, options?: ShortenOptions): Promise<ShortenResult>;
    /**
     * Shorten multiple URLs in one request (max 50).
     *
     * @example
     * const results = await alias.bulkShorten([
     *   { destination: 'https://a.com' },
     *   { destination: 'https://b.com', slug: 'b-link' },
     * ]);
     */
    bulkShorten(items: BulkItem[]): Promise<BulkResult[]>;
}

export { AliasClient, type AliasClientOptions, HttpError as AliasHttpError, type Analytics, type BulkItem, type BulkResult, type Link, type LinksPage, type ShortenOptions, type ShortenResult, AliasClient as default };
