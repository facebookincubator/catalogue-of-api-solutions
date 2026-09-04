# Creator Discovery and Partnership Ads Booster — Solution Design

> How the five Creator Discovery and Partnership Ads Booster modules fit together, and the
> frameworks they share. Read this first, then build the modules you need. Each module file is
> self-contained and can be handed to a coding agent on its own; this file is the connective tissue
> between them.

| Module | What it adds | Access needed |
| --- | --- | --- |
| [Creator Discovery](creator-discovery.md) | Find creators and their content across Instagram and Facebook, and read per-creator insights | `instagram_creator_marketplace_discovery` / `facebook_creator_marketplace_discovery`, both Advanced Access |
| [Organic Content Creation](organic-content-creation.md) | Publish organic content on behalf of an account, carrying the paid partnership label | `instagram_content_publish`, plus `instagram_branded_content_creator` for the label |
| [Permissioning](permissioning.md) | Obtain and verify the right to boost a creator's content — account-level or post-level | `instagram_branded_content_ads_brand` (brand side), `instagram_branded_content_creator` (creator side) |
| [Advertisable Content](advertisable-content.md) | Fetch the partnership content available to boost across both platforms, ML-ranked by Meta, with eligibility checks and organic performance | `business_management` plus a `*_branded_content_ads_brand` scope |
| [Partnership Ads Creation](partnership-ads-creation.md) | Turn a piece of content into a live partnership ad | `ads_management` |

---

## Why it is modular

The full surface — find a creator, get the content made, secure the right to boost it, work out
which content is worth boosting, then build the ad — is a large build to take on in one go, and
each step sits with a different party. Splitting it into five lets a team ship value early and add
capability only when they are ready for it:

- **Creator Discovery** is read-only and is useful on its own: it answers "which creators should
  this advertiser work with, and what have they already made?" without touching an ad account.
- **Organic Content Creation** is optional. It only applies to agencies that produce content on
  the advertiser's behalf; agencies whose creators post natively can skip it entirely.
- **Permissioning** is the gate. Nothing downstream can run as an ad until it is done, and it is
  the module most likely to need a flow on the creator's side as well as the brand's.
- **Advertisable Content** is read-only again, and can be built before Permissioning — it reports
  which content already has the permissions it needs, which is often how a team discovers what to
  go and ask for. It is also where Meta's ML-powered recommendation of which content to boost
  is surfaced, through `is_recommended` and the default `sort_by=RECOMMENDED`, so the module
  answers not just what may be boosted but what is worth boosting.
- **Partnership Ads Creation** is the only module that writes to live ad objects and spends budget.

A team can stop after any module and still have something useful.

## How the modules interlink

```
Creator Discovery ──► Organic Content ──► Permissioning ──► Advertisable ───────► Partnership Ads
                      Creation                              Content               Creation

find the creator      publish the post   grant the right   find and rank what     create the ad
                                                           is boostable

creator_id            <IG_USER_ID>/media branded_content_  partnership-ads-       adcreatives
username              is_paid_partner-   ad_permissions    advertisable-content   ad_format
insights.metrics      ship               branded_content_  is_recommended         creative_id
custom_audience_id    branded_content_   partner_promote   ad_eligibility         ads
                      sponsor_ids        partnership_ad_   permission_status
                      media_publish      code              organic_insights
```

- **Creator Discovery** produces the creator identity (`creator_id`,
  `username`) that the rest of the set is keyed on.
- **Organic Content Creation is optional.** It exists for agencies that create
  content on the advertiser's behalf. Where the creator posts natively instead, the content simply
  appears in Advertisable Content without this module ever running.
- **Permissioning ⇄ Advertisable Content: the order is interchangeable.** Commissioned content has a
  known creator up front, so secure permission first. Content a creator posted independently is
  discovered first, and `partnership_info` then shows which posts still need permission.
- **Partnership Ads Creation.** Creation consumes a `content_id` (or an `ad_code`) that has
  cleared the `ad_eligibility` gate, and is the only module that writes.

## Shared frameworks

### Who holds the token

This is the organising idea for the whole set, and the thing most likely to derail a build: the
five modules are **not** all called with the same token. Two of them need a token held by the
creator, not by the brand or the agency.

| Module / route | Token holder | Why |
| --- | --- | --- |
| Creator Discovery | Brand or agency | Discovery is scoped to the brand's Instagram account |
| Organic Content Creation | The account publishing the post | Publishing acts on the posting account |
| Permissioning — account-level request | Brand or agency | The brand asks; the creator accepts |
| Permissioning — approved-creator list | Brand or agency | The brand controls who may tag it |
| Permissioning — allow a post to be boosted | **Creator** | Only the owner of the media can grant boost rights |
| Permissioning — ad code | **Creator** | The code is minted against media the creator owns |
| Advertisable Content | Brand or agency | Reads the brand's advertisable inventory |
| Partnership Ads Creation | Brand or agency | Writes to the brand's ad account |

Design the login flow around this before writing any endpoint code. An agency holding only
advertiser tokens can support account-level permissioning, content discovery and ad creation, but
cannot mint ad codes or flip the per-post boost setting without the creator authenticating too.

### The two permission routes

| | Account-level | Post-level |
| --- | --- | --- |
| **Endpoint** | Instagram: `<BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`. Facebook: `partnership-ads/fb-account-level-permissions/<PAGE_ID>` | `<IG_MEDIA_ID>/branded_content_partner_promote` and `<IG_MEDIA_ID>/partnership_ad_code` |
| **Covers** | Every post by that creator, standing until revoked | One post |
| **Initiated by** | The brand, via the API | The creator — in the Instagram app, or via the API with a creator token |
| **Granted by** | The creator accepting the request | The creator toggling the post, or sharing an ad code |
| **Revocable** | Yes — same endpoint with `revoke=true` | Yes — `permission=false`, or `DELETE` the ad code |
| **Best for** | An ongoing retainer with a known roster of creators | One-off collaborations, archived posts, and hidden Collab posts |

Account-level exists on both surfaces but as **two separate implementations** — Instagram on the
Graph API edge above, Facebook on its own service with a different base URL, auth header and action
model. Post-level is Instagram-only. See [Permissioning](permissioning.md) for the full
specification of both routes.

### Eligibility: `partnership_info`

Permissioning writes this state and both Advertisable Content and Partnership Ads Creation read it,
so it is defined once here.

`partnership_info` is returned by the Partnership Ads Advertisable Content API and is an **array**,
with one entry per tagged partner. A post can tag more than one brand, and each entry has its own
eligibility and permission state — the same post can be `AD_READY` for one partner and
`INELIGIBLE` for another. Pick the entry whose `tagged_partner` is the brand you are boosting for.
Never read `partnership_info[0]` and assume it applies.

| Field | Values | Meaning |
| --- | --- | --- |
| `ad_eligibility` | `AD_READY`, `INELIGIBLE`, `NEEDS_ATTENTION`, `EXCLUDED` | The boost gate. Only `AD_READY` can be turned into an ad |
| `permission_status` | — | Whether the tagged partner has granted permission |
| `permission_type` | — | Which of the two routes above granted it |
| `ad_code` | — | The code required to boost, where one exists |
| `eligibility_errors` | — | Why a piece of content is not `AD_READY` — read this before asking a creator for anything |
| `tagged_partner` | identity object | Who the entry is about |

`ad_usage` (`NEVER_USED`, `ACTIVE`, `PREVIOUSLY_USED`) sits alongside it and is what stops a
pipeline re-boosting content that is already live.

### Access and permissions

Three gates. All three must pass before a call returns data.

**1. App permissions — which API are you calling?**

| What you need to do | Permission |
| --- | --- |
| Discover Instagram creators | `instagram_creator_marketplace_discovery`, `instagram_basic`, `pages_manage_metadata`, `pages_show_list`, `business_management` |
| Discover Facebook creators | `facebook_creator_marketplace_discovery`, `pages_show_list` (Business-type app, Page access token) |
| Read the brand's custom audiences for discovery filtering | `instagram_creator_marketplace_discovery`, `instagram_basic`, `ads_management` |
| Publish organic content | `instagram_content_publish`, `instagram_basic`, `pages_read_engagement` |
| Add a paid partnership label when publishing | `instagram_branded_content_creator` or `instagram_basic` |
| Request or revoke account-level permission | `instagram_branded_content_ads_brand`, `instagram_basic`, `business_management` |
| Manage the approved-creator list | `instagram_branded_content_brand`, `instagram_basic` |
| Allow a post to be boosted, or mint an ad code | `instagram_branded_content_creator`, `instagram_basic`, `business_management` |
| Fetch advertisable content | `business_management`, plus `facebook_branded_content_ads_brand` and/or `instagram_branded_content_ads_brand` (the Instagram scope additionally requires `instagram_basic`) |
| Create the ad | `ads_management` |

Advertisable Content returns content only for the platforms your token holds a brand scope for.
Naming a platform in `platform_types` that the token lacks the scope for returns 403.

**2. Standard vs Advanced Access.**

Both discovery permissions — `instagram_creator_marketplace_discovery` and
`facebook_creator_marketplace_discovery` — return **mock data under Standard Access** and need
Advanced Access via App Review to work against real creators. Post-level permissioning also
requires Advanced Access. Plan App Review at the start of the build, not at the end.

**3. Login flow and roles.**

Both discovery APIs gate on **Facebook Login for Business**. When a brand's admin logs in, Meta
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

The two discovery surfaces do **not** share an error vocabulary, and `10` means different things on
each — do not write one handler for both.

| Code | Where | Meaning & handling |
| --- | --- | --- |
| `10` | Creator Discovery (Facebook) | Creator is not onboarded to Creator Marketplace insights sharing — expect a partial field set |
| `10` | Creator Discovery (Instagram) | Permission denied: either the app lacks `instagram_creator_marketplace_discovery`, or the brand is not eligible to onboard |
| `100` | Creator Discovery (Instagram) | Invalid parameter — e.g. a follower minimum above the maximum, or more than 5 categories |
| `3961010` / `3961009` | Creator Discovery (Facebook) | Could not load the creator / the content — the ID is invalid or the content is not public |
| `3961014` / `3961015` | Creator Discovery (Facebook) | Creator ineligible / not yet invited — skip |
| `3961016`–`3961019` | Creator Discovery (Facebook) | Invalid metric, period, time range or content type for the metric requested |
| `3961021`, `3961022`, `3961024` | Creator Discovery (Facebook) | Invalid filter value, min above max, or unsupported time range — fix the request, do not retry |
| `INSTAGRAM_PLATFORM_API__PERMISSION` | Organic Content Creation | Creator not eligible for branded content — branded content tools must be enabled on the account |
| `INSTAGRAM_PLATFORM_API__INVALID_PARAM` | Organic Content Creation | Sponsor cannot be tagged, more than two sponsors, or self-tagging |

See [`CONVENTIONS.md`](../../../CONVENTIONS.md) for the catalogue-wide error envelope, the retry
rules by category, and the `fbtrace_id` logging requirement.

### Human review before writes

Partnership Ads Creation writes to live ad objects and spends real client budget, and Permissioning
sends requests to third parties in the advertiser's name. Neither should run unattended — put
configurable approval rules in front of both. Create ad objects in `PAUSED` status by default.

## Shared API surface

| API | Used by |
| --- | --- |
| [Instagram Creator Marketplace API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/creator-marketplace) | Creator Discovery |
| [Facebook Creator Discovery API](https://developers.facebook.com/documentation/fb-creator-discovery) | Creator Discovery |
| [Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | Organic Content Creation |
| [Partnership Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads) | Permissioning, Partnership Ads Creation |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Advertisable Content, Partnership Ads Creation |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Partnership Ads Creation |

See [`CONVENTIONS.md`](../../../CONVENTIONS.md) for the conventions that apply across the whole
catalogue — Graph API base URL, the `act_` prefix rule, placeholders and pagination.
