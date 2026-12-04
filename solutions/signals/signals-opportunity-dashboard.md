## Signals Opportunity Dashboard

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A signals opportunity dashboard that may identify the leading opportunities
to connect to Conversions API.

**Strategic opportunity:** Increased connection of Conversions API integrations, increase campaign performance.

**KPIs:** improved campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Business Management API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/adspixels) | List the business's datasets (`<BUSINESS_ID>/adspixels`). |
| [Ads Pixel Node](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ads-pixel#fields) | Read various metrics and metadata from the pixel node, including automatic advanced matching. |
| [Ads Pixel stats](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ads-pixel/stats) | Read web and server event totals, and whether personal-information match keys arrive from the web. |
| [Dataset Quality API](https://developers.facebook.com/documentation/ads-commerce/conversions-api/dataset-quality-api) | Read the spend of each ad set that optimises for or targets a web event (`event_ad_sets`). |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

- Discover pixels through `<BUSINESS_ID>/adspixels`, then retrieve connected accounts from
  `<PIXEL_ID>/adaccounts` so datasets can be filtered by ad account.
- **Spend:** read each dataset's spend from the Dataset Quality API,
  `dataset_quality?dataset_id=<PIXEL_ID>&fields=web{event_name,event_ad_sets{ad_set_id,spend_amount,spend_currency_code,event_use}}`.
  Each `web[]` event's `event_spend` adds up the spend of every ad set that optimises for or targets
  the event, so the same ad set can be counted under several events. Instead, read each event's
  `event_ad_sets.data`: one entry per ad set (up to 100), with `ad_set_id`, `spend_amount`,
  `spend_currency_code` and `event_use` (`Optimization` or `Targeting`). An ad set optimises for one
  event, set at ad set level, so the tool adds up the spend of the ad sets whose `event_use` is
  `Optimization`, counting each ad set once. The docs call each ad set's `spend_amount` its "current
  spend", covering the timeframe below, not a total over the dataset's history.
- **Timeframe:** every figure from the Dataset Quality API, including spend, is a snapshot as of
  yesterday at 00:00 UTC, so label it "as of yesterday (UTC)". This is separate from the Pixel
  `/stats` edge's seven days.
- **Access token:** spend needs `ads_read` or `ads_management`, and event-level spend only works
  with a user access token or a system user access token, not the access token generated in Events
  Manager. When `event_ad_sets` is omitted, treat the spend as unavailable, not zero.
- Request `<PIXEL_ID>/stats` separately with `WEB_ONLY` and `SERVER_ONLY`. These are request filters,
  not response dimensions. The edge retains seven days, so schedule retrieval at least weekly when
  history is required.
- Use `server_last_fired_time`, `has_1p_pixel_event` and the server-filtered statistics as separate
  connection signals. Do not turn a missing signal into a connection claim.
- Exclude pixels with `is_unavailable=true` from opportunity calculations and identify them as
  unavailable in the interface. Follow pagination and preserve identifiers across joins.
- **Advanced matching status:** automatic advanced matching is a dataset setting, read from the
  pixel's `enable_automatic_matching`: On or Off. Manual advanced matching is **On** when automatic
  advanced matching is Off and the pixel's code sends personal information from the web, which shows
  as match keys in `<PIXEL_ID>/stats` with `aggregation=match_keys` and `event_source=WEB_ONLY`;
  otherwise it's Off. A dataset with either setting on already collects personal information on the
  web, so it's an easier lift to send through the Conversions API.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Pixel Opportunity Inputs

**Description:** Show each pixel (dataset) by name and ID, whether it's available and its server
signal. The opportunity is pixels (datasets) with web events but no Conversions API events.

```solution-spec
name: Pixel Opportunity Inputs
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: pixel_id
    value_type: STRING
  - key: availability
    value_type: STRING
  - key: server_signal
    value_type: STRING
endpoint: <BUSINESS_ID>/adspixels; <PIXEL_ID>; <PIXEL_ID>/stats
fields:
  - pixel.id
  - pixel.name
  - pixel.is_unavailable
  - pixel.data_use_setting
  - pixel.first_party_cookie_status
  - pixel.has_1p_pixel_event
  - pixel.last_fired_time
  - pixel.server_last_fired_time
  - stats.WEB_ONLY
  - stats.SERVER_ONLY
granularity: One value per business and pixel, with source observations per event.
time_window: Pixel metadata is current; statistics cover the retained seven-day window.
group_by:
  - business_id
  - pixel_id
  - event_name
filters:
  - pixel_id
  - event_name
missing_data: Show unknown when a connection signal is absent and unavailable when is_unavailable is true.
example:
  input:
    pixel_id: pixel-1
    name: Main website
    is_unavailable: false
    last_fired_time: 2026-09-23T12:00:00Z
    server_last_fired_time: null
  expected:
    name: Main website
    pixel_id: pixel-1
    availability: available
    server_signal: unknown
```

#### Name: Spend For Web-only Datasets

**Description:** Show the ad spend behind each web-only dataset: a dataset with web events but no
Conversions API events. The metric adds up the spend of the ad sets that optimise for the dataset's
events, counting each ad set once, from the Dataset Quality API's `event_ad_sets`. Ad sets that only
use an event for targeting are left out, so spend isn't counted twice.

```solution-spec
name: Spend For Web-only Datasets
kind: metric
value_type: FLOAT
endpoint: dataset_quality?dataset_id=<PIXEL_ID>&fields=web; <PIXEL_ID>/stats
fields:
  - web[].event_name
  - web[].event_ad_sets.data[].ad_set_id
  - web[].event_ad_sets.data[].spend_amount
  - web[].event_ad_sets.data[].spend_currency_code
  - web[].event_ad_sets.data[].event_use
  - stats.WEB_ONLY
  - stats.SERVER_ONLY
  - pixel.is_unavailable
formula: For an available dataset where WEB_ONLY reports events and SERVER_ONLY reports none in the retained window, add up spend_amount for the ad sets whose event_use is Optimization across the dataset's events, counting each ad_set_id once. Keep currencies separate. Leave out datasets with missing source data.
unit: Ad-account currency.
granularity: One value per business and dataset.
time_window: Dataset Quality API snapshot as of yesterday at 00:00 UTC; the web-only check uses the retained seven-day stats window.
group_by:
  - business_id
  - pixel_id
filters:
  - ad_account_id
  - pixel_id
missing_data: Show unavailable when event_ad_sets is omitted for every event, and mark the result partial when it is omitted for some events, an event lists the maximum of 100 ad sets, or either source observation is unavailable.
threshold: null
example:
  input:
    web:
      - {event_name: Purchase, event_ad_sets: {data: [{ad_set_id: adset-301, spend_amount: 2400.0, spend_currency_code: USD, event_use: Optimization}]}}
      - {event_name: AddToCart, event_ad_sets: {data: [{ad_set_id: adset-302, spend_amount: 1000.0, spend_currency_code: USD, event_use: Optimization}, {ad_set_id: adset-301, spend_amount: 2400.0, spend_currency_code: USD, event_use: Targeting}]}}
    web_events_observed: true
    server_events_observed: false
    is_unavailable: false
  expected: 3400.0
```

#### Name: Advanced Matching

**Description:** Show the current status of the dataset's advanced matching settings: whether
automatic advanced matching is on or off, and whether manual advanced matching is on or off.

```solution-spec
name: Advanced Matching
kind: field
display_values:
  - key: automatic
    value_type: STRING
  - key: manual
    value_type: STRING
endpoint: <PIXEL_ID>; <PIXEL_ID>/stats
fields:
  - pixel.enable_automatic_matching
  - aggregation=match_keys
  - event_source=WEB_ONLY
granularity: One value per pixel.
time_window: Current pixel settings; match keys cover the retained seven-day window.
group_by:
  - business_id
  - pixel_id
filters:
  - pixel_id
missing_data: Show unknown for a status that can't be read.
example:
  input: {enable_automatic_matching: false, web_match_keys: [em, ph]}
  expected: {automatic: "Off", manual: "On"}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Top Datasets to Onboard

Rank the datasets that are best to onboard to the Conversions API, sorted by Spend For Web-only
Datasets, highest first. Each row shows the dataset name and ID, its spend, its server signal, and
the current status of automatic and manual advanced matching.

```solution-spec
name: Top Datasets to Onboard
kind: widget
type: table
fields:
  - Pixel Opportunity Inputs
  - Advanced Matching
metrics:
  - Spend For Web-only Datasets
group_by:
  - pixel_id
accessible_name: Datasets ranked by spend, with the status of automatic and manual advanced matching
```

### User interface

This section specifies how the mock-up user interface combines the opportunity overview, filters and
states.

#### Mock-up requirements

Build one screen: an overview of the datasets that are best to onboard to the Conversions API. The
Top Datasets to Onboard table is sorted by Spend For Web-only Datasets, highest first. Only
calculable opportunities are ranked.
Missing server observations are never presented as proof that no Conversions API connection exists.

The table shows the current status of each dataset's advanced matching settings, as two separate
columns: **Automatic advanced matching** (On or Off) and **Manual advanced matching** (On or Off).
A dataset with either on already collects personal information on the web, so it's an easier lift
to send through the Conversions API. The dashboard only shows these settings; it doesn't change
them.

Loading, no-data, partial, missing-permission and missing-asset states remain distinct. Errors
preserve filters and offer a retry only when the read is safe to repeat.

```solution-spec
name: Signals Opportunity Dashboard
kind: interface
solution: signals-opportunity-dashboard
journey:
  - screen: Opportunity overview
    includes:
      - Top Datasets to Onboard
    actions:
      - Sort table
widgets:
  - Top Datasets to Onboard
filters:
  - Ad account
  - Dataset
states:
  - state: Loading
    response: Preserve filters while paginated data loads
  - state: No data
    response: Explain that no eligible opportunity can be calculated
  - state: Partial data
    response: Identify missing event spend, source observations or match-key statistics
  - state: Missing app permission
    response: Identify the read permission required by the requested asset
  - state: Missing asset access
    response: Distinguish inaccessible business account and pixel assets
  - state: Error
    response: Explain the failure and offer a safe retry when appropriate
```
