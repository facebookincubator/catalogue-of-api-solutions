## AI Creative Enhancer

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This solution enhances existing ads with Meta's Advantage+ creative features,
recreating their creatives with AI. The user picks an ad, chooses which features to apply, and
duplicates the ad with those features in paused status, then previews the paused copy so a person
can approve it before it goes live. The original ad is left unchanged.

**Strategic opportunity:** Increased creative diversification, reduction in repetitive tasks, increased campaign performance.

**KPIs:** increased campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Advantage+ Creative API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/creative/advantage-creative/get-started) | Opt-in/opt-out of creative features, including AI features. |
| [Ad Previews API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/generatepreview) | Preview the paused copy with its features. |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | List the ad account's campaigns and ads. |
| [Ad copies](https://developers.facebook.com/docs/marketing-api/reference/adgroup/copies/) | Duplicate an ad with the chosen features, in paused status. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### How creative enhancement works

Advantage+ creative features are **not** opted in by default. A feature is only applied when the
request sends it as `OPT_IN` in `creative_features_spec`; the one exception is `adapt_to_placement`,
which is on unless it's sent as `OPT_OUT`. The tool follows this: every feature starts unticked
except `adapt_to_placement`, and the user ticks the features they want.

The enhancement process is:

1. **Choose an ad:** select the ad account and campaign, then choose an ad from its list of ads.
2. **Choose features:** tick the features to apply. Each one has a plain description, below.
3. **Duplicate:** duplicate the chosen ad with the ticked features, in the same campaign and ad
   set. The copy is paused and the original ad is left unchanged. Meta requires an ad using
   features "generated with AI" to be created paused and previewed before it goes live; the tool
   does this for every ad, so the user doesn't need to track which features those are.
4. **Preview:** the paused copy as it will appear in each placement, with whether each feature
   applies there.
5. **Set live:** if the previews are right, a person sets the copy live in a separate, confirmed
   step. If not, the copy stays paused and the user can duplicate again with different features.

#### Advantage+ creative features

The tool shows each feature by its plain name. The API name is what's sent in the request.
**Available for preview** means the feature can be previewed with the Ad Previews API before the ad
goes live; features marked No can still be applied, but there's no preview of their effect.

| Name | API name | Ads Manager label | What it does | Available for preview |
| --- | --- | --- | --- | --- |
| Adapt to placement | `adapt_to_placement` | Image touch-ups | Fits images to each placement (for example 4:5 or 9:16) based on what's predicted to work best | No |
| Add dynamic overlays | `add_text_overlay` | Add dynamic overlays | Adds catalogue details as overlays on the image | No |
| Sticker call to action | `creative_stickers` | Create sticker CTA | Adds stickers that make the call to action easier to see | No |
| Dynamic description | `description_automation` | Dynamic description | Picks the ad description from catalogue details each person is likely to engage with | Yes |
| Enhance call to action | `enhance_cta` | Enhance CTA | Pairs key phrases from the ad with the call-to-action button | Yes |
| Animate image | `image_animation` | — | Turns a still image into a short video with subtle motion | Yes |
| Generate backgrounds | `image_background_gen` | Generate backgrounds | Creates different backgrounds for product images and shows the one people respond to best | Yes |
| Adjust brightness and contrast | `image_brightness_and_contrast` | Adjust brightness and contrast | Adjusts brightness and contrast when it's likely to help | No |
| Add overlays | `image_templates` | Add overlays | Adds overlays showing the advertiser's own text | Yes |
| Translate image text | `image_text_translation` | Translate image text | Translates text inside the image for viewers in other languages | No |
| Visual touch-ups (image) | `image_touchups` | Visual touch-ups | Crops and expands an image to fit more placements | Yes |
| Expand image | `image_uncrop` | Expand image | Expands an image to fit more placements | Yes |
| Relevant comments | `inline_comment` | Relevant comments | Shows the most relevant comment below the ad | No |
| Allow product video | `media_type_automation` | Allow product video | Shows catalogue videos as well as images | No |
| Music | `music` | Music | Adds music to the ad (set through `asset_feed_spec.audios`, not `creative_features_spec`) | No |
| Flexible media | `pac_relaxation` | Flexible media | Shows media made for one aspect ratio in other placements when it's likely to help | No |
| Show products | `product_extensions` | Show products | Shows catalogue items next to the ad's media | No |
| Reveal details over time | `reveal_details_over_time` | Reveal details over time | Reveals details from the website or app page as people look at the ad | No |
| Text improvements | `text_optimizations` | Text improvements | Moves the advertiser's text options between primary text, headline and description when it's likely to help | Yes |
| Translate text | `text_translation` | Translate text | Translates the ad text into other languages | No |
| Translate voiceover | `translate_voiceover` | Translate voiceover | Translates spoken audio in a video into a similar-sounding voiceover (English to Spanish) | Yes |
| Visual touch-ups (video) | `video_auto_crop` | Visual touch-ups | Crops and expands a video to fit more placements | Yes |
| Enhance video | `video_filtering` | — | Improves a video's colour, or converts it to high dynamic range | Yes |
| Expand video | `video_uncrop` | — | Expands a video to fill more placements instead of cropping it | Yes |

### API data retrieval and handling

This section records creative-enhancement API constraints. The sections below define the exact
fields, calculations, widgets and interface behaviour.

- **Ads and creative:** list the selected campaign's ads with `act_<AD_ACCOUNT_ID>/ads` and
  `fields=id,name,campaign_id,creative{id,name}`, filtered to the campaign. Read the chosen ad's
  creative separately for its current `degrees_of_freedom_spec.creative_features_spec` and
  `asset_feed_spec.audios`, which feed Creative Feature State.
- **Access:** Reads require the appropriate ads permission and asset visibility; creating ads and
  creatives requires `ads_management`. Report missing app permission separately from missing
  ad-account access.
- **Duplicating with the features:** duplicate the chosen ad with `<AD_ID>/copies`, passing the
  user's `OPT_IN` and `OPT_OUT` choices in `degrees_of_freedom_spec.creative_features_spec` (and,
  for music, the creative's whole `asset_feed_spec` with `audios` set) in `creative_parameters`,
  which replaces each top-level field as a whole, and `status_option=PAUSED`. The copy stays in the
  original ad set and the original ad isn't changed. The response returns `copied_ad_id`. Features
  opted in but ineligible for the ad are removed automatically, so read the copy's creative back to
  confirm the final set.
- **Previews:** request `<COPIED_AD_ID>/previews` with `ad_format` and `creative_feature`, using a
  user access token. Each result's `body` is an `<iframe>` whose `src` is the preview URL
  (`https://www.facebook.com/ads/api/preview_iframe.php?…`); show it so the user sees the enhanced
  ad. A returned `transformation_spec` with `status: eligible` means the feature applies in that
  placement; no `transformation_spec` means it isn't eligible there. A failed preview request is
  unavailable, not ineligible. The docs disagree on which features can be previewed: the
  Advantage+ creative guide's list (used in the table above) includes features such as
  `image_uncrop`, but the [ad creative previews reference](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-creative/previews)
  lists different `creative_feature` values. If a preview request rejects a feature, show its
  preview as unavailable.
- **Setting live:** setting the copy to `ACTIVE` is a separate confirmed step after the user
  approves the previews. If a preview isn't acceptable, the copy stays paused and the user can
  duplicate the original again with different features.
- **Missing data:** Do not treat an omitted feature as opted out when the creative couldn't be read.
- **Errors:** Retry transient reads with backoff. Correct eligibility, validation and access errors
  before another write, and reconcile an uncertain create or activation result before retrying.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Ads and Creative List

**Description:** List the ad account's ads with their IDs, names, creative and campaign ID, so the
user can find the ad to enhance. Each ad's feature status is shown separately, in Creative Feature
State.

```solution-spec
name: Ads and Creative List
kind: field
display_values:
  - key: campaign_id
    value_type: STRING
  - key: ad_id
    value_type: STRING
  - key: ad_name
    value_type: STRING
  - key: creative_id
    value_type: STRING
  - key: creative_name
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/ads?fields=id,name,campaign_id,creative{id,name}
fields:
  - data[].id
  - data[].name
  - data[].campaign_id
  - data[].creative.id
  - data[].creative.name
granularity: One value per ad.
time_window: Current ad account configuration.
group_by:
  - campaign_id
  - ad_id
filters:
  - ad_account_id
  - campaign_id
missing_data: Show the creative as unknown when it couldn't be read, and still list the ad.
example:
  input: {id: ad-1, name: Summer shirt, campaign_id: campaign-1, creative: {id: creative-1, name: Summer shirt image}}
  expected: {campaign_id: campaign-1, ad_id: ad-1, ad_name: Summer shirt, creative_id: creative-1, creative_name: Summer shirt image}
```

#### Name: Creative Feature State

**Description:** For the chosen ad, list every Advantage+ creative feature with a plain description
of what it does, its plain name, and whether it's on (opted in) or off. Features are off unless
ticked, except `adapt_to_placement`, which is on by default.

```solution-spec
name: Creative Feature State
kind: field
display_values:
  - key: feature
    value_type: STRING
  - key: name
    value_type: STRING
  - key: description
    value_type: STRING
  - key: enroll_status
    value_type: STRING
endpoint: <CREATIVE_ID>?fields=degrees_of_freedom_spec,asset_feed_spec
fields:
  - degrees_of_freedom_spec.creative_features_spec.<feature>.enroll_status
  - asset_feed_spec.audios
granularity: One value per ad and feature.
time_window: Current creative, or the user's unsaved choices.
group_by:
  - ad_id
  - feature
filters:
  - ad_id
  - feature
missing_data: Show a feature's status as unknown when the creative couldn't be read; never assume it's opted out.
example:
  input: {feature: image_uncrop, enroll_status: OPT_IN}
  expected: {feature: image_uncrop, name: Expand image, description: Expands an image to fit more placements, enroll_status: OPT_IN}
```

#### Name: Feature Preview

**Description:** For each applied feature that supports previews, show the enhanced ad's visual
preview in each placement (from the `src` of the iframe returned in `body`) and whether the feature
applies there.

```solution-spec
name: Feature Preview
kind: field
display_values:
  - key: feature
    value_type: STRING
  - key: ad_format
    value_type: STRING
  - key: preview_eligibility
    value_type: STRING
  - key: preview_url
    value_type: STRING
endpoint: <COPIED_AD_ID>/previews?ad_format=<placement>&creative_feature=<feature>
fields:
  - data[].body
  - data[].transformation_spec.<feature>[].status
granularity: One value per copied ad, feature and placement.
time_window: Current preview response.
group_by:
  - feature
  - ad_format
filters:
  - ad_id
  - feature
  - ad_format
missing_data: Show not eligible when no transformation_spec is returned, and unavailable when the preview request fails.
example:
  input: {feature: image_uncrop, ad_format: MOBILE_FEED_STANDARD, body: "<iframe src='https://www.facebook.com/ads/api/preview_iframe.php?d=fixture'></iframe>", transformation_spec: {image_uncrop: [{status: eligible}]}}
  expected: {feature: image_uncrop, ad_format: MOBILE_FEED_STANDARD, preview_eligibility: eligible, preview_url: "https://www.facebook.com/ads/api/preview_iframe.php?d=fixture"}
```

#### Name: Duplicate Result

**Description:** After the user duplicates the ad, show the copy's ID, the original ad it came from,
and its status, which is always paused until a person sets it live.

```solution-spec
name: Duplicate Result
kind: field
display_values:
  - key: copied_ad_id
    value_type: STRING
  - key: original_ad_id
    value_type: STRING
  - key: status
    value_type: STRING
  - key: outcome
    value_type: STRING
endpoint: <AD_ID>/copies (response)
fields:
  - copied_ad_id
  - error.message
granularity: One value per duplicated ad.
time_window: The latest duplicate.
group_by:
  - original_ad_id
filters:
  - ad_account_id
missing_data: When the result is unknown, for example after a timeout, check the ad set's ads before offering to duplicate again.
example:
  input: {original_ad_id: ad-1, copied_ad_id: ad-9, status_option: PAUSED}
  expected: {copied_ad_id: ad-9, original_ad_id: ad-1, status: PAUSED, outcome: Duplicated}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Campaigns and Ads

For the selected ad account and campaign, a list of ads with their IDs, names and creative.
Choosing an ad opens its feature status below, in Feature Choices.

```solution-spec
name: Campaigns and Ads
kind: widget
type: table
fields:
  - Ads and Creative List
group_by:
  - campaign_id
  - ad_id
accessible_name: Ads in the selected campaign with their IDs, names and creative
```

#### Feature Choices

A list of every Advantage+ creative feature for the chosen ad, each with a tick box, its plain name
(not the API name) and a plain description. Every feature starts unticked except
`adapt_to_placement`, which is on by default. Features that don't suit the ad's format are shown
greyed out with the reason.

```solution-spec
name: Feature Choices
kind: widget
type: status_list
fields:
  - Creative Feature State
group_by:
  - ad_id
  - feature
accessible_name: Advantage plus creative features for the chosen ad with descriptions and tick boxes to opt in
```

#### Feature Previews

Preview cards for the paused copy, shown after duplicating and before it's set live. There's one
card per applied feature that supports previews and per placement. Each card is labelled with the
feature's plain name and the placement, shows the preview in an iframe (the `body` iframe the
previews call returns), and says whether the feature applies there. A card for a placement where
the feature doesn't apply says so instead of showing a preview.

```solution-spec
name: Feature Previews
kind: widget
type: status_list
fields:
  - Feature Preview
group_by:
  - feature
  - ad_format
accessible_name: Preview cards of the enhanced ad, one per feature and placement, each with the preview and whether the feature applies
```

#### Duplicate Status

The result of duplicating: the copy's ID, the original ad it came from and its status (paused), with
a button to set the copy live after a confirmation.

```solution-spec
name: Duplicate Status
kind: widget
type: status_list
fields:
  - Duplicate Result
group_by:
  - original_ad_id
accessible_name: The duplicated enhanced ad with its ID, original ad and paused status
```

### User interface

This section specifies how the mock-up user interface combines the enhancement steps, filters and
states.

#### Mock-up requirements

Build one screen that follows the enhancement process. An **ad account selector** and a **campaign
selector** sit at the top; choosing them sets which ads are listed.

1. **Campaigns and Ads:** the ads in the selected campaign, with their IDs, names and creative. The
   user chooses an ad.
2. **Feature Choices:** every Advantage+ creative feature for that ad with a description and a tick
   box. Features start unticked except `adapt_to_placement`. The user ticks the ones to apply.
3. **Duplicate Status:** the user presses **Duplicate this ad**. A confirmation names the campaign,
   ad set and features, and explains the copy will be paused and the original ad won't change. After
   duplicating, the copy is shown with its paused status.
4. **Feature Previews:** a card per feature and placement, each with the paused copy's preview and
   whether the feature applies there. The mock-up runs offline, so each card shows a frame labelled
   with the placement and preview link from the sample data instead of loading the link. **Set
   live** is a separate button with its own confirmation, for the final human approval. If a
   preview isn't right, the copy stays paused and the user can change the ticks and duplicate
   again.

Loading preserves the chosen ad and ticks. Missing permissions and asset access have distinct
states; errors keep the copy paused and offer a retry only when it can't create a second copy.

```solution-spec
name: AI Creative Enhancer
kind: interface
journey:
  - screen: Creative enhancement
    includes:
      - Ad account selector
      - Campaign selector
      - Campaigns and Ads
      - Feature Choices
      - Duplicate Status
      - Feature Previews
    actions:
      - Select ad account
      - Select campaign
      - Choose ad
      - Tick or untick feature
      - Duplicate this ad
      - Confirm duplicate
      - Preview
      - Set live
      - Cancel
widgets:
  - Campaigns and Ads
  - Feature Choices
  - Feature Previews
  - Duplicate Status
filters:
  - Ad account
  - Campaign
states:
  - state: Loading
    response: Preserve the chosen ad and ticked features while data loads
  - state: No ads
    response: Explain that the ad account has no ads to enhance
  - state: Feature not eligible
    response: Identify the feature and placement where it doesn't apply
  - state: Duplicate awaiting confirmation
    response: Name the campaign, ad set and features, say the copy will be paused and the original unchanged, and make no write until the user confirms
  - state: Missing app permission
    response: Block writes and identify ads_management
  - state: Missing asset access
    response: Explain the missing ad account access
  - state: Error
    response: Keep the copy paused, and offer a retry only when it can't create a second copy
```
