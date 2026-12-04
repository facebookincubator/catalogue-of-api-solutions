## Opportunity Score Dashboard — Observe

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Opportunity Score Dashboard](SOLUTION-DESIGN.md) solution set. The solution design
> covers the shared recommendation categorisation, field reference and access model, and how this
> module relates to Specialise, Apply and Measure. Build this module first.

**Solution overview:** A read-only dashboard which pulls Meta's opportunity score and performance recommendations across your portfolio, at both ad-account and business-portfolio level. It answers *where* the unrealised opportunity sits across your clients — which accounts are underperforming against Meta's best practices, and what specifically is being recommended — without changing anything in the ad accounts.

**Strategic opportunity:** Standardisation of best practices, portfolio-wide visibility, benchmarking of clients.

**KPIs:** ad accounts with recommendations, unrealised opportunity identified, benchmarking cadence.

**References:**

| Reference | What it does |
| --- | --- |
| [Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | Read the opportunity score and recommendations for optimal ads. Recommendations may be set at ad, ad set or campaign level. |

> **Prerequisites:** an access token with `ads_read` (or `ads_management`, which covers reads as well as writes). With **Standard Access**, the app works only for people who have a role on the app. **Advanced Access**, via App Review, lets people without a role on the app use it, for example to manage other businesses' ad accounts. Either way, the user or system user must hold `Insights` on the ad account. See the [solution design](SOLUTION-DESIGN.md#access-and-permissions) for the full model.

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records recommendation-specific API context and constraints. The sections below define
the exact fields, calculations, widgets and interface behaviour.

- **Retrieval scope:** `<BUSINESS_ID>/recommendations` returns recommendations for ad accounts
  owned by the business or shared with it. Its `scopes` parameter chooses `owned` or `shared` ad
  accounts, and must not be set when `ad_account_ids` is passed. If `scopes` is left out, the
  response includes owned ad accounts only; to include shared ad accounts too, pass both `owned` and
  `shared`. The response is limited to 100 ad accounts per page; follow pagination until exhausted.
- **Access:** `ads_read` and ad-account Insights access cover reads. With Standard Access, the app
  works only for people who have a role on the app. Advanced Access lets people without a role on
  the app use it. Either way, the person needs Insights access to each ad account. Report app
  permission and ad account access failures separately.
- **Recommendation content:** Recommendation copy is omitted unless requested. Preserve the
  recommendation name, stage, affected objects and available route, and keep unknown types visible
  as uncategorised rather than dropping them.
- **Missing data:** An omitted recommendation body, route or signature is unavailable, not an empty
  recommendation. Do not infer that an account has no opportunities from a failed or partial page.
- **Freshness:** Recommendation signatures are perishable. They may be displayed for context here,
  but the Apply module reads the recommendation again for its latest signature when the user
  opens the apply confirmation.
- **Errors and writes:** Retry transient reads with backoff and correct access or request errors
  before retrying. This module is read-only and must not expose recommendation application actions.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Recommendation Guidance

**Description:** Show the recommendation copy, affected objects and available Ads Manager route.

```solution-spec
name: Recommendation Guidance
kind: field
display_values:
  - key: recommendation_name
    value_type: STRING
  - key: object_ids
    value_type: STRING
  - key: body
    value_type: STRING
  - key: url
    value_type: STRING
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_name
  - data[].recommendations[].recommendation_signature
  - data[].recommendations[].object_ids
  - data[].recommendations[].recommendation_content.lift_estimate
  - data[].recommendations[].recommendation_content.body
  - data[].recommendations[].url
granularity: One value per recommendation.
time_window: Current response.
group_by:
  - ad_account_id
  - recommendation_name
filters:
  - ad_account_ids
missing_data: Show unavailable for omitted content and do not infer an application route from a missing URL or signature.
example:
  input: {recommendation_name: creative_fatigue, object_ids: [ad-1], body: Refresh the creative., url: fixture://ads-manager/recommendation/1}
  expected: {recommendation_name: creative_fatigue, object_ids: [ad-1], body: Refresh the creative., url: fixture://ads-manager/recommendation/1}
```

#### Name: Current Opportunity Score

**Description:** Show the current Opportunity Score returned for each ad account.

```solution-spec
name: Current Opportunity Score
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].ad_account_id
  - data[].opportunity_score
formula: Use opportunity_score without transformation.
unit: Score from 0 to 100.
granularity: One current value per ad account.
time_window: Current response.
group_by:
  - ad_account_id
filters:
  - ad_account_ids
missing_data: The API omits opportunity_score when no score is available. Show unavailable and do not substitute zero.
threshold: null
example: {input: 72, expected: 72}
```

#### Name: Estimated Opportunity Score Lift

**Description:** Show Meta's estimated score movement without presenting it as measured performance.

```solution-spec
name: Estimated Opportunity Score Lift
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].opportunity_score_lift
formula: Read opportunity_score_lift, which the API returns as a string such as "26", and convert it to a whole number.
unit: Score points.
granularity: One value per recommendation.
time_window: Current response.
group_by:
  - ad_account_id
  - recommendation_name
filters:
  - ad_account_ids
missing_data: Show unavailable and do not substitute zero.
threshold: null
example: {input: "4", expected: 4}
```

#### Name: Ad Accounts with Recommendations

**Description:** Count how many ad accounts in the business portfolio have at least one
recommendation available.

```solution-spec
name: Ad Accounts with Recommendations
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].ad_account_id
  - data[].recommendations
formula: Count the ad accounts whose recommendations list has at least one recommendation.
unit: Ad accounts.
granularity: One count for the whole business portfolio, counting each ad account once.
time_window: Current response.
group_by:
  - business_id
filters: []
missing_data: Show unavailable when the list of ad accounts is incomplete or unknown, and don't count an account whose page failed as having no recommendations.
threshold: null
example:
  input: {recommendations_per_account: [1, 0, 2]}
  expected: 2
```

#### Name: Recommendations per Ad Account

**Description:** Count how many recommendations each ad account has.

```solution-spec
name: Recommendations per Ad Account
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].ad_account_id
  - data[].recommendations
formula: Count the recommendations returned for each ad account.
unit: Recommendations.
granularity: One count per ad account.
time_window: Current response.
group_by:
  - ad_account_id
filters:
  - ad_account_ids
missing_data: Show unavailable when an ad account's page failed. Show 0 only when the API returns an empty recommendations list.
threshold: null
example:
  input: {ad_account_id: "1003", recommendations: [capi_crm_setup, advantage_plus_audience]}
  expected: 2
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Ad Accounts with Recommendations

A single number showing how many ad accounts in the business portfolio have at least one
recommendation available. It tells the user at a glance how much of the portfolio has opportunities
to act on.

```solution-spec
name: Ad Accounts with Recommendations
kind: widget
type: number
metrics:
  - Ad Accounts with Recommendations
group_by:
  - business_id
accessible_name: Number of ad accounts with recommendations available
```

#### Opportunity Score by Ad Account

One bar per ad account showing its current Opportunity Score from 0 to 100. Lower scores mean more
unrealised opportunity. Clicking an ad account's bar opens its account detail.

```solution-spec
name: Opportunity Score by Ad Account
kind: widget
type: bar
metrics:
  - Current Opportunity Score
group_by:
  - ad_account_id
accessible_name: Current Opportunity Score by ad account
```

#### Recommendations per Ad Account

One bar per ad account showing how many recommendations it has. Read it alongside the Opportunity
Score chart to see which accounts have the most to act on. Clicking an ad account's bar opens its
account detail.

```solution-spec
name: Recommendations per Ad Account
kind: widget
type: bar
metrics:
  - Recommendations per Ad Account
group_by:
  - ad_account_id
accessible_name: Number of recommendations by ad account
```

#### Current Opportunity Score

A single number showing the chosen ad account's current Opportunity Score, from 0 to 100, at the top
of its account detail.

```solution-spec
name: Current Opportunity Score
kind: widget
type: number
metrics:
  - Current Opportunity Score
group_by:
  - ad_account_id
accessible_name: Current Opportunity Score for the selected ad account
```

#### Account Recommendations

List every recommendation for the chosen ad account: what Meta recommends, the objects it affects,
the Ads Manager link, and Meta's estimated Opportunity Score lift. The lift is an estimate, not
measured performance.

```solution-spec
name: Account Recommendations
kind: widget
type: table
fields:
  - Recommendation Guidance
metrics:
  - Estimated Opportunity Score Lift
group_by:
  - ad_account_id
accessible_name: Recommendations for the selected ad account
```

### User interface

This section specifies how the mock-up user interface combines the widgets, navigation,
filters and states.

#### Mock-up requirements

The portfolio overview is a high-level view across all ad accounts. It shows how many ad accounts
have recommendations, each ad account's Opportunity Score and how many recommendations each has.
Clicking an ad account opens its account detail, which shows everything else for that ad account:
its Opportunity Score and the full list of recommendations. Categorising recommendations is done in
[Specialise](specialise.md). Filters cover business and account. Standard Access data is labelled
as test or synthetic data, and this module remains read-only.

```solution-spec
name: Opportunity Score Observe
kind: interface
journey:
  - screen: Portfolio overview
    includes:
      - Ad Accounts with Recommendations
      - Opportunity Score by Ad Account
      - Recommendations per Ad Account
    actions:
      - Open account detail
  - screen: Account detail
    includes:
      - Current Opportunity Score
      - Account Recommendations
    actions:
      - Back to portfolio overview
widgets:
  - Ad Accounts with Recommendations
  - Opportunity Score by Ad Account
  - Recommendations per Ad Account
  - Current Opportunity Score
  - Account Recommendations
filters:
  - Account
states:
  - state: Loading
    response: Preserve the selected filters while recommendations load
  - state: No data
    response: Explain that no recommendations are available for the selected filters
  - state: Partial data
    response: Identify accounts or recommendation content that is unavailable
  - state: Missing app permission
    response: Block the dashboard and identify `ads_read`
  - state: Missing asset access
    response: Explain that Insights access to the ad account is missing
  - state: Error
    response: Explain the failure and offer a safe retry when appropriate
```
