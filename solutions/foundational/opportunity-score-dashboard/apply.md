## Opportunity Score Dashboard — Apply

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Opportunity Score Dashboard](SOLUTION-DESIGN.md) solution set. The solution design
> covers the shared recommendation categorisation, field reference and access model. This module
> acts on the prioritised list produced by [Specialise](specialise.md).

**Solution overview:** The write path for performance recommendations. Practitioners adopt a chosen best practice through a "one-click" API apply, a deeplink into Ads Manager, or a custom workflow against the underlying ad objects — with pre-flight and mid-flight recommendations routed to the right one of those. This is where a dashboard stops reporting on opportunity and starts closing it.

**Strategic opportunity:** Increased adoption of Meta best practices, operational efficiency at scale, consistent execution across clients.

**KPIs:** recommendation adoption rate, improved campaign performance (due to adoption of best practices).

**References:**
| Reference | What it does |
| --- | --- |
| [Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | Read and write changes for optimal ads. Recommendations may be applied at ad, ad set or campaign level. |
| [Performance Recommendations History API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations-history-api) | Read the daily Opportunity Score history and explainability to confirm what your applied changes moved. |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Read the daily cost per result to compare with the Opportunity Score over time. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records recommendation-specific API constraints. The sections below define the exact
metric, widget and interface behaviour.

- **Access and control:** Applying a recommendation requires `ads_management` and `Full Control`
  on the ad account. Standard Access supports testing with eligible test assets; advertiser-owned ad
  accounts require Advanced Access. See the
  [solution design](SOLUTION-DESIGN.md#access-and-permissions) for the full access model.
- **Available routes:** Recommendations may provide an Ads Manager `url`, an API-applicable
  `recommendation_signature`, or underlying `object_ids` for a custom workflow. A missing signature
  means the recommendation is not API-applicable. Pre-flight recommendations use the Ads Manager
  campaign-creation flow rather than the apply API.
- **Apply request:** API application uses `POST act_<AD_ACCOUNT_ID>/recommendations` with the
  recommendation's `recommendation_signature` and an `extra_data` object, for example
  `recommendation_signature="1234567"` and `extra_data={"object_selection": "7656787679008"}`.
  `recommendation_signature` sits outside `extra_data`, and every request needs it. The tool reads
  the recommendation again, for its latest signature, when the confirmation opens, and sends that
  signature unchanged when the user confirms.
- **Selection scope:** For types that take `object_selection`, put it inside `extra_data`, listing
  exactly the object IDs shown in the confirmation. When `object_selection` is optional, omitting it
  applies the recommendation to every ID in the recommendation target, so the confirmation then
  lists every target ID.
- **History limits:** Opportunity Score history covers 14 days by default and at most 45 days, and
  can omit the most recent approximately two days. Request `get_reason=true` to get the `changelog`
  that explains each day's score movement.
- **Cost per result:** Read `cost_per_result` from `act_<AD_ACCOUNT_ID>/insights` with
  `time_increment=1`, for the same dates as the score history, to compare the two over time. Read
  the ad account's currency from `act_<AD_ACCOUNT_ID>?fields=currency`, the same Ads API node and
  access as the apply calls, rather than from Insights.

#### API-applicable recommendation types

The following types have a documented `extra_data` shape. Verify them against
[Recommendation-specific parameters](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations#recommendation-specific-parameters),
which Meta extends over time.

| Recommendation type | `extra_data` |
| --- | --- |
| `ADVANTAGE_PLUS_AUDIENCE` | None — ad set IDs are derived from the recommendation target. |
| `APLUSC_STANDARD_ENHANCEMENTS_BUNDLE` | `object_selection` (optional, ad IDs); `creative_feature_opt_in_overrides` (optional, array of `ad_id` + `opted_in_creative_feature_names`). |
| `AUTOFLOW_OPT_IN` | `object_selection` (optional, ad IDs). |
| `AUTOMATIC_PLACEMENTS` | None. |
| `BACKGROUND_GENERATION` | `action_type` (**required**, `OPT_IN`/`OPT_OUT`); `object_selection` (**required**, ad IDs). |
| `CONVERSION_LEADS_OPTIMIZATION` | None. |
| `CREATIVE_FATIGUE` | `object_selection` (optional, ad IDs). |
| `LANDING_PAGE_VIEW_OPTIMIZATION_GOAL` | None. |
| `MUSIC` | `object_selection` (optional, ad IDs). |
| `PERFORMANT_CREATIVE_REELS_OPT_IN` | `object_selection` (optional, ad set IDs). |
| `PRODUCT_SET_BOOSTING` | None. |
| `SCALE_GOOD_CAMPAIGN` | `adsets` and/or `campaigns` (optional, arrays of `ad_object_id` + `additional_budget` in cents). |
| `SHOPS_ADS_SAOFF` | `object_selection` (optional, ad set IDs). |
| `UNCROP_IMAGE` | `object_selection` (optional, ad IDs). |

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Historical Opportunity Score

**Description:** Show how the Opportunity Score changed day by day.

```solution-spec
name: Historical Opportunity Score
kind: metric
value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/opportunity_score_history?get_reason=true
fields:
  - data[].date
  - data[].opportunity_score
formula: Read the opportunity_score for each date, which the API returns as a string such as "90", and convert it to a number.
unit: Score from 0 to 100.
granularity: One value per ad account and date.
time_window: 14 days by default, up to 45 days.
group_by:
  - account_id
  - date
filters:
  - account_id
  - from_date
  - to_date
missing_data: Keep missing recent dates blank and show a data freshness note.
threshold: null
example:
  input:
    - date: 2026-09-20
      opportunity_score: "68"
    - date: 2026-09-21
      opportunity_score: "72"
  expected:
    - 68
    - 72
```

#### Name: Opportunity Score Explainability

**Description:** Explain what changed the Opportunity Score each day, using the `changelog` returned
when `get_reason=true`: which campaign changed and which recommendations were applied. Show both
lists: `applied_recommendation_types_then` as "Applied before" and
`applied_recommendation_types_now` as "Applied after", exactly as the API returns them.

```solution-spec
name: Opportunity Score Explainability
kind: field
display_values:
  - key: campaign_id
    value_type: STRING
  - key: applied_recommendation_types_then
    value_type: STRING
  - key: applied_recommendation_types_now
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/opportunity_score_history?get_reason=true
fields:
  - data[].date
  - data[].changelog[].campaign_id
  - data[].changelog[].campaign_details[].applied_recommendation_types_then
  - data[].changelog[].campaign_details[].applied_recommendation_types_now
granularity: One value per campaign change record and date.
time_window: 14 days by default, up to 45 days.
group_by:
  - account_id
  - date
  - campaign_id
filters:
  - account_id
  - from_date
  - to_date
missing_data: When a date's changelog is empty, show No change. When there is no changelog or no reason (get_reason not sent, or the date is missing), show No explanation.
example:
  input: {date: 2026-09-21, changelog: [{campaign_id: "12345", score_change: "+4", campaign_details: [{applied_recommendation_types_then: [], applied_recommendation_types_now: [creative_fatigue]}]}]}
  expected: {campaign_id: "12345", applied_recommendation_types_then: "", applied_recommendation_types_now: creative_fatigue}
```

#### Name: Opportunity Score Moving Average

**Description:** Smooth out day-to-day movement so the trend is easy to see: the average Opportunity
Score over the last seven days, shown for each day. There is no fixed benchmark; the moving average
gives the user a reference line to compare each day's score against.

```solution-spec
name: Opportunity Score Moving Average
kind: metric
value_type: FLOAT
format: DECIMAL_1DP
endpoint: act_<AD_ACCOUNT_ID>/opportunity_score_history
fields:
  - data[].date
  - data[].opportunity_score
formula: For each date, average the opportunity_score for that date and the six dates before it.
unit: Score from 0 to 100.
granularity: One value per ad account and date.
time_window: Same dates as the Historical Opportunity Score; the first six dates have no average.
group_by:
  - account_id
  - date
filters:
  - account_id
  - from_date
  - to_date
missing_data: Skip missing dates within the seven days, and leave the average blank when fewer than four of the seven dates have a score.
threshold: null
example:
  input: {opportunity_scores: [62, 63, 63, 64, 66, 66, 67]}
  expected: 64.4
```

#### Name: Daily Cost per Result

**Description:** Show the ad account's cost per result for each day, for comparing with the
Opportunity Score. The `from_date` and `to_date` filters match the score history and map to the
Insights `time_range`. The `result_name` filter is the result or conversion name to show the cost
for.

```solution-spec
name: Daily Cost per Result
kind: metric
value_type: FLOAT
endpoint: act_<AD_ACCOUNT_ID>/insights?fields=cost_per_result&time_increment=1 and act_<AD_ACCOUNT_ID>?fields=currency
fields:
  - data[].date_start
  - data[].cost_per_result
  - currency
formula: cost_per_result is returned as a list of results for each day; take the cost for the result chosen in result_name. The docs don't describe what's inside each result, so the sample data shows each day's list with just the cost.
unit: Ad account currency (currency) per result.
granularity: One value per ad account and date.
time_window: Same dates as the Historical Opportunity Score.
group_by:
  - account_id
  - date
filters:
  - account_id
  - from_date
  - to_date
  - result_name
missing_data: Leave a date blank when the ad account had no results that day.
threshold: null
example: {input: {date_start: 2026-09-21, cost_per_result: ["24.5"]}, expected: 24.5}
```

#### Name: Adoption Route

**Description:** Show how each recommendation can be applied: directly through the API, or in the
Ads Manager UI through its deeplink.

```solution-spec
name: Adoption Route
kind: field
value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_stage
  - data[].recommendations[].recommendation_signature
  - data[].recommendations[].url
granularity: One value per recommendation.
time_window: Current response.
group_by:
  - account_id
  - recommendation_type
filters:
  - account_id
missing_data: Show Ads Manager only when there is no recommendation_signature, and show unavailable when there is neither a signature nor a url.
example:
  input: {recommendation_stage: mid_flight_recommendation, recommendation_signature: fixture-signature-1, url: fixture://ads-manager/recommendation/1}
  expected: API or Ads Manager
```

#### Name: Apply Workflow: Proposed Changes

**Description:** Before the user confirms an API application, show exactly what will change: the
recommendation type, the affected objects and the change itself. Each proposed change references the
description and the object IDs in Recommendation Guidance (`recommendation_content.body` and
`object_ids`), so the user sees what Meta recommended, and for which objects, next to what the apply
request will do. The objects shown are the ones the request will change: the `object_selection` the
user chose, or all of the recommendation's `object_ids` when no selection is sent. Build the change from the details the apply
request will send, as listed in
[API-applicable recommendation types](#api-applicable-recommendation-types). For example,
`SCALE_GOOD_CAMPAIGN` with an `additional_budget` of `5000` on ad set `adset-2` is shown as "+$50.00
budget" on `adset-2`, under its Recommendation Guidance description.

```solution-spec
name: "Apply Workflow: Proposed Changes"
kind: field
display_values:
  - key: recommendation_type
    value_type: STRING
  - key: object_selection
    value_type: STRING
  - key: change
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/recommendations
fields:
  - data[].recommendations[].type
  - data[].recommendations[].object_ids
  - data[].recommendations[].recommendation_content.body
  - extra_data (sent in the apply request, not returned)
  - extra_data.object_selection (sent in the apply request, not returned)
granularity: One value per recommendation being applied.
time_window: When the confirmation opens, after the recommendation is read again for its latest signature.
group_by:
  - account_id
  - recommendation_type
filters:
  - account_id
missing_data: When a type sends no extra details, show the recommendation type and affected objects with no extra change. Never show a change that the apply request won't send.
example:
  input: {type: SCALE_GOOD_CAMPAIGN, object_ids: [adset-2], recommendation_content: {body: Add budget to your best-performing ad sets.}, extra_data: {adsets: "[{\"ad_object_id\": \"adset-2\", \"additional_budget\": 5000}]"}}
  expected: {recommendation_type: SCALE_GOOD_CAMPAIGN, object_selection: adset-2, change: +$50.00 budget}
```

#### Name: Apply Workflow: Outcome

**Description:** After the user confirms, show whether the apply request worked: Applied, Not
applied with the reason from the API's error message, or Unknown when the result couldn't be
confirmed.

```solution-spec
name: "Apply Workflow: Outcome"
kind: field
display_values:
  - key: status
    value_type: STRING
  - key: reason
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/recommendations
fields:
  - success
  - error.code
  - error.message
granularity: One value per apply request.
time_window: The latest apply request.
group_by:
  - account_id
  - recommendation_type
filters:
  - account_id
missing_data: When the result is unknown, for example after a timeout, show Unknown and don't retry automatically.
example:
  input: {error: {code: "<sample code>", message: "<sample message - made up, not a documented API message>"}}
  expected: {status: Not applied, reason: "<the error message as returned>"}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Apply Workflow

Show the apply workflow as a list of steps with the status of each: review the recommendation,
choose the adoption route, then either confirm the proposed changes and apply through the API, or
finish in Ads Manager and check it was applied, and finally the outcome. The current step is
highlighted, and steps on the route not taken are shown as not needed.

```solution-spec
name: Apply Workflow
kind: widget
type: status_list
fields:
  - Adoption Route
  - "Apply Workflow: Proposed Changes"
  - "Apply Workflow: Outcome"
group_by:
  - recommendation_type
accessible_name: Apply workflow steps and the status of each for the chosen recommendation
```

#### Opportunity Score History

Plot the ad account's daily Opportunity Score with its seven-day moving average, and use the
explainability `changelog` to explain each movement: the campaign that changed, and both lists of
recommendation types, "Applied before" and "Applied after".

```solution-spec
name: Opportunity Score History
kind: widget
type: line
fields:
  - Opportunity Score Explainability
metrics:
  - Historical Opportunity Score
  - Opportunity Score Moving Average
group_by:
  - date
accessible_name: Opportunity Score history with its seven-day moving average, annotated with change reasons
```

#### Opportunity Score and Cost per Result

A scatter chart with one point per day: that day's Historical Opportunity Score on one axis and
that day's Daily Cost per Result on the other.

```solution-spec
name: Opportunity Score and Cost per Result
kind: widget
type: scatter
metrics:
  - Historical Opportunity Score
  - Daily Cost per Result
group_by:
  - date
accessible_name: Each day's Opportunity Score against that day's cost per result
```

### User interface

This section specifies how the mock-up user interface combines the widgets, adoption
journey, actions and states.

#### Mock-up requirements

Build one screen: the apply interface. It shows each recommendation for review, with its
Recommendation Guidance (rationale, affected objects and Ads Manager link), Estimated Opportunity
Score Lift, Recommendation Stage and Adoption Route, and the ways to apply it:

1. **Directly through the API.** Available for API-applicable mid-flight recommendations with a
   valid signature. Selecting it reads the recommendation again for its latest signature, then opens
   a confirmation panel on the same screen, summarising the affected objects (the `object_selection`
   sent, or every target ID when none is sent) and proposed changes. Confirming sends the apply
   request with that signature and `extra_data`. A missing or expired signature returns the user to
   the recommendation without repeating the write.
2. **In the Ads Manager UI.** Available for every recommendation with a `url`, and the only route for
   pre-flight recommendations. Selecting it shows the Ads Manager link and the steps to finish
   there. Because Ads Manager changes happen outside the tool, the user can check later whether the
   change was applied: the recommendation is no longer returned, or the next explainability
   `changelog` lists it as applied.

Other recommendations use a custom workflow against the affected objects.

The Apply Workflow widget shows these steps and where the user is: the adoption route, the
proposed changes and the outcome all appear in it.

The same screen shows the application outcome, the Opportunity Score History with its seven-day
moving average and explainability ("Applied before" and "Applied after" for each change), and the
Opportunity Score and Cost per Result scatter chart.

Filters cover ad account, date range (from and to) and result name. The date range applies to the
score history and the cost per result; the result name chooses which result's cost is shown.

Missing `ads_management` and missing Full Control are presented as distinct access states.
Transient errors offer a safe retry only when the write status is known; non-retriable or uncertain
writes explain the failure without offering an automatic retry.

```solution-spec
name: Opportunity Score Apply
kind: interface
journey:
  - screen: Apply
    includes:
      - Recommendation Guidance
      - Estimated Opportunity Score Lift
      - Recommendation Stage
      - Apply Workflow
      - Opportunity Score History
      - Opportunity Score and Cost per Result
    actions:
      - Apply with API
      - Confirm application
      - Cancel
      - Open in Ads Manager
      - Check if applied
routing:
  - when: Pre-flight recommendation
    offer: Open in Ads Manager
  - when: API-applicable mid-flight recommendation with a valid signature
    offer: Apply with API or Open in Ads Manager
  - when: API application is unavailable
    offer: Open in Ads Manager or custom workflow
widgets:
  - Apply Workflow
  - Opportunity Score History
  - Opportunity Score and Cost per Result
filters:
  - Ad account
  - Date range (from and to)
  - Result name
states:
  - state: Expired or missing signature
    response: Return to the recommendation without repeating the write
  - state: Missing app permission
    response: Block API application and identify `ads_management`
  - state: Missing asset access
    response: Block API application and identify the Full Control requirement
  - state: Transient error
    response: Offer a retry only when the write status is known
  - state: Non-retriable or uncertain write
    response: Explain the failure without offering an automatic retry
```
