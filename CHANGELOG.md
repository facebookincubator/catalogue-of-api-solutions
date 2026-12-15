# Changelog

All notable changes to this project are recorded in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project
follows [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.0] - 2026-12-14

### Added

- **Solutions Explorer**, an interactive demo in `solutions/solutions-explorer/` that previews
  catalogue solutions with fictional sample data. Switch on **API view** to see which API call
  powers each metric.
- A GitHub Pages workflow that deploys the static explorer. The explorer uses system fonts and does
  not load any font files.

## [2.0.0] - 2026-11-17

Every solution file has been rebuilt, so an AI coding agent can build a mock-up and backend from it
that match what the Meta developer documentation supports.

### Added

- **YAML specifications in every module.** Each module has `solution-spec` YAML blocks that list
  exactly what to build: the fields and metrics, the widgets that show them and the screens.
- **Fields, metrics and widgets.** A field is a value such as a name or status. A metric is a
  measure such as spend or a count. A widget is a number, chart, table, list or form that shows
  them, and never adds data of its own.
- **A build workflow** in the README: mock-up first, then approval, then the backend.
- **New sections in `CONVENTIONS.md`:** the business filter, Ads Manager links and number formats.
- **`AGENTS.md`, with a User-Agent tag.** Tools built from the catalogue append the COAS tag to the
  value of the `User-Agent` HTTP request header on every request their backend sends to the Graph
  API, to identify the source of the requests. The tag is `coas/` and the catalogue's latest major
  version, such as `coas/2.0`, and it's always appended, never replacing the existing value. Every solution file has the same short line
  pointing coding agents to `AGENTS.md`.

### Changed

- **Every solution** now explains its purpose and goal more clearly, and specifies what to build
  to reach it: the Opportunity Score Dashboard (Observe, Specialise, Apply and Measure), Quality
  Assurance, Value Rules Engine, Signals Opportunity Dashboard, Signals Health Dashboard,
  Conversions API Gateway Control Panel, Leads Retrieval Set-up & Checker, Catalogue Health
  Dashboard, Catalogue Batch & Feed Optimiser, the Creators modules, Reels Performant Creative
  Dashboard, AI Creative Enhancer, Creative Fatigue Notifier, Experiment Analysis, Marketing Mix
  Modelling (Robyn), Reservation Planner, Insights Data Warehouse & Dashboard, Targeting & Reach
  Estimate and Audience Uploader.
- **Checked against the developer documentation.** Anything the docs don't support was removed or
  corrected.
- **One business filter** for every solution, described once in `CONVENTIONS.md` instead of in each
  module.
- **"APIs & developer docs" tables are now "References"**, because they also list guides and Help
  Centre articles.

### Removed

- The delivery estimate from Targeting & Reach Estimate. It will become a solution of its own.

## [1.3.1] - 2026-09-15

### Changed

- Moved the Creators files up one folder, from
  `solutions/creators/creator-discovery-and-partnership-ads-booster/` to `solutions/creators/`. The
  links in the README and the solution design point to the new paths.

### Fixed

- Fixed the indentation of sub-bullets and tables in the five Creators modules, so they show under
  the right step.

## [1.3.0] - 2026-09-01

### Changed

- Replaced the four Creators solutions (Instagram Creator Discovery, Facebook Creator Discovery,
  Recommended Creator Content and Partnership Ads Booster) with one solution in five modules:
  Creator Discovery, Organic Content Creation, Permissioning, Advertisable Content and Partnership
  Ads Creation.
- Merged Instagram and Facebook creator discovery into one module.
- Updated the README index and the creator error codes in `CONVENTIONS.md` to match.

### Added

- Added a solution design for the Creators modules, covering what they share: how they connect, the
  access tokens, the permission routes, access, partial data, error codes and human review.
- Added Permissioning, covering the Instagram and Facebook permission routes, the approved-creator
  list, letting a post be boosted, and partnership ad codes.
- Added Organic Content Creation, covering publishing to Instagram with the paid partnership label.
- Added newer Instagram creator filters to Creator Discovery, such as audience overlap with the
  brand's customers.
- Added creating a new ad creative to Partnership Ads Creation, alongside boosting an existing post.
- Documented `eligibility_errors`, which explains why content isn't ready to boost.

### Fixed

- Corrected the Facebook content search sort values and content type filter values.
- Corrected the Instagram creator insights time ranges.
- Split error `10` into its separate Facebook and Instagram meanings.
- Corrected the creator error code list.
- Showed the partnership ad code inside the `branded_content` object when creating an ad creative.
- Removed an unsupported claim about which insights are returned for creators who haven't
  onboarded.

### Removed

- Removed the four old Creators solution files. Their content is in the five new modules.

## [1.2.1] - 2026-08-26

### Changed

- Updated 71 developer documentation links in 21 files, after the docs moved from `/docs/` to
  `/documentation/`. Three of these links were broken before.
- Pointed the Business Management API link in AI Creative Enhancer and Reels Performant Creative
  Dashboard at the ad accounts guide.

## [1.2.0] - 2026-08-24

### Changed

- Split the Opportunity Score Dashboard into four modules, Observe, Specialise, Apply and Measure,
  so a build can start read-only and add writing and experiments later.
- Gave the Opportunity Score Dashboard its own folder, the first solution to have one.
- Wrote each module so it can be handed to a coding agent on its own.
- Updated the README index and explained how to load a modular solution.

### Added

- Added a solution design for the Opportunity Score modules, covering what they share: the
  recommendation categories, how each stage of recommendation is applied, a field reference,
  access, human review and a note that the score doesn't predict performance.
- Added Observe (read the score and recommendations), Specialise (filter recommendations by
  specialism), Apply (apply recommendations) and Measure (test the effect with an experiment).
- Required a person to review and launch every experiment in Measure.
- Grouped the recommendation types into seven categories.
- Listed the 14 recommendation types that can be applied through the API.
- Documented the limits of the Opportunity Score history.

## [1.1.0] - 2026-08-19

### Changed

- Updated Recommended Creator Content and Partnership Ads Booster to use the Partnership Ads
  Advertisable Content API, which returns content from Instagram and Facebook in one call.
- Moved eligibility and permission checks to the `partnership_info` field, which has one entry per
  tagged partner.

### Added

- Documented the permissions, filters, sorting and organic insights for the Advertisable Content
  API.

### Deprecated

- Marked the older Instagram and Facebook advertisable content endpoints as replaced by the new
  one.

## [1.0.0] - 2026-08-10

### Added

- Published the Catalogue of API Solutions: buildable solutions on top of the Meta Marketing API.
- Added the README, with an overview, how to use the catalogue with an AI coding agent, who owns
  what, build conventions and an index of 22 solutions.
- Gave every solution the same structure: why, what, the API specification and the build steps.
- Added `CONVENTIONS.md`, a primer on Meta ads and the Marketing API, with a glossary.

[2.1.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.3.1...v2.0.0
[1.3.1]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/releases/tag/v1.0.0
