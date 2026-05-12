# alias-sdk

Official JavaScript / TypeScript SDK for [alias.live](https://aliasurlshortener.com).

## Install

```bash
npm install aliaslive-sdk
```

## Quick start

```ts
import { AliasClient } from 'aliaslive-sdk';

const alias = new AliasClient({ apiKey: 'alias_xxxxxxxxxxxx' });

// Shorten a single URL
const { shortUrl } = await alias.shorten('https://example.com/very-long-path');
console.log(shortUrl); // https://alias.live/abc123

// Custom slug
const result = await alias.shorten('https://example.com', { slug: 'my-link' });

// With password and expiry
const result = await alias.shorten('https://example.com', {
  slug:      'secret',
  password:  'hunter2',
  expiresAt: '2025-12-31T23:59:59Z',
});
```

## Bulk shortening

```ts
const results = await alias.bulkShorten([
  { destination: 'https://example.com/page-one' },
  { destination: 'https://example.com/page-two', slug: 'page-two' },
]);

for (const r of results) {
  if (r.error) {
    console.error(`Failed: ${r.destination} — ${r.error}`);
  } else {
    console.log(`${r.destination} → ${r.shortUrl}`);
  }
}
```

## Link management

```ts
// List links (paginated)
const { links, total } = await alias.links.list();
const page2 = await alias.links.list(2, 20);

// Delete
await alias.links.delete('my-link');

// Analytics
const stats = await alias.links.analytics('my-link', { days: 30 });
console.log(stats.total_clicks);
console.log(stats.countries);
```

## Error handling

```ts
import { AliasClient, AliasHttpError } from 'alias-sdk';

try {
  await alias.shorten('https://example.com', { slug: 'taken' });
} catch (err) {
  if (err instanceof AliasHttpError) {
    console.error(err.status, err.code, err.message);
    // 409 CONFLICT Slug already exists
  }
}
```

## API key

Generate one at [aliasurlshortener.com/account](https://aliasurlshortener.com/account) → API Keys.

## CommonJS

```js
const { AliasClient } = require('aliaslive-sdk');
```
