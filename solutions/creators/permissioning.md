## Creator Discovery and Partnership Ads Booster — Permissioning

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the token model, the access and permissions gates, and how this module
> relates to Creator Discovery, Organic Content Creation, Advertisable Content and Partnership Ads
> Creation.

**Solution overview:** The system that secures and verifies the right to run a creator's organic
content as a partnership ad. There are two routes — **account-level**, a standing permission
covering everything a creator posts, and **post-level**, a permission granted one post at a time —
and they differ in who initiates them, who must be authenticated, and what they cover. Getting
this wrong is the most common reason a partnership ads build stalls: the content is found, the
budget is ready, and the boost is refused. This module makes the permission state explicit and
actionable rather than something discovered at ad-creation time.

**Agency strategic opportunity:** Consolidation of a permissioning process that is otherwise run by
hand across email, Meta Business Suite and the Instagram app, and visibility of which creators on
a roster are actually boostable before a campaign is planned around them.

**KPIs:** share of roster with standing permission, time from request to granted permission, share
of campaign-relevant content that is `AD_READY`.

**APIs & developer docs:**

| API | What it does |
| --- | --- |
| [Instagram account-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/account-level-permissioning) | Requests, lists and revokes standing partnership ad permissions between a brand and a creator on Instagram. |
| [Facebook account-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/fb-account-level-permissioning) | The same relationship on Facebook, as a separate service with its own base URL, auth header and action model. |
| [Post-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/post-level-permissioning) | Manages the brand's approved-creator list, and lets a creator allow a specific post to be boosted. |
| [Partnership ad codes](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ad-codes) | Mints a per-post code a creator shares with a brand so the brand can boost that post. |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Reads back the resulting permission and eligibility state per piece of content. |

> **Prerequisites:** these routes do **not** share a token. The brand-side routes need
> `instagram_branded_content_ads_brand` or `instagram_branded_content_brand` with `instagram_basic`
> and `business_management`, held by the brand or its agency. The creator-side routes need
> `instagram_branded_content_creator` scoped on the creator's Instagram account, held by the
> **creator**. Post-level permissioning requires **Advanced Access**. For account-level
> permissioning the granting user must additionally hold an `ADS`, `CREATOR_MANAGEMENT` or
> `CREATOR_CONTENT` role on the Instagram business account, assigned through the **People** tab in
> Meta Business Suite. See the [solution design](SOLUTION-DESIGN.md#who-holds-the-token).

**Choosing a route:**

| | Account-level | Post-level |
| --- | --- | --- |
| **Covers** | Every post by that creator, standing until revoked | One post |
| **Initiated by** | The brand, via the API | The creator — in the Instagram app, or via the API with a creator token |
| **Token needed** | Brand or agency | **Creator** |
| **Reaches archived and hidden Collab posts** | No | Yes, via an ad code |
| **Best for** | An ongoing retainer with a known roster | One-off collaborations and back-catalogue content |

Account-level exists on both surfaces, but as two separate implementations — see below. Post-level
is **Instagram only**. Most agencies need both levels: account-level for the roster, post-level for
everything outside it.

**How to use (API specification):**

### Account-level — the brand asks, the creator accepts

1. **Request permission from a creator.** `POST <BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`
   with either `creator_instagram_account=<CREATOR_IG_ID>` or
   `creator_instagram_username=<CREATOR_IG_USERNAME>`. The response is a `<PERMISSION_ID>`.

   - *Detail:* an app can request permissions for itself or on behalf of the brand partners it manages.
   - *Detail:* the `POST` endpoint accepts an **array of actions**, so process a whole roster in one request rather than one call per creator.

2. **List existing permissions, including pending ones.**
   `GET <BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`. Each permission exposes `id`,
   `creator_username` and `permission_status`.

   - *Filters:* `creator_username`, to look up a single creator. Filter in the request rather than in your own code.
   - *Paging:* `limit` and `offset`, with a maximum `limit` of **1,000** per request.
   - *Detail:* the Facebook equivalent is a **separate service**, not this Graph API edge: `partnership-ads/fb-account-level-permissions/<PAGE_ID>`, authorised with an `Authorization: Bearer` header and `facebook_branded_content_ads_brand`. It supports richer filtering (`status`, `partner_page_ids`, `permission_direction` of `sent`/`received`) and an explicit action model — `send-request`, `cancel-request`, `accept-request`, `reject-request`, `remove-permission` — so a brand can respond to inbound requests as well as raise its own. Build the two surfaces as separate clients behind one interface.

3. **Revoke a creator's permission.** `POST <BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`
   with `creator_instagram_account=<CREATOR_IG_ID>` and `revoke=true`.

   - *Detail:* batch responses report success or failure **per item**. Check each entry, retry only the failures, and never infer that a batch succeeded from the HTTP status alone.

### Post-level — the brand's approved-creator list

4. **Restrict who may tag your brand.** With restrictions on, only creators on the approved list can
   tag the brand in the paid partnership label. Manage the list on
   `<USER_ID>/branded_content_tag_approval` with a brand token:

   - *Verify:* `GET` with `user_ids=<USER_ID1,USER_ID2,…>` — maximum **100 user IDs per request** — returns the approved creators among those supplied.
   - *Add:* `POST` with `user_ids=<…>`. Returns `{"success": true}`.
   - *Remove:* `DELETE` with `user_ids=<…>`.
   - *Detail:* the `POST` returns `false` if **any** user ID fails, and in that case adds **none** of them. Treat it as all-or-nothing and re-submit the corrected list.
   - *Detail:* pre-approving a creator here is what makes the paid partnership label resolve to the brand name immediately when the creator publishes — see [Organic Content Creation](organic-content-creation.md).

### Post-level — the creator allows a post to be boosted

5. **Read which brands may promote a post.** `GET <IG_MEDIA_ID>/branded_content_partner_promote`
   with a **creator** token returns the list of approved business account IDs for that post.

6. **Grant or withdraw permission for a post.** `POST <IG_MEDIA_ID>/branded_content_partner_promote`
   with `sponsor_id=<BUSINESS_ACCOUNT_ID>` and `permission=true` (or `false` to withdraw), again
   with a **creator** token.

   - *Detail:* this is the API equivalent of the **Allow brand partner to boost** toggle in the Instagram app. In practice most creators use the app; the API exists for agencies that have authenticated the creator and want to run the toggle programmatically.

### Post-level — ad codes

7. **Mint an ad code for a post.** `POST <IG_MEDIA_ID>/partnership_ad_code` with a **creator** token,
   for media the creator owns. The response is an `<AD_CODE>` the creator shares with the brand.

   - *Detail:* ad codes reach content the other routes cannot — **archived content and hidden Collab posts** included.
   - *Detail:* where the post is branded content, the brand partner receiving the code is tagged as the paid partner and **replaces any existing paid partner**.
   - *Detail:* content previously boosted as a partnership ad or a regular ad can no longer be edited, but it can be boosted again.
   - *Detail:* the resulting ad is listed in the public Meta Ads Library, and does not appear on the creator's profile.

8. **Delete an ad code.** `DELETE <IG_MEDIA_ID>/partnership_ad_code`, with the same creator token.
   Returns `success: true`.

### Read the resulting state back

9. **Verify, do not assume.** Whichever route granted it, the resulting state is read back per
   tagged partner from the Partnership Ads Advertisable Content API:
   `…&fields=content_id,partnership_info{ad_eligibility,permission_status,permission_type,ad_code,eligibility_errors}`.

   - *Detail:* `partnership_info` is an **array**, one entry per tagged partner. Pick the entry whose `tagged_partner` is the brand you are boosting for — the same post can be `AD_READY` for one partner and `INELIGIBLE` for another.
   - *Detail:* `eligibility_errors` explains why content is not `AD_READY`. Read it before contacting a creator — the blocker is often something the brand can fix itself.

**Build specification:**

1. Research your organisation's ways of working for creator marketing. Establish which route each
   client relationship needs: a retained roster points at account-level, campaign-by-campaign
   collaborations and back-catalogue content point at post-level.

2. Build the permissioning system around **who must be authenticated**, not around the endpoints.

   - *Detail:* the brand-side routes are buildable with the tokens an agency already holds. The creator-side routes — allowing a post to be boosted, and minting an ad code — require the creator to authenticate with your app. Decide early whether the product includes a creator-facing login, because it determines which routes you can offer at all.

3. Create a system that checks the end-to-end permissions required for boosting, per creator and
   per post, and presents the gap as work to be done.

   - *Detail:* gate on `partnership_info[].ad_eligibility == AD_READY` together with the `permission_status` of the intended partner. Resolve the correct array entry.
   - *Detail:* to re-check a known set of posts, use the direct lookup parameters `content_ids`, `permalinks` or `ad_codes` — one of the three per request, maximum 50 identifiers. These return everything in one response but cannot be combined with filters, sorting or pagination.

4. Batch and paginate by default: roster-wide permission requests as a single array of actions,
   approval-list checks in blocks of 100 user IDs, permission listings at a `limit` of up to 1,000.
   Inspect per-item results in every batch response.

5. Put a human approval gate in front of outbound requests. Account-level requests are sent to third
   parties in the advertiser's name, and a mis-targeted roster request is not retractable in the
   way a bad read is.

6. Create a user interface showing, per creator, which route is in force, the current
   `permission_status`, and what is outstanding — with the request, revoke and approval-list
   actions available from the same view.

7. Opportunity to expand functionality: monitor permissions on a schedule and alert when a standing
   permission is revoked or a previously `AD_READY` post changes state, so a live campaign is not
   the first place the change is noticed.
