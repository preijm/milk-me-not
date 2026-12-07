# Changelog

All notable changes to MilkMeNot will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Versions are cut by hand from the Release workflow, and each one's full notes
(every commit since the previous tag) are on
[GitHub Releases](https://github.com/preijm/milk-me-not/releases). This file
keeps the highlights.

## [Unreleased]

## [1.0.36] - 2026-12-07

Everything since v1.0.35 (27 August 2026).

### Added
- Brand pages: who owns a brand, its home country and website, where it has been rated, whether you can still buy it, and the community's verdict, with a brand index you can sort and filter
- Product pages rank every rated milk ("#8 of 97 oat milks"), and the rank opens the Scoreboard at that milk
- Product pages show ratings as photo tiles, the milks beside it on the board, and the shops and countries it was spotted in
- Members can delete their own account from Settings
- Usernames are shown publicly, and a taken username is named plainly
- Google sign-in on the web
- Optional two-step sign-in for admins, with recovery codes
- Admins can add product properties from the picker and correct which product a barcode leads to
- Barcode scans match every barcode a product is known by, and ask before recording a new one
- Install milkmenot.com on a phone's home screen as an app, with a branded launch screen
- Privacy policy page
- Every rated product and brand page has its own HTML head and is listed in the sitemap
- A growth chart on the About page
- Error reporting to Sentry, without locating visitors by their connection
- Weekly database and photo backups, monitored from GitHub
- A live-site browser smoke test after every deploy, and GitHub issues when the site or the pipeline breaks

### Changed
- A refreshed look for the home page, product pages, the sign-in page, How it works and Settings
- After a deploy, an open tab reloads on the next link click instead of showing an update banner
- The feed loads thumbnails instead of full-size phone photos
- Big phone photos are accepted, since they are shrunk before upload anyway
- The results board is called the Scoreboard throughout, and its sort menu is a row of short chips
- The site stays light when a phone is in dark mode
- Mobile pages point at the home-screen install instead of an APK
- The app uses Supabase's publishable and secret keys; the legacy API keys are gone
- Brand facts and logos for dozens more brands
- Releases are cut on request instead of on every merge

### Removed
- The Lovable editor script, which sent every visitor's IP address to Lovable
- react-hook-form and @hookform/resolvers, which nothing used
- Capacitor and the native app shell; the home-screen install replaces it

### Fixed
- Sign out from the account and profile pages signs you out at once
- The username rule is enforced; names like "bad name!" no longer save
- A tab left open across a deploy reloads once instead of showing an error page
- The home board shows an empty tile, not a question mark, while it loads
- The shop a tester types is no longer replaced
- Product page and feed refresh after a product is edited
- Mobile layouts of the feed card and the Scoreboard
- Brand logos that looked cropped or haloed in dark mode

## 1.0.0 - 2024-12-01

### Added
- **Core Features**
  - Plant milk rating system with 1-5 star ratings
  - Product database with brands, names, and flavors
  - Barista edition product support
  - Photo capture for milk tests
  - Notes and shop location tracking
  - Price/quality ratio ratings

- **Social Features**
  - Community feed with user submissions
  - Like and comment functionality
  - User profiles with avatars
  - Notification system for interactions

- **Discovery**
  - Product search with fuzzy matching
  - Filter by brand, flavor, and properties
  - Sort by rating, date, and name
  - Aggregated results view
  - Interactive world map showing test locations

- **User Experience**
  - Progressive Web App (PWA) support
  - Mobile-responsive design
  - Dark/light theme support
  - Country-based filtering
  - Barcode scanner for products

- **Authentication**
  - Email/password authentication
  - Password reset functionality
  - User profile management
  - Notification preferences

### Technical
- Built with React 18, TypeScript, and Vite
- Supabase backend with PostgreSQL
- Row Level Security (RLS) policies
- Tailwind CSS with custom design system
- Framer Motion animations
- Mapbox integration for world map

---

## Version History

| Version | Date | Description |
|---------|------|-------------|
| 1.0.36 | 2026-12-07 | Brand pages, home-screen install, account deletion; see above |
| 1.0.35 | 2026-08-27 | Notes for 1.0.1 to 1.0.35 are on [GitHub Releases](https://github.com/preijm/milk-me-not/releases) |
| 1.0.0 | 2024-12-01 | Initial public release |

[Unreleased]: https://github.com/preijm/milk-me-not/compare/v1.0.36...HEAD
[1.0.36]: https://github.com/preijm/milk-me-not/compare/v1.0.35...v1.0.36
