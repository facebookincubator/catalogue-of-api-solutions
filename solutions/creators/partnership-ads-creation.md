## Creator Discovery and Partnership Ads Booster — Partnership Ads Creation

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the token model, the eligibility gate this module depends on, and how this
> module relates to Creator Discovery, Organic Content Creation, Permissioning and Advertisable
> Content. Build this module last — it is the only one that writes to live ad objects.

**Solution overview:** A boosting engine that turns creator content into live partnership ads, and
automates a process agencies otherwise run post by post. It covers both routes: boosting an
existing organic post, and building a new ad creative from creator media that was never posted
organically. Either way the output is an ad carrying both the brand's and the creator's identity,
created through the Ads API against the advertiser's ad account.

**Agency strategic opportunity:** Consolidation of a manual, per-post boosting process into one
workflow, and the campaign performance that comes from being able to act on creator content at the
speed it is produced.

**KPIs:** campaign performance of partnership ads, content boosted per campaign, time from content
identified to ad live.

**APIs & developer docs:**

| API | What it does |
| --- | --- |
| [Partnership Ads API — boost an existing post](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/boost-existing-post) | Turns an existing organic post into a partnership ad, by media ID or by ad code. |
| [Partnership Ads API — use a new creative](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/use-new-creative) | Builds a partnership ad from newly uploaded creative, choosing which party is the primary identity. |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Reads and writes campaign structures. |
| [Business Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-discovery) | Resolves a creator's Instagram ID from their username. |

> **Prerequisites:** an `ads_management` token on the advertiser's ad account, and content that has
> cleared the eligibility gate — `partnership_info[].ad_eligibility == AD_READY` for the partner
> you intend to boost, or a valid ad code. Create ad objects in `PAUSED` status by default. See the
> [solution design](SOLUTION-DESIGN.md#eligibility-partnership_info).

**How to use (API specification):**

### Route 1 — boost an existing post

1. **Create the ad creative**, by whichever handle you hold:

   - *Option 1 — by source media ID:* `act_<AD_ACCOUNT_ID>/adcreatives?source_instagram_media_id=<MEDIA_ID>`.
   - *Option 2 — by ad code:* `POST act_<AD_ACCOUNT_ID>/adcreatives` with the code **nested inside** the `branded_content` object: `branded_content={"instagram_boost_post_access_token":"<AD_CODE>","ad_format":<AD_FORMAT>}`. It is not a top-level parameter.

2. **Set the identity parameters on the same call.** Alongside the handle, pass
   `object_id=<BRAND_PAGE_ID>` and the identity objects:

   | Parameter | Purpose |
   | --- | --- |
   | `facebook_branded_content={"sponsor_page_id":…}` | The Facebook identity of the partner |
   | `instagram_branded_content={"sponsor_id":…}` | The Instagram identity of the partner |
   | `branded_content={"ad_format":1\|2\|3}` | `1` **(default)** renders both identities, `2` renders only the first identity provided, `3` lets the system auto-optimise |

   - *Detail:* the ad code, where one is used, also lives inside the `branded_content` object.
   - *Detail:* choose `ad_format` per the campaign's identity strategy — this is the setting that decides whose name the ad runs under, so make it an explicit product decision rather than letting it fall through to `1`.

3. **Handle the Instagram-video-to-Facebook edge case.** Boosting video media can fail with the
   error *"Instagram Video Must Be Uploaded To Facebook"*. Where you hold the ad code, post to
   `act_<AD_ACCOUNT_ID>/advideos` with `partnership_ad_ad_code` — the numeric ad code — to upload
   the asset to the Facebook video ad library without needing source file information. The response
   is a video ID to build the creative from.

   - *Detail:* `is_partnership_ad=true` is optional, and flags the upload as a partnership ad. Without an ad code there is no workaround: fall back to the standard ad videos flow.

### Route 2 — build a new ad creative

4. **Upload the media.** Images through the
   [ad image](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-image)
   endpoint, videos through the Video API publishing flow. Format, size and design requirements
   depend on the ad type.

5. **Resolve the creator's Instagram ID** from their username with the Business Discovery API:
   `<IG_USER_ID>?fields=business_discovery.username(<CREATOR_USERNAME>)`.

   - *Detail:* run the query against your own Instagram business account ID, passing the creator's username as the parameter — not against the creator's account.

6. **Create the creative with the brand as primary identity.**
   `POST act_<AD_ACCOUNT_ID>/adcreatives` with `page_id` set to the **brand's** Facebook Page ID,
   and the creator as secondary identity via `sponsor_id` (Instagram), `sponsor_page_id` (Facebook)
   or both.

   - *Detail:* `degrees_of_freedom_spec.creative_features_spec` must be passed.
   - *Detail:* supplying only one of `sponsor_id` or `sponsor_page_id` auto-links the other. Where there is no hard link between the creator's Instagram and Facebook accounts, the ad will not deliver on the unlinked platform.

7. **Or create it with the creator as primary identity.** The same call with `page_id` set to the
   **creator's** Facebook Page ID.

   - *Detail:* the Instagram user ID is derived automatically from the Page ID passed in `object_story_spec`.
   - *Detail:* if the creator has no Facebook Page you can pass your own Page ID, but the ad will not deliver on Facebook.

### Both routes

8. **Create the ad.** `POST act_<AD_ACCOUNT_ID>/ads` with `name`, `adset_id`,
   `creative={"creative_id":…}` and `status=PAUSED`. The response is the ad ID, which is what you
   later publish.

> *Note:* the above specification is illustrative. The boosting process can be extensive and
> requires assessment against your organisation's ways of working.

**Build specification:**

1. Research your organisation's ways of working for creator marketing, and in particular who signs
   off spend against creator content today.

2. Build the boosting engine to consume the `AD_READY` queue from
   [Advertisable Content](advertisable-content.md) directly, so eligibility is never re-derived at
   creation time.

   - *Detail:* re-check `partnership_info[].ad_eligibility` and the partner's `permission_status` immediately before creating, and use `ad_usage` to avoid re-boosting content that is already `ACTIVE`.

3. Support both routes behind one interface. Which route applies is a property of the content — an
   existing organic post versus creative that has never been posted — and the user should not have
   to know which endpoint that implies.

4. Make identity an explicit choice. Surface the `ad_format` decision and the primary-identity
   choice in the workflow, with the delivery consequences of an unlinked creator account shown
   before submission rather than discovered in delivery.

5. Put a human approval gate in front of creation. This module spends client budget and publishes
   in the advertiser's and the creator's names — create everything `PAUSED` and require an
   explicit launch.

6. Create a user interface that runs the whole flow self-serve: pick the content, pick the identity
   strategy, choose the ad set, review, then launch.

7. Opportunity to expand functionality: measure partnership ads against business-as-usual campaigns
   for the same advertiser, so the value of the creator content is evidenced rather than assumed.
