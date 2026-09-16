## Creator Discovery and Partnership Ads Booster — Creator Discovery

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the token model, the access and permissions gates, and how this module
> relates to Organic Content Creation, Permissioning, Advertisable Content and Partnership Ads
> Creation. Build this module first — every other module is keyed on the creator it identifies.

**Solution overview:** A discovery engine that finds creators for an advertiser across both
Instagram and Facebook, filters them against the advertiser's brief, and reads the performance and
audience insights needed to justify a brand deal. Instagram discovery is recommendation-led — Meta
ranks creators for the brand — while Facebook discovery is filter- and search-led, and also
searches the creators' content directly. The module is read-only: it selects creators, it does not
contact them or spend anything.

**Agency strategic opportunity:** Discovery of net-new creators at portfolio scale, and a creator
capability the agency either does not have today or runs manually through third-party tooling.

**KPIs:** net-new creators surfaced, brand deals struck, volume of branded content produced.

**APIs & developer docs:**

| API | What it does |
| --- | --- |
| [Instagram Creator Marketplace API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/creator-marketplace) | Retrieves creators recommended for a brand, their insights, and their recent and branded content. |
| [Facebook Creator Discovery API](https://developers.facebook.com/documentation/fb-creator-discovery) | Creator-ID-based, or flexible filter and search-based, discovery of content creators and their content. |

> **Prerequisites:** **Facebook Login** determines access on both surfaces. When a brand's admin
> logs in, Meta checks eligibility and onboarding; a brand that has not onboarded is prompted to
> accept the terms of service before any data is returned. Instagram needs
> `instagram_creator_marketplace_discovery`, `instagram_basic`, `pages_manage_metadata`,
> `pages_show_list` and `business_management`. Facebook needs
> `facebook_creator_marketplace_discovery` and `pages_show_list`, must be a **Business-type app**,
> and calls with a **Page access token**. **Advanced Access** is required on both discovery
> permissions — Standard Access is auto-granted and returns simulated test data only. See the
> [solution design](SOLUTION-DESIGN.md#access-and-permissions) for the full model.

**How to use (API specification):**

1. Note all prerequisites above.

2. **Instagram — retrieve recommended creators.** Call the creator marketplace edge with
   creator-based filters: `<IG_USER_ID>/creator_marketplace_creators?creator_countries=['US']&fields=id,username,country,gender…`.

   - *Creator filters:* `creator_countries`, `creator_states` (US only, and `creator_countries=['US']` must also be set), `creator_min_followers`/`creator_max_followers`, `creator_min_engaged_accounts`/`creator_max_engaged_accounts`, `creator_age_bucket`, `creator_gender` (`male`/`female`), `creator_interests` (≤5 of ~20 enums), `reels_interaction_rate`, `creator_latest_post_activity` (`last_7_days`, `last_30_days`, `last_90_days`), `creator_follower_growth` (`top_10_percent`, `top_30_percent`, `top_50_percent`).
   - *Detail:* the follower and engaged-account filters are **bucketed, not free numeric** — `creator_min_followers` accepts `0`, `10000`, `25000`, `50000`, `75000`, `100000`, `250000`, `1000000` and the engaged-account filters accept `0`, `2000`, `10000`, `50000`, `100000`. A value off-bucket is rejected. `creator_age_bucket` and `major_audience_age_bucket` use `18_to_24`-style underscores, not hyphens.
   - *Audience filters:* `major_audience_age_bucket`, `major_audience_gender`, `major_audience_countries`, `major_audience_states` (US only, requires `major_audience_countries=['US']`), `major_audience_device_type` (`ios`, `android`).
   - *Search and ranking:* `query` (free-text), `similar_to_creators` (≤5 usernames, onboarded creators only), `recommendation_type` (`most_relevant_for_me`, `high_ad_performance`, `most_ads_experience`, `similar_brands`, `similar_audience`).
   - *Detail:* the gender **filter** is `creator_gender`; `gender` is a response field. When `username` is specified, no other filter can be applied.

3. **Instagram — filter by audience overlap with your own customers.** Read the brand's custom
   audiences from `<IG_USER_ID>/creator_marketplace_brand_info`, then pass one back as
   `custom_audience_id` to return only creators whose follower base overlaps it.

   - *Detail:* this endpoint needs `ads_management` on top of the discovery scopes, but you do not pass an ad account ID — the `custom_audiences_access_status` field in the response tells you whether the brand has ad account access at all. Pass `acting_business_id` when calling on behalf of a business you manage.

4. **Instagram — read creator insights.** Specify a username and request insights on the same edge:
   `<IG_USER_ID>/creator_marketplace_creators?username={creator_username}&fields=insights.metrics(creator_reach).breakdown(follow_type)…`.

   | Metric | Period | Time range | Breakdowns |
   | --- | --- | --- | --- |
   | `total_followers` | `overall` | `lifetime` | none |
   | `creator_engaged_accounts` | `day`, `overall` | `this_week`, `last_14_days`, `this_month` | `follow_type`, `gender`, `age`, `top_countries`, `top_cities` |
   | `creator_reach` | `day`, `overall` | `this_week`, `last_14_days`, `this_month` | `follow_type`, `media_type` |
   | `reels_interaction_rate` | `overall` | `last_90_days` | none |
   | `reels_hook_rate` | `overall` | `last_90_days` | none |

   - *Detail:* the time-range values are these literal enums. Do **not** pass Facebook's `L7`/`L28`/`L90` syntax to the Instagram endpoint — the two surfaces use different vocabularies for the same idea.
   - *Detail:* onboarding gates part of the response. `gender` and `age_bucket` are returned only for onboarded creators, and `similar_to_creators` only matches onboarded creators. Read the `onboarded_status` response field rather than inferring onboarding from missing data, and treat the gated fields as optional in your schema.
   - *Detail:* a `username` search returns an eligible professional account regardless of its creator marketplace onboarding status, so username lookup reaches creators that filter-based search will not.

5. **Instagram — read the creator's media.** Request `branded_content_media` and `recent_media` for
   per-post performance: `<IG_USER_ID>/creator_marketplace_creators?username={creator_username}&fields=branded_content_media{media_type,insights.metrics(views)},recent_media{media_type,insights.metrics(views)}…`.

   - *Detail:* `branded_content_media` returns the 30 most recent branded content organic posts and `recent_media` the top 30 recent posts. Both require `username`. `past_partnership_ads_media` additionally returns media where the creator co-created ads with advertisers in the past year, though insights are not available on it.
   - *Detail:* per-media fields are `product_type`, `media_type`, `permalink`, `thumbnail_url`, `creation_time`, `caption`, `tagged_brand`, `likes`, `comments`, `views` and `shares`. `views` is returned for video media only, and `tagged_brand` is absent unless the post is branded content with a partnership.

6. **Facebook — find creators.** Query by creator ID, or by filter and search:

   - `creator_marketplace/creators?creator_id={creator-id}&fields=creator_alias,creator_bio,…`
   - `creator_marketplace/creators?creator_categories={creator_category}&creator_countries={country_code}&query={query}…`
   - *Detail:* `query` is the recommended (semantic) search — prefer it over `creator_categories`. `sort_by` accepts `followers` or `relevance` (default), and is ignored on a `query` search, which is always relevance-sorted. `limit` defaults to 10, maximum 50. Metric filters take a JSON shape `{min, max, time_range:"L28", breakdown:"follower"}` and cover `follower_count`, `interaction_rate`, `reach` and `views` — quote subparameter values. `creator_countries` is limited to a fixed set of 18 country codes. Response fields are opt-in via `fields`.

7. **Facebook — find content.** Query by content ID, or by filter and search:

   - `creator_marketplace/content?content_id={content-id}…`
   - `creator_marketplace/content?reach={min:min-reach,max:max-reach}&sort_by=reach&time_range={time-range}&content_type=REELS…`
   - *Detail:* the content endpoint has its **own** `sort_by` vocabulary, distinct from the creators endpoint: `create_time` (default), `clicks`, `comments`, `interactions`, `reach`, `reactions`, `shares`, `views`. `followers` and `relevance` are creators-endpoint values and will not work here.
   - *Detail:* `content_type` accepts `LINKS`, `LIVE`, `PHOTOS`, `REELS`, `TEXT` and `VIDEOS`, case-insensitive; omit it to include everything. This is not the same list as the content-type breakdown on the insights metrics, which also includes `story`, `multi_photo` and `multi_media`.
   - *Detail:* `time_range` accepts `L1`, `L7`, `L14`, `L28` and `L90`, as an alternative to `start_date`/`end_date`.

**Build specification:**

1. Research your organisation's ways of working for creator marketing. Key differentials:
   different or siloed teams, brand safety guidelines for selecting creators, incumbent SaaS
   solutions.

2. Understand and onboard to the setup prerequisites: Facebook Login for Business, the page access
   token, and Advanced Access for `instagram_creator_marketplace_discovery` and
   `facebook_creator_marketplace_discovery`.

   - *Detail:* build for partial field availability from the start. A creator who has not onboarded returns a subset of fields — on Facebook, signalled by error `10`.

3. Build the discovery engine across both surfaces and blend agency-specific metrics — brand
   safety scores, category fit, prior performance with this advertiser — against each creator.

   - *Detail:* native signals worth blending are, on Instagram, `badges`, `has_brand_partnership_experience` and `past_brand_partnership_partners`, and on Facebook, `creator_interaction_rate`, `creator_reach_by_followers`, the audience demographics (`followers_genders`, `followers_top_countries`/`_cities`) and `past_partnerships`.
   - *Detail:* on Instagram, `has_brand_partnership_experience` and `past_brand_partnership_partners` return values **only when `username` is specified**, so they cannot be used to rank a search result set. Partnership history is a second-pass enrichment per shortlisted creator, not a filter or sort key — design the pipeline as search, then hydrate.
   - *Detail:* use `recommendation_type` to blend Meta's ranked sets with your own scoring rather than replacing one with the other.
   - *Detail:* handle the two surfaces' error codes separately — they do not share a vocabulary, and `10` means "creator not onboarded" on Facebook but "permission denied or brand ineligible" on Instagram. See the [solution design](SOLUTION-DESIGN.md#error-codes). All of them are validation errors: fix the request, do not retry it.

4. Add data connectors so granular business context held by the agency — keyed by creator username
   — can be imported alongside the Meta signals.

5. Create a user interface: a marketplace for teams to explore, compare and select creators, with
   the insights from step 4 attached to each shortlisted creator.

6. Opportunity to expand functionality: pass the selected creators into
   [Permissioning](permissioning.md) to secure the right to boost their content, and into
   [Advertisable Content](advertisable-content.md) to see what they have already made for this
   brand.
