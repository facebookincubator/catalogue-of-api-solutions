## Creator Discovery and Partnership Ads Booster — Advertisable Content

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the access tokens and account access, the `partnership_info` eligibility
> fields shared with Permissioning, and how this module relates to Creator Discovery, Organic
> Content Creation, Permissioning and Partnership Ads Creation. This module and
> [Permissioning](permissioning.md) can be built in either order.

**Solution overview:** A single endpoint that returns the creator content a brand can advertise,
across Instagram and Facebook at once, with its eligibility, its permission state and its organic
performance. It covers every type of content a brand gets tagged in, not just branded content: UGC,
affiliate posts, collab posts, product posts and reposts too. Which content to boost comes from
Meta's Recommended Creator Content, which predicts the content that will be the best performing
partnership ads; the endpoint marks that content as recommended and lists it first. It returns the
same content advertisers browse in Meta Creator Marketing Hub, which replaced the Partnership Ads
Hub and Creator Marketplace in September 2026.

**Strategic opportunity:** Campaign performance lifted by putting Meta's ranking of creator
content in front of the buying decision, rather than boosting whatever the account team happened to
notice — and one integration covering both platforms instead of two.

**KPIs:** campaign performance of boosted creator content, share of eligible inventory actually
used, time from content published to content boosted.

**References:**

| Reference | What it does |
| --- | --- |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Discovers partnership content across Instagram and Facebook from one endpoint, with filtering, sorting, Meta's content recommendations and organic insights. Replaces the platform-specific `branded_content_advertisable_medias` (Instagram) and `advertisable-posts` (Facebook) endpoints. |
| [Partnership Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads) | Handles the permissioning and boosting process the eligibility fields refer to. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records advertisable-content API context and constraints. The sections below define
the exact fields, calculations, widgets and interface behaviour.

- **One call for both platforms:** `GET <BUSINESS_ID>/partnership-ads-advertisable-content` returns
  the brand's advertisable content from Instagram and Facebook together. Pass the brand's
  `ig_user_id`, `fb_page_id` or both; when both are passed they must be linked to each other.
  Content comes back only for the platforms the access token has a brand permission for; the access
  token and account access are in the
  [solution design](SOLUTION-DESIGN.md#access-tokens-and-account-access). Only `content_id` is
  returned unless other fields are requested, so ask for
  `content_id,platform,media_type,post_type,permalink,author,is_recommended,ad_usage,partnership_info,organic_insights`.
- **Recommended content:** Meta's
  [Recommended Creator Content](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/boost-existing-post#recommended-creator-content)
  predicts which content will be the best performing partnership ads. This endpoint returns its
  result as `is_recommended` on each piece of content, "as determined by Meta's recommendation
  model", sorts recommended content first by default (`sort_by=RECOMMENDED`; `sort_by=DATE` sorts by
  date instead), and can return only recommended content with the `is_recommended` filter.
  `is_recommended` is true or false and says nothing else about the content. The older
  recommendations call on the Instagram endpoint (`only_fetch_recommended_content`) also returned
  recommended campaign objectives (`recommended_campaign_objectives`); that endpoint is removed on
  December 1, 2026.
- **This brand's entry:** `partnership_info` has one entry per brand the content tags. Use the
  entry whose `tagged_partner` is this brand, as described in the
  [solution design](SOLUTION-DESIGN.md#eligibility-partnership_info). That entry holds the content's
  `content_types`, `ad_eligibility`, `permission_status`, `permission_type` and `ad_code` for this
  brand.
- **Content types:** `content_types` says how the content relates to the brand, and a piece of
  content can have more than one: `BRANDED_CONTENT` (posted with the paid partnership label),
  `PRODUCT` (tags the brand's products), `AFFILIATE` (the creator earns commission on the brand's
  products), `COLLAB_POST` (co-authored with the brand), `TAGGED` (UGC that tags or mentions the
  brand) and `REPOSTED` (content the brand has reposted). The tool shows them by these plain names.
- **Lowercase values:** the API returns its values in lowercase, such as `ad_ready`,
  `branded_content` and `authorized`, though the docs write them in uppercase. Compare them without
  regard to case (see [CONVENTIONS.md](../../CONVENTIONS.md#units-ids--status-gotchas)).
- **Showing the content:** the response has no image or video file link. `permalink` is the post's
  public link, so the tool shows the content from it; `media_type` (`IMAGE`, `VIDEO`, `CAROUSEL` or
  `LINK`) and `post_type` (`FEED`, `STORY` or `REEL`) say what kind of post it is, and `author`
  gives the creator's name and profile picture.
- **Filters:** `content_types`, `ad_eligibilities`, `ad_usages`, `media_types`, `post_types`,
  `platform_types` and `country_codes` narrow the content, `ad_partner_ig_user_ids` and
  `ad_partner_page_ids` narrow it to specific creators, `search_key` searches captions, and
  `start_date` and `end_date` must be used together. Filtering on a platform the access token has no
  brand permission for returns error 403. Most filter names are plural, while the response field
  they match is singular: for example the `ad_usages` filter matches the `ad_usage` field. The
  blocks below list filters by these request names.
- **Pages and direct lookup:** each page holds up to 50 items (`limit`, 25 by default), and pages
  only go forward with the `after` cursor; there's no `paging` object on the last page. To look up
  specific content, pass up to 50 `content_ids`, `permalinks` or `ad_codes`, one kind per request;
  a lookup can't be combined with filters, sorting or paging.
- **Missing data:** every `organic_insights` value can be null, which means unknown, not zero.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Content Preview

**Description:** For each piece of content, the link to the post itself, what kind of post it is,
and the creator who posted it, so the user can see the content.

```solution-spec
name: Content Preview
kind: field
display_values:
  - key: content_id
    value_type: STRING
  - key: platform
    value_type: STRING
  - key: permalink
    value_type: STRING
  - key: media_type
    value_type: STRING
  - key: post_type
    value_type: STRING
  - key: creator
    value_type: STRING
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content
fields:
  - data[].content_id
  - data[].platform
  - data[].permalink
  - data[].media_type
  - data[].post_type
  - data[].author.display_name
  - data[].author.profile_picture_url
granularity: One value per piece of content.
time_window: Current response.
group_by:
  - content_id
filters:
  - platform_types
  - media_types
  - post_types
  - ad_partner_ig_user_ids
  - ad_partner_page_ids
missing_data: Show a placeholder when the permalink isn't returned, and still list the content.
example:
  input: {content_id: "17900000000000001", platform: instagram, permalink: "https://www.instagram.com/reel/fixture1/", media_type: video, post_type: reel, author: {display_name: fixture_creator}}
  expected: {content_id: "17900000000000001", platform: instagram, permalink: "https://www.instagram.com/reel/fixture1/", media_type: video, post_type: reel, creator: fixture_creator}
```

#### Name: Recommended to Boost

**Description:** Whether Meta's Recommended Creator Content predicts the content will be among the
best performing partnership ads (`is_recommended`).

```solution-spec
name: Recommended to Boost
kind: field
value_type: BOOLEAN
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content
fields:
  - data[].is_recommended
granularity: One value per piece of content.
time_window: Current response.
group_by:
  - content_id
filters:
  - is_recommended
missing_data: Show unavailable when is_recommended isn't returned; never show it as not recommended.
example:
  input: {content_id: "17900000000000001", is_recommended: true}
  expected: true
```

#### Name: Advertisable Content State

**Description:** For each piece of content, its content types, ad eligibility, permission status
and ad usage for this brand.

```solution-spec
name: Advertisable Content State
kind: field
display_values:
  - key: content_types
    value_type: STRING
  - key: ad_eligibility
    value_type: STRING
  - key: permission_status
    value_type: STRING
  - key: ad_usage
    value_type: STRING
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content
fields:
  - data[].ad_usage
  - data[].partnership_info[].tagged_partner
  - data[].partnership_info[].content_types
  - data[].partnership_info[].ad_eligibility
  - data[].partnership_info[].permission_status
  - data[].partnership_info[].eligibility_errors
granularity: One value per piece of content, from this brand's partnership_info entry.
time_window: Current response.
group_by:
  - content_id
filters:
  - platform_types
  - content_types
  - ad_eligibilities
  - ad_usages
missing_data: Show unknown when there's no partnership_info entry for this brand; never fall back to the first entry.
example:
  input: {content_id: "17900000000000001", ad_usage: never_used, partnership_info: [{tagged_partner: {display_name: Fixture Outdoor Co}, content_types: [branded_content], ad_eligibility: ad_ready, permission_status: authorized}]}
  expected: {content_types: Branded content, ad_eligibility: ad_ready, permission_status: authorized, ad_usage: never_used}
```

#### Name: Organic Interactions

**Description:** Show the content's total organic interactions, as Meta calculates them
(`organic_insights.interaction`), for comparison within the advertisable inventory. The detail view
also shows each organic insight on its own.

```solution-spec
name: Organic Interactions
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content
fields:
  - organic_insights.interaction
formula: Use organic_insights.interaction as returned; don't add up the separate insights.
unit: Interactions.
granularity: One value per content item.
time_window: Current response.
group_by:
  - content_id
filters:
  - platform_types
  - content_types
missing_data: Show unavailable when organic_insights.interaction isn't returned; don't convert it to zero.
threshold: null
example:
  input:
    interaction: 150
  expected: 150
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Boostable Content Inventory

A gallery of content cards, recommended content first. Each card shows the content itself (from its
permalink), the creator, the platform and post type, a **Recommended** badge when Meta recommends
boosting it as a partnership ad, its content types (such as Branded content or UGC), its ad
eligibility and permission status, and its organic interactions. Use it to pick the content worth
boosting.

```solution-spec
name: Boostable Content Inventory
kind: widget
type: status_list
fields:
  - Content Preview
  - Recommended to Boost
  - Advertisable Content State
metrics:
  - Organic Interactions
group_by:
  - content_id
accessible_name: Creator content cards with the content, recommended badge, content type, eligibility, permission and organic interactions
```

### User interface

This section specifies how the mock-up user interface combines the content gallery, content detail,
filters and states.

#### Mock-up requirements

Build one screen with a **brand selector** (the brand's Instagram account or Page) and **filters**
at the top: creator, platform, content type, recommended only, ad eligibility, ad usage, post type
and a caption search. The **Boostable Content Inventory** sits underneath as a gallery of content
cards, recommended content first.

Each card shows the content. The mock-up runs offline, so it shows a placeholder labelled with the
post's permalink, media type and post type instead of loading the post. Opening a card shows the
content's eligibility errors, permission type and ad code for this brand, and each organic insight
on its own, with unknown values shown as unavailable rather than zero.

Loading keeps the filters and the content already loaded. No content, partial data, missing
permissions and missing account access each explain why content is absent, and invalid filters are
explained so the user can fix them, without a retry.

```solution-spec
name: Advertisable Content
kind: interface
journey:
  - screen: Content inventory
    includes:
      - Brand selector
      - Filters
      - Boostable Content Inventory
      - Content detail
    actions:
      - Select brand
      - Apply filters
      - Search captions
      - Load more content
      - Open content card
widgets:
  - Boostable Content Inventory
filters:
  - Creator
  - Platform
  - Content type
  - Recommended only
  - Ad eligibility
  - Ad usage
  - Post type
states:
  - state: Loading
    response: Keep the filters and the content already loaded while the next page loads
  - state: No data
    response: Explain that no advertisable content matches the selected accounts and filters
  - state: Partial data
    response: Identify unavailable organic insights or a missing entry for this brand
  - state: Missing app permission
    response: Identify the required brand permission, and instagram_basic for Instagram content
  - state: Missing asset access
    response: Explain that business, Page or Instagram account access is missing
  - state: Error
    response: Explain the invalid filter so the user can fix it, without a retry
```
