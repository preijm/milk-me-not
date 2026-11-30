# Milk Me Not 🥛

[![Built with Lovable](https://img.shields.io/badge/Built%20with-Lovable-ff69b4)](https://lovable.dev)
[![CI](https://github.com/preijm/milk-me-not/actions/workflows/ci.yml/badge.svg)](https://github.com/preijm/milk-me-not/actions/workflows/ci.yml)
[![CodeQL](https://github.com/preijm/milk-me-not/actions/workflows/codeql.yml/badge.svg)](https://github.com/preijm/milk-me-not/actions/workflows/codeql.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Website](https://img.shields.io/website?url=https%3A%2F%2Fmilkmenot.com)](https://milkmenot.com)

## What is Milk Me Not?

Milk Me Not is a community-driven platform for discovering and rating plant-based milk alternatives. We're building a comprehensive database of dairy-free milks tested by real people, helping you find the perfect plant milk for your coffee, cereal, or cooking needs.

## The Goal

Together, we're mapping the world of plant-based milk alternatives. With hundreds of products across dozens of brands and countless flavor variations, finding the right plant milk can be overwhelming. Milk Me Not makes it easy by crowdsourcing taste tests and ratings from our community.

## How It Works

1. **Discover** – Browse our database of plant milks, filtered by base (oat, soy, almond, etc.), brand, flavor, and properties (barista, organic, sugar-free).

2. **Test** – Try a plant milk and log your experience. Scan its barcode, rate it, add notes about taste and texture, and share whether it works for your preferred drink.

3. **Share** – Your tests contribute to aggregate ratings, helping others discover the best plant milks for their needs.

4. **Explore** – See what the community is testing through our feed, discover trending products, and find hidden gems from around the world.

## Features

- 🔍 **Product Search** – Find plant milks by brand, base type, flavor, and properties
- 📷 **Barcode Scanning** – Scan a carton to find its product, on Android and iPhone alike
- ⭐ **Community Ratings** – See aggregate scores from real user tests on the Scoreboard
- 📊 **Detailed Results** – Filter and sort by rating, price-quality ratio, and more
- 🏷️ **Brand Pages** – Who owns a brand, and whether you can still buy it
- 📰 **Community Feed** – Recent tests with photos, likes and comments, plus notifications
- 🌍 **World Map** – See where in the world plant milks have been tested
- 📱 **Install as an App** – Add milkmenot.com to your phone's home screen (Progressive Web App)
- 🔐 **Sign-in** – Email and password or Google; optional two-step sign-in for admins

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4
- **UI Components:** shadcn/ui, Radix UI, Framer Motion
- **Backend:** Supabase (PostgreSQL, Auth, Edge Functions, Storage)
- **Hosting:** Cloudflare Workers
- **Maps:** Mapbox GL JS
- **Barcode scanning:** ZXing
- **Error reporting:** Sentry
- **Tests:** Vitest and Playwright

## Development

[Bun](https://bun.sh) is required: the dev and build scripts run their setup steps through `bunx`.

```sh
# Install dependencies
bun install

# Optional: copy the example env file and add a Mapbox token for the world map
cp .env.example .env

# Start the development server (http://localhost:8080)
npm run dev

# Build for production
npm run build

# Lint, type check and test
npm run lint
bunx tsc --build
bunx vitest run
npm run test:e2e
```

The app talks to the hosted Supabase project out of the box; nothing needs to be set for it. Database changes are tested against a local Supabase stack first (needs Docker); see [docs/supabase.md](./docs/supabase.md).

More background on how the project is put together lives in [`docs/`](./docs).

## Contributing

We welcome contributions! Please read our [Contributing Guide](./CONTRIBUTING.md) for details on our development process, code style, and how to submit pull requests. All contributors are expected to follow our [Code of Conduct](./CODE_OF_CONDUCT.md).

## Changelog

See [CHANGELOG.md](./CHANGELOG.md) for notable changes, and [GitHub Releases](https://github.com/preijm/milk-me-not/releases) for the notes of each version.

## Links

- **Website:** [milkmenot.com](https://milkmenot.com)
- **Lovable Project:** [lovable.dev/projects/534a6b8e-9504-4d1c-9f7f-e02ff5b37b5b](https://lovable.dev/projects/534a6b8e-9504-4d1c-9f7f-e02ff5b37b5b)

---

*Built with [Lovable](https://lovable.dev)*
