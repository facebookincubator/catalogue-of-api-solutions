# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.3.1] - 2026-09-15

### Changed

- Flatten the Creators section: the five modules and `SOLUTION-DESIGN.md` move from `solutions/creators/creator-discovery-and-partnership-ads-booster/` up into `solutions/creators/`. The folder name repeated the one solution set the section holds. Solution names are unchanged; the `README.md` index and the `CONVENTIONS.md` links in `SOLUTION-DESIGN.md` are retargeted at the new paths.

### Fixed

- Indent the sub-bullets and parameter tables in the five Creators modules to the ordered-list content column. At two spaces they sat below the three-space column of a `1.` item, so every renderer read them as a new top-level list and broke them out of the step they belong to.

## [1.3.0] - 2026-09-01

### Changed

- Replace the four separate **Creators** solutions — Instagram Creator Discovery, Facebook Creator Discovery, Recommended Creator Content and Partnership Ads Booster — with a single modularised solution set, **Creator Discovery and Partnership Ads Booster**, structured as one module per stage of the end-to-end creator flow: **Creator Discovery**, **Organic Content Creation**, **Permissioning**, **Advertisable Content** and **Partnership Ads Creation**.
- Adopt the **folder-per-solution** layout for the Creators section. The five modules live in `solutions/creators/creator-discovery-and-partnership-ads-booster/`, superseding `solutions/creators/instagram-creator-discovery.md`, `facebook-creator-discovery.md`, `recommended-creator-content.md` and `partnership-ads-booster.md`.
- Merge Instagram Creator Discovery and Facebook Creator Discovery into a single **Creator Discovery** module, so a build covers both surfaces from one specification instead of duplicating the discovery pattern per platform.
- Distribute **Recommended Creator Content** across **Advertisable Content** and **Partnership Ads Creation**, and retire the name. Meta's ranking of creator content is a property of the advertisable-content flow — surfaced through `is_recommended` and the default `sort_by=RECOMMENDED` — rather than a separate API, and the previous naming implied otherwise.
- Fold **Partnership Ads Booster** into **Permissioning** and **Partnership Ads Creation**, removing the duplicated coverage of the Partnership Ads Advertisable Content API and the adcreative flow that previously appeared in both it and Recommended Creator Content.
- Update the `README.md` index to a single Creator Discovery and Partnership Ads Booster row linking the solution design and the five modules, and note that more than one solution is now modular.
- Retarget the creator error-code rows in `CONVENTIONS.md` at the new module names.

### Added

- Add `solutions/creators/creator-discovery-and-partnership-ads-booster/SOLUTION-DESIGN.md`, holding what the five modules share: why the solution is modular, how the modules interlink, the token model, the two permission routes, the eligibility field reference, the access and permissions model, the partial-data rules, the error codes and the human-review requirement for writes.
- Document the **token model** as the organising constraint of the solution set: the five modules are not all called with the same token, and two post-level permissioning routes — allowing a post to be boosted and minting an ad code — require a token held by the **creator** rather than the brand or its agency. An agency that does not build a creator-facing login cannot offer those routes at all.
- Add **Permissioning** as a module in its own right, specifying both routes end to end for the first time. Instagram account-level via `POST`/`GET` `<BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions` (request by `creator_instagram_account` or `creator_instagram_username`, list filtered by `creator_username`, revoke with `revoke=true`, batch as an array of actions, `limit` up to 1,000); the approved-creator list via `GET`/`POST`/`DELETE` `<USER_ID>/branded_content_tag_approval` (maximum 100 user IDs per request, all-or-nothing on `POST`); the per-post boost toggle via `GET`/`POST` `<IG_MEDIA_ID>/branded_content_partner_promote` (`sponsor_id`, `permission`); and ad codes via `POST`/`DELETE` `<IG_MEDIA_ID>/partnership_ad_code`. None of these endpoints appeared anywhere in the catalogue previously.
- Document **Facebook account-level permissioning** as a separate implementation from the Instagram one — base URL `partnership-ads/fb-account-level-permissions/<PAGE_ID>`, an `Authorization: Bearer` header, the `facebook_branded_content_ads_brand` scope, the `status`/`partner_page_ids`/`permission_direction` filters, and the `send-request`, `cancel-request`, `accept-request`, `reject-request` and `remove-permission` actions — so a build treats the two surfaces as separate clients behind one interface rather than assuming account-level is Instagram-only.
- Document that ad codes are the only route that reaches **archived content and hidden Collab posts**, that the receiving brand partner replaces any existing paid partner, and that previously boosted content cannot be edited but can be boosted again.
- Add **Organic Content Creation**, covering the [Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing) for agencies that produce content on the advertiser's behalf: container creation and `media_publish`, reels, stories and carousels, resumable video upload via `rupload.facebook.com`, `status_code` polling, and the 100-posts-per-rolling-24-hours limit read from `content_publishing_limit`.
- Document the **paid partnership label at publish time** via `branded_content_sponsor_ids` (maximum 2) and `is_paid_partnership`, including that pre-approving a creator through `branded_content_tag_approval` is what makes the label resolve to the brand name immediately instead of sitting pending.
- Document the newer Instagram creator filters in **Creator Discovery**: `custom_audience_id` for follower overlap with the brand's own customers, `creator_follower_growth`, `creator_latest_post_activity`, `major_audience_device_type`, `major_audience_states` and `reels_interaction_rate`.
- Add the `<IG_USER_ID>/creator_marketplace_brand_info` endpoint, which supplies the custom audiences behind `custom_audience_id`, requires `ads_management` on top of the discovery scopes but takes no ad account ID, and reports whether the brand has ad account access at all through `custom_audiences_access_status`.
- Document the **new ad creative** route in **Partnership Ads Creation** — `POST act_<AD_ACCOUNT_ID>/adcreatives` with `page_id` set to either the brand's or the creator's Facebook Page to choose the primary identity, the required `degrees_of_freedom_spec.creative_features_spec`, and the delivery consequence of an unlinked creator Instagram/Facebook pair — alongside the existing boost-an-existing-post route.
- Document `eligibility_errors` on `partnership_info`, so a build can explain why content is not `AD_READY` before contacting a creator.
- Record that **Permissioning** and **Advertisable Content** can be built in either order, depending on where the content came from: commissioned content has a known creator from the outset, so the permission is secured first, whereas content a creator posted independently has to be discovered first and its `partnership_info` read to see which posts still need permission.

### Fixed

- Correct the Facebook content-search `sort_by` values carried over from the previous Facebook Creator Discovery solution. `followers` and `relevance` belong to the creators endpoint; the content endpoint takes `create_time` (default), `clicks`, `comments`, `interactions`, `reach`, `reactions`, `shares` or `views`.
- Correct the Facebook `content_type` filter values, also carried over. The filter accepts `LINKS`, `LIVE`, `PHOTOS`, `REELS`, `TEXT` and `VIDEOS`; `story` is a content-type breakdown on the insights metrics, not a filter value, and `TEXT` was missing.
- Correct the Instagram creator insights time ranges, which previously used Facebook's `L90` notation. The Instagram endpoint takes literal enums — `this_week`, `last_14_days`, `this_month`, `last_90_days`, `lifetime` — and the two surfaces do not share a time-range vocabulary.
- Separate the two meanings of error `10`, previously documented as a single "creator invited but not onboarded" case for both surfaces. On Facebook it means the creator is not onboarded to insights sharing; on Instagram it is a permission denial, raised either because the app lacks `instagram_creator_marketplace_discovery` or because the brand is not eligible to onboard.
- Replace the `3961021`–`3961025` error range with the documented codes `3961021`, `3961022` and `3961024`, and add the previously undocumented `3961009`, `3961015` and `3961016`–`3961019`.
- Show the partnership ad code nested inside the `branded_content` object on `POST act_<AD_ACCOUNT_ID>/adcreatives`, rather than as a top-level `instagram_boost_post_access_token` parameter.
- Remove the undocumented claim, carried over from the previous Instagram Creator Discovery solution, that `total_followers` is the only insights metric returned for a creator who has not onboarded. What the reference actually documents is that `gender` and `age_bucket` are available only for onboarded creators, that `similar_to_creators` matches only onboarded creators, and that a `username` search returns an eligible professional account regardless of onboarding status. Read the `onboarded_status` response field rather than inferring onboarding from missing data.

### Removed

- Remove `solutions/creators/instagram-creator-discovery.md`, `solutions/creators/facebook-creator-discovery.md`, `solutions/creators/recommended-creator-content.md` and `solutions/creators/partnership-ads-booster.md`. Their content is carried into the five modules above.

## [1.2.1] - 2026-08-26

### Changed

- Update 71 developer documentation URLs across 21 files, following the migration of Meta's developer documentation site from `/docs/` to the new `/documentation/` platform. Three of the updated links were previously dead. Link text and surrounding content are unchanged.
- Point the **Business Management API** link in **AI Creative Enhancer** and **Reels Performant Creative Dashboard** at the [ad accounts asset-management guide](https://developers.facebook.com/docs/business-management-apis/business-asset-management/guides/ad-accounts); both solutions extract ad account IDs but linked the catalogue guide.

## [1.2.0] - 2026-08-24

### Changed

- Replace the single **Opportunity Score Dashboard** solution with a modularised four-part progression — **Observe**, **Specialise**, **Apply** and **Measure** — each a self-contained module that builds on the one before it, so a build can start read-only and add write and experimentation capability incrementally.
- Introduce the first **folder-per-solution** layout in the catalogue. The four modules live in `solutions/foundational/opportunity-score-dashboard/` as `observe.md`, `specialise.md`, `apply.md` and `measure.md`, superseding `solutions/foundational/opportunity-score-dashboard.md`.
- Write each module's Solution overview to stand on its own, so a single module file can be handed to a coding agent without the others. Cross-module context is a pointer to the solution design rather than a dependency baked into the overview.
- Re-frame the strategic opportunity of each module for an agency audience, with per-module KPIs (portfolio coverage, share of relevant recommendations surfaced, adoption rate, incremental lift) in place of the single solution's combined KPI line.
- Update the `README.md` index to a single Opportunity Score Dashboard row linking the solution design and the four modules, and document how to load a modular solution into an LLM.

### Added

- Add `solutions/foundational/opportunity-score-dashboard/SOLUTION-DESIGN.md`, holding what the four modules share: why the solution is modular, how the modules interlink, the recommendation categorisation, the `recommendation_stages` routing table, a core-field reference, the access and permissions model, the human-review requirement for writes, and the score disclaimer.
- Add **Observe**, the read-only foundation: reads `opportunity_score` per ad account (`act_<AD_ACCOUNT_ID>?fields=opportunity_score`) alongside `<BUSINESS_ID>/recommendations` for portfolio-wide extraction, and documents the `scopes` filter and the 100-accounts-per-page limit.
- Add **Specialise**, a filtering and prioritisation layer over Observe: maps agency specialisms onto recommendation categories and documents the `recommendation_names`, `recommendation_stages`, `scopes` and `locale` parameters.
- Add **Apply**, the write path: documents the three adoption routes (one-click `POST act_<AD_ACCOUNT_ID>/recommendations`, Ads Manager `url` deeplink, custom Campaign/Ad Set/Ad workflow), the type-specific `extra_data` shapes, and the requirement to re-fetch the perishable `recommendation_signature` immediately before applying.
- Add **Measure**, an experimentation lens built on the [Ad Study API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study): documents `POST <BUSINESS_ID>/ad_studies` with `type=SPLIT_TEST`, control/treatment `cells` (`treatment_percentage` minimum 10, summing to at most 100), the post-launch immutability of `start_time` and `treatment_percentage`, and reading results via `GET <AD_STUDY_ID>/cells`.
- Require a **human review gate** in **Measure**: the tool composes each experiment as a shell — proposed cells, object assignment, split, window and success metric — which a practitioner reviews and explicitly launches. No code path may publish a study unattended, because a running study's `start_time`, `treatment_percentage` and cell membership can no longer be changed.
- Classify the 35+ recommendation types into Audience, Creative, Signals, Campaign Optimisation, Catalog, Partnership Ads and Messaging, as a shared reference in the solution design used by all four modules.
- Document the routing of pre-flight versus mid-flight recommendations — pre-flight recommendations are adopted through the Ads Manager campaign-creation flow via the `url` deeplink, not through the apply API — with a `recommendation_stages` routing table in the solution design.
- Document which recommendations can be applied via the API in **Apply**, with a reference table of the 14 types that have a documented `extra_data` shape — `ADVANTAGE_PLUS_AUDIENCE`, `APLUSC_STANDARD_ENHANCEMENTS_BUNDLE`, `AUTOFLOW_OPT_IN`, `AUTOMATIC_PLACEMENTS`, `BACKGROUND_GENERATION`, `CONVERSION_LEADS_OPTIMIZATION`, `CREATIVE_FATIGUE`, `LANDING_PAGE_VIEW_OPTIMIZATION_GOAL`, `MUSIC`, `PERFORMANT_CREATIVE_REELS_OPT_IN`, `PRODUCT_SET_BOOSTING`, `SCALE_GOOD_CAMPAIGN`, `SHOPS_ADS_SAOFF` and `UNCROP_IMAGE` — sourced from the [Recommendation-specific parameters](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations#recommendation-specific-parameters) documentation, a much smaller set than the full recommendation-types table.
- Document that omitting an optional `object_selection` applies the recommendation to all IDs on the recommendation target, and that `recommendation_signature` sits outside `extra_data` and is required on every apply call.
- Document a runtime applicability check in **Apply**: `recommendation_signature` is absent for recommendations that cannot be resolved in the API, so gate the one-click path on its presence and fall back to the deeplink.
- Document the `opportunity_score_history` window constraints in **Apply**: `from_date` defaults to 14 days before `to_date` and must not precede it by more than 45 days, with the most recent ~2 days of data potentially missing. Chart the score over time as a line chart annotated with the `get_reason` `changelog` explanations.
- Document the access model once, in the solution design, as the three gates a call must pass: **app permissions** (`ads_read` to read; `ads_read` and `ads_management`, or `ads_management` alone, to read and apply — `ads_management` covers reads too), **ownership** (Standard Access for ad accounts the agency owns, Advanced Access via App Review for ad accounts the advertiser owns, since Advanced Access is required for any asset you do not own), and **user permissions** (`Insights` to read or `Full Control` to read and apply, applied to the user or system user). Standard Access can be used to test the apply `POST` carrying a `recommendation_signature`.
- Add a disclaimer in **Measure** that a high or rising Opportunity Score does not reflect actual or future performance — the experiment measures the outcome, the score signals the opportunity.

## [1.1.0] - 2026-08-19

### Changed

- Update **Recommended Creator Content** and **Partnership Ads Booster** to reference the [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) (Content Discovery API), which returns branded content, UGC, affiliate posts, collabs, product and reposted content across Instagram and Facebook from a single `<BUSINESS_ID>/partnership-ads-advertisable-content` call.
- Move eligibility and permission gating in both Creators solutions from `has_permission_for_partnership_ad` and `eligibility_errors` to `partnership_info{ad_eligibility,permission_status,permission_type,ad_code}`, and call out that `partnership_info` is an array with one entry per tagged partner, so callers must resolve the relevant entry rather than reading the first.

### Added

- Document the access-token permission model for the Content Discovery API: `business_management` plus at least one of `facebook_branded_content_ads_brand` or `instagram_branded_content_ads_brand`, with `instagram_basic` additionally required alongside the Instagram scope.
- Document the filter, sort and field-expansion parameters, including `is_recommended`, `sort_by`, `content_types`, `ad_eligibilities`, `ad_usages`, `platform_types`, `media_types`, `post_types`, `country_codes`, `start_date`/`end_date` and `search_key`.
- Document the `organic_insights` field for prioritising candidate content by organic performance before boosting.

### Deprecated

- Mark the platform-specific `branded_content_advertisable_medias` (Instagram) and `advertisable-posts` (Facebook) endpoints as superseded by the unified endpoint, and add migration guidance to both affected solutions.

## [1.0.0] - 2026-08-10

### Added

- Publish the **Catalogue of API Solutions** — a catalogue of buildable solutions that can be developed on top of the Meta Marketing API.
- Add `README.md` with the project overview, LLM-assisted usage guidance for generating MVP code and UI mock-ups, a Media/Product/Developer ownership matrix, top-level build conventions, and an index of all 22 solutions by category.
- Structure every solution as a self-contained blueprint covering the strategic opportunity (the "why"), a solution overview (the "what"), the API specification with endpoints and developer-doc links (the "how"), and a build specification of high-level steps to ship it.
- Add two Foundational solutions: Opportunity Score Dashboard and Quality Assurance.
- Add the Performance solution: Value Rules Engine.
- Add three Signals solutions: Signals Opportunity Dashboard, Signals Health Dashboard, and Conversions API Gateway Control Panel.
- Add the Leads solution: Leads Retrieval Set-up & Checker.
- Add two Catalogue solutions: Catalogue Health Dashboard and Catalogue Batch & Feed Optimiser.
- Add four Creators solutions: Instagram Creator Discovery, Facebook Creator Discovery, Recommended Creator Content, and Partnership Ads Booster.
- Add three Creative solutions: Reels Performant Creative Dashboard, AI Creative Enhancer, and Creative Fatigue Notifier.
- Add two Measurement solutions: Experiment Analysis and Marketing Mix Modelling (Robyn).
- Add four Miscellaneous solutions: Reservation Planner, Insights Data Warehouse & Dashboard, Targeting & Reach Estimate, and Audience Uploader.
- Add `CONVENTIONS.md`, a shared conventions and domain primer covering the ads entity hierarchy, Graph API mechanics, units/ID/status gotchas, the access and auth model, rate limits and data freshness, asynchronous Insights API jobs, error handling with common error codes, and a glossary.
- Establish shared build conventions across all solutions: Graph API base URL, the `act_` ad-account prefix rule, standard placeholder tokens, the owned/client portfolio enumeration scale pattern, and scheduled-job recommendations.

[1.3.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.2.1...v1.3.0
[1.2.1]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/facebookincubator/catalogue-of-api-solutions/releases/tag/v1.0.0
