## Reels Performant Creative Dashboard

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This solution systematically performs checks on reels creatives to determine
if they are performant.

**Strategic opportunity:** Increased creative quality, increased campaign performance.

**KPIs:** increased campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Read and write changes to campaign structures. |
| [Advantage+ Creative API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/creative/advantage-creative/get-started) | Opt-in/opt-out of creative features, including AI features. |
| [Ads Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | Read and write changes for optimal ads (ad / ad set / campaign level). |
| [Ad Previews API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/generatepreview) | Preview each ad as it appears in Reels. |
| [Ad copies](https://developers.facebook.com/docs/marketing-api/reference/adgroup/copies/) | Duplicate an ad with the opted-in creative features, in paused status. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### How the scorecard works

The scorecard answers two questions for each ad creative that delivered in Reels:

1. **Is the creative enrolled in creative features?** Video auto-crop (`video_auto_crop`) and music
   improve a creative for Reels. If either is opted in, the ad is **Enrolled**. Adapt to placement
   (`adapt_to_placement`) is shown, but doesn't count on its own because it's opted in by default.
2. **If not, is the creative itself performant?** Enrolling is optional, so a creative that isn't
   enrolled is checked against the Reels best practices below. If all four checks pass, it's
   **Not enrolled, performant**; if any fail, it's **Not enrolled, not performant**.

| Check | Passes when |
| --- | --- |
| 9:16 | The video is vertical, 9:16 |
| Bottom safe zone | The bottom 35% of the video is clear of text, logos and other key content |
| Audio on | The video has sound |
| Video on | The creative is a video, not an image |

### API data retrieval and handling

This section records Reels-specific API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Finding Reels ads:** Reels is a placement, not a type of ad: any ad can deliver in Reels when its
  ad set includes the Reels placement. The tool therefore finds Reels ads by where they delivered,
  using `act_<AD_ACCOUNT_ID>/insights` at `level=ad` with
  `fields=campaign_id,campaign_name,adset_id,ad_id,ad_name,impressions` and
  `breakdowns=publisher_platform,platform_position`, filtered to the Reels `platform_position`
  values. The Reels ads guide shows `instagram_reels` for Instagram Reels; for Facebook Reels the
  docs only give the placement name `facebook_reels`, so the tool uses it and checks it against the
  values returned. `platform_position` is only available together with `publisher_platform`. An ad
  that also delivered in other placements still counts as a Reels ad. This call gives the campaigns
  and ads listed in Reels Campaigns and Ads.
- **Creative feature enrollment:** Enrollment belongs to the ad's creative, not the ad. Read the
  Reels ads' creatives with
  `act_<AD_ACCOUNT_ID>/ads?fields=id,name,creative{id,name,video_id,degrees_of_freedom_spec,asset_feed_spec}`,
  filtered to the ad IDs from Insights. `video_auto_crop` and `adapt_to_placement` sit in
  `degrees_of_freedom_spec.creative_features_spec`, each with an `enroll_status` of `OPT_IN` or
  `OPT_OUT`. `adapt_to_placement` is opted in by default, and `video_auto_crop` only applies to video
  ads. Music is set differently, through `asset_feed_spec.audios`: `[{"type": "random"}]` is opted
  in and an empty list is opted out. `asset_feed_spec` can be returned as a JSON string, so parse it
  before reading `audios`. These values feed Reels Creative State.
- **Best-practice checks:** The API doesn't score a creative against Reels best practice, so the
  tool works out each check for Performant Creative Checks. Video on comes from the creative: it
  passes when the creative has a `video_id`. 9:16 comes from the video: `<VIDEO_ID>?fields=format`
  returns each format's `width` and `height` as integers, and the video is 9:16 when the height
  divided by the width is 16 ÷ 9. No field returns the bottom safe zone or whether the video has
  sound, so these come from a review of the video, by a person or by a media check the tool runs on
  the video file. The sample data holds them as review results.
- **Ad previews:** So the user can see the ad being scored, request `<AD_ID>/previews` with the
  `ad_format` that matches where the ad delivered: `INSTAGRAM_REELS` for `instagram_reels` and
  `FACEBOOK_REELS_MOBILE` for `facebook_reels`. `ad_format` is required, so an ad that delivered in
  both placements needs one request for each. Each result's `body` is an `<iframe>` whose `src` is
  the preview link; show that iframe in Reels Ad Preview. The link is only valid for 24 hours, so
  request a fresh preview when the user opens an ad rather than storing it. Previews need a user
  access token, not a Page access token, and are visible only to people with a role on the ad
  account. A failed preview request leaves the preview unavailable; it doesn't affect the scorecard.
- **Opting in creates a paused copy:** Once a creative is created, only its `name`, `status`,
  `adlabels` and `account_id` can be changed, so its features can't be switched on in place.
  Applying an opt-in therefore duplicates the ad with `<AD_ID>/copies`, passing the new
  `degrees_of_freedom_spec` (and, for music, the creative's whole `asset_feed_spec` with `audios`
  set) in `creative_parameters`, which replaces each top-level field as a whole, and
  `status_option=PAUSED`. The copy stays in the original ad set, the original ad isn't changed, and
  the response returns `copied_ad_id`. Setting the copy to `ACTIVE` is a separate, confirmed step.
  Features opted in but ineligible for the ad are removed automatically, so read the copy's
  creative back to confirm what was applied. Copying needs `ads_management`; the scorecard itself
  only needs `ads_read`.
- **Meta's own Reels recommendation is about placements:** the Performance Recommendations API's
  `PERFORMANT_CREATIVE_REELS_OPT_IN` adds Facebook Reels and Instagram Reels placements to ad sets
  whose ads already use media that works well in Reels. It applies to the ad sets listed in
  `object_selection` (skipping ad sets with automatic placements) through
  `POST act_<AD_ACCOUNT_ID>/recommendations`, as described in
  [Opportunity Score Apply](../foundational/opportunity-score-dashboard/apply.md). It doesn't opt
  ads into creative features; this tool does that for single ads through copies.
- **Missing data:** A creative that can't be read leaves its features unavailable, not opted out. A
  check that couldn't be worked out or reviewed is unavailable, not failed. An ad account with no
  Reels delivery in the reporting window has no Reels ads to show, which isn't an error.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Reels Campaigns and Ads

**Description:** List the campaigns in the ad account that delivered in Reels, and each campaign's
Reels ads with their IDs, names and creative ID.

```solution-spec
name: Reels Campaigns and Ads
kind: field
display_values:
  - key: campaign_id
    value_type: STRING
  - key: campaign_name
    value_type: STRING
  - key: adset_id
    value_type: STRING
  - key: ad_id
    value_type: STRING
  - key: ad_name
    value_type: STRING
  - key: creative_id
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/insights?level=ad&breakdowns=publisher_platform,platform_position and act_<AD_ACCOUNT_ID>/ads?fields=id,creative{id}
fields:
  - data[].campaign_id
  - data[].campaign_name
  - data[].adset_id
  - data[].ad_id
  - data[].ad_name
  - data[].creative.id
granularity: One value per Reels ad.
time_window: Selected Insights reporting window.
group_by:
  - campaign_id
  - ad_id
filters:
  - ad_account_id
  - platform_position
  - campaign_id
  - adset_id
  - ad_id
  - creative_id
missing_data: Show the creative ID as unknown when the ad's creative couldn't be read, and still list the ad.
example:
  input: {campaign_id: "120200000000001", campaign_name: Summer sale, adset_id: "120200000000101", ad_id: "120200000001001", ad_name: Summer sale reel, creative: {id: "120200000010001"}}
  expected: {campaign_id: "120200000000001", campaign_name: Summer sale, adset_id: "120200000000101", ad_id: "120200000001001", ad_name: Summer sale reel, creative_id: "120200000010001"}
```

#### Name: Reels Creative State

**Description:** For each Reels ad, list each creative feature (video auto-crop, adapt to placement
and music) and whether it's opted in, with the ad's name and ID.

```solution-spec
name: Reels Creative State
kind: field
display_values:
  - key: ad_id
    value_type: STRING
  - key: ad_name
    value_type: STRING
  - key: feature
    value_type: STRING
  - key: enroll_status
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/ads?fields=id,name,creative{degrees_of_freedom_spec,asset_feed_spec}
fields:
  - data[].id
  - data[].name
  - data[].creative.degrees_of_freedom_spec.creative_features_spec.video_auto_crop.enroll_status
  - data[].creative.degrees_of_freedom_spec.creative_features_spec.adapt_to_placement.enroll_status
  - data[].creative.asset_feed_spec.audios
granularity: One value per ad and creative feature.
time_window: Current creative.
group_by:
  - ad_id
  - feature
filters:
  - ad_account_id
  - platform_position
  - campaign_id
  - adset_id
  - ad_id
  - creative_id
missing_data: Show the feature as unavailable when the creative couldn't be read; never assume it's opted out.
example:
  input: {id: "120200000001001", name: Summer sale reel, creative: {degrees_of_freedom_spec: {creative_features_spec: {video_auto_crop: {enroll_status: OPT_IN}}}}}
  expected: {ad_id: "120200000001001", ad_name: Summer sale reel, feature: video_auto_crop, enroll_status: OPT_IN}
```

#### Name: Reels Ad Preview

**Description:** For each Reels ad, a visual preview of the ad as it appears in each Reels placement
it delivered in, from the `src` of the iframe returned in `body`.

```solution-spec
name: Reels Ad Preview
kind: field
display_values:
  - key: ad_id
    value_type: STRING
  - key: ad_format
    value_type: STRING
  - key: preview_url
    value_type: STRING
endpoint: <AD_ID>/previews?ad_format=<INSTAGRAM_REELS|FACEBOOK_REELS_MOBILE>
fields:
  - data[].body
granularity: One value per ad and Reels placement it delivered in.
time_window: Current preview; the link is valid for 24 hours.
group_by:
  - ad_id
  - ad_format
filters:
  - ad_account_id
  - platform_position
  - campaign_id
  - adset_id
  - ad_id
  - creative_id
missing_data: Show the preview as unavailable when the request fails or the user has no role on the ad account; keep the ad's scorecard.
example:
  input: {ad_id: "120200000001001", ad_format: INSTAGRAM_REELS, body: "<iframe src='https://www.facebook.com/ads/api/preview_iframe.php?d=fixture-120200000001001-INSTAGRAM_REELS'></iframe>"}
  expected: {ad_id: "120200000001001", ad_format: INSTAGRAM_REELS, preview_url: "https://www.facebook.com/ads/api/preview_iframe.php?d=fixture-120200000001001-INSTAGRAM_REELS"}
```

#### Name: Performant Creative Checks

**Description:** For each Reels ad, whether its creative passes each Reels best-practice check: 9:16,
bottom safe zone, audio on and video on. Each check is shown as Pass or Fail: 9:16 passes when
height divided by width equals 16 ÷ 9; bottom safe zone passes when the review finds the bottom 35%
clear; audio on passes when the review finds sound; video on passes when the creative has a
`video_id`.

```solution-spec
name: Performant Creative Checks
kind: field
display_values:
  - key: vertical_9_16
    value_type: BOOLEAN
  - key: bottom_safe_zone_clear
    value_type: BOOLEAN
  - key: audio_on
    value_type: BOOLEAN
  - key: video_on
    value_type: BOOLEAN
endpoint: act_<AD_ACCOUNT_ID>/ads?fields=creative{video_id} and <VIDEO_ID>?fields=format, plus a review of the video
fields:
  - creative.video_id
  - format[].width
  - format[].height
  - bottom_safe_zone_clear (from the video review, not the API)
  - has_audio (from the video review, not the API)
granularity: One value per ad.
time_window: Current creative.
group_by:
  - ad_id
filters:
  - ad_account_id
  - platform_position
  - campaign_id
  - adset_id
  - ad_id
  - creative_id
missing_data: Show a check as unavailable when its input couldn't be read or reviewed; don't count it as a fail.
example:
  input: {video_id: "120200000020002", format: [{width: 1080, height: 1080}], bottom_safe_zone_clear: false, has_audio: false}
  expected: {vertical_9_16: false, bottom_safe_zone_clear: false, audio_on: false, video_on: true}
```

#### Name: Reels Creative Result

**Description:** For each Reels ad, the scorecard result: Enrolled, Not enrolled, performant, or
Not enrolled, not performant. It's Enrolled when `video_auto_crop` or music is opted in.
Otherwise it's Not enrolled, performant when all four checks pass, or Not enrolled, not performant
when any check fails.

```solution-spec
name: Reels Creative Result
kind: field
value_type: STRING
endpoint: derived from Reels Creative State and Performant Creative Checks
fields:
  - Reels Creative State
  - Performant Creative Checks
granularity: One value per ad.
time_window: Current creative.
group_by:
  - ad_id
filters:
  - ad_account_id
  - platform_position
  - campaign_id
  - adset_id
  - ad_id
  - creative_id
missing_data: Show unavailable when enrollment can't be read, or when the ad isn't enrolled and a check is unavailable while none fail.
example:
  input: {video_auto_crop: OPT_OUT, music: [], vertical_9_16: false, bottom_safe_zone_clear: false, audio_on: false, video_on: true}
  expected: Not enrolled, not performant
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Reels Campaigns

A list of the campaigns in the selected ad account that delivered in Reels, by name and ID.
Choosing a campaign opens its Reels ads below, in the Reels Creative Scorecard.

```solution-spec
name: Reels Campaigns
kind: widget
type: table
fields:
  - Reels Campaigns and Ads
group_by:
  - campaign_id
accessible_name: Campaigns in the ad account that delivered in Reels, by name and ID
```

#### Reels Creative Scorecard

A table with one row per Reels ad creative in the chosen campaign: the ad's name and ID, its creative
ID, the scorecard result, whether each creative feature is opted in, and Pass or Fail for each of the
four checks. Opening a row shows the ad's preview in each Reels placement it delivered in, beside its
checks. Read the result first: Enrolled ads are improved by creative features; for ads that aren't
enrolled, the checks show what to fix, and the preview shows the ad they apply to.

```solution-spec
name: Reels Creative Scorecard
kind: widget
type: table
fields:
  - Reels Campaigns and Ads
  - Reels Creative State
  - Reels Ad Preview
  - Performant Creative Checks
  - Reels Creative Result
group_by:
  - campaign_id
  - ad_id
accessible_name: Reels ad creatives with their preview, creative feature enrollment, best-practice checks and result
```

### User interface

This section specifies how the mock-up user interface combines the campaigns, scorecard, filters,
opt-in and states.

#### Mock-up requirements

Build a dashboard with a single view. An **ad account selector** sits at the top; choosing an ad
account sets everything below it.

1. **Reels Campaigns:** the campaigns in the ad account that delivered in Reels. The user chooses a
   campaign to drill into its ad creatives.
2. **Reels Creative Scorecard:** the campaign's Reels ad creatives, each with its result, creative
   feature enrollment and Pass or Fail for each check. Opening an ad shows its Reels preview, so the
   user can see the ad the checks apply to. The mock-up runs offline, so it shows a frame labelled
   with the placement and preview link from the sample data instead of loading the link.

**Filters** sit above both: Reels placement (Instagram Reels, Facebook Reels or both); campaign, ad
set, ad and creative ID; and check, which shows only the ads that fail the chosen check (9:16,
bottom safe zone, audio on or video on).

**Opting in (optional):** from an ad's row, the user can tick video auto-crop or music and press
**Opt in and apply**. A confirmation names the ad and features, and explains that the tool creates
a paused copy of the ad with the features opted in and leaves the original unchanged. After
applying, the copy's ID and paused status are shown. **Set live** is a separate button with its own
confirmation.

Loading preserves the ad account and filters. No Reels ads, partial data, missing permission and
missing asset access each explain why a result is absent. Errors keep the copy paused and offer a
retry only when it can't create a second copy.

```solution-spec
name: Reels Performant Creative Dashboard
kind: interface
journey:
  - screen: Reels creative dashboard
    includes:
      - Ad account selector
      - Filters
      - Reels Campaigns
      - Reels Creative Scorecard
      - Opt-in result
    actions:
      - Select ad account
      - Filter by ID
      - Filter by check
      - Choose campaign
      - Open ad preview
      - Tick or untick feature
      - Opt in and apply
      - Confirm opt-in
      - Set live
      - Cancel
widgets:
  - Reels Campaigns
  - Reels Creative Scorecard
filters:
  - Ad account
  - Reels placement
  - Campaign ID
  - Ad set ID
  - Ad ID
  - Creative ID
  - Check
states:
  - state: Loading
    response: Preserve the ad account and filters while Insights and creatives load
  - state: No Reels ads
    response: Explain that no ads in the ad account delivered in the selected Reels placement
  - state: Partial data
    response: Identify the ads with an unavailable feature, check or preview
  - state: Opt-in awaiting confirmation
    response: Name the ad and features, say the copy will be paused and the original unchanged, and make no write until the user confirms
  - state: Missing app permission
    response: Block opt-in and identify ads_management
  - state: Missing asset access
    response: Explain the missing ad account access
  - state: Error
    response: Keep the copy paused, and offer a retry only when it can't create a second copy
```
