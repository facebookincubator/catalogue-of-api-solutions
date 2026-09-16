## Creator Discovery and Partnership Ads Booster — Organic Content Creation

> Part of the [Creator Discovery and Partnership Ads Booster](SOLUTION-DESIGN.md) solution set. The
> solution design covers the token model, the access and permissions gates, and how this module
> relates to Creator Discovery, Permissioning, Advertisable Content and Partnership Ads Creation.
> This module is **optional** — skip it where the creator publishes natively.

**Solution overview:** A publishing layer that posts organic content to Instagram on behalf of an
account, with the paid partnership label applied at publish time so the post is boostable later.
This applies to agencies that produce content on the advertiser's or the creator's behalf rather
than waiting for the creator to post — a creative agency striking a deal where the creator is paid
a share of the advertiser's spend, for example. Where the creator posts through the Instagram app
instead, that content still reaches [Advertisable Content](advertisable-content.md) without this
module ever running.

**Agency strategic opportunity:** Control of the content itself, not just its distribution, and a
publishing workflow that guarantees the paid partnership label is applied correctly at source
rather than corrected afterwards.

**KPIs:** posts published through the pipeline, share of published posts carrying a valid
partnership label, share of published posts subsequently boostable.

**APIs & developer docs:**

| API | What it does |
| --- | --- |
| [Content Publishing API](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | Publishes single images, videos, reels, stories and carousels to an Instagram professional account, and applies the paid partnership label. |
| [Business Discovery API](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/business-discovery) | Resolves a brand's Instagram user ID from its username, for the sponsor tag. |

> **Prerequisites:** a token for the **account that will publish**, carrying
> `instagram_content_publish`, `instagram_basic` and `pages_read_engagement` (plus
> `ads_management` and `business_management` where the app user's role on the connected Page was
> granted through Business Manager). Applying the paid partnership label
> additionally needs `instagram_branded_content_creator` or `instagram_basic`, and is available on
> **Instagram API with Facebook Login only**. Media must be on a public server — Meta fetches it
> from the URL you supply. See the [solution design](SOLUTION-DESIGN.md#who-holds-the-token) for
> which party holds which token.

**How to use (API specification):**

1. **Create a media container.** `POST <IG_USER_ID>/media` with `image_url` or `video_url`, plus
   `caption`. The response is an `<IG_CONTAINER_ID>`, not a published post.

   - *Media types:* add `media_type=REELS` with `video_url` for a reel, or `media_type=STORIES` for a story. A published reel returns `media_type=VIDEO`, so read `media_product_type` to tell reels apart from ordinary videos.
   - *Carousels:* create a container per item with `is_carousel_item=true`, then a carousel container listing them in `children`. Up to 10 images, videos or a mix, and the carousel counts as a single post.
   - *Other fields:* `alt_text` on image posts, and `is_ai_generated=true` to self-disclose AI usage (set it on the carousel container only, never on the children).
   - *Detail:* JPEG is the only supported image format; shopping tags and filters are not supported.

2. **Apply the paid partnership label at publish time.** Add `branded_content_sponsor_ids` and/or
   `is_paid_partnership` to the container call:
   `POST <IG_USER_ID>/media?image_url=<IMAGE_URL>&caption=<CAPTION>&branded_content_sponsor_ids=[<BRAND_IG_USER_ID>]&is_paid_partnership=true`.

   | Parameter | Type | Notes |
   | --- | --- | --- |
   | `branded_content_sponsor_ids` | array of integers | Instagram user IDs of the brands to tag as partners. **Maximum 2.** Resolve them from a username with the Business Discovery API |
   | `is_paid_partnership` | boolean | Enables the "Paid partnership" label. Set automatically when `branded_content_sponsor_ids` is provided; use it alone for a label-only post |

   - *Detail:* if the brand has already added the creator to its approved list via `branded_content_tag_approval` (see [Permissioning](permissioning.md)), the label shows the brand name immediately. If not, it shows "Paid partnership" while pending and the brand receives an approval notification — so pre-approving the roster is what makes the label resolve on publish.
   - *Limitations:* sponsor accounts must be professional accounts; the label is not supported on close-friends-only posts or remixed media; a creator cannot tag themselves.

3. **Upload the video, if you created a resumable upload session.** Reels video uploads go to
   `rupload.facebook.com` rather than `graph.facebook.com`.

4. **Publish the container.** `POST <IG_USER_ID>/media_publish` with the container ID. The response
   is the `<IG_MEDIA_ID>` — the identifier every downstream module is keyed on.

5. **Poll the container if publishing does not return a media ID.**
   `GET <IG_CONTAINER_ID>?fields=status_code` returns `EXPIRED` (not published within 24 hours),
   `ERROR`, `FINISHED`, `IN_PROGRESS` or `PUBLISHED`.

   - *Detail:* poll once per minute, for no more than five minutes. Do not poll in a tight loop.

6. **Respect the publishing rate limit.** An Instagram account is limited to **100 API-published
   posts in a rolling 24 hours**, enforced on `media_publish`. Read current usage from
   `GET <IG_USER_ID>/content_publishing_limit`.

   - *Detail:* enforce the limit in your own scheduler too, particularly if the tool lets users schedule posts ahead.

**Build specification:**

1. Research your organisation's ways of working for creator marketing. Establish first whether the
   agency actually produces content on the advertiser's behalf — if creators always publish
   natively, this module is not needed and the set starts at
   [Permissioning](permissioning.md) or [Advertisable Content](advertisable-content.md).

2. Build the publishing pipeline: container creation, resumable upload for video, publish, and
   status polling, with the rolling rate limit enforced before submission rather than after
   rejection.

3. Make the paid partnership label a required step in the pipeline, not an optional one.

   - *Detail:* resolve sponsor IDs from usernames at authoring time and validate the two-sponsor maximum before the call, so a publish never fails on a correctable input.
   - *Detail:* surface the pending-versus-resolved state of the label back to the user, since a pending label is a signal that the brand still needs to approve the creator.

4. Capture the returned `<IG_MEDIA_ID>` against the creator and the campaign, and carry it into
   [Permissioning](permissioning.md).

   - *Detail:* authenticating the creator here is what makes the post-level routes available later — the same creator token is what mints an ad code for the post.

5. Create a user interface for composing, previewing and scheduling posts, showing the sponsor tag
   and label state before anything is published.

6. Opportunity to expand functionality: reconcile published posts against what
   [Advertisable Content](advertisable-content.md) reports as boostable, so the gap between "we
   posted it" and "we can advertise it" is visible per campaign.
