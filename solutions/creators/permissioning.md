## Creator Discovery and Partnership Ads Booster — Permissioning

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the access tokens and account access, the access and permissions gates,
> and how this module relates to Creator Discovery, Organic Content Creation, Advertisable Content
> and Partnership Ads Creation.

**Solution overview:** A brand needs the creator's permission before it can run the creator's
content as a partnership ad. There are two types of permission, **account-level** and
**post-level**, and post-level has two ways to grant it: **allow boost** and **ad code**. This
module helps the user choose the right route for their situation, then request or record the
permission and track its status.

**Strategic opportunity:** A simpler permissioning process: instead of working out which of
three routes applies and running it by hand across email, Meta Business Suite and the Instagram
app, the agency sees the three routes side by side, picks the one that fits, and runs it from one
screen.

**KPIs:** share of creators with permission granted, time from request to permission granted.

**References:**

| Reference | What it does |
| --- | --- |
| [Instagram account-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/account-level-permissioning) | Requests, lists and revokes account-level partnership ad permissions between a brand and a creator on Instagram. |
| [Facebook account-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/fb-account-level-permissioning) | The same relationship on Facebook, as a separate service with its own base URL, auth header and actions. |
| [Post-level permissioning](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/post-level-permissioning) | Lets a creator allow a specific post to be boosted, and manages the brand's approved-creator list. |
| [Partnership ad codes](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/ad-codes) | Creates a per-post code a creator shares with a brand so the brand can boost that post. |
| [Partnership Ads Advertisable Content API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-creative/partnership-ads/content-discovery-api) | Reads the post-level permission status and ad code of each creator post that tags the brand. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### Choosing a permission route

| Route | Type | Platforms | What it covers | Brand does | Creator does | Best for |
| --- | --- | --- | --- | --- | --- | --- |
| **Account-level** | Account | Instagram, Facebook | The creator's posts that tag the brand and, on Instagram, ads from the creator's handle without an existing post | Sends a request | Accepts it in their app | Ongoing work with a creator, or ads from several of their posts |
| **Allow boost** | Post | Instagram | One post | Asks the creator | Turns on "Allow brand partner to boost" on the post | A one-off post |
| **Ad code** | Post | Instagram, Facebook | One post, including an archived one | Enters the code when creating the ad | Creates the code and shares it | A one-off or archived post, or a creator who'd rather share a code than connect accounts |

To choose a route, check in order:

1. **Will the brand run ads from several of this creator's posts, or work with them over time?** If
   yes, use account-level.
2. **Is the post on Facebook, archived, or would the creator rather share a code?** If yes, use an
   ad code. Allow boost is Instagram-only.
3. Otherwise, use allow boost.

### API data retrieval and handling

This section records permissioning API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Instagram account-level:** the brand requests permission with
  `POST <BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions`, naming the creator by
  `creator_instagram_account` or `creator_instagram_username`. Several requests can be sent as one
  array; check each item's result, as some can fail while others succeed. The creator accepts in
  the Instagram app. `GET` on the same endpoint lists permissions (up to 1,000 per page, with `limit`
  and `offset`) with their `permission_status`, such as `APPROVED`, `PENDING` or `REVOKED`, and
  `revoke=true` withdraws one. The person who granted the app access needs the `ADS`,
  `CREATOR_MANAGEMENT` or `CREATOR_CONTENT` role on the brand's Instagram account, assigned in the
  People tab of Meta Business Suite.
- **Facebook account-level:** a separate service at
  `https://api.facebook.com/partnership-ads/fb-account-level-permissions/<PAGE_ID>`, with the token
  in an `Authorization: Bearer` header instead of a query parameter. The brand's Page can send
  requests to creators and also receive requests from them, and the listing returns both unless
  `permission_direction` is set: `sent` for requests the brand sent, `received` for requests it
  received. The tool lists them separately. Changes are sent as an array of actions per partner
  Page: `send-request`, `cancel-request` and `remove-permission` for requests the brand sent, and
  `accept-request`, `reject-request` and `remove-permission` for requests it received. (The docs'
  examples send `revoke-permission` where their list says `remove-permission`.) Creators are
  identified by `partner_page_id`, so the tool reads each Page's `name` with
  `<PARTNER_PAGE_ID>?fields=name` to show who they are. Status comes back as a number (`status` in
  listings, `alp_permission_status` after a change), which the tool shows by name: 1
  `PENDING_APPROVAL`, 2 or 7 `APPROVED`, 3 `REJECTED`, 4 `REVOKED`, 5 `SELF_REMOVED`, 6
  `CANCELED`.
- **Allow boost:** the creator turns on "Allow brand partner to boost" for one post in the Instagram
  app, or the tool does it for them with
  `POST <IG_MEDIA_ID>/branded_content_partner_promote`, `sponsor_id` (the brand's business account
  ID) and `permission=true`, using the creator's access token; `permission=false` removes it.
  `GET` on the same endpoint returns an `approved` list of business account IDs: the post is
  approved for the brand when its ID is in the list. This route needs Advanced Access.
- **Ad code:** the creator creates a code for a post they own with
  `POST <IG_MEDIA_ID>/partnership_ad_code`, which returns `ad_code`, and shares it with the brand.
  The brand uses the code to create the ad in Ads Manager or through the Partnership Ads API, and it
  works for archived posts too. On Facebook there's no API to create a code: the creator creates it
  in the Facebook app and shares it, and the brand passes it as
  `branded_content.facebook_boost_post_access_token`. The ad codes API has no call to read a code
  back, so the tool records the code the creator shares; Organic Content Creation saves the code
  automatically for posts it publishes.
- **Reading permission status:** account-level status comes from the listing calls above, one per
  creator. Post-level status comes per post from the Advertisable Content API:
  `GET <BUSINESS_ID>/partnership-ads-advertisable-content` with the brand's `ig_user_id` (or
  `fb_page_id`), filtered to one creator with `ad_partner_ig_user_ids` (or `ad_partner_page_ids`),
  returns the creator's posts that tag the brand. Each post's `partnership_info` has one entry per
  tagged brand; use the entry whose `tagged_partner` is this brand. Its `permission_type` and
  `permission_status` show how and whether the post is permitted, and `ad_code` holds the post's
  code where one exists. The call uses the brand's access token, so the brand can see post-level
  status without the creator's. `permission_type` is `managed_account`,
  `account_level_ad_partnership`, `ad_code`, `allow_to_boost_toggle`, `pre_approved_ugc`,
  `affiliate_ad_permission` or `none`, and `permission_status` is `authorized`, `unauthorized` or
  `check_status`. The API returns these values in lowercase. The roster shows them by these names.
- **Approved-creator list:** separate from boost permission. When a brand restricts which creators
  can tag it with the paid partnership label, `<IG_USER_ID>/branded_content_tag_approval` adds,
  removes and checks approved creators. Adding or removing is all or nothing: if one ID is invalid,
  none are changed. A check takes up to 100 IDs.
- **Missing data:** a permission status that can't be read is unknown, not denied or granted.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Account-Level Permission

**Description:** For each creator, their account-level permission status with the brand, on each
platform, and on Facebook whether the brand sent the request or received it from the creator. A
creator with no account-level request shows Not requested. On Facebook, the creator is shown by
their Page's name.

```solution-spec
name: Account-Level Permission
kind: field
display_values:
  - key: creator_username
    value_type: STRING
  - key: platform
    value_type: STRING
  - key: permission_status
    value_type: STRING
  - key: permission_direction
    value_type: STRING
endpoint: <BUSINESS_ACCOUNT_ID>/branded_content_ad_permissions (Instagram) and partnership-ads/fb-account-level-permissions/<PAGE_ID> (Facebook)
fields:
  - creator_username
  - permission_status
  - partner_page_id
  - status
  - permission_direction
  - name
granularity: One value per creator and platform.
time_window: Current permission status.
group_by:
  - platform
  - creator_username
filters:
  - platform
  - creator_username
  - permission_status
  - permission_direction
missing_data: Show unknown when the listing can't be read; never show it as denied or granted. Instagram has no direction, so show it as Sent.
example:
  input: {platform: Facebook, partner_page_id: "123456789012345", name: fixturemaker, status: 1, permission_direction: received}
  expected: {creator_username: fixturemaker, platform: Facebook, permission_status: PENDING_APPROVAL, permission_direction: received}
```

#### Name: Post-Level Permission

**Description:** For each of the creator's posts that tag the brand, the post's permission type and
status for this brand, and its ad code where one exists.

```solution-spec
name: Post-Level Permission
kind: field
display_values:
  - key: creator_username
    value_type: STRING
  - key: content_id
    value_type: STRING
  - key: permalink
    value_type: STRING
  - key: permission_type
    value_type: STRING
  - key: permission_status
    value_type: STRING
  - key: ad_code
    value_type: STRING
endpoint: <BUSINESS_ID>/partnership-ads-advertisable-content?ig_user_id=<IG_USER_ID>&ad_partner_ig_user_ids=<CREATOR_IG_USER_ID>
fields:
  - data[].content_id
  - data[].permalink
  - data[].author.display_name
  - data[].partnership_info[].tagged_partner
  - data[].partnership_info[].permission_type
  - data[].partnership_info[].permission_status
  - data[].partnership_info[].ad_code
granularity: One value per post that tags the brand.
time_window: Current permission status.
group_by:
  - creator_username
  - content_id
filters:
  - platform
  - creator_username
  - permission_status
missing_data: Show unknown when the post's partnership_info can't be read or has no entry for this brand; show no ad code when none is returned.
example:
  input: {content_id: "17900000000000002", permalink: "https://www.instagram.com/p/fixture2/", author: {display_name: fixturetravels}, partnership_info: [{tagged_partner: {display_name: Fixture Outdoor Co}, permission_type: ad_code, permission_status: authorized, ad_code: FIXTUREADCODE2}]}
  expected: {creator_username: fixturetravels, content_id: "17900000000000002", permalink: "https://www.instagram.com/p/fixture2/", permission_type: ad_code, permission_status: authorized, ad_code: FIXTUREADCODE2}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Permission Roster

A table with one row per creator, showing their platform and account-level permission status, in two
parts: requests the brand sent, and requests creators sent to the brand's Facebook Page, each with
**Accept** and **Reject** buttons while pending. Expanding a creator lists their posts that tag the
brand, each with its link, post-level permission type and status, and ad code. Use it to see, for
each creator, whether the brand can boost all their posts or only some.

```solution-spec
name: Permission Roster
kind: widget
type: table
fields:
  - Account-Level Permission
  - Post-Level Permission
group_by:
  - creator_username
  - content_id
accessible_name: Creators with their account-level permission status, and their posts with post-level permission status and ad code
```

### User interface

This section specifies how the mock-up user interface combines the route table, the permission
actions, the roster and states.

#### Mock-up requirements

Build one screen with a **brand selector** (the brand's Instagram account or Page) at the top.

1. **Route table:** the table from "Choosing a permission route", shown as it is, so the user can
   compare the three routes and pick one.
2. **Permission action** for the route the user picks:
   - **Account-level:** enter one or more creator usernames and press **Send request**.
   - **Allow boost:** choose the creator's post. With the creator's access, press **Allow boost**;
     without it, show the steps for the creator to follow in the Instagram app.
   - **Ad code:** enter the ad code the creator shared.
3. **Permission Roster:** each creator with their account-level permission status, with requests the
   brand sent and requests creators sent to the brand's Facebook Page listed separately. A pending
   request from a creator can be accepted or rejected. Expanding a creator shows their posts that
   tag the brand, each with its post-level permission type and status and its ad code, so the user
   can see which posts can be boosted even without account-level permission. Account-level
   permissions can be revoked from the roster.

Sending, accepting, rejecting and revoking open a confirmation naming the brand, creators and route.
When some requests in a batch fail, the roster shows which, and only those can be retried.

```solution-spec
name: Permissioning
kind: interface
journey:
  - screen: Permissioning
    includes:
      - Brand selector
      - Route table
      - Permission action
      - Permission Roster
    actions:
      - Select brand
      - Choose route
      - Send request
      - Allow boost
      - Enter ad code
      - Accept request
      - Reject request
      - Expand creator
      - Revoke permission
widgets:
  - Permission Roster
filters:
  - Platform
  - Permission route
  - Permission status
  - Sent or received
states:
  - state: Loading
    response: Keep the brand, chosen route and filters while permissions load
  - state: No permissions
    response: Explain that the brand has no permission requests yet
  - state: Partial batch result
    response: Show which creators' requests failed and retry only those
  - state: Missing creator access
    response: Show the Instagram app steps for the creator instead of the Allow boost button
  - state: Missing app permission
    response: Identify the missing branded content permission
  - state: Missing asset access
    response: Explain the role needed on the brand's Instagram account or Page
  - state: Error
    response: Explain why the request failed and keep the user's entries
```
