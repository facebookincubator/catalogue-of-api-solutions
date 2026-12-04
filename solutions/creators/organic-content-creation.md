## Creator Discovery and Partnership Ads Booster — Organic Content Creation

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the access tokens, the access and permissions gates, and how this module
> relates to Creator Discovery, Permissioning, Advertisable Content and Partnership Ads Creation.
> This module is **optional** — skip it where the creator publishes natively.

**Solution overview:** A publishing tool that uploads organic content to an Instagram account,
makes sure the paid partnership label is added, and saves the post's partnership ad code so the
brand can boost it. It's for agencies that produce content on the
creator's or advertiser's behalf rather than waiting for the creator to post. Where the creator
posts through the Instagram app instead, that content still reaches
[Advertisable Content](advertisable-content.md) without this module ever running.

**Strategic opportunity:** Every post is checked against the agency's or advertiser's own
best-practice criteria before it's published, and always carries the paid partnership label.

**KPIs:** posts published, share of posts carrying the paid partnership label, share of posts
meeting the agency's best-practice criteria.

**References:**

| Reference | What it does |
| --- | --- |
| [Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | Publishes single images, videos, reels, stories and carousels to an Instagram professional account, and applies the paid partnership label. |
| [Business Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-discovery) | Resolves a brand's Instagram user ID from its username, for the sponsor tag. |
| [Partnership Ad Codes](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ad-codes) | Creates the ad code the brand uses to boost the published post. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records content-publishing API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Publishing account:** the post is published to an Instagram professional account: the
  creator's when the agency posts for the creator, or the brand's when it posts for the brand. Every
  call names that account (`<IG_ID>`), and the app needs access to it; the access token and how the
  account owner grants access are in the solution design under
  [Access tokens and account access](SOLUTION-DESIGN.md#access-tokens-and-account-access).
- **Publishing takes two calls:** `POST <IG_ID>/media` creates a media container from the media and
  caption, then `POST <IG_ID>/media_publish` with the container's `creation_id` publishes it. A
  container that isn't published within 24 hours expires.
- **Meta fetches the media:** the container is created from an `image_url` or `video_url`, and Meta
  downloads the file from that link, so it must be on a public server when the container is created.
  Large videos can instead be uploaded in parts with `upload_type=resumable` to
  `rupload.facebook.com`.
- **What can be published:** images must be JPEG. A carousel holds up to 20 images or videos, and
  every image is cropped to the first image's aspect ratio (1:1 by default). To label AI-generated
  content, set `is_ai_generated=true` on the container; for a carousel, set it on the carousel
  container only, as setting it on the items returns an error. Shopping tags and filters can't be
  added through the API.
- **Paid partnership label:** the label is applied when the container is created, and marks the
  post as a paid partnership with the brand. Send `branded_content_sponsor_ids` with up to two brand
  Instagram user IDs (`is_paid_partnership` is then set to `true` automatically), or
  `is_paid_partnership=true` alone for a label without a named brand. Sponsors must be professional
  accounts, and a creator can't name themselves as sponsor; the Business Discovery API finds a
  brand's Instagram user ID from its username. If the brand has already approved the creator, the
  label shows the brand's name straight away; otherwise it shows "Paid partnership" and the brand is
  asked to approve. The label can't be added to remixed media or close-friends posts, and is only
  documented for Facebook Login.
- **Checking the container:** a video container takes time to process. Read
  `<CONTAINER_ID>?fields=status_code` once a minute, for up to five minutes, and publish when it's
  `FINISHED`. Show `IN_PROGRESS`, `ERROR`, `EXPIRED` and `PUBLISHED` as they are; a status that
  can't be read is unknown, not published.
- **Ad code after publishing:** the ad code isn't returned by the upload or publish calls.
  `media_publish` returns the new post's media `id`; straight after, `POST
  <IG_MEDIA_ID>/partnership_ad_code` returns its `ad_code`, which the brand uses to create a
  partnership ad from the post. The call needs `instagram_branded_content_creator` on the creator's
  Instagram account, so it only works for posts published to the creator's account with the
  creator's access. The ad codes API has no call to read a code back (only to create or delete
  it), so the tool saves it with the post.
- **Publishing limit:** an Instagram account can only publish a set number of posts through the
  API in a set period, and a carousel counts as one post. Read `<IG_ID>/content_publishing_limit`
  before publishing: `quota_usage` is how many posts the account has published in the period, and
  `config` gives the limit (`quota_total`) and the period (`quota_duration`, in seconds). Show how
  many posts are left from these values, rather than a fixed number, and block the publish when the
  limit is reached, rather than letting `media_publish` fail.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Post Status

**Description:** For each post published through the tool, its media type, publishing status,
whether the paid partnership label was added and for which brand, and its saved ad code.

```solution-spec
name: Post Status
kind: field
display_values:
  - key: media_type
    value_type: STRING
  - key: status_code
    value_type: STRING
  - key: is_paid_partnership
    value_type: BOOLEAN
  - key: brand_sponsor
    value_type: STRING
  - key: ad_code
    value_type: STRING
endpoint: <IG_ID>/media (request), <CONTAINER_ID>?fields=status_code and <IG_MEDIA_ID>/partnership_ad_code (response)
fields:
  - media_type
  - status_code
  - is_paid_partnership
  - branded_content_sponsor_ids
  - ad_code
granularity: One value per post.
time_window: Current status; the ad code is saved when the post is published.
group_by:
  - container_id
filters:
  - ig_id
missing_data: Show the status as unknown when it can't be read; never show the post as published. Show the ad code as not created when the post isn't published yet or the call failed.
example:
  input: {container_id: container-1, media_type: REELS, status_code: PUBLISHED, is_paid_partnership: true, branded_content_sponsor_ids: [brand-1], ad_code: FIXTUREADCODE1}
  expected: {media_type: REELS, status_code: PUBLISHED, is_paid_partnership: true, brand_sponsor: brand-1, ad_code: FIXTUREADCODE1}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Published Posts

A list of the posts published through the tool, newest first, each with its media type, status,
whether the paid partnership label was added and for which brand, and its ad code with a copy
button.

```solution-spec
name: Published Posts
kind: widget
type: status_list
fields:
  - Post Status
group_by:
  - container_id
accessible_name: Posts published through the tool with their status, paid partnership label and ad code
```

#### Publish Form

The form for a new post: the media, the caption and up to two brand sponsors, found by their
Instagram username. The paid partnership label is on by default. **Publish** stays disabled until
every item in the best-practice checklist is ticked.

```solution-spec
name: Publish Form
kind: widget
type: form
inputs:
  - Media
  - Caption
  - Brand sponsor
submit: Publish
accessible_name: Publish a post with the paid partnership label
```

### User interface

This section specifies how the mock-up user interface combines the publish form, best-practice
checklist, published posts and states.

#### Mock-up requirements

Build one screen with an **Instagram account selector** at the top.

1. **Publish form:** the media, caption and brand sponsor (up to two brands, found by their
   Instagram username). The paid partnership label is on by default and is added to every post.
2. **Best-practice checklist:** the agency's or advertiser's own criteria for a post, which they set
   up themselves. Every item must be ticked before **Publish** is enabled.
3. **Published Posts:** the posts published so far, with their status, label and ad code, and how
   many posts the account has left in the current period, from `quota_total` and `quota_duration`.
   The ad code is requested and saved as soon as a post is published, and can be copied to share
   with the brand.

Loading keeps the draft. Missing permissions and missing account access have distinct states, a
reached publishing limit blocks Publish, and errors keep the draft so the user can try again.

```solution-spec
name: Organic Content Creation
kind: interface
journey:
  - screen: Publish
    includes:
      - Instagram account selector
      - Publish Form
      - Best-practice checklist
      - Published Posts
    actions:
      - Select Instagram account
      - Add media
      - Add brand sponsor
      - Tick checklist item
      - Publish
      - Copy ad code
widgets:
  - Published Posts
  - Publish Form
filters:
  - Instagram account
states:
  - state: Loading
    response: Keep the draft while the post's status loads
  - state: No posts
    response: Explain that no posts have been published to this account through the tool
  - state: Missing app permission
    response: Identify the missing publishing or paid partnership permission
  - state: Missing asset access
    response: Explain that access to the publishing Instagram account is missing
  - state: Publishing limit reached
    response: Block Publish and show when the account can publish again
  - state: Error
    response: Keep the draft and explain why the post wasn't published
```
