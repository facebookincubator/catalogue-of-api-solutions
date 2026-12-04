## Creator Discovery and Partnership Ads Booster — Creator Discovery

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the access tokens, the access and permissions gates, error codes, and how
> this module relates to Organic Content Creation, Permissioning, Advertisable Content and
> Partnership Ads Creation. Build this module first — every other module is keyed on the creator it
> identifies.

**Solution overview:** A discovery engine that finds creators for an advertiser across both
Instagram and Facebook, filters them against the advertiser's brief, and reads the performance and
audience insights needed to justify a brand deal. One API covers both platforms: Meta recommends
creators for the brand's Instagram account, and the user chooses the platform and narrows the
creators with filters, including overlap with the brand's own custom audiences. The module is
read-only: it selects creators, it does not contact them or spend anything.

**Strategic opportunity:** Discovery of net-new creators at portfolio scale, and a creator
capability the agency either does not have today or runs manually through third-party tooling.

**KPIs:** net-new creators surfaced, brand deals struck, volume of branded content produced.

**References:**

| Reference | What it does |
| --- | --- |
| [Creator Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/creator-marketplace) | Finds Instagram and Facebook creators recommended for a brand, with their insights and their recent and branded content, and lists the brand's custom audiences for filtering. |
| [Facebook Creator Discovery API](https://developers.facebook.com/documentation/fb-creator-discovery) | The older search for Facebook creators, for brands without an Instagram business account. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records creator-discovery API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **One discovery API for both platforms:** discovery starts from the brand's Instagram
  professional account, with `<IG_USER_ID>/creator_marketplace_creators`, where `<IG_USER_ID>` is
  the brand's account, not a creator's. It returns Instagram and Facebook creators. `platform` takes
  one value: `instagram` (the default), `facebook`, `both` (creators on both, with the two accounts
  linked) or `any` (creators on either). It's called with the brand's access token, never the
  creator's, for a Page connected to the brand's Instagram business account; the solution design
  covers this under
  [Access tokens and account access](SOLUTION-DESIGN.md#access-tokens-and-account-access).
- **Recommendations for the brand:** Meta returns the creators it recommends for the brand;
  `recommendation_type` chooses the kind of recommendation (`most_relevant_for_me`,
  `high_ad_performance`, `most_ads_experience`, `similar_brands`, `similar_audience` or
  `interested_in_collaboration`).
- **Filters:** the user narrows the creators by their demographics (`creator_countries`,
  `creator_gender`, `creator_age_bucket`), their audience's (`major_audience_countries`,
  `major_audience_gender`, `major_audience_age_bucket`), followers (`creator_min_followers`,
  `creator_max_followers`), interests (`creator_interests`, up to five) and overlap with one of the
  brand's custom audiences (`custom_audience_id`, below). These filters take fixed values, not free
  text. A `query` of keywords (for example a username or words about their content) can be added.
  `username` looks up one Instagram creator, and `page_name` looks up one Facebook creator by the
  name of their Page (the single best match); if both are passed, `username` wins.
- **Filter rules:** `username` can't be combined with other filters, `similar_to_creators` can't be
  combined with `query`, and `creator_states` or `major_audience_states` need exactly one country.
  The follower filters accept only set values (for example `10000`, `50000` or `100000`). The API
  rejects anything else with error `100`, so the filter panel only offers valid choices.
- **Custom audience filter:** `GET <IG_USER_ID>/creator_marketplace_brand_info` lists the brand's
  custom audiences that can be used to filter creators: `custom_audiences`, each with an `id` and a
  `name`, and `custom_audiences_access_status`, whether the brand has access to them. Passing an
  audience's `id` as `custom_audience_id` returns creators whose followers overlap that audience.
  The call also needs `ads_management`. An agency passes its own business ID as
  `acting_business_id` to see audiences from client ad accounts shared with it through Business
  Suite; without it, only audiences from the brand's own ad accounts come back. Error `100` means
  the acting business has no access to the brand's ad accounts.
- **Brands without an Instagram business account:** the Creator Discovery API needs one. The docs
  call it the preferred way to find creators, but the older Facebook Creator Discovery API
  (`creator_marketplace/creators`, with `facebook_creator_marketplace_discovery` and a Page access
  token) still finds Facebook creators by a free-text `query`. The tool offers it only for brands
  without an Instagram business account.
- **Creator profile fields:** an Instagram creator has a `username` (their handle); a Facebook
  creator has a `page_id` and `page_name`. Creator Profile shows either as the creator's alias.
  `id` is the Instagram ID, or an app-scoped Facebook user ID for a creator who is only on
  Facebook. `platforms` says which platforms the creator is on. `profile_picture_url`, `country`
  and `badges` come back for both; `gender` and `age_bucket` only for creators who have onboarded to
  the creator marketplace (`onboarded_status`).
- **Partnership ads experience:** the API marks a creator's past partnerships with any brand, not
  with the advertiser making the call, so the tool checks the advertiser against the creator's
  partner list itself. Creator Profile holds the result as a tier, `partnership_ads_experience`,
  with the API term that set it, `partnership_ads_marker`, checked from the top:
  - **With this advertiser:** the advertiser's name is in the creator's
    `past_brand_partnership_partners` (Instagram only).
  - **With any advertiser:** the creator has the `Partnership ads` badge in `badges`, but the
    advertiser isn't in their partner list.
  - **None found:** neither.

  `past_brand_partnership_partners` is only returned when a creator is looked up by `username`, so a
  card can show at most "With any advertiser" until the card is expanded and the partner list is
  checked. The partner list also includes branded content partners.
- **Creator details:** `recent_media`, `branded_content_media`, `past_partnership_ads_media` and
  `past_brand_partnership_partners` are only returned when a creator is looked up by `username`, so
  the tool requests them when the user expands a creator's card, not for every card. `recent_media`
  accepts `.platform()` to choose the platforms the media comes from.
- **Performance values by platform:** add `.platform()` to `insights` to choose the platforms a
  metric is read for, for example
  `insights.metrics(total_views).platform(instagram,facebook)`. Values are never combined across
  platforms, so Instagram and Facebook values are shown side by side. Facebook creators have a
  subset of the metrics: reach is Instagram only. The values used are:

  | Value | Metric | Time range | Platforms |
  | --- | --- | --- | --- |
  | Followers | `insights.metrics(total_followers)` | lifetime | Instagram, Facebook |
  | Interaction rate | `insights.metrics(reels_interaction_rate)` | `last_90_days` | Instagram, Facebook |
  | Reach | `insights.metrics(creator_reach)` | `this_month` | Instagram |
  | Views | `insights.metrics(total_views)` | `this_month` | Instagram, Facebook |

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Creator Profile

**Description:** For each creator found, show their profile image, alias (the Instagram username or
Facebook Page name), platforms, demographics (country, gender and age bucket) and partnership ads
experience.

```solution-spec
name: Creator Profile
kind: field
display_values:
  - key: creator_alias
    value_type: STRING
  - key: creator_id
    value_type: STRING
  - key: platform
    value_type: STRING
  - key: profile_image_url
    value_type: STRING
  - key: country
    value_type: STRING
  - key: gender
    value_type: STRING
  - key: age_bucket
    value_type: STRING
  - key: partnership_ads_experience
    value_type: STRING
  - key: partnership_ads_marker
    value_type: STRING
endpoint: <IG_USER_ID>/creator_marketplace_creators
fields:
  - id
  - username
  - page_id
  - page_name
  - platforms
  - profile_picture_url
  - country
  - gender
  - age_bucket
  - onboarded_status
  - badges
  - past_brand_partnership_partners
granularity: One value per creator.
time_window: Current response.
group_by:
  - platform
  - creator_id
filters:
  - platform
  - recommendation_type
  - query
  - username
  - page_name
  - creator_countries
  - creator_gender
  - creator_age_bucket
  - major_audience_countries
  - major_audience_gender
  - major_audience_age_bucket
  - creator_interests
  - custom_audience_id
missing_data: Show gender and age bucket as unavailable when they aren't returned (creators who haven't onboarded), and show a placeholder when there's no profile image; never infer a value.
example:
  input: {platforms: [instagram], id: "17841400000000001", username: fixture_creator, profile_picture_url: "https://example.com/fixture_creator.jpg", country: US, gender: female, age_bucket: 25_to_34, badges: [Partnership ads]}
  expected: {creator_alias: fixture_creator, creator_id: "17841400000000001", platform: Instagram, profile_image_url: "https://example.com/fixture_creator.jpg", country: US, gender: female, age_bucket: 25_to_34, partnership_ads_experience: With any advertiser, partnership_ads_marker: Partnership ads}
```

#### Name: Followers

**Description:** Each creator's follower count on each platform they're on.

```solution-spec
name: Followers
kind: metric
value_type: INTEGER
endpoint: <IG_USER_ID>/creator_marketplace_creators?fields=insights.metrics(total_followers).platform(instagram,facebook)
fields:
  - insights.total_followers
formula: Use as returned.
unit: Followers.
granularity: One value per creator and platform.
time_window: Lifetime (current follower count).
group_by:
  - platform
  - creator_id
filters:
  - platform
  - creator_min_followers
  - creator_max_followers
missing_data: Show unavailable when the follower count isn't returned; never show zero.
threshold: null
example:
  input: {platform: facebook, metric: total_followers, value: 48000}
  expected: 48000
```

#### Name: Interaction Rate

**Description:** Each creator's interaction rate on their recent Reels: the share of views that were
liked, commented on, shared or saved, on each platform they're on.

```solution-spec
name: Interaction Rate
kind: metric
value_type: FLOAT
format:
  style: percent
endpoint: <IG_USER_ID>/creator_marketplace_creators?fields=insights.metrics(reels_interaction_rate).platform(instagram,facebook)
fields:
  - insights.reels_interaction_rate
formula: Use as returned.
unit: Percentage.
granularity: One value per creator and platform.
time_window: last_90_days.
group_by:
  - platform
  - creator_id
filters:
  - platform
missing_data: Show unavailable when the insight isn't returned for a platform; never add the platforms together.
threshold: null
example:
  input: {platform: instagram, metric: reels_interaction_rate, value: 4.2, time_range: last_90_days}
  expected: 4.2
```

#### Name: Reach

**Description:** The number of unique accounts that saw each creator's content on Instagram.
Facebook creators don't have this metric.

```solution-spec
name: Reach
kind: metric
value_type: INTEGER
endpoint: <IG_USER_ID>/creator_marketplace_creators?fields=insights.metrics(creator_reach)
fields:
  - insights.creator_reach
formula: Use as returned.
unit: Accounts.
granularity: One value per creator and platform.
time_window: this_month.
group_by:
  - platform
  - creator_id
filters:
  - platform
missing_data: Show unavailable when the insight isn't returned, and for Facebook creators, which don't have this metric.
threshold: null
example:
  input: {platform: instagram, metric: creator_reach, value: 39000, time_range: this_month}
  expected: 39000
```

#### Name: Views

**Description:** The number of times each creator's content was played or shown.

```solution-spec
name: Views
kind: metric
value_type: INTEGER
endpoint: <IG_USER_ID>/creator_marketplace_creators?fields=insights.metrics(total_views).platform(instagram,facebook)
fields:
  - insights.total_views
formula: Use as returned.
unit: Views.
granularity: One value per creator and platform.
time_window: this_month.
group_by:
  - platform
  - creator_id
filters:
  - platform
missing_data: Show unavailable when the insight isn't returned for a platform; never add the platforms together.
threshold: null
example:
  input: {platform: instagram, metric: total_views, value: 240000, time_range: this_month}
  expected: 240000
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Creator Cards

One card per creator found. Each card shows the creator's profile image, alias and platforms, their
country, gender and age bucket, their partnership ads experience (with this advertiser, with any
advertiser or none found, and the API term that set it), and their followers, interaction rate,
reach and views for each platform. Each performance value shows its time range, and Instagram and
Facebook values are never added together. Expanding a card shows the creator's recent content,
branded content and past partnership ads.

```solution-spec
name: Creator Cards
kind: widget
type: status_list
fields:
  - Creator Profile
metrics:
  - Followers
  - Interaction Rate
  - Reach
  - Views
group_by:
  - platform
  - creator_id
accessible_name: Creator cards with each creator's profile image, alias, demographics, partnership ads experience and performance
```

### User interface

This section specifies how the mock-up user interface combines the platform choice, filters, creator
cards and states.

#### Mock-up requirements

Build one discovery screen: filters at the top, and creator cards underneath.

**Filters** start with the brand's **Instagram account** and a **platform choice**: Instagram,
Facebook, both or either. The cards show the creators Meta recommends for the brand on that
platform, and a recommendation type selector changes the kind of recommendation. Filters narrow the
cards by the creator's country, gender and age bucket, their audience's country, gender and age
bucket, followers, interests and **custom audience** (one of the brand's custom audiences, to find
creators whose followers overlap it), using the set values the API accepts. Optional keywords
filter the recommendations further, and the user can look up one creator by Instagram username or
Facebook Page name.

A brand with no Instagram business account can't use these recommendations, so the screen explains
this and offers the older Facebook search instead: the user types a phrase, and the cards show the
matching Facebook creators, most relevant first.

**Creator Cards** sit underneath, one per creator, with their profile and performance. Expanding a
card loads the creator's recent content, branded content, past partnership ads and past brand
partners; this is when the creator's partner list is checked for the advertiser. The mock-up runs
offline, so each card shows a placeholder labelled with the profile image link from the sample data
instead of loading the link.

Standard Access results are labelled as simulated test data. Users can shortlist creators from
their cards. Meta's recommendations stay visibly separate from the agency's own brand-safety and fit
notes.

Loading preserves the platform and filters. No results, partial profiles, missing permissions and
missing Page or Instagram account access have distinct states, and so does a brand with no Instagram
business account; filter errors are explained so the user can fix the filter, without a retry.

```solution-spec
name: Creator Discovery
kind: interface
journey:
  - screen: Discovery
    includes:
      - Filters
      - Creator Cards
    actions:
      - Select brand Instagram account
      - Choose platform
      - Choose recommendation type
      - Choose custom audience
      - Enter keywords
      - Look up creator
      - Search Facebook creators
      - Apply filters
      - Expand creator card
      - Shortlist creator
widgets:
  - Creator Cards
filters:
  - Platform
  - Recommendation type
  - Keywords
  - Instagram username or Facebook Page name
  - Creator country, gender and age bucket
  - Audience country, gender and age bucket
  - Followers
  - Interests
  - Custom audience
states:
  - state: Loading
    response: Preserve the platform and filters while creators load
  - state: No data
    response: Explain that no creators match the recommendation type, search phrase or filters
  - state: Partial data
    response: Identify creators with unavailable demographics or performance, and why
  - state: Standard Access
    response: Label returned creator data as simulated test data
  - state: Missing app permission
    response: Identify the missing discovery permission for the selected platform
  - state: No Instagram business account
    response: Explain that recommendations need the brand's Instagram business account, and offer the Facebook search by phrase
  - state: Missing asset access
    response: Explain the missing access to the brand's Page, Instagram account or, for the custom audience filter, its ad accounts
  - state: Error
    response: Explain the invalid filter so the user can fix it, without a retry
```
