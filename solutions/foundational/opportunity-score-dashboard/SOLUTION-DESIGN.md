# Opportunity Score Dashboard — Solution Design

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> How the four Opportunity Score Dashboard modules fit together, and what they share. Read this
> first, then build the modules in order. Each module file can be handed to a coding agent on its
> own, except that Apply's screen reuses Recommendation Guidance, Estimated Opportunity Score Lift
> and Recommendation Stage from Observe and Specialise; supply those files with Apply. See
> [`CONVENTIONS.md`](../../../CONVENTIONS.md) for the conventions that apply across the whole
> catalogue — Graph API base URL, the `act_` prefix rule, placeholders and pagination.

## The four modules

| Module | What it adds | Writes to ad accounts? | Access needed |
| --- | --- | --- | --- |
| [Observe](observe.md) | A portfolio overview of each ad account's Opportunity Score and recommendation count, with a drill-down into each ad account | No | `ads_read` or `ads_management` |
| [Specialise](specialise.md) | A categorised view: recommendations by category and stage, the relevant recommendation share and the top opportunities | No | `ads_read` or `ads_management` |
| [Apply](apply.md) | Apply recommendations directly through the API or in the Ads Manager UI, with score history, explainability and cost per result | Yes | `ads_management` |
| [Measure](measure.md) | Launch experiments, and search past experiments and their results | Yes, and spends client budget | `ads_management` |

Build the modules in order, because each one uses what the one before produces. A team can stop
after any module and still have something useful: Observe and Specialise are read-only and, for
people who have a role on the app, can ship on Standard Access with no App Review. Apply is the first
module that changes live ad objects, and Measure adds controlled experiments that spend real budget.

### Using one module on its own

A module can also be used on its own, to improve a tool an agency or advertiser already has. For
example, a team with its own portfolio dashboard can use `observe.md` to check and extend it, without
building the other modules. This works only if that one module file covers what the team needs.
Apply is the exception: its screen reuses blocks from Observe and Specialise, so supply those files
with it. If one module isn't enough, build the modules together, or one after another in the order
above.

## How the modules link

```
Observe ──────────► Specialise ──────────► Apply ──────────► Measure
see the             group and              make              test and
portfolio           rank                   changes           compare
```

- **Observe → Specialise.** Observe shows the portfolio and drills into each ad account. Specialise
  reads the same `<BUSINESS_ID>/recommendations` feed and is the only module that categorises it,
  by category and stage.
- **Specialise → Apply.** Apply acts on a recommendation chosen from Specialise's prioritised
  opportunities. When the apply confirmation opens, it reads the recommendation again for its latest
  `recommendation_signature`, rather than reusing the stored one, and shows the targets and changes.
  When the user confirms, it sends that same signature unchanged. If the signature has expired, the
  user goes back to review the recommendation again; the tool doesn't refresh the signature and
  send the request again by itself.
- **Apply → Measure.** Measure can test a recommendation in a controlled experiment, applying it to
  a treatment cell only and comparing against a held-back control. It also lists past experiments
  and their results. The tool doesn't link experiments to the Opportunity Score; the experiment name
  can say what was tested.

## Recommendation categories and stages

Recommendations are grouped two ways: by category and by stage. Specialise uses both; Apply also
uses the stage to decide how a recommendation can be applied. Maintain both tables here, once.

### Recommendation categorisation

Specialise matches each recommendation's `recommendation_name` to this table, ignoring case. It's the
only module that categorises recommendations.

| Category | Recommendation types |
| --- | --- |
| Audience | `ADVANTAGE_PLUS_AUDIENCE` |
| Creative | `APLUSC_STANDARD_ENHANCEMENTS_BUNDLE`, `AUTOMATIC_PLACEMENTS`, `CREATIVE_FATIGUE`, `CREATIVE_LIMITED`, `MUSIC`, `PERFORMANT_CREATIVE_REELS_OPT_IN`, `REELS_PC_RECOMMENDATION`, `BACKGROUND_GENERATION`, `MULTI_TEXT`, `APLUSC_ADD_OVERLAYS`, `APLUSC_TEXT_IMPROVEMENTS`, `APLUSC_VISUAL_TOUCHUPS`, `AUTOFLOW_OPT_IN`, `GEN_AI_MVP`, `UNCROP_IMAGE`, `ADOPT_SINGLE_MEDIA_AD_FORMAT_BUNDLE`, `MIXED_FORMATS` |
| Signals | `CAPI_CRM_GUIDANCE_V2`, `CAPI_CRM_SETUP`, `CAPI_PERFORMANCE_MATCH_KEY_V2`, `CONVERSION_LEADS_OPTIMIZATION`, `OFFSITE_CONVERSION`, `PIXEL_OPTIMIZATION_HIE`, `PIXEL_UPSELL`, `SIGNALS_GROWTH_CAPI_V2` |
| Campaign Optimisation | `LANDING_PAGE_VIEW_OPTIMIZATION_GOAL`, `SCALE_GOOD_CAMPAIGN`, `VALUE_OPTIMIZATION_GOAL`, `BUDGET_LIMITED`, `FRAGMENTATION_V3`, `FRAGMENTATION`, `DELIVERY_ERROR` |
| Catalog | `PRODUCT_SET_BOOSTING`, `ADVANTAGE_PLUS_CATALOG_IDS`, `ADVANTAGE_PLUS_CATALOG_ADS`, `SHOPS_ADS_SAOFF`, `OPT_INTO_SINGLE_MEDIA_TO_COLLECTION_ADS`, `PRODUCT_EXTENSIONS_IMAGE_TO_CAROUSEL` |
| Partnership Ads | `PARTNERSHIP_ADS` |
| Messaging | `MESSAGING_EVENTS`, `MESSAGING_PARTNERS`, `CTX_CREATION_PACKAGE`, `UNIFIED_INBOX`, `WA_MESSAGING_PARTNERS` |

Meta adds recommendation types over time, so treat this as a snapshot rather than a closed set:
show an unrecognised recommendation name as Uncategorised instead of dropping it.

### Recommendation stages

Each recommendation has a `recommendation_stage`; the `recommendation_stages` parameter filters by
it. Specialise counts recommendations by stage, and Apply routes on it:

| Stage | Meaning | Adoption route |
| --- | --- | --- |
| `pre_create_guidance` | Guidance offered before a campaign exists | Ads Manager creation flow |
| `pre_flight_recommendation` | Campaign built but not yet live | Ads Manager deeplink (`url`), **not** the apply API |
| `mid_flight_recommendation` | Campaign is live and delivering | Apply API, Ads Manager deeplink, or custom workflow |

## APIs and core fields

| API | Used by |
| --- | --- |
| [Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | All four modules |
| [Performance Recommendations History API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations-history-api) | Apply |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Apply |
| [Ad Study API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study) | Measure |

The same fields travel through the modules:

| Field | Where it comes from | Why it matters downstream |
| --- | --- | --- |
| `opportunity_score` | `<BUSINESS_ID>/recommendations` (per ad account), or the ad account node | The 0–100 headline metric; compares ad accounts in Observe |
| `recommendation_name` | Each recommendation, on business requests | Specialise derives the category from it |
| `recommendation_stage` | Each recommendation | Specialise counts by it; Apply routes on it |
| `recommendation_signature` | Each recommendation | Required on every apply call. **Perishable** — read the recommendation again for the latest signature when the apply confirmation opens. Absent when a recommendation has no API write path, so it doubles as the applicability check |
| `object_ids` | Each recommendation | The ads, ad sets or campaigns the recommendation targets; shown in Recommendation Guidance and referenced by Apply's proposed changes |
| `opportunity_score_lift` | Each recommendation (on `act_<AD_ACCOUNT_ID>/recommendations` it sits inside `recommendation_content`) | Estimated score movement; ranks the top opportunities in Specialise |
| `lift_estimate`, `body` | Inside `recommendation_content` | Human-readable rationale, shown in Recommendation Guidance and referenced by Apply's proposed changes. **Omitted by default** — request `fields=recommendation_content` |
| `url` | Each recommendation | Ads Manager deeplink; the adoption route wherever the apply API cannot be used |
| `changelog` | `act_<AD_ACCOUNT_ID>/opportunity_score_history` with `get_reason=true` | Explains each day's score change in Apply |

## Access and permissions

A call returns data only when three things are in place: the app permission, the access level and
the permission on the ad account.

| | Read (Observe, Specialise) | Read and apply (Apply, Measure) |
| --- | --- | --- |
| **App permission** | `ads_read` | `ads_management`, which covers reads too |
| **Permission on the ad account** | `Insights` | `Full Control` |

**Access level.** With Standard Access, the app works only for people who have a role on the app.
Advanced Access, via App Review, lets people without a role on the app use it, for example to manage
other businesses' ad accounts.

- One `ads_management` token is enough for all four modules.
- Standard Access is enough to build and test, including the
  `POST act_<AD_ACCOUNT_ID>/recommendations` apply call with a `recommendation_signature`, so App
  Review can run alongside the build.
- For unattended portfolio-wide automation, give the ad account permission to a Business System
  User.

## Human review before writes

Apply and Measure both write to live ad objects and spend real client budget. Neither should run
unattended — put configurable approval rules in front of both so a human stays in the loop. Apply
gates the one-click adopt on a practitioner choosing it; Measure goes further and creates the
experiment as a **shell** for a human to review and launch, because a running study's `start_time`,
`treatment_percentage` and cell membership can no longer be changed.

## Disclaimer

A high or rising Opportunity Score does not reflect actual or future performance. The score signals
where an opportunity exists; only a controlled experiment, run in Measure, measures what adopting a
recommendation was worth.
