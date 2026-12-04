# Creator Discovery and Partnership Ads Booster — Solution Design

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> How the five Creator Discovery and Partnership Ads Booster modules fit together, and the
> frameworks they share. Read this first, then build the modules you need. Each module file is
> self-contained and can be handed to a coding agent on its own; this file is the connective tissue
> between them.

| Module | What it adds | Access needed |
| --- | --- | --- |
| [Creator Discovery](creator-discovery.md) | Find Instagram and Facebook creators from Meta's recommendations for the brand's Instagram account, filtered by the brand's brief and custom audiences, with each creator's profile, partnership ads experience and performance | `instagram_creator_marketplace_discovery` (Advanced Access), plus `ads_management` for the custom audience filter; `facebook_creator_marketplace_discovery` only for brands without an Instagram business account |
| [Organic Content Creation](organic-content-creation.md) | Publish organic content on behalf of an account, always with the paid partnership label, and save each post's ad code | `instagram_content_publish`, plus `instagram_branded_content_creator` for the label and ad code |
| [Permissioning](permissioning.md) | Choose a permission route (account-level, allow boost or ad code), request or record the permission, and track each creator's account-level and post-level status | `instagram_branded_content_ads_brand` or `facebook_branded_content_ads_brand` (brand side), `instagram_branded_content_creator` (creator side) |
| [Advertisable Content](advertisable-content.md) | Show the content available to boost across both platforms, with Meta's Recommended Creator Content, content types, eligibility and organic performance | `business_management` plus a `*_branded_content_ads_brand` scope |
| [Partnership Ads Creation](partnership-ads-creation.md) | Turn content that's ready to boost, or new creator media, into paused partnership ads for review in Ads Manager | `ads_management`, plus `instagram_branded_content_ads_brand` and/or `facebook_branded_content_ads_brand` |

---

## Why it is modular

The full surface — find a creator, get the content made, secure the right to boost it, work out
which content is worth boosting, then build the ad — is a large build to take on in one go, and
each step sits with a different party. Splitting it into five lets a team ship value early and add
capability only when they are ready for it:

- **Creator Discovery** is read-only and is useful on its own: it answers "which creators should
  this advertiser work with, and what have they already made?" without touching an ad account.
- **Organic Content Creation** is optional. It only applies to agencies that produce content on
  the advertiser's behalf; agencies whose creators post natively can skip it entirely. It makes
  sure every post carries the paid partnership label and, when posting to the creator's account,
  saves the post's ad code so the brand can boost it.
- **Permissioning** is the gate. Nothing downstream can run as an ad until it is done, and it is
  the module most likely to need a flow on the creator's side as well as the brand's. It helps the
  user choose between the three permission routes and tracks each creator's status.
- **Advertisable Content** is read-only again, and can be built before Permissioning — it reports
  which content already has the permissions it needs, which is often how a team discovers what to
  go and ask for. It is also where Meta's Recommended Creator Content, its prediction of which
  content to boost, is surfaced, through `is_recommended` and the default `sort_by=RECOMMENDED`, so
  the module answers not just what may be boosted but what is worth boosting.
- **Partnership Ads Creation** is the only module that creates ads. It creates them paused, so
  nothing spends budget until the user turns them on in Ads Manager.

A team can stop after any module and still have something useful.

## How the modules interlink

```
Creator Discovery ──► Organic Content ──► Permissioning ──► Advertisable ───────► Partnership Ads
                      Creation                              Content               Creation

find the creator      publish the post   grant the right   find and rank what     create the ad
                                                           is boostable

id, username (IG)     <IG_USER_ID>/media branded_content_  partnership-ads-       adcreatives
page_id,              is_paid_partner-   ad_permissions    advertisable-content   ad_format
page_name (FB)        ship               branded_content_  is_recommended         creative_id
custom_audience_id    branded_content_   partner_promote   content_types          ads (PAUSED)
insights
                      sponsor_ids        partnership_ad_   ad_eligibility
                      media_publish      code              permission_status
                      partnership_ad_                      organic_insights
                      code
```

- **Creator Discovery** produces the creator identity that the rest of the set is keyed on:
  `id` and `username` on Instagram, `page_id` and `page_name` on Facebook.
- **Organic Content Creation is optional.** It exists for agencies that create
  content on the advertiser's behalf. Where the creator posts natively instead, the content simply
  appears in Advertisable Content without this module ever running. When it posts to the creator's
  account, the ad code it saves can be recorded in Permissioning and used by Partnership Ads
  Creation.
- **Permissioning ⇄ Advertisable Content: the order is interchangeable.** Commissioned content has a
  known creator up front, so secure permission first. Content a creator posted independently is
  discovered first, and `partnership_info` then shows which posts still need permission.
  Permissioning's roster reads each post's permission status from the same
  Advertisable Content API.
- **Partnership Ads Creation.** Creation consumes a `content_id` (or an `ad_code`) that has
  cleared the `ad_eligibility` gate, and is the only module that creates ads.

## Shared frameworks

### Brand filter

Under the business filter (see [CONVENTIONS.md](../../CONVENTIONS.md#business-filter)), every
Creators module has a **Brand** selector: the brand's Instagram account or Facebook Page. Each
module uses the brand to scope its calls: discovery runs on the brand's Instagram account or Page,
posts are published with the brand as sponsor, permissions are requested for the brand, and
advertisable content and partnership ads are for the brand. Modules don't repeat the brand in their
`filters` or interface filters.

### Access tokens and account access

This is the organising idea for the whole set, and the thing most likely to derail a build. Two
separate things decide whether a call works:

- **Access token:** the token the app sends with the call: its type (Page, Instagram User, or
  Business Integration System User) and the permissions granted to it.
- **Account access:** whether the person or system user behind that token can act on the account
  the call touches. A valid token from the brand can't publish to a creator's Instagram account,
  because the brand has no access to that account.

The five modules don't all need access to the same accounts. Three routes need access to the
creator's own Instagram account, not just the brand's or the agency's.

| Module / route | Access token | Account access |
| --- | --- | --- |
| Creator Discovery | A Page access token for the Facebook Page connected to the brand's Instagram account, or a Business Integration System User token covering that account | The brand's Instagram account, and for the custom audience filter its ad accounts (an agency passes `acting_business_id` to see client ad accounts' audiences). No access to creators' accounts: creators appear only as results |
| Creator Discovery — older Facebook search (no Instagram business account) | The brand's Page access token, from a brand admin's Facebook Login | The brand's Page. No access to creators' accounts |
| Organic Content Creation — publishing | A Page access token for the Facebook Page connected to the publishing Instagram account (Facebook Login for Business), or a Business Integration System User token covering that account. An Instagram User access token (Business Login for Instagram) can publish, but the paid partnership label is only documented for Facebook Login | **The creator's Instagram account**, when posting for the creator: the token must come from the creator, or from someone the creator has given a role on the Page connected to their account. If that Page needs Page Publishing Authorization, it must be completed first |
| Organic Content Creation — ad code | A token with `instagram_branded_content_creator` on the creator's Instagram account | **The creator's Instagram account**, which owns the post |
| Permissioning — account-level request | The brand's or agency's access token | The brand's Instagram account, or Page for Facebook; the creator accepts the request in their own app |
| Permissioning — reading permission status | The brand's or agency's access token | The brand's business, Instagram account or Page. Post-level status comes from the Advertisable Content API, so it doesn't need the creator's access |
| Permissioning — approved-creator list | The brand's or agency's access token | The brand's Instagram account |
| Permissioning — allow a post to be boosted | A token with `instagram_branded_content_creator` on the creator's Instagram account | **The creator's Instagram account**, which owns the post |
| Permissioning — ad code | A token with `instagram_branded_content_creator` on the creator's Instagram account | **The creator's Instagram account**, which owns the post |
| Advertisable Content | The brand's or agency's access token | The brand's business, Instagram account or Page |
| Partnership Ads Creation | The brand's or agency's access token | The brand's ad account, plus its Page and Instagram account, which the ad names as sponsor |

Design the login flow around this before writing any endpoint code. With access only to the
advertiser's accounts, an agency can support content discovery, account-level permissioning,
advertisable content and ad creation, but can't publish to a creator's account, create ad codes or
change the per-post boost setting unless the creator gives it access to their account.

### Permission routes

There are two types of permission, account-level and post-level, and post-level has two ways to
grant it.

| | Account-level | Post-level: allow boost | Post-level: ad code |
| --- | --- | --- | --- |
| **Endpoint** | Instagram: `<BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`. Facebook: `partnership-ads/fb-account-level-permissions/<PAGE_ID>` | `<IG_MEDIA_ID>/branded_content_partner_promote` | Instagram: `<IG_MEDIA_ID>/partnership_ad_code`. Facebook: none; the creator creates the code in the Facebook app |
| **Covers** | The creator's posts that tag the brand, until revoked | One post | One post, including an archived one |
| **Started by** | The brand, through the API | The creator, in the Instagram app or through the API with their access | The creator: on Instagram through the API with their access, on Facebook in the Facebook app |
| **Granted by** | The creator accepting the request | The creator turning on "Allow brand partner to boost" | The creator sharing the code |
| **Removed by** | Instagram: `revoke=true` on the same endpoint. Facebook: the `remove-permission` action | `permission=false` | `DELETE` on the same endpoint |
| **Best for** | Ongoing work with a creator | A one-off post | A one-off or archived post |

Account-level exists on both platforms as **two separate implementations**: Instagram on the Graph
API edge above, Facebook on its own service with a different base URL, auth header and actions.
Post-level through an ad code works on both platforms: Facebook ad codes are only created in the
Facebook app, and the brand passes them as `branded_content.facebook_boost_post_access_token`. Allow
boost is the only Instagram-only route. [Permissioning](permissioning.md) helps choose between the
three and specifies each one.

### Eligibility: `partnership_info`

Permissioning sets this state and reads it back for its roster, Advertisable Content shows it, and
Partnership Ads Creation checks it before creating each ad, so it is defined once here.

`partnership_info` is returned by the Partnership Ads Advertisable Content API and is an **array**,
with one entry per tagged partner. A post can tag more than one brand, and each entry has its own
eligibility and permission state — the same post can be `AD_READY` for one partner and
`INELIGIBLE` for another. Pick the entry whose `tagged_partner` is the brand you are boosting for.
Never read `partnership_info[0]` and assume it applies.

| Field | Values | Meaning |
| --- | --- | --- |
| `ad_eligibility` | `AD_READY`, `INELIGIBLE`, `NEEDS_ATTENTION`, `EXCLUDED` | The boost gate. Only `AD_READY` can be turned into an ad |
| `permission_status` | — | Whether the tagged partner has granted permission |
| `permission_type` | — | Which of the permission routes above granted it |
| `ad_code` | — | The post's ad code, where one exists. Partnership Ads Creation can build the ad from it |
| `content_types` | `BRANDED_CONTENT`, `PRODUCT`, `AFFILIATE`, `COLLAB_POST`, `TAGGED`, `REPOSTED` | How the content relates to this partner: branded content, product tags, affiliate, collab post, UGC that tags or mentions it, or a repost. A post can have more than one |
| `eligibility_errors` | — | Why a piece of content is not `AD_READY` — read this before asking a creator for anything |
| `tagged_partner` | identity object | Who the entry is about |

`ad_usage` (`NEVER_USED`, `ACTIVE`, `PREVIOUSLY_USED`) sits alongside it and is what stops a
pipeline re-boosting content that is already live.

### Access and permissions

Three gates. All three must pass before a call returns data.

**1. App permissions — which API are you calling?**

| What you need to do | Permission |
| --- | --- |
| Discover Instagram and Facebook creators | `instagram_creator_marketplace_discovery`, `instagram_basic`, `pages_manage_metadata`, `pages_show_list`, `business_management` |
| Read the brand's custom audiences for discovery filtering | `instagram_creator_marketplace_discovery`, `instagram_basic`, `ads_management` |
| Discover Facebook creators with the older search (brands without an Instagram business account) | `facebook_creator_marketplace_discovery`, `pages_show_list` (Business-type app, Page access token) |
| Publish organic content | `instagram_content_publish`, `instagram_basic`, `pages_read_engagement` |
| Add a paid partnership label when publishing | `instagram_branded_content_creator` or `instagram_basic` |
| Request or revoke account-level permission on Instagram | `instagram_branded_content_ads_brand`, `instagram_basic`, `business_management` |
| Request or remove account-level permission on Facebook | `facebook_branded_content_ads_brand` |
| Manage the approved-creator list | `instagram_branded_content_brand`, `instagram_basic` |
| Allow a post to be boosted | `instagram_branded_content_creator`, `instagram_basic` |
| Create an ad code | `instagram_branded_content_creator`, `instagram_basic`, `business_management` |
| Fetch advertisable content, or read post-level permission status | `business_management`, plus `facebook_branded_content_ads_brand` and/or `instagram_branded_content_ads_brand` (the Instagram scope additionally requires `instagram_basic`) |
| Create the ad | `ads_management`, plus `instagram_branded_content_ads_brand` for Instagram posts or `facebook_branded_content_ads_brand` for Facebook posts |

Advertisable Content returns content only for the platforms your token holds a brand scope for.
Naming a platform in `platform_types` that the token lacks the scope for returns 403.

**2. Standard vs Advanced Access.**

Both discovery permissions — `instagram_creator_marketplace_discovery` and
`facebook_creator_marketplace_discovery` — return **test data under Standard Access** and need
Advanced Access via App Review to work against real creators. Post-level permissioning also
requires Advanced Access. Plan App Review at the start of the build, not at the end.

**3. Login flow and roles.**

Both discovery APIs gate on **Facebook Login**. When a brand's admin logs in, Meta
checks eligibility and onboarding; a brand that has not onboarded is prompted to accept the terms
of service before any data is returned. For account-level permissioning, the user who granted your
app access must additionally hold one of the `ADS`, `CREATOR_MANAGEMENT` or `CREATOR_CONTENT` roles
on the Instagram business account — a business admin assigns these through the **People** tab in
Meta Business Suite.

### Partial data is normal

Creator data is not uniformly available, and a build that assumes it is will break on its first
real portfolio:

- A creator who has **not onboarded** returns a subset of fields. On Facebook, insights are refused
  outright with error `10`. On Instagram, `gender` and `age_bucket` are withheld and the creator
  will not match `similar_to_creators`; read the `onboarded_status` field rather than inferring
  onboarding from missing data.
- Every `organic_insights` metric is a nullable integer. Treat a missing value as unknown, not zero.
- Response fields are opt-in throughout. Most of these endpoints return only an ID unless you ask
  for more via `fields`.

### Error codes

The Creator Discovery API and the older Facebook search do **not** share an error vocabulary, and
`10` means different things on each — do not write one handler for both.

| Code | Where | Meaning & handling |
| --- | --- | --- |
| `10` | Creator Discovery (older Facebook search) | Creator is not onboarded to Creator Marketplace insights sharing — show the creator's profile without insights |
| `10` | Creator Discovery API | Permission denied: either the app lacks `instagram_creator_marketplace_discovery`, or the brand is not eligible to onboard |
| `100` | Creator Discovery API | Invalid parameter — e.g. a follower minimum above the maximum, more than 5 categories, no creator matching `page_name`, or an `acting_business_id` without access to the brand's ad accounts |
| `3961010` / `3961009` | Creator Discovery (older Facebook search) | Could not load the creator / the content — the ID is invalid or the content is not public |
| `3961014` / `3961015` | Creator Discovery (older Facebook search) | Creator ineligible / not yet invited — skip |
| `3961016`–`3961019` | Creator Discovery (older Facebook search) | Invalid metric, period, time range or content type for the metric requested |
| `3961021`, `3961022`, `3961024` | Creator Discovery (older Facebook search) | Invalid filter value, min above max, or unsupported time range — fix the request, do not retry |
| `INSTAGRAM_PLATFORM_API__PERMISSION` | Organic Content Creation | Creator not eligible for branded content — branded content tools must be enabled on the account |
| `INSTAGRAM_PLATFORM_API__INVALID_PARAM` | Organic Content Creation | Sponsor cannot be tagged, more than two sponsors, or self-tagging |

See [`CONVENTIONS.md`](../../CONVENTIONS.md) for the catalogue-wide error envelope, the retry
rules by category, and the `fbtrace_id` logging requirement.

### Human review before writes

Partnership Ads Creation creates ads that spend real client budget once turned on, and Permissioning
sends requests to third parties in the advertiser's name. Neither should run unattended — put
configurable approval rules in front of both. Create ad objects in `PAUSED` status by default.
Organic Content Creation publishes in a creator's or brand's name, so it publishes only after the
agency's best-practice checklist is complete.

## Shared API surface

| API | Used by |
| --- | --- |
| [Creator Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/creator-marketplace) | Creator Discovery |
| [Facebook Creator Discovery API](https://developers.facebook.com/documentation/fb-creator-discovery) | Creator Discovery (older search, for brands without an Instagram business account) |
| [Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | Organic Content Creation |
| [Business Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-discovery) | Organic Content Creation |
| [Partnership Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads) | Organic Content Creation (ad codes), Permissioning, Partnership Ads Creation |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Advertisable Content, Permissioning, Partnership Ads Creation |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Partnership Ads Creation |

See [`CONVENTIONS.md`](../../CONVENTIONS.md) for the conventions that apply across the whole
catalogue — Graph API base URL, the `act_` prefix rule, placeholders and pagination.
