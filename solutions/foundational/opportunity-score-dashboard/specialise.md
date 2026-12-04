## Opportunity Score Dashboard — Specialise

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Opportunity Score Dashboard](SOLUTION-DESIGN.md) solution set. The solution design
> covers the shared recommendation categorisation, field reference and access model. This module
> narrows the feed produced by [Observe](observe.md).

**Solution overview:** A filtering and prioritisation layer over a portfolio-wide recommendation feed, so teams see only the recommendations that matter to their areas of growth. With 35+ recommendation types across seven categories, a raw feed across hundreds of accounts is noise rather than signal — Specialise cuts it to an agency's specialisms and ranks the accounts where acting would move the most.

**Strategic opportunity:** Focus on your specialisms (creative, creators, optimisation, signals, etc.), drive differentiated value for your clients, prioritise effort where the impact is greatest.

**KPIs:** coverage of priority categories, portfolio prioritisation accuracy.

**References:**
| Reference | What it does |
| --- | --- |
| [Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | Read recommendations with filtering by name, stage and scope. |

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

#### Name: Recommendation Category

**Description:** Show which of the seven categories each recommendation belongs to: Audience,
Creative, Signals, Campaign Optimisation, Catalog, Partnership Ads or Messaging. The category isn't
returned by the API; it's derived from the
[recommendation categorisation](SOLUTION-DESIGN.md#recommendation-categorisation) table by matching
the recommendation name, ignoring case. Show Uncategorised for a name that isn't in the table. Show
the recommendation name next to its category.

```solution-spec
name: Recommendation Category
kind: field
display_values:
  - key: recommendation_name
    value_type: STRING
  - key: category
    value_type: STRING
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_name
derived_from: SOLUTION-DESIGN.md#recommendation-categorisation
granularity: One value per recommendation.
time_window: Current response.
group_by:
  - category
filters:
  - ad_account_ids
  - recommendation_stages
missing_data: Show Uncategorised for a recommendation name that isn't in the categorisation table, and never drop the recommendation.
example:
  input: {recommendation_name: capi_crm_setup}
  expected: {recommendation_name: capi_crm_setup, category: Signals}
```

#### Name: Recommendation Stage

**Description:** Show the recommendation stage exactly as the API returns it:
`pre_create_guidance`, `pre_flight_recommendation` or `mid_flight_recommendation`.

```solution-spec
name: Recommendation Stage
kind: field
value_type: STRING
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_stage
granularity: One value per recommendation.
time_window: Current response.
group_by:
  - recommendation_stage
filters:
  - ad_account_ids
  - recommendation_stages
missing_data: Show an unknown stage when the stage is absent.
example:
  input: {recommendation_stage: mid_flight_recommendation}
  expected: mid_flight_recommendation
```

#### Name: Recommendation Category Count

**Description:** Count recommendations in each of the seven categories from the
[recommendation categorisation](SOLUTION-DESIGN.md#recommendation-categorisation) table, plus
Uncategorised for names that aren't in the table.

```solution-spec
name: Recommendation Category Count
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_name
formula: Derive each recommendation's category from the categorisation table, then count the recommendations in each category.
unit: Recommendations.
granularity: One count per category.
time_window: Current response.
group_by:
  - category
filters:
  - ad_account_ids
  - recommendation_stages
  - category
missing_data: Count unknown names under Uncategorised.
threshold: null
example:
  input:
    - {recommendation_name: creative_fatigue}
    - {recommendation_name: music}
    - {recommendation_name: capi_crm_setup}
  expected: {Creative: 2, Signals: 1}
```

#### Name: Recommendation Stage Count

**Description:** Count recommendations in each stage: `pre_create_guidance`,
`pre_flight_recommendation` and `mid_flight_recommendation`.

```solution-spec
name: Recommendation Stage Count
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/recommendations
fields:
  - data[].recommendations[].recommendation_stage
formula: Count the recommendations in each recommendation_stage.
unit: Recommendations.
granularity: One count per stage.
time_window: Current response.
group_by:
  - recommendation_stage
filters:
  - ad_account_ids
  - recommendation_stages
  - category
missing_data: Count recommendations without a stage under an unknown stage.
threshold: null
example:
  input:
    - {recommendation_stage: mid_flight_recommendation}
    - {recommendation_stage: mid_flight_recommendation}
    - {recommendation_stage: pre_create_guidance}
  expected: {mid_flight_recommendation: 2, pre_create_guidance: 1}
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
missing_data: Rank missing values last and show unavailable rather than zero.
threshold: null
example: {input: "4", expected: 4}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Recommendations by Category

One bar per recommendation category — Audience, Creative, Signals, Campaign Optimisation, Catalog,
Partnership Ads, Messaging, and Uncategorised — showing how many recommendations fall in each across
the portfolio. Clicking a category filters the rest of the screen to it.

```solution-spec
name: Recommendations by Category
kind: widget
type: bar
fields:
  - Recommendation Category
metrics:
  - Recommendation Category Count
group_by:
  - category
accessible_name: Recommendation count by category across the portfolio
```

#### Recommendations by Stage

One bar per recommendation stage — pre-create guidance, pre-flight and mid-flight — showing how many
recommendations are at each stage. The stage decides how a recommendation can be applied.

```solution-spec
name: Recommendations by Stage
kind: widget
type: bar
fields:
  - Recommendation Stage
metrics:
  - Recommendation Stage Count
group_by:
  - recommendation_stage
accessible_name: Recommendation count by stage across the portfolio
```

#### Prioritised Opportunities

List the top opportunities in the chosen category, ranked by Meta's estimated Opportunity Score
lift, highest first. Each row shows the recommendation name, category, stage and estimated lift.
Recommendations with no estimated lift are ranked last. Rows are grouped by ad account and
recommendation name.

```solution-spec
name: Prioritised Opportunities
kind: widget
type: table
fields:
  - Recommendation Category
  - Recommendation Stage
metrics:
  - Estimated Opportunity Score Lift
group_by:
  - ad_account_id
  - recommendation_name
accessible_name: Recommendations ranked by estimated Opportunity Score lift
```

### User interface

This section specifies how the mock-up user interface combines the widgets, navigation,
filters and states.

#### Mock-up requirements

Build one screen: a categorised view of the recommendations by category and by stage, with the top
opportunities in each category, ranked by estimated Opportunity Score lift. Unknown recommendation
names appear under Uncategorised. Filters cover business, account, category and stage. The module
remains read-only.

```solution-spec
name: Opportunity Score Specialise
kind: interface
journey:
  - screen: Categorised view
    includes:
      - Recommendations by Category
      - Recommendations by Stage
      - Prioritised Opportunities
    actions:
      - Filter by category
widgets:
  - Recommendations by Category
  - Recommendations by Stage
  - Prioritised Opportunities
filters:
  - Account
  - Category
  - Recommendation stage
states:
  - state: Loading
    response: Preserve the active filters while recommendations load
  - state: No data
    response: Explain that no recommendations match the active filters
  - state: Partial data
    response: Identify incomplete recommendation content or an incomplete portfolio feed
  - state: Missing app permission
    response: Block the dashboard and identify `ads_read`
  - state: Missing asset access
    response: Explain that Insights access to the ad account is missing
  - state: Error
    response: Explain the failure and offer a safe retry when appropriate
```
