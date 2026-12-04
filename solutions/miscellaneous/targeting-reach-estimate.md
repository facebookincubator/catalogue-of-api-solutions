## Targeting & Reach Estimate

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** An audience tool to start from a saved audience made in Ads Manager or from
scratch, search targeting options, build targeting specifications (including custom audiences by
ID), estimate their reach, save the specifications with their estimates, and launch a chosen one to
the ad account as a paused ad set or open Ads Manager to launch it there.

**Strategic opportunity:** Enables scaled targeting (alignment across channels), reduction in repetitive tasks.

**KPIs:** increase in campaign performance, time saved.

**References:**
| Reference | What it does |
| --- | --- |
| [Targeting Search API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/targeting-search) | Retrieve targeting details for a search query. |
| [Detailed Targeting API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/detailed-targeting) | Search multiple targeting types in a single request and get suggestions. |
| [Reach Estimate API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/guides/reach-estimate) | Return an estimated reach count for a targeting specification. |
| [Saved Audience API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account/saved_audiences) | Read the ad account's saved audiences and their targeting (reading only). |
| [Advanced Targeting](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/advanced-targeting) | Include or exclude custom audiences by ID in a targeting specification. |
| [Ad Set API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign) | Create a paused ad set with a saved targeting specification. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section explains how the tool searches, estimates, saves and launches targeting
specifications. The sections below define the exact fields, calculations, widgets and
interface behaviour.

- **Saved audiences can be read, not created:** Ads Manager can save an audience, but the Marketing
  API can't. The Saved Audience reference says creating, updating and deleting a saved audience
  aren't possible, and the ad account's `saved_audiences` edge can only be read. So the tool reads
  the saved audiences made in Ads Manager as starting points, keeps the specifications the user
  saves in the tool, and puts a specification into the ad account by launching it as an ad set.
- **Start from a saved audience (optional):**
  `GET act_<AD_ACCOUNT_ID>/saved_audiences?fields=id,name,targeting,approximate_count_lower_bound,approximate_count_upper_bound,time_created`
  lists the ad account's saved audiences with their full targeting specification (`targeting`) and
  size range. The user loads one into the tool and adjusts it, or starts from scratch.
- **Search for targeting options:** the user types into a search box, which is sent as `q`. Use
  `/search` with one `type` per request (for example `adinterest`, or `adgeolocation` with
  `location_types`), or the ad-account-scoped `act_<AD_ACCOUNT_ID>/targetingsearch` and
  `act_<AD_ACCOUNT_ID>/targetingsuggestions`. Store each option's returned ID (or `key` for
  locations) in the specification, not its name, because names can change.
- **Add custom audiences by ID:** a targeting specification can include up to 500 custom
  audiences in `custom_audiences` and exclude up to 500 in `excluded_custom_audiences`, given as
  IDs, for example `[{"id": 123}]`. The user picks them from the ad account's custom audiences
  (`act_<AD_ACCOUNT_ID>/customaudiences?fields=id,name`), including those made with
  [Audience Uploader](audience-uploader.md), or pastes their IDs.
- **Estimate the reach:** `act_<AD_ACCOUNT_ID>/reachestimate` with the specification as
  `targeting_spec` (countries are required) returns `users_lower_bound` and `users_upper_bound`.
  Don't show an estimate until `estimate_ready` is true. A `-1`
  means the API can't give an estimate for this audience (for example a lookalike or some custom
  audiences); show it as unavailable, not as a number or an empty audience.
- **Save specifications in the tool:** the tool keeps the specifications the user saves, each
  with a name, the saved audience it started from (if any) and the estimate it got, so the user can
  try variations and compare them. These aren't saved audiences in the ad account, because the API
  can't create them. Each saved specification has a status: Draft until it has a ready estimate,
  Estimated once it has one, and Launched once an ad set has been created from it.
- **Launch to the ad account:** after the user confirms, `POST act_<AD_ACCOUNT_ID>/adsets`
  creates an ad set with the saved specification as `targeting`, a `name`, the chosen
  `campaign_id`, `status=PAUSED`, and the other settings the ad set needs (such as
  `optimization_goal`, `billing_event` and a budget). The response returns the new ad set's `id`.
  It stays paused for review in Ads Manager. The tool stores the ad set ID with the specification,
  marks it Launched and shows a link that opens the ad set in Ads Manager, built from the ad
  account, campaign and ad set IDs (see
  [CONVENTIONS.md](../../CONVENTIONS.md#ads-manager-links)). Launching needs
  `ads_management`; searching and estimating need `ads_read`.
- **Or launch in Ads Manager:** instead of launching through the API, the user can open Ads Manager
  and set up the ad set there, using the specification's contents (countries, ages, targeting
  options and custom audiences) shown in the tool. The tool doesn't learn about an ad set made this
  way, so the specification stays Estimated.
- **Access and errors:** tell an accessible empty search apart from missing account access. Retry
  temporary failures with a delay, but correct an invalid targeting combination before trying
  again, and check the ad account's ad sets before repeating a launch whose result is unknown.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Saved Audience

**Description:** Show the ad account's saved audiences made in Ads Manager, by name, with when each
was created and the targeting specification it holds, so the user can load one as a starting point.

```solution-spec
name: Saved Audience
kind: field
display_values:
  - key: id
    value_type: STRING
  - key: name
    value_type: STRING
  - key: created
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/saved_audiences?fields=id,name,targeting,time_created
fields:
  - data[].id
  - data[].name
  - data[].targeting
  - data[].time_created
granularity: One row per saved audience in the ad account.
time_window: Current response.
group_by:
  - ad_account_id
  - id
filters:
  - ad_account_id
  - name
missing_data: Show no saved audiences when the account has none; the user can still start from scratch.
example:
  input:
    id: "120200000008001"
    name: UK 25-44 sports fans
    time_created: 2026-10-12T09:30:00+0000
  expected:
    id: "120200000008001"
    name: UK 25-44 sports fans
    created: 2026-10-12
```

#### Name: Saved Audience Size

**Description:** Show the size range the API returns for each saved audience.

```solution-spec
name: Saved Audience Size
kind: metric
display_values:
  - key: approximate_count_lower_bound
    value_type: INTEGER
  - key: approximate_count_upper_bound
    value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/saved_audiences?fields=approximate_count_lower_bound,approximate_count_upper_bound
fields:
  - data[].approximate_count_lower_bound
  - data[].approximate_count_upper_bound
formula: Use as returned.
unit: People.
granularity: One range per saved audience.
time_window: Current response.
group_by:
  - id
filters:
  - ad_account_id
missing_data: Show unavailable when a bound is missing; do not replace it with zero.
threshold: null
example:
  input:
    approximate_count_lower_bound: 1200000
    approximate_count_upper_bound: 1400000
  expected:
    approximate_count_lower_bound: 1200000
    approximate_count_upper_bound: 1400000
```

#### Name: Targeting Option

```solution-spec
name: Targeting Option
kind: field
display_values:
  - key: id
    value_type: STRING
  - key: name
    value_type: STRING
endpoint: /search; act_<AD_ACCOUNT_ID>/targetingsearch; act_<AD_ACCOUNT_ID>/targetingsuggestions
fields:
  - id
  - key
  - name
  - type
  - path
granularity: One returned targeting option.
time_window: Current search response.
group_by:
  - type
  - id
  - key
filters:
  - ad_account_id
  - query
  - type
  - location_types
missing_data: Omit unavailable options and distinguish an accessible empty search from an access failure.
example:
  input:
    id: interest-1
    name: Synthetic interest
  expected:
    id: interest-1
    name: Synthetic interest
```

#### Name: Targeting Option Audience Size

**Description:** Show the lower and upper audience size bounds returned for each targeting option.

```solution-spec
name: Targeting Option Audience Size
kind: metric
display_values:
  - key: audience_size_lower_bound
    value_type: INTEGER
  - key: audience_size_upper_bound
    value_type: INTEGER
endpoint: /search; act_<AD_ACCOUNT_ID>/targetingsearch; act_<AD_ACCOUNT_ID>/targetingsuggestions
fields:
  - audience_size_lower_bound
  - audience_size_upper_bound
formula: No calculation. Show each bound as returned.
unit: People.
granularity: One pair of bounds per returned targeting option.
time_window: Current search response.
group_by:
  - type
  - id
filters:
  - ad_account_id
  - query
  - type
  - location_types
missing_data: Show unavailable when a bound is missing; do not replace it with zero.
threshold: null
example:
  input:
    audience_size_lower_bound: 100000
    audience_size_upper_bound: 140000
  expected:
    audience_size_lower_bound: 100000
    audience_size_upper_bound: 140000
```

#### Name: Custom Audience Options

**Description:** Show the ad account's custom audiences by name and ID, so the user can include or
exclude them in a targeting specification.

```solution-spec
name: Custom Audience Options
kind: field
display_values:
  - key: id
    value_type: STRING
  - key: name
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/customaudiences?fields=id,name
fields:
  - data[].id
  - data[].name
granularity: One row per custom audience in the ad account.
time_window: Current response.
group_by:
  - ad_account_id
  - id
filters:
  - ad_account_id
  - name
missing_data: Show no custom audiences when the account has none, and keep a pasted ID that isn't in the list marked as not found.
example:
  input:
    id: "120200000009001"
    name: Loyalty members
  expected:
    id: "120200000009001"
    name: Loyalty members
```

#### Name: Targeting Specification

**Description:** Show what each targeting specification contains: its countries, ages, the
targeting option IDs it uses, and the custom audiences it includes and excludes.

```solution-spec
name: Targeting Specification
kind: field
display_values:
  - key: specification_name
    value_type: STRING
  - key: countries
    value_type: STRING
  - key: ages
    value_type: STRING
  - key: targeting_options
    value_type: STRING
  - key: included_custom_audiences
    value_type: STRING
  - key: excluded_custom_audiences
    value_type: STRING
endpoint: the targeting specification the tool builds and sends as targeting_spec (estimates) or targeting (launch)
fields:
  - geo_locations.countries
  - age_min
  - age_max
  - flexible_spec[].interests[].id
  - custom_audiences[].id
  - excluded_custom_audiences[].id
granularity: One row per targeting specification.
time_window: Current specification.
group_by:
  - targeting_specification
filters:
  - ad_account_id
missing_data: Show an empty part of the specification as none, not as an error.
example:
  input:
    specification_name: UK loyalty lookalike test
    geo_locations: {countries: [GB]}
    age_min: 25
    age_max: 44
    flexible_spec: [{interests: [{id: "6003139266461"}]}]
    custom_audiences: [{id: "120200000009001"}]
    excluded_custom_audiences: [{id: "120200000009003"}]
  expected:
    specification_name: UK loyalty lookalike test
    countries: GB
    ages: 25-44
    targeting_options: "6003139266461"
    included_custom_audiences: "120200000009001"
    excluded_custom_audiences: "120200000009003"
```

#### Name: Saved Targeting Specification

**Description:** Show the specifications the user saved in the tool, each with its name, the saved
audience it started from (if any) and when it was saved. Their estimates are in Estimated Audience
Size and their status is in Audience Status.

```solution-spec
name: Saved Targeting Specification
kind: field
display_values:
  - key: specification_name
    value_type: STRING
  - key: started_from
    value_type: STRING
  - key: saved
    value_type: STRING
endpoint: the tool's saved targeting specifications (the API can't create saved audiences)
fields:
  - specification_name
  - started_from_saved_audience_id
  - saved_time
granularity: One row per saved specification.
time_window: Saved specifications.
group_by:
  - targeting_specification
filters:
  - ad_account_id
missing_data: Show Scratch when the specification didn't start from a saved audience.
example:
  input:
    specification_name: UK loyalty lookalike test
    started_from_saved_audience_id: "120200000008001"
    saved_time: 2026-11-16 10:00
  expected:
    specification_name: UK loyalty lookalike test
    started_from: UK 25-44 sports fans
    saved: 2026-11-16 10:00
```

#### Name: Reach Estimate Response

**Description:** Show whether each estimate is ready: pending while `estimate_ready` is false, ready
once it's true, and unavailable when the API returns `-1` because it can't give an estimate for
this audience.

```solution-spec
name: Reach Estimate Response
kind: field
display_values:
  - key: state
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/reachestimate
fields:
  - estimate_ready
granularity: One response per ad account and targeting specification.
time_window: Current estimate response.
group_by:
  - ad_account_id
  - targeting_specification
filters:
  - ad_account_id
  - targeting_specification
  - optimize_for
missing_data: Keep an estimate pending when estimate_ready is false, and explain a -1 value as an estimate the API can't give for this audience (for example a lookalike or some custom audiences).
example:
  input:
    estimate_ready: true
  expected:
    state: ready
```

#### Name: Estimated Audience Size

**Description:** Show the audience size range each reach estimate returns: `users_lower_bound` and
`users_upper_bound`.

```solution-spec
name: Estimated Audience Size
kind: metric
display_values:
  - key: users_lower_bound
    value_type: INTEGER
  - key: users_upper_bound
    value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/reachestimate
fields:
  - users_lower_bound
  - users_upper_bound
formula: No calculation. Show each bound as returned.
unit: People.
granularity: One range per ad account and targeting specification.
time_window: Current estimate response.
group_by:
  - ad_account_id
  - targeting_specification
filters:
  - ad_account_id
  - targeting_specification
  - optimize_for
missing_data: Show unavailable while estimate_ready is false; show a -1 value as unavailable, not as a number.
threshold: null
example:
  input:
    users_lower_bound: 110000
    users_upper_bound: 130000
  expected:
    users_lower_bound: 110000
    users_upper_bound: 130000
```

#### Name: Audience Status

**Description:** Show each saved specification's status: Draft (saved without a ready estimate),
Estimated (it has a ready estimate) or Launched (an ad set was created from it through the API).
Once it's launched, also show the ad set ID and a link that opens the ad set in Ads Manager, where
it stays paused until the user turns it on.

```solution-spec
name: Audience Status
kind: field
display_values:
  - key: specification_name
    value_type: STRING
  - key: audience_status
    value_type: STRING
  - key: ad_set_id
    value_type: STRING
  - key: ads_manager_link
    value_type: STRING
endpoint: the tool's saved targeting specifications, the estimate response (estimate_ready) and act_<AD_ACCOUNT_ID>/adsets (POST response)
fields:
  - specification_name
  - estimate_ready
  - id
granularity: One row per saved specification.
time_window: Saved specifications and the latest launch.
group_by:
  - targeting_specification
filters:
  - ad_account_id
  - audience_status
missing_data: Show no ad set ID or link until the specification is Launched. When a launch result is unknown, show the status as unknown and check the ad account's ad sets before offering to launch again.
example:
  input:
    specification_name: UK loyalty lookalike test
    estimate_ready: true
    id: "120200000004001"
  expected:
    specification_name: UK loyalty lookalike test
    audience_status: Launched
    ad_set_id: "120200000004001"
    ads_manager_link: Open ad set 120200000004001 in Ads Manager
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Saved Audiences

A table of the ad account's saved audiences made in Ads Manager: each one's name, size range and
creation date, with a Load button that copies its targeting into a new specification in the tool.

```solution-spec
name: Saved Audiences
kind: widget
type: table
fields:
  - Saved Audience
metrics:
  - Saved Audience Size
group_by:
  - id
accessible_name: Saved audiences from Ads Manager with their size range, ready to load as a starting point
```

#### Targeting Search Results

The search box sends the text the user types as `q`. List the targeting options it returns, with
each option's ID, type and the lower and upper audience size bounds returned. The ID is what's used
when building a targeting specification.

```solution-spec
name: Targeting Search Results
kind: widget
type: table
fields:
  - Targeting Option
metrics:
  - Targeting Option Audience Size
group_by:
  - type
  - id
  - key
accessible_name: Targeting options with stable identifiers and returned audience bounds
```

#### Custom Audiences

A searchable list of the ad account's custom audiences by name and ID, each with Include and
Exclude buttons that add it to the targeting specification. The user can also paste audience IDs.

```solution-spec
name: Custom Audiences
kind: widget
type: table
fields:
  - Custom Audience Options
group_by:
  - id
accessible_name: Custom audiences in the ad account that can be included or excluded by ID
```

#### Reach Estimate Detail

Show the reach estimate returned for each targeting specification the user built, per
ad account. Use it to compare audience set-ups before creating ads.

```solution-spec
name: Reach Estimate Detail
kind: widget
type: table
fields:
  - Reach Estimate Response
metrics:
  - Estimated Audience Size
group_by:
  - ad_account_id
  - targeting_specification
accessible_name: Reach estimate response for each targeting specification
```

#### Saved Specifications

A table of the specifications saved in the tool: each one's name, the saved audience it started
from, what it contains (countries, ages, targeting options, and included and excluded custom
audiences), its estimated audience size range, when it was saved and its status (Draft, Estimated
or Launched), with **Launch** and **Open in Ads Manager** buttons on each row.

```solution-spec
name: Saved Specifications
kind: widget
type: table
fields:
  - Saved Targeting Specification
  - Targeting Specification
  - Audience Status
metrics:
  - Estimated Audience Size
group_by:
  - targeting_specification
accessible_name: Saved targeting specifications with their contents, estimated audience size and status
```

#### Launch Status

Each saved specification with its status (Draft, Estimated or Launched) and, once launched, the
ad set ID and a link that opens the paused ad set in Ads Manager.

```solution-spec
name: Launch Status
kind: widget
type: status_list
fields:
  - Audience Status
group_by:
  - targeting_specification
accessible_name: Each saved specification's status, with the ad set ID and Ads Manager link once launched
```

#### Targeting Search Form

The search form: a text box sent as `q`, a targeting type and, for locations, a location type.

```solution-spec
name: Targeting Search Form
kind: widget
type: form
inputs:
  - Search query
  - Targeting type
  - Location type
submit: Search
accessible_name: Search for targeting options
```

#### Targeting Specification Form

The form for the specification's countries and ages, and the name it's saved under.

```solution-spec
name: Targeting Specification Form
kind: widget
type: form
inputs:
  - Countries
  - Minimum age
  - Maximum age
  - Specification name
submit: Save specification
accessible_name: Set countries and ages and save the specification
```

### User interface

This section specifies how the mock-up user interface combines targeting search, specification
review, estimate results, filters and states.

#### Mock-up requirements

The tool is a place to try out targeting. It opens on **saved audiences**: the Saved Audiences table
of audiences made in Ads Manager, where the user loads one as a starting point or starts from
scratch. The screen says that saved audiences can be read but not created through the API, so
specifications are saved in the tool and launched as ad sets. On the **targeting search** screen, a
text box sends the user's query (`q`) with a type selector and, for locations, a location type;
results can be added to the specification by ID. On the **targeting specification** screen, the user
sets countries and ages, sees the options added from search, and includes or excludes custom
audiences from the Custom Audiences list or by pasting IDs. They request a reach estimate, which
stays pending until ready, and save the specification with a name and its estimate. An unavailable
`-1` estimate is explained as one the API can't give for this audience rather than plotted.

The flow is: load a saved audience (or start from scratch), amend it, estimate its reach, then
launch it. The **saved specifications** screen compares the saved specifications, their estimates
and their status (Draft, Estimated or Launched). For each one the user can either **Launch**, which
asks them to pick a campaign, confirms that a paused ad set will be created with that targeting
through the API and then shows Launch Status with the ad set ID and a link to the ad set in Ads
Manager; or **Open in Ads Manager**, which opens Ads Manager with the specification's contents shown
alongside so the user can set up the ad set there. Nothing is created through the API until the user
confirms.

No-results, pending, unavailable, missing-permission and missing-asset states are distinct. Errors
keep the specification and offer a retry only for an unchanged request that is safe to repeat.

```solution-spec
name: Targeting and Reach Estimate
kind: interface
solution: targeting-reach-estimate
journey:
  - screen: Saved audiences
    includes:
      - Saved Audiences
    actions:
      - Load saved audience
      - Start from scratch
  - screen: Targeting search
    includes:
      - Targeting Search Form
      - Targeting Search Results
    actions:
      - Search
      - Add option to targeting specification
      - Request suggestions
  - screen: Targeting specification
    includes:
      - Targeting Specification Form
      - Custom Audiences
      - Reach Estimate Detail
    actions:
      - Include custom audience
      - Exclude custom audience
      - Paste custom audience IDs
      - Request reach estimate
      - Save specification
  - screen: Saved specifications
    includes:
      - Saved Specifications
      - Launch Status
    actions:
      - Open specification
      - Launch to ad account
      - Confirm launch
      - Open in Ads Manager
widgets:
  - Saved Audiences
  - Targeting Search Results
  - Custom Audiences
  - Reach Estimate Detail
  - Saved Specifications
  - Launch Status
  - Targeting Search Form
  - Targeting Specification Form
filters:
  - Ad account
  - Search query
  - Targeting type
  - Location type
states:
  - state: Loading or estimate pending
    response: Preserve the targeting specification until estimate_ready is true
  - state: No search results
    response: Explain that no targeting option matched the query
  - state: Unavailable estimate
    response: Explain that the API can't give an estimate for this audience (a -1 value)
  - state: Launch awaiting confirmation
    response: Name the campaign and targeting, say the ad set will be created paused, and make no write until the user confirms
  - state: Missing app permission
    response: Identify the permission required (ads_read to search and estimate, ads_management to launch)
  - state: Missing asset access
    response: Distinguish inaccessible ad accounts from app permission
  - state: Error
    response: Preserve the targeting specification and offer a safe retry when appropriate
```
