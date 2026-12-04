## Creator Discovery and Partnership Ads Booster — Partnership Ads Creation

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the access tokens and account access, the `partnership_info` eligibility
> fields this module depends on, and how it relates to Creator Discovery, Organic Content Creation,
> Permissioning and Advertisable Content. Build this module last: it uses the content that
> Advertisable Content finds and the permissions that Permissioning secures, and it's the only module
> that creates ads.

**Solution overview:** A tool that turns creator content into partnership ads. It lists the
advertisable content that already has the permissions it needs to be boosted, and the user presses
**Create partnership ad** on a piece of content, or on several at once. Each ad is created paused,
as a draft the user reviews in Ads Manager before turning it on. The user chooses the ad set and the
header: both identities, only the first identity, or let Meta choose. The tool can also build a new
partnership ad from creator media that was never posted, or that needs a different call to action,
and there the user chooses whether the brand or the creator is the primary identity.

**Strategic opportunity:** One click from boostable content to a partnership ad ready for
review, instead of building each ad by hand in Ads Manager, so the agency can act on creator content
at the speed it's posted.

**KPIs:** campaign performance of partnership ads, share of boostable content turned into ads, time
from content ready to boost to ad created.

**References:**

| Reference | What it does |
| --- | --- |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Lists the content that's ready to boost, with its ad code where one exists. |
| [Partnership Ads API — boost an Instagram post](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/boost-existing-post) | Creates a partnership ad creative from an Instagram post, by media ID or by ad code. |
| [Partnership Ads API — boost a Facebook post](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/boost-existing-fb-post) | Creates a partnership ad creative from a Facebook post, by post ID or by ad code. |
| [Partnership Ads API — new Instagram creative](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/use-new-creative) | Creates a partnership ad creative from new media, with the brand or the creator as the primary identity. |
| [Partnership Ads API — new Facebook creative](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ads-creation/new-fb-creative) | The same for Facebook. |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Lists the ad account's ad sets and creates the paused ad. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records partnership-ad creation API context and constraints. The sections below define
the exact fields, calculations, widgets and interface behaviour.

- **Content ready to boost:** the content comes from the same call as
  [Advertisable Content](advertisable-content.md),
  `GET <BUSINESS_ID>/partnership-ads-advertisable-content` with the brand's `ig_user_id`,
  `fb_page_id` or both (linked to each other when both are passed), filtered to
  `ad_eligibilities=AD_READY`. Only `content_id` comes back by default, so the call also asks for
  `fields=content_id,platform,permalink,author,ad_usage,partnership_info`. `AD_READY` in this
  brand's `partnership_info` entry means the permissions are in place and nothing blocks the content
  from being boosted (see the [solution design](SOLUTION-DESIGN.md#eligibility-partnership_info)).
  Content whose `ad_usage` is `ACTIVE` is already running in an ad, so the tool marks it rather than
  creating a second ad without asking. Eligibility can change after the list loads, so check each
  piece of content again with a direct lookup (`content_ids`) just before creating its ad, and skip
  any that's no longer `AD_READY`, showing why.
- **Creating the ad takes two calls:** first `POST act_<AD_ACCOUNT_ID>/adcreatives` builds the
  partnership ad creative from the post, then `POST act_<AD_ACCOUNT_ID>/ads` with `name`, the
  chosen `adset_id`, `creative={"creative_id": "<CREATIVE_ID>"}` and `status=PAUSED` creates the
  ad. A paused ad doesn't deliver or spend; it appears in Ads Manager with the rest of the ad set
  for the user to review and turn on. The API has no separate draft state, so paused is the draft.
- **The creative differs by platform:** both platforms name the brand as sponsor, with
  `facebook_branded_content={"sponsor_page_id": "<BRAND_PAGE_ID>"}` and
  `instagram_branded_content={"sponsor_id": "<BRAND_IG_USER_ID>"}`, and set the header in
  `branded_content`. The post itself is given differently:
  - **Instagram:** `object_id` (the brand's Page ID) and `source_instagram_media_id` (the post's
    `content_id`).
  - **Facebook:** `object_story_id`, the creator's Page ID and the post ID joined by an underscore
    (`<PAGE_ID>_<POST_ID>`).
- **Using an ad code:** when the post's `partnership_info` entry has an `ad_code`, or the creator
  shared one through [Permissioning](permissioning.md), the creative can be built from the code
  instead of the post ID: `branded_content={"instagram_boost_post_access_token": "<AD_CODE>"}` for
  Instagram or `branded_content={"facebook_boost_post_access_token": "<AD_CODE>"}` for Facebook.
  The code carries the creator's permission for that one post, so the brand can boost it even
  without account-level permission.
- **Header identity:** `branded_content.ad_format` sets how many identities the ad's header shows:
  `1` both identities (the default), `2` only the first identity, or `3` Meta chooses between one
  and both for each person (this currently works on Instagram only). The boosting docs don't
  describe a parameter to set which identity is first, so the tool shows the ad's identities and
  leaves their order to the review in Ads Manager.
- **Or a new creative from creator media:** for media that was never posted, or a different call to
  action, the tool builds the creative from the media instead of a post:
  - **Upload the media:** upload the image to the ad account's images, which returns an
    `image_hash`, or upload the video through the Video API.
  - **Find the creator:** the creator's Instagram user ID comes from Business Discovery
    (`<IG_USER_ID>?fields=business_discovery.username(<USERNAME>)`); their Facebook Page ID comes
    from the creator.
  - **Create the creative:** `POST act_<AD_ACCOUNT_ID>/adcreatives` with `object_story_spec`, whose
    `page_id` sets the primary identity (the brand's Page, or the creator's Page to make the creator
    primary) and whose `link_data` holds the `image_hash`, `link` and `call_to_action`. The other
    identity is the sponsor: `instagram_branded_content={"sponsor_id": "<IG_USER_ID>"}`,
    `facebook_branded_content={"sponsor_page_id": "<PAGE_ID>"}` or both. The docs' examples always
    send `degrees_of_freedom_spec` with `standard_enhancements`, marked as required.
  - **Linked accounts:** if only one sponsor field is passed, the linked account on the other
    platform is added; without a link between the Instagram and Facebook accounts, the ad doesn't
    deliver on that platform. A creator with no Facebook Page can still be primary by passing the
    brand's Page as `page_id`, but the ad then doesn't deliver on Facebook.
  - **Permission:** the ad needs account-level or post-level permission to deliver. Without it, the
    ad is created in a pending delivery state and the creator gets a permission request.

  The ad is then created paused, as above.
- **Instagram video on Facebook:** to also run an Instagram video in Facebook placements, upload it
  to the ad account with `POST act_<AD_ACCOUNT_ID>/advideos`, `source_instagram_media_id`,
  `is_partnership_ad=true` and, where there is one, `partnership_ad_ad_code`.
- **Permissions:** creating the ad needs `ads_management`, plus
  `instagram_branded_content_ads_brand` for Instagram posts or
  `facebook_branded_content_ads_brand` for Facebook posts; see the
  [solution design](SOLUTION-DESIGN.md#access-and-permissions).
- **Errors and timeouts:** the creative call and the ad call are separate requests, and the tool
  checks each one's response for an error or a timeout on its own. Errors are handled as described
  in [CONVENTIONS.md](../../CONVENTIONS.md#error-handling--common-error-codes). A timeout doesn't
  mean the call failed: the creative or the ad may still have been made. If either call times out,
  the tool shows a warning naming the step that timed out (creative or ad), and asks the user to
  check Ads Manager before creating it again; it doesn't retry a timed-out call by itself. The
  creative and ad names are the ones the user enters, so they can follow their own naming rules.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Content Ready to Boost

**Description:** For each piece of content that's ready to boost, the post, the creator, the
platform, its ad code where one exists, and whether it's already running in an ad.

```solution-spec
name: Content Ready to Boost
kind: field
display_values:
  - key: content_id
    value_type: STRING
  - key: platform
    value_type: STRING
  - key: permalink
    value_type: STRING
  - key: creator
    value_type: STRING
  - key: ad_code
    value_type: STRING
  - key: ad_usage
    value_type: STRING
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content?ig_user_id=<IG_USER_ID>&fb_page_id=<PAGE_ID>&ad_eligibilities=AD_READY&fields=content_id,platform,permalink,author,ad_usage,partnership_info
fields:
  - data[].content_id
  - data[].platform
  - data[].permalink
  - data[].author.display_name
  - data[].ad_usage
  - data[].partnership_info[].tagged_partner
  - data[].partnership_info[].ad_eligibility
  - data[].partnership_info[].ad_code
granularity: One value per piece of content that's AD_READY for this brand.
time_window: Current response, checked again just before each ad is created.
group_by:
  - content_id
filters:
  - platform_types
  - ad_usages
missing_data: Leave out content whose entry for this brand can't be read; show no ad code when none is returned.
example:
  input: {content_id: "17900000000000001", platform: instagram, permalink: "https://www.instagram.com/reel/fixture1/", author: {display_name: fixture_creator}, ad_usage: never_used, partnership_info: [{tagged_partner: {display_name: Fixture Outdoor Co}, ad_eligibility: ad_ready, ad_code: null}]}
  expected: {content_id: "17900000000000001", platform: instagram, permalink: "https://www.instagram.com/reel/fixture1/", creator: fixture_creator, ad_code: "", ad_usage: never_used}
```

#### Name: Created Partnership Ad

**Description:** For each ad the tool creates, the content it came from, the ad set, the header
setting the tool sent, the new ad's ID and its status, which is always paused until the user turns
it on in Ads Manager.

```solution-spec
name: Created Partnership Ad
kind: field
display_values:
  - key: content_id
    value_type: STRING
  - key: adset_id
    value_type: STRING
  - key: header
    value_type: STRING
  - key: ad_id
    value_type: STRING
  - key: status
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/ads (response) and <AD_ID>?fields=status
fields:
  - id
  - status
granularity: One value per ad created.
time_window: The latest creation.
group_by:
  - content_id
filters:
  - ad_account_id
  - adset_id
missing_data: When the creative or ad call times out, show a warning naming the step that timed out and ask the user to check Ads Manager before creating it again; don't retry it automatically.
example:
  input: {content_id: "17900000000000001", adset_id: "120200000000101", ad_format: 1, id: "120200000002001", status: PAUSED}
  expected: {content_id: "17900000000000001", adset_id: "120200000000101", header: Both identities, ad_id: "120200000002001", status: PAUSED}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Ready to Boost

A list of content cards, one per piece of content that's ready to boost. Each card shows the
content (from its permalink), the creator, the platform, whether it has an ad code, a note when
it's already running in an ad, a tick box, and a **Create partnership ad** button.

```solution-spec
name: Ready to Boost
kind: widget
type: status_list
fields:
  - Content Ready to Boost
group_by:
  - content_id
accessible_name: Content ready to boost as partnership ads, each with a create button
```

#### New Creative Form

The form for a partnership ad built from new creator media: the creator (their Instagram username
or Facebook Page), the image or video, the primary identity (the brand or the creator), the link
and the call to action. It uses the ad account and ad set from Ad setup.

```solution-spec
name: New Creative Form
kind: widget
type: form
inputs:
  - Creator
  - Image or video
  - Primary identity
  - Link
  - Call to action
submit: Create from new creative
accessible_name: Create a partnership ad from new creator media
```

#### Created Ads

A table of the ads the tool has created: the content (or New creative), the ad set, the header, the
ad ID, and its paused status, with a link to the ad in Ads Manager to review it and turn it on,
built from the ad account, ad set and ad IDs and the ad set's `campaign_id` (see
[CONVENTIONS.md](../../CONVENTIONS.md#ads-manager-links)).

```solution-spec
name: Created Ads
kind: widget
type: table
fields:
  - Created Partnership Ad
group_by:
  - content_id
accessible_name: Partnership ads created in paused status, with their ad set, header and a link to review them in Ads Manager
```

### User interface

This section specifies how the mock-up user interface combines the ad setup, the content cards, the
created ads and states.

#### Mock-up requirements

Build one screen.

1. **Ad setup** at the top: the **ad account**, the **brand** (its Instagram account or Page), the
   **ad set** the ads go into, and the **header**: both identities, first identity only, or let
   Meta choose (Instagram only).
2. **Ready to Boost** underneath: the content cards. The user presses **Create partnership ad** on
   one card, or ticks several and presses **Create partnership ads** for all of them. The mock-up
   runs offline, so each card shows a placeholder labelled with the post's permalink instead of
   loading the post.
3. A **confirmation** names the ad set, the header and the content, and says the ads will be
   created paused for review in Ads Manager. Nothing is created until the user confirms.
4. **New Creative Form** beside the cards, for a partnership ad from creator media that was never
   posted: the creator, the media, whether the brand or the creator is the primary identity, the
   link and the call to action. It uses the same confirmation, and says when the ad will wait for
   the creator's permission before it can deliver.
5. **Created Ads** at the bottom: each new ad with its ID, paused status and a link to review it in
   Ads Manager.

Loading keeps the ad setup and ticked content. No content ready to boost, content that's no longer
ready, some ads failing in a batch, missing permissions and missing account access each have their
own state, and a timed-out creative or ad call shows a warning before the user can create again.

```solution-spec
name: Partnership Ads Creation
kind: interface
journey:
  - screen: Create partnership ads
    includes:
      - Ad setup
      - Ready to Boost
      - New Creative Form
      - Confirmation
      - Created Ads
    actions:
      - Select ad account
      - Select brand
      - Select ad set
      - Choose header
      - Tick content
      - Create partnership ad
      - Create partnership ads
      - Create from new creative
      - Confirm
      - Cancel
      - Open in Ads Manager
widgets:
  - Ready to Boost
  - Created Ads
  - New Creative Form
filters:
  - Ad account
  - Ad set
  - Platform
states:
  - state: Loading
    response: Keep the ad setup and ticked content while content loads
  - state: No content ready to boost
    response: Explain that no content has the permissions it needs yet
  - state: Content no longer ready
    response: Skip the content and show why it's no longer ready to boost
  - state: Partial batch result
    response: Show which ads were created and which failed, and offer to retry only the failed ones
  - state: Missing app permission
    response: Block creation and identify ads_management or the branded content permission
  - state: Brand has no Facebook Page
    response: Explain up front that boosting needs the brand's Facebook Page (its Instagram account has no linked Page) and turn off Create partnership ad
  - state: Missing asset access
    response: Explain the missing access to the ad account, Page or Instagram account
  - state: Waiting for permission
    response: Show that a new-creative ad was created in a pending delivery state until the creator approves the permission request
  - state: Creative or ad call timed out
    response: Warn that the creative or ad may still have been made, name the step that timed out, and ask the user to check Ads Manager before creating it again
  - state: Error
    response: Explain why the ad wasn't created and keep the user's choices
```
