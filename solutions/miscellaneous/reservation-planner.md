## Reservation Planner

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A reservation planner which simulates reservation predictions which are then
used to activate reservation campaigns (fka reach & frequency campaigns). This solution enables:
reservation prediction curves at scale, automated workflow to activate reservation buying campaigns
and processing of reservation predictions. Generating reservation predictions at scale enables the user to make an informed decision on which prediction is most cost-efficient.

**Strategic opportunity:** Stronger campaign performance due to earlier lock-in of CPMs, increased targeting options, improved workflow management.

**KPIs:** increased campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Ads API](https://developers.facebook.com/docs/marketing-api/reference/ad-account/capabilities/v22.0) | Check the ad account's capabilities and activate ad sets. |
| [Reservation API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reservation) | Create and reserve reservation predictions. |
| [Reservation API (reading)](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/reachfrequencypredictions) | Reading reservation predictions. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section explains how the tool uses the reservation API, step by step. The sections below
define the exact fields, calculations, widgets and interface behaviour.

- **Check the ad account:** reservation is only available to some ad accounts. Check that the
  account's `capabilities` (`act_<AD_ACCOUNT_ID>?fields=capabilities`) include
  `CAN_USE_REACH_AND_FREQUENCY`. Then read the account's limits from
  `act_<AD_ACCOUNT_ID>?fields=rf_spec`: the `countries` that support reservation and, for each
  country, the minimum reach (`min_reach_limits`), the shortest and longest campaign in days
  (`min_campaign_duration`, `max_campaign_duration`) and how many days ahead the campaign can end
  (`max_days_to_finish`). A prediction targets one country at a time.
- **Create a prediction:** `POST act_<AD_ACCOUNT_ID>/reachfrequencypredictions` with the campaign
  dates (`start_time` and `stop_time`), the audience (`target_spec`), the objective, the frequency
  cap, and either a reach to predict the budget for (`prediction_mode=0`) or a budget in cents to
  predict the reach for (`prediction_mode=1`). The tool checks the setup against the country's
  limits before sending it.
- **Wait for the result:** predictions are made in the background. Read the prediction until its
  `status` is no longer `2` (pending). `1` means it succeeded; any other code means it failed, and
  the tool shows what the code means from the docs' status table (for example `13`, targeted
  country not yet supported). A failed or missing prediction isn't zero reach.
- **Compare the curves:** a successful prediction returns `curve_budget_reach`, a JSON string
  with parallel lists of `budget` (in cents), `reach` and `impression`: the same position in each
  list is one point on the curve. `frequency_distribution_map_agg` gives, for a predicted reach, how
  many people would see the ad at least once, twice and so on up to 10 times. The prediction's
  campaign dates come back as `campaign_time_start` and `campaign_time_stop`.
- **Reserve a point:** `POST act_<AD_ACCOUNT_ID>/reachfrequencypredictions` with
  `action=reserve`, the `rf_prediction_id`, and the chosen point's `reach`, `budget` and
  `impression`. Reserving also happens in the background: the status goes from `2` to `1`
  (reserved) or `15` (not enough inventory). A reservation holds real inventory, so the user
  confirms the exact point first, and `action=cancel` releases a reservation that won't be used.
- **Assign it to an ad set:** `POST <AD_SET_ID>` with the `rf_prediction_id`, in a campaign whose
  `buying_type` is `RESERVED`. The ad set takes its dates, targeting and budget from the prediction,
  so the tool doesn't send `start_time`, `end_time`, `targeting`, `bid_amount`,
  `optimization_goal` or a budget. Assign before the prediction's `expiration_time`; the tool shows
  a prediction as expired once that time has passed. Before the ad set starts, `rf_prediction_id=0`
  detaches the reservation; once it's live, it can't be detached. The user confirms the assignment
  separately from the reservation.
- **Errors:** `613` means the hourly limit for reservation requests was exceeded, so the tool waits
  and retries with backoff. Status codes about the setup, such as the dates, audience or budget,
  need the setup changed, not a retry. If the result of a reserve or assign call is unknown, the
  tool reads the prediction or ad set before trying again, so the same inventory isn't booked
  twice.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Reservation Eligibility

**Description:** Show whether the ad account can use reservation: its `capabilities` include
`CAN_USE_REACH_AND_FREQUENCY`.

```solution-spec
name: Reservation Eligibility
kind: field
display_values:
  - key: eligible
    value_type: BOOLEAN
endpoint: act_<AD_ACCOUNT_ID>?fields=capabilities
fields:
  - capabilities
granularity: One value per ad account.
time_window: Current response.
group_by:
  - ad_account_id
filters:
  - ad_account_id
missing_data: Show eligibility as unknown and block prediction creation when capabilities are unavailable.
example:
  input:
    capabilities:
      - CAN_USE_REACH_AND_FREQUENCY
  expected:
    eligible: true
```

#### Name: Reservation Limits

**Description:** Show the reservation limits for the selected country: whether the country supports
reservation, the minimum reach, the shortest and longest campaign length in days, and how many days
ahead the campaign can end when the prediction is made. `rf_spec` returns each limit per country.

```solution-spec
name: Reservation Limits
kind: metric
display_values:
  - key: country_supported
    value_type: BOOLEAN
  - key: min_reach
    value_type: INTEGER
  - key: min_campaign_duration
    value_type: INTEGER
  - key: max_campaign_duration
    value_type: INTEGER
  - key: max_days_to_finish
    value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>?fields=rf_spec
fields:
  - rf_spec.countries
  - rf_spec.min_reach_limits
  - rf_spec.min_campaign_duration
  - rf_spec.max_campaign_duration
  - rf_spec.max_days_to_finish
formula: No calculation. The country is supported when it's in rf_spec.countries; read each limit for the selected country from its per-country rf_spec object.
unit: People for min_reach; days for min_campaign_duration, max_campaign_duration and max_days_to_finish.
granularity: One set of limits per ad account and country.
time_window: Current response.
group_by:
  - ad_account_id
  - country
filters:
  - ad_account_id
  - country
missing_data: Block prediction creation when the selected country isn't in rf_spec.countries, and show a limit as unavailable when it's missing for that country.
threshold: null
example:
  input:
    country: GB
    countries: [GB]
    min_reach_limits: {GB: 200000}
    min_campaign_duration: {GB: 1}
    max_campaign_duration: {GB: 90}
    max_days_to_finish: {GB: 56}
  expected:
    country_supported: true
    min_reach: 200000
    min_campaign_duration: 1
    max_campaign_duration: 90
    max_days_to_finish: 56
```

#### Name: Ad Account Currency

**Description:** Show the ad account's currency so that every money value on screen carries it.

```solution-spec
name: Ad Account Currency
kind: field
display_values:
  - key: currency
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>?fields=currency
fields:
  - currency
granularity: One currency per ad account.
time_window: Current response.
group_by:
  - ad_account_id
filters:
  - ad_account_id
missing_data: Show money values as unavailable when the account currency is missing.
example:
  input:
    currency: GBP
  expected:
    currency: GBP
```

#### Name: Reservation Prediction Status

**Description:** Show each prediction's Prediction ID (the API's `id` field), its campaign dates
(`campaign_time_start` to `campaign_time_stop`), its status, whether it has expired and its
reservation status. Show `reservation_status` codes in plain English:
0 = Cancelled, 1 = Reserved, 2 = Attached to a campaign.

```solution-spec
name: Reservation Prediction Status
kind: field
display_values:
  - key: prediction_id
    value_type: STRING
  - key: campaign_dates
    value_type: STRING
  - key: outcome
    value_type: STRING
  - key: expiry_status
    value_type: STRING
  - key: reservation_status_label
    value_type: STRING
endpoint: <PREDICTION_ID>
fields:
  - id
  - campaign_time_start
  - campaign_time_stop
  - status
  - expiration_time
  - reservation_status
granularity: One status per reservation prediction.
time_window: Current prediction response.
group_by:
  - ad_account_id
  - prediction_id
  - status
filters:
  - ad_account_id
  - prediction_id
  - status
missing_data: Keep a submitted prediction pending when no terminal status is returned; do not treat it as successful. Show the expiry status as unavailable when expiration_time is not returned.
example:
  input:
    id: prediction-1
    campaign_time_start: 1796083200
    campaign_time_stop: 1798416000
    status: 1
    expiration_time: 1700000000
    reservation_status: 1
  expected:
    prediction_id: prediction-1
    campaign_dates: 2026-12-01 to 2026-12-28
    outcome: SUCCESS
    expiry_status: Expired
    reservation_status_label: Reserved
```

#### Name: Prediction Curve

**Description:** Show each point on a successful prediction's curve: the budget and the reach and
impressions predicted for it, read from `curve_budget_reach`. The budget is returned in cents and
shown in the ad account's currency.

```solution-spec
name: Prediction Curve
kind: metric
display_values:
  - key: prediction_id
    value_type: STRING
  - key: budget
    value_type: INTEGER
    format:
      style: currency
      source_units: minor
  - key: reach
    value_type: INTEGER
  - key: impression
    value_type: INTEGER
endpoint: <PREDICTION_ID>
fields:
  - frequency_distribution_map_agg
  - curve_budget_reach
formula: No calculation. Each curve point is the budget, reach and impression at the same index of the curve_budget_reach arrays.
unit: Budget in ad-account currency (returned in cents); reach in people; impressions.
granularity: One returned curve point per prediction and curve dimension.
time_window: The prediction's campaign dates (campaign_time_start to campaign_time_stop).
group_by:
  - prediction_id
  - budget
  - reach
  - frequency
filters:
  - ad_account_id
  - prediction_id
missing_data: Show the curve as unavailable until the prediction succeeds; preserve omitted points as gaps.
threshold: null
example:
  input:
    prediction_id: prediction-1
    budget: 100000
    reach: 400000
    impression: 1200000
  expected:
    prediction_id: prediction-1
    budget: 100000
    reach: 400000
    impression: 1200000
```

#### Name: Cost per Thousand Predicted Reach

**Description:** Show what it costs to reach a thousand people at each point on the prediction
curve: the point's budget divided by its predicted reach, times 1,000, in the ad account's
currency.

```solution-spec
name: Cost per Thousand Predicted Reach
kind: metric
value_type: FLOAT
endpoint: <PREDICTION_ID>
fields:
  - curve_budget_reach.budget[]
  - curve_budget_reach.reach[]
formula: Divide budget by predicted reach, multiply by 1000, then divide by 100 to turn cents into currency, for each returned curve point. Keep currency contexts separate.
unit: Ad-account currency per thousand predicted people reached.
granularity: One value per prediction curve point.
time_window: The prediction's campaign dates (campaign_time_start to campaign_time_stop).
group_by:
  - prediction_id
  - budget
  - reach
filters:
  - ad_account_id
  - prediction_id
missing_data: Show unavailable when budget or reach is absent or reach is zero.
threshold: null
example:
  input:
    budget: 100000
    reach: 400000
  expected: 2.5
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Prediction Status

Show each reservation prediction with its status and, if it failed, what that status code means.
Predictions can take time, so this shows when the curve is ready. Each prediction also shows
Expired once the current time passes its expiration_time, and its reservation status in plain
English.

```solution-spec
name: Prediction Status
kind: widget
type: status_list
fields:
  - Reservation Prediction Status
group_by:
  - prediction_id
  - status
accessible_name: Reservation prediction status and the meaning of its status code
```

#### Budget and Reach Curve

A line chart of predicted reach against budget for the chosen reservation set-up. Each point is a
budget the prediction returned; the curve shows how reach grows as budget increases.

```solution-spec
name: Budget and Reach Curve
kind: widget
type: line
metrics:
  - Prediction Curve
fields:
  - Ad Account Currency
group_by:
  - budget
  - reach
accessible_name: Predicted reach by budget for the selected reservation setup
```

#### Prediction Cost Efficiency

A line chart of the cost per thousand people reached at each budget point on the prediction curve.
Where the line rises, extra budget buys reach less efficiently.

```solution-spec
name: Prediction Cost Efficiency
kind: widget
type: line
metrics:
  - Cost per Thousand Predicted Reach
fields:
  - Ad Account Currency
group_by:
  - budget
  - reach
accessible_name: Cost per thousand predicted people reached across prediction points
```

#### Prediction Inputs

The form for new predictions: the campaign dates, the audience, the objective, the frequency cap,
and either a reach to predict the budget for or a budget to predict the reach for. It's checked
against the country's limits before **Create predictions** sends it.

```solution-spec
name: Prediction Inputs
kind: widget
type: form
inputs:
  - Campaign dates
  - Audience
  - Objective
  - Frequency cap
  - Reach or budget
submit: Create predictions
accessible_name: Set up reach and frequency predictions
```

### User interface

This section specifies how the mock-up user interface combines prediction setup, comparison,
reservation, assignment, filters and states.

#### Mock-up requirements

Prediction setup filters by ad account, country and campaign dates, and shows whether the ad account
can use reservation and the selected country's limits before creation. Processing keeps pending and
failed predictions separate; only successful predictions enter the curve comparison and allow
selection of an exact point.

Reservation confirmation shows the selected prediction, budget, reach and impression values, with
money in the ad account's currency. Ad-set assignment is a second confirmation and shows each
prediction's expiry status (Expired once the current time passes expiration_time) and its
reservation status in plain English; detachment is an explicit action of its own.

Ineligible, pending, failed, rate-limited, missing-permission and missing-asset states identify the
required correction. An uncertain reservation or assignment is reconciled and never retried
automatically.

```solution-spec
name: Reservation Planner
kind: interface
solution: reservation-planner
journey:
  - screen: Prediction setup
    includes:
      - Reservation Eligibility
      - Reservation Limits
      - Prediction Inputs
    actions:
      - Create predictions
  - screen: Prediction processing
    includes:
      - Prediction Status
  - screen: Compare predictions
    includes:
      - Budget and Reach Curve
      - Prediction Cost Efficiency
    actions:
      - Select curve point
  - screen: Reservation confirmation
    includes:
      - Selected prediction budget reach and impression
    actions:
      - Confirm reservation
      - Cancel
  - screen: Ad-set assignment
    includes:
      - Prediction Status
    actions:
      - Confirm assignment
      - Detach prediction
widgets:
  - Prediction Status
  - Budget and Reach Curve
  - Prediction Cost Efficiency
  - Prediction Inputs
filters:
  - Ad account
  - Country
  - Prediction status
  - Campaign dates
states:
  - state: Ineligible account
    response: Explain the missing capability or applicable account restriction
  - state: Prediction pending
    response: Continue polling with backoff
  - state: Prediction failed
    response: Decode the documented status and return to editable inputs
  - state: Missing app permission
    response: Identify the permission required for the requested read or write
  - state: Missing asset access
    response: Distinguish ad-account and ad-set access from app permission
  - state: Rate limited
    response: Back off on error 613
  - state: Prediction expired
    response: Show Expired from expiration_time and never assign an ad set silently
  - state: Non-retriable or uncertain write
    response: Explain the outcome without repeating reservation or assignment
```
