## Creator Discovery and Partnership Ads Booster — Advertisable Content

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the token model, the eligibility fields shared with Permissioning, and how
> this module relates to Creator Discovery, Organic Content Creation, Permissioning and Partnership
> Ads Creation. This module and [Permissioning](permissioning.md) can be built in either order.

**Solution overview:** A single endpoint that returns the partnership content a brand can
advertise — across Instagram and Facebook at once — with its eligibility, its permission state and
its organic performance attached. It covers all of the content types a brand gets tagged in, not
just formally branded content: UGC, affiliate posts, collabs, product posts and reposts included.
Meta ranks the inventory, so the module answers not only "what may we boost?" but "what is worth
boosting?". It exposes the same inventory advertisers browse visually in the
[Partnership Ads Hub](https://business.facebook.com/partnership_ads_hub/).

**Agency strategic opportunity:** Campaign performance lifted by putting Meta's ranking of creator
content in front of the buying decision, rather than boosting whatever the account team happened to
notice — and one integration covering both platforms instead of two.

**KPIs:** campaign performance of boosted creator content, share of eligible inventory actually
used, time from content published to content boosted.

**APIs & developer docs:**

| API | What it does |
| --- | --- |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Discovers partnership content across Instagram and Facebook from one endpoint, with filtering, sorting, field expansion and organic insights. Replaces the platform-specific `branded_content_advertisable_medias` (Instagram) and `advertisable-posts` (Facebook) endpoints. |
| [Partnership Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads) | Handles the permissioning and boosting process the eligibility fields refer to. |

> **Prerequisites:** a token carrying `business_management` plus at least one of
> `facebook_branded_content_ads_brand` or `instagram_branded_content_ads_brand`; the Instagram
> scope additionally requires `instagram_basic` on the same account, without which the call returns
> 403. The caller also needs a permission on the business and basic admin permission on the Page or
> Instagram account. User, system user, business person (MMA) and delegated page tokens are all
> supported. See the [solution design](SOLUTION-DESIGN.md#access-and-permissions).

**How to use (API specification):**

1. **Fetch the advertisable content.**
   `<BUSINESS_ID>/partnership-ads-advertisable-content?ig_user_id=<IG_USER_ID>&fb_page_id=<PAGE_ID>`.

   - *Note:* at least one of `ig_user_id` or `fb_page_id` is required. Each must belong to `<BUSINESS_ID>`, and where both are supplied the two accounts must be linked to each other.
   - *Note:* content comes back only for the platforms your token holds a brand scope for.
   - *Migration:* if you have built against `branded_content_advertisable_medias` (Instagram) or `advertisable-posts` (Facebook), plan the move — a single integration now covers both platforms.

2. **Narrow to what Meta recommends.** Add `is_recommended=true` to return only Meta-ranked content.

   - *Note:* `is_recommended` defaults to `false`, so it must be set explicitly. `sort_by` defaults to `RECOMMENDED` (the alternative is `DATE`), so recommended content ranks first even with the filter off.

3. **Request eligibility and permission state via field expansion.**
   `…&fields=content_id,platform,permalink,partnership_info{ad_eligibility,permission_status,permission_type,ad_code,eligibility_errors}`.

   - *Note:* only `content_id` is returned by default — every other field is opt-in via `fields`. Nested sub-fields use curly braces.
   - *Detail:* `partnership_info` is an **array** with one entry per tagged partner, each with its own eligibility and permission state. It also exposes `tagged_partner` (an identity object) and `content_types`.
   - *Detail:* `ad_eligibility` is the boost gate — `AD_READY`, `INELIGIBLE`, `NEEDS_ATTENTION` or `EXCLUDED` — and `eligibility_errors` explains anything that is not `AD_READY`.
   - *Detail:* other useful top-level fields are `media_type`, `post_type`, `caption`, `creation_time` (`YYYY-MM-DD`), `author{display_name,ig_user_id,fb_page_id,profile_picture_url}`, `is_recommended` and `ad_usage`.

4. **Filter the result set.** `content_types` (`BRANDED_CONTENT`, `PRODUCT`, `AFFILIATE`,
   `COLLAB_POST`, `TAGGED`, `REPOSTED`), `ad_eligibilities`, `ad_usages` (`NEVER_USED`, `ACTIVE`,
   `PREVIOUSLY_USED`), `platform_types`, `media_types` (`IMAGE`, `VIDEO`, `CAROUSEL`, `LINK`),
   `post_types` (`FEED`, `STORY`, `REEL`), `country_codes`, `start_date`/`end_date`,
   `ad_partner_ig_user_ids`/`ad_partner_page_ids`, or `search_key`.

   - *Detail:* filter to already-boostable content with `ad_eligibilities=['AD_READY']`, and use `ad_usages` to skip content that is already `ACTIVE`.
   - *Detail:* `start_date` and `end_date` must be supplied together, cannot be in the future, and `start_date` must be on or before `end_date`. Naming a platform in `platform_types` that your token lacks the brand scope for returns 403.

5. **Prioritise by organic performance before boosting.**
   `…&fields=content_id,organic_insights{reach,views,likes,comments,shares,saves,interaction}`.

   - *Detail:* every organic insight metric is a nullable integer — treat a missing value as unknown rather than zero.

6. **Page through the results.** `limit` accepts 1–50 (default 25), and each response returns
   `paging.cursors.after` until the final page, which omits the `paging` object entirely.

   - *Detail:* pagination is forward-only — sending a `before` cursor is rejected with 400.

7. **Look content up directly when you already know it.** `content_ids`, `permalinks` or `ad_codes`
   — one of the three per request, maximum 50 identifiers — return everything in a single response.

   - *Detail:* direct lookups cannot be combined with filter, sort or pagination parameters. This is the efficient way to re-check the state of a known set of posts.

> *Note:* the above specification is illustrative. Assess it against your organisation's ways of
> working before building.

**Build specification:**

1. Research your organisation's ways of working for creator marketing. Key differentials:
   different or siloed teams, brand safety guidelines for selecting creators, incumbent SaaS
   solutions.

2. Build the extraction across the portfolio: for each advertiser, resolve the Instagram account
   and Page, fetch the advertisable content, and store `content_id` with its eligibility,
   permission state, content type and organic insights.

   - *Detail:* pick the `partnership_info` entry whose `tagged_partner` is the brand you are boosting for, rather than reading the first entry in the array.

3. Rank the inventory for the buying decision: combine `is_recommended` with `organic_insights` and
   your own brand-safety and campaign-fit scoring, so Meta's ranking informs the shortlist without
   silently overriding agency judgement.

4. Split the output into two queues — content that is `AD_READY`, which goes to
   [Partnership Ads Creation](partnership-ads-creation.md), and content that is not, which goes to
   [Permissioning](permissioning.md) as work to be chased, with `eligibility_errors` naming the
   blocker.

5. Create a user interface for browsing the inventory with its eligibility, performance and
   permission state visible on each item, and the boost action available where it is allowed.

6. Opportunity to expand functionality: test the effectiveness of Meta-recommended creator content
   against business-as-usual campaign selection, so the ranking is validated on this advertiser's
   own results rather than assumed.
