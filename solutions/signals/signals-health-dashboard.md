## Signals Health Dashboard

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A signals health dashboard that may centralise, analyse, score and monitor
signal-related data. Alternatively, a signals maturity framework (like a scorecard) could be
developed. Data which may be evaluated: event match quality score, event volume, diagnostics etc.

**Strategic opportunity:** Increased quality of Conversions API integrations, delegation of technical topics, informed client discussions.

**KPIs:** improved event match quality score, improved campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Business Management API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/adspixels) | List the business's datasets (`<BUSINESS_ID>/adspixels`). |
| [Ads Pixel Node](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ads-pixel#fields) | Read various metrics and metadata from the pixel node. |
| [Dataset Quality API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api) | Dataset quality metrics for web CAPI (e.g. event match quality / EMQ score). |
| [Dataset Quality API for Offline Events](https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api/offline-events) | Dataset quality metrics for offline CAPI (e.g. offline dataset quality score). |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records signals-specific API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Dataset identity:** A pixel ID is also the dataset ID used by the Dataset Quality API. Discover
  available pixel IDs through `<BUSINESS_ID>/adspixels`; the optional `agent_name` parameter can
  identify the integration provider.
- **Web and offline quality:** Event Match Quality applies to web events. Offline events sent
  through the Conversions API use the separate Offline Dataset Quality response. Do not present
  either score as though it applied to the other event surface.
- **Timeframe:** every figure from the Dataset Quality API, web and offline, is a snapshot as of
  yesterday at 00:00 UTC, so label them "as of yesterday (UTC)". Some are calculated over a longer
  period up to that point: Additional Conversions Reported over the last 7 days, Offline Dataset
  Quality over its 28-day assessment period, and Event Match Quality as a moving average. This is
  separate from the Pixel `/stats` edge's seven days.
- **Event-source statistics:** The Pixel `/stats` edge retains only seven days of data. Server and
  web totals require separate requests using `SERVER_ONLY` and `WEB_ONLY`; those request values are
  not response fields.
- **Event sources in the overview:** the stats edge has no offline filter, and the Offline Dataset
  Quality response has scores but no event counts. The overview therefore shows which event sources
  each dataset sends, not an offline event volume: request
  `dataset_quality?dataset_id=<DATASET_ID>&fields=web,offline` and show Web when only `web` entries
  are returned, Offline when only `offline` entries are returned, and Web and offline when both
  are.
- **Omitted campaign context:** `event_spend` and `event_ad_sets` can be omitted when no campaign
  uses the event or the token lacks `ads_read` or `ads_management`. Treat omission as unavailable
  campaign context rather than observed zero spend.
- **Quality guidance:** Higher deduplication coverage is better, but the API does not define an
  acceptance threshold. Real-time Data Freshness is a best practice, not an accepted status. Keep
  each primary quality signal on its own documented scale rather than inventing a composite score.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Datasets

**Description:** List the business's datasets by name and dataset ID.

```solution-spec
name: Datasets
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: id
    value_type: STRING
endpoint: <BUSINESS_ID>/adspixels
fields:
  - data[].id
  - data[].name
granularity: One value per dataset.
time_window: Current API response.
group_by:
  - dataset_id
filters:
  - dataset_id
missing_data: Show that the dataset list couldn't be loaded and offer a retry.
example:
  input: {data: [{id: "pixel-1", name: Main website}]}
  expected: {name: Main website, id: pixel-1}
```

#### Name: Dataset Event Volume

**Description:** Show each dataset's web and server events over the last seven days, split by
event name.

```solution-spec
name: Dataset Event Volume
kind: metric
value_type: INTEGER
endpoint: <PIXEL_ID>/stats
fields:
  - aggregation=event_total_counts
  - event_source=WEB_ONLY
  - event_source=SERVER_ONLY
formula: Request event_total_counts separately with WEB_ONLY and SERVER_ONLY, and use the count returned for each event name in each request without adding event names together.
unit: Events.
granularity: One value per dataset, event name and source (Web or Server).
time_window: Seven days.
group_by:
  - dataset_id
  - event_name
  - event_source
filters:
  - dataset_id
  - event_name
  - event_source
missing_data: Show unavailable rather than zero when a request fails.
threshold: null
example:
  input: {WEB_ONLY: {Purchase: 80, AddToCart: 140}, SERVER_ONLY: {Purchase: 120, AddToCart: 150}}
  expected: {Purchase: {Web: 80, Server: 120}, AddToCart: {Web: 140, Server: 150}}
```

#### Name: Dataset Event Sources

**Description:** Show which event sources each dataset sends: Web, Offline, or Web and offline.
The value comes from whether the Dataset Quality API returns `web` entries, `offline` entries or
both for the dataset.

```solution-spec
name: Dataset Event Sources
kind: field
value_type: STRING
endpoint: dataset_quality?dataset_id=<DATASET_ID>&fields=web,offline
fields:
  - web[].event_name
  - offline[].event_name
allowed_values:
  - Web
  - Offline
  - Web and offline
granularity: One value per dataset.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - dataset_id
filters:
  - dataset_id
missing_data: Show unavailable when the response can't be read or returns neither web nor offline entries.
example:
  input: {web: [{event_name: Purchase}], offline: [{event_name: Purchase}]}
  expected: Web and offline
```

#### Name: Event Match Quality

**Description:** Show how well each event can be matched to accounts.

```solution-spec
name: Event Match Quality
kind: metric
value_type: FLOAT
format: DECIMAL_1DP
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_match_quality.composite_score
formula: Use the composite_score returned by the API without transformation.
unit: Score from 0 to 10.
granularity: One value per dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC; calculated as a moving average.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable rather than zero when the score is absent.
threshold:
  operator: ">="
  value: 6
  meaning: Recommended Event Match Quality score.
example:
  input: 7.4
  expected: 7.4
```

#### Name: Event Deduplication

**Description:** Show how consistently overlapping web and server events can be deduplicated for
each event name. The value should be as close to 100% as possible; higher is better, but the public
documentation does not define an acceptance threshold.

```solution-spec
name: Event Deduplication
kind: metric
value_type: FLOAT
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].dedupe_key_feedback[].dedupe_key
  - web[].dedupe_key_feedback[].browser_events_with_dedupe_key.percentage
  - web[].dedupe_key_feedback[].server_events_with_dedupe_key.percentage
  - web[].dedupe_key_feedback[].overall_browser_coverage_from_dedupe_key.percentage
formula: Use overall_browser_coverage_from_dedupe_key.percentage for the displayed deduplication key without averaging percentages across keys.
unit: Percentage.
granularity: One headline value per dataset and event name, with key-level detail available.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable rather than zero when deduplication feedback is absent.
threshold:
  target: 100
  meaning: Best-practice direction; higher is better, not an API acceptance threshold.
example:
  input:
    dedupe_key: event_id
    overall_browser_coverage_from_dedupe_key:
      percentage: 96
  expected: 96
```

#### Name: Event Coverage

**Description:** Show the percentage of events covered by the integration for each event name.

```solution-spec
name: Event Coverage
kind: metric
value_type: FLOAT
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_coverage.percentage
  - web[].event_coverage.goal_percentage
formula: Use percentage without transformation and compare it with goal_percentage returned by the API.
unit: Percentage.
granularity: One value per dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable rather than zero when coverage is absent.
threshold:
  operator: ">="
  value: 75
  meaning: Best practice
example:
  input:
    percentage: 82
    goal_percentage: 75
  expected: 82
```

#### Name: Data Freshness

**Description:** Show how quickly event data reaches Meta after it occurs. Real-time delivery is
best practice, not an accepted-status threshold.

```solution-spec
name: Data Freshness
kind: field
value_type: STRING
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].data_freshness.upload_frequency
  - web[].data_freshness.description
granularity: One value per dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show an unknown state when upload frequency is absent.
interpretation: Treat real_time as the best-practice upload frequency, not as an acceptance threshold.
example:
  input: real_time
  expected: real_time
```

#### Name: Offline Dataset Quality

**Description:** Show the composite quality score for offline events sent through the Conversions
API. This is the offline-event quality measure and is separate from Event Match Quality, which is
available only for web events. Request it with `fields=offline`, so only offline events are
returned.

```solution-spec
name: Offline Dataset Quality
kind: metric
value_type: FLOAT
format: DECIMAL_1DP
endpoint: dataset_quality?dataset_id=<DATASET_ID>&fields=offline
fields:
  - offline[].event_name
  - offline[].composite.score
  - offline[].composite.recommendation
formula: Use the composite score returned by the API without transformation.
unit: Score from 0 to 10.
granularity: One value per offline dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC; calculated over the documented 28-day assessment period.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable rather than zero when offline quality is absent.
threshold:
  operator: ">="
  value: 8.5
  meaning: Eligibility requirement for omnichannel ads.
example:
  input: 8.8
  expected: 8.8
```

#### Name: Match-key Coverage

**Description:** Show identifier-level coverage so users can identify match-key gaps. Keep the API
identifier as the data value and show it with a clean name: `email` as Email, `phone` as Phone,
`ip_address` as IP address, `user_agent` as User agent and `external_id` as External ID.

```solution-spec
name: Match-key Coverage
kind: metric
value_type: FLOAT
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_match_quality.match_key_feedback[].identifier
  - web[].event_match_quality.match_key_feedback[].coverage.percentage
formula: Use the coverage percentage returned for each identifier without transformation. Label each identifier with its clean name (for example, email as Email and ip_address as IP address) and keep the API value as the group key.
unit: Percentage.
granularity: One value per dataset, event name and identifier.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
  - identifier
filters:
  - dataset_id
  - event_name
missing_data: Omit a missing identifier and mark the event data as partial.
threshold: null
example:
  input:
    identifier: email
    percentage: 91
  expected:
    identifier: email
    label: Email
    percentage: 91
```

#### Name: Event Volume by Source

**Description:** Show event totals for server and web sources using separate, explicitly filtered
requests.

```solution-spec
name: Event Volume by Source
kind: metric
value_type: INTEGER
endpoint: <PIXEL_ID>/stats
fields:
  - aggregation=event_total_counts
  - event_source=SERVER_ONLY
  - event_source=WEB_ONLY
formula: Request event_total_counts separately with SERVER_ONLY and WEB_ONLY, then label the returned totals as Server and Web respectively; do not infer source from an undocumented response field.
unit: Events.
granularity: One value per dataset, event name and requested event source.
time_window: Seven days.
group_by:
  - event_name
  - event_source
filters:
  - dataset_id
  - event_name
  - event_source
missing_data: Preserve gaps rather than replacing them with zero.
threshold: null
example:
  input:
    - event_source: SERVER_ONLY
      count: 120
    - event_source: WEB_ONLY
      count: 80
  expected:
    Server: 120
    Web: 80
```

#### Name: Event Spend

**Description:** Show two spend values for each event: the amount associated with ad sets using the
event for Optimization and the amount associated with ad sets using it for Targeting.

```solution-spec
name: Event Spend
kind: metric
value_type: FLOAT
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_spend.amount
  - web[].event_spend.currency_code
  - web[].event_ad_sets.data[].event_use
  - web[].event_ad_sets.data[].spend_amount
  - web[].event_ad_sets.data[].spend_currency_code
formula: Sum spend_amount separately for event_use values Optimization and Targeting. Keep currencies separate, use event_spend.amount as the overall reference total and mark the split as partial if the 100-record event_ad_sets limit prevents reconciliation with that total.
unit: Ad-account currency.
granularity: One value per dataset, event name and event use.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
  - event_use
filters:
  - dataset_id
  - event_name
missing_data: Show no associated campaign spend when both fields are omitted; show a partial state when the returned ad-set breakdown cannot reconcile with event_spend.amount.
threshold: null
example:
  input:
    overall:
      amount: 1250.5
      currency_code: USD
    ad_sets:
      - event_use: Optimization
        spend_amount: 750.25
        spend_currency_code: USD
      - event_use: Targeting
        spend_amount: 500.25
        spend_currency_code: USD
  expected:
    Optimization: USD 750.25
    Targeting: USD 500.25
```

#### Name: Additional Conversions Reported

**Description:** Show the percentage of additional conversions reported by using the Conversions
API alongside the Meta Pixel for eligible events.

```solution-spec
name: Additional Conversions Reported
kind: metric
value_type: FLOAT
format: PERCENTAGE_1DP
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].acr.percentage
  - web[].acr.description
formula: Use the percentage returned by acr without transformation.
unit: Percentage.
granularity: One value per dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC; calculated over the last 7 days.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable when acr is omitted because the event is not eligible.
threshold: null
example:
  input: 37.9
  expected: 37.9
```

#### Name: Advertisers Like You

**Description:** Show the estimated median increase in additional conversions reported by similar
advertisers for Pixel-only events that have not yet adopted the Conversions API. “Advertisers Like
You” is the user-interface label; the public API describes the comparison group as similar
advertisers.

```solution-spec
name: Advertisers Like You
kind: metric
value_type: FLOAT
format: PERCENTAGE_1DP
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_potential_aly_acr_increase.percentage
  - web[].event_potential_aly_acr_increase.description
formula: Use the potential percentage returned by event_potential_aly_acr_increase without transformation and label it as an estimate, not realised uplift.
unit: Percentage.
granularity: One value per dataset and event name.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
filters:
  - dataset_id
  - event_name
missing_data: Show unavailable when the potential benchmark is not returned.
threshold: null
example:
  input: 18.5
  expected: 18.5
```

#### Name: EMQ Diagnostics

**Description:** List the Event Match Quality issues the API found for each event, with the API's
description of each issue, its suggested solution and how many events it affects.

```solution-spec
name: EMQ Diagnostics
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: description
    value_type: STRING
  - key: solution
    value_type: STRING
  - key: affected_event_count
    value_type: INTEGER
  - key: total_event_count
    value_type: INTEGER
endpoint: dataset_quality
fields:
  - web[].event_name
  - web[].event_match_quality.diagnostics[].name
  - web[].event_match_quality.diagnostics[].description
  - web[].event_match_quality.diagnostics[].solution
  - web[].event_match_quality.diagnostics[].affected_event_count
  - web[].event_match_quality.diagnostics[].total_event_count
granularity: One value per dataset, event name and diagnostic.
time_window: Snapshot as of yesterday at 00:00 UTC.
group_by:
  - event_name
  - name
filters:
  - dataset_id
  - event_name
missing_data: Show that no diagnostics were returned for the event; don't present that as a problem.
example:
  input:
    name: Server sending mismatched IP addresses
    description: Your server is sending client IP addresses that do not match those from Meta Pixel.
    solution: In your server payload, send the client_ip_address retrieved from customer interactions.
    affected_event_count: 19567
    total_event_count: 31830
  expected:
    name: Server sending mismatched IP addresses
    description: Your server is sending client IP addresses that do not match those from Meta Pixel.
    solution: In your server payload, send the client_ip_address retrieved from customer interactions.
    affected_event_count: 19567
    total_event_count: 31830
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.
Event Match Quality, Event Deduplication, Event Coverage and Data Freshness are the four primary
signals-health indicators and should receive the strongest visual priority.

#### Datasets Overview

A table with one row per dataset: **Name**, **Dataset ID** and **Event sources** (Web, Offline, or
Web and offline). Under each dataset, its **Web events** and **Server events** (last seven days)
are split by event name, one line per event name. Filtering to one dataset shows only its row.

```solution-spec
name: Datasets Overview
kind: widget
type: table
fields:
  - Datasets
  - Dataset Event Sources
metrics:
  - Dataset Event Volume
group_by:
  - dataset_id
  - event_name
accessible_name: Datasets by name and ID with their event sources and seven-day web and server events by event name
```

#### Event Match Quality

Display the Event Match Quality score for the selected event, with its match-key coverage
underneath. EMQ is a score out of 10, so show it as, for example, 7.4 out of 10.

```solution-spec
name: Event Match Quality
kind: widget
type: number
metrics:
  - Event Match Quality
group_by:
  - event_name
accessible_name: Event Match Quality score
```

#### Event Deduplication

Display the deduplication percentage for the selected event, with the contributing browser, server
and overall key-coverage percentages underneath. Best practice is as close to 100% as possible.

```solution-spec
name: Event Deduplication
kind: widget
type: number
metrics:
  - Event Deduplication
group_by:
  - event_name
accessible_name: Event deduplication percentage for the selected event
```

#### Event Coverage

Display event coverage for the selected event against the best practice of 75%.

```solution-spec
name: Event Coverage
kind: widget
type: number
metrics:
  - Event Coverage
group_by:
  - event_name
accessible_name: Event coverage for the selected event
```

#### Data Freshness

Show the upload frequency for the selected event and identify real-time delivery as best practice
without applying an accepted or rejected label.

```solution-spec
name: Data Freshness
kind: widget
type: status_list
fields:
  - Data Freshness
group_by:
  - event_name
accessible_name: Data freshness upload frequency for the selected event
```

#### Offline Dataset Quality

Display the composite Offline Dataset Quality score and the 8.5 omnichannel eligibility marker for
the selected offline event. The marker comes from the offline events docs: "A composite score of
8.5 or higher allows the access to use of omnichannel ads".

```solution-spec
name: Offline Dataset Quality
kind: widget
type: bar
metrics:
  - Offline Dataset Quality
group_by:
  - event_name
reference_line:
  value: 8.5
  label: 8.5 omnichannel ads eligibility
accessible_name: Offline Dataset Quality score by event name
```

#### Match-key Coverage

Compare coverage across the identifiers available for the selected event. It sits underneath Event
Match Quality, because it shows what drives that score.

```solution-spec
name: Match-key Coverage
kind: widget
type: bar
metrics:
  - Match-key Coverage
group_by:
  - identifier
accessible_name: Match-key coverage by identifier
```

#### Events and Spend

A table of the chosen dataset's web and server events and spend, one row per event name: **Event
name**, **Web events** and **Server events** (last seven days), and **Optimization spend** and
**Targeting spend**. Sort by spend, highest first, so the events with the most spend behind them
are fixed first. Keep currencies separate and indicate when the spend is partial because of the
API's 100-ad-set limit. Clicking an event name opens its Event detail.

```solution-spec
name: Events and Spend
kind: widget
type: table
metrics:
  - Event Volume by Source
  - Event Spend
group_by:
  - event_name
accessible_name: Events for the chosen dataset with seven-day web and server events and spend by Optimization and Targeting
```

#### Conversion Reporting Impact

Compare realised Additional Conversions Reported with the potential similar-advertiser benchmark,
while labelling actual and estimated values distinctly.

```solution-spec
name: Conversion Reporting Impact
kind: widget
type: bar
metrics:
  - Additional Conversions Reported
  - Advertisers Like You
group_by:
  - event_name
accessible_name: Actual and potential additional conversions reported by event name
```

#### EMQ Diagnostics

A table of the Event Match Quality issues for the selected event, one row per issue: **Issue**,
**Description**, **Solution**, and **Affected events** out of **Total events**.

```solution-spec
name: EMQ Diagnostics
kind: widget
type: table
fields:
  - EMQ Diagnostics
group_by:
  - event_name
  - name
accessible_name: Event Match Quality issues for the selected event with the suggested solution for each
```

### User interface

This section specifies how the mock-up user interface combines the widgets, navigation,
filters and states.

#### Mock-up requirements

The mock-up has four views.

**Signals overview.** A Datasets Overview table with one row per dataset: name, dataset ID and
event sources (Web, Offline, or Web and offline), with its web and server events over the last
seven days split by event name. Filtering to one dataset turns it into a single-dataset view
showing just that dataset.

**Dataset events.** Selecting a dataset drills into its web and server events: the Events and
Spend table lists each event name with its web and server events and its Optimization and
Targeting spend, sorted by spend so the user can see which fixes matter most.

**Event detail.** Clicking an event name drills further into that event's own metrics. Event Match
Quality, Event Deduplication, Event Coverage and Data Freshness lead as the four primary health
indicators in a scorecard, with equal priority. The scorecard is an interface pattern, not a
separate widget, and it must not collapse the indicators into an unsupported composite
score. Match-key Coverage sits underneath Event Match Quality, as part of the same topic. The
deduplication indicator shows the browser, server and overall coverage for its deduplication key.
Below the scorecard is the event's conversion reporting impact. These metrics are for web and
server events only.

**Offline event detail.** A separate view, still for one dataset, opened from that dataset's row in
the overview. It lists the dataset's offline event names and, for the chosen offline event, its
Offline Dataset Quality score with the 8.5 omnichannel eligibility marker. Offline events never
appear under the web metrics such as Event Match Quality.

Diagnostics open in a separate view: the EMQ Diagnostics table for the selected event, with the
API-provided description and solution for each issue.

Missing `ads_read` and missing dataset or user access are presented as distinct states. Standard
Access data is labelled as synthetic or test data. Loading, empty, partial-data and error states
preserve the active filters and explain the next available action.

```solution-spec
name: Signals Health Dashboard
kind: interface
journey:
  - screen: Signals overview
    includes:
      - Datasets Overview
    actions:
      - Open dataset
      - Open offline events
  - screen: Dataset events
    includes:
      - Events and Spend
    actions:
      - Open event
      - Back to signals overview
  - screen: Event detail
    includes:
      - Primary health indicators in a scorecard layout
      - Event Match Quality
      - Match-key Coverage
      - Event Deduplication
      - Event Coverage
      - Data Freshness
      - Conversion Reporting Impact
    actions:
      - Back to dataset events
  - screen: Offline event detail
    includes:
      - Offline event names for the dataset
      - Offline Dataset Quality
    actions:
      - Open offline event
      - Back to signals overview
  - screen: Diagnostics
    includes:
      - EMQ Diagnostics
widgets:
  - Datasets Overview
  - Event Match Quality
  - Match-key Coverage
  - Event Deduplication
  - Event Coverage
  - Data Freshness
  - Offline Dataset Quality
  - Events and Spend
  - Conversion Reporting Impact
  - EMQ Diagnostics
filters:
  - Dataset
  - Event name
  - Event source (Server or Web)
  - Seven-day statistics window
states:
  - state: Loading
    response: Preserve the selected filters while data loads
  - state: No data
    response: Explain that no signal data is available for the selected filters
  - state: Partial data
    response: Identify which metrics or events are incomplete
  - state: Missing app permission
    response: Block the dashboard and identify `ads_read`
  - state: Missing asset access
    response: Explain that dataset or user access is missing
  - state: Error
    response: Explain the failure and offer a safe retry when appropriate
```
