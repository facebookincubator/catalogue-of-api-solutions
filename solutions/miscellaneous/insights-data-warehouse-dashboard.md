## Insights Data Warehouse & Dashboard

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A reporting tracker that runs Insights reports across advertisers, tracks
each report run, and loads the results into the agency's or advertiser's own data warehouse, for
centralised reporting and benchmarking there.

**Strategic opportunity:** Reduction in repetitive tasks, enablement of quick analysis.

**KPIs:** time saved.

**References:**
| Reference | What it does |
| --- | --- |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Read campaign performance data. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section explains how the tool runs Insights reports and what to watch for in the data. The
sections below define the exact fields, calculations, widgets and interface behaviour.

- **Start a report run:** `POST <AD_OBJECT>/insights` with the `fields` (the metrics, such as
  `spend` and `impressions`), the `level`, any `breakdowns` and the `time_range`. It returns a
  `report_run_id`. Report runs suit large reports; narrow ones can be read directly with
  `GET <AD_OBJECT>/insights`. Check that the breakdowns can be combined before sending.
- **Record what was requested:** the report run returns details of the job (`id`, `account_id`,
  `time_ref`, `time_completed`, `async_status` and `async_percent_completion`), not what it asked
  for. So the tool records the fields, breakdowns, level and date range it sent with each report
  run ID, which lets the tracker show what each run requested.
- **Track the run:** read `<AD_REPORT_RUN_ID>` until `async_status` is `Job Completed` and
  `async_percent_completion` is `100`. The other statuses are `Job Not Started`, `Job Started`,
  `Job Running`, `Job Failed` and `Job Skipped` (the job expired). A failed run returns
  `error_code` and `error_message`. A report run ID expires after 30 days, so it isn't kept for
  long-term use.
- **Fetch the results:** read `<AD_REPORT_RUN_ID>/insights` and follow the paging cursors until
  there are no more pages. A partial result stays marked as partial; missing rows and dimensions
  aren't filled with zero.
- **Load into the warehouse:** the tool writes each completed run's rows to the destination table
  in the connected warehouse, and records when the load happened and how many rows it wrote. How
  the warehouse is connected (for example BigQuery, Snowflake or Redshift, and how credentials are
  stored) is deliberately left open: it depends on the agency's or advertiser's own tech stack.
  The connection is the tool's own set-up, not part of the Meta API.
- **Spend takes 24 hours to finalise:** `spend` for the most recent 24 hours can still change, so
  the tool marks it as provisional in the warehouse and refreshes it in a later run.
- **Reach and frequency only hold for the dimensions pulled with them:** `reach` counts unique
  people, so it's only correct for the exact level and breakdowns it was requested with, and the
  same goes for `frequency`. Reach can't be added up across rows, days or breakdowns; to get it for
  a different grouping, request it again with that grouping.
- **Access:** read only the ad accounts and objects the user can see, keep each advertiser's data
  separate, and tell a missing permission apart from a report that returned no rows.
- **Errors and limits:** watch the Insights usage headers, queue work across accounts and back off
  near a limit. Retry temporary failures with a delay; correct an invalid request before trying
  again. Starting a report run only creates a report; it never changes advertising objects.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Insights Report Run

**Description:** Show each report run by its Report Run ID, with its ad account, status, start and
completion times, and any error. The Report Run ID is `report_run_id` in the POST response and `id`
on the report run.

```solution-spec
name: Insights Report Run
kind: field
display_values:
  - key: report_run_id
    value_type: STRING
  - key: account_id
    value_type: STRING
  - key: status
    value_type: STRING
  - key: started
    value_type: STRING
  - key: completed
    value_type: STRING
  - key: error
    value_type: STRING
endpoint: <AD_OBJECT>/insights (POST returns report_run_id); <AD_REPORT_RUN_ID>
fields:
  - id
  - account_id
  - time_ref
  - time_completed
  - async_status
  - error_code
  - error_message
granularity: One row per report run.
time_window: The report run's lifetime (report run IDs expire after 30 days).
group_by:
  - account_id
  - report_run_id
filters:
  - ad_account_id
  - async_status
missing_data: Show no completion time until the run completes, no error unless it failed, and unavailable after the report run ID expires.
example:
  input:
    id: report-1
    account_id: account-1
    time_ref: 1790812800
    time_completed: 1790812920
    async_status: Job Completed
  expected:
    report_run_id: report-1
    account_id: account-1
    status: Job Completed
    started: 2026-10-01 00:00
    completed: 2026-10-01 00:02
    error: ""
```

#### Name: Report Run Completion

**Description:** Show how far each report run has got, as a percentage.

```solution-spec
name: Report Run Completion
kind: metric
value_type: INTEGER
endpoint: <AD_REPORT_RUN_ID>
fields:
  - async_percent_completion
formula: Use as returned.
unit: Percentage.
granularity: One value per report run.
time_window: The report run's lifetime.
group_by:
  - report_run_id
filters:
  - ad_account_id
  - async_status
missing_data: Show unavailable when the report run can't be read or has expired.
threshold: null
example:
  input:
    async_percent_completion: 45
  expected: 45
```

#### Name: Report Run Request

**Description:** Show what each report run asked for: its fields (the metrics), breakdowns, level
and date range. The report run doesn't return these, so the tool records the request it sent with
each Report Run ID.

```solution-spec
name: Report Run Request
kind: field
display_values:
  - key: report_run_id
    value_type: STRING
  - key: fields_requested
    value_type: STRING
  - key: breakdowns
    value_type: STRING
  - key: level
    value_type: STRING
  - key: date_range
    value_type: STRING
endpoint: the request the tool sent to <AD_OBJECT>/insights (POST), recorded with the report run ID
fields:
  - fields (request parameter)
  - breakdowns (request parameter)
  - level (request parameter)
  - time_range (request parameter)
granularity: One request per report run.
time_window: The report run's lifetime.
group_by:
  - report_run_id
filters:
  - ad_account_id
missing_data: Show the request as unavailable if the tool has no record of it.
example:
  input:
    report_run_id: report-1
    fields: [spend, impressions]
    breakdowns: [publisher_platform]
    level: campaign
    time_range: {since: 2026-09-01, until: 2026-09-30}
  expected:
    report_run_id: report-1
    fields_requested: spend, impressions
    breakdowns: publisher_platform
    level: campaign
    date_range: 2026-09-01 to 2026-09-30
```

#### Name: Insights Dimensions

**Description:** Show the IDs, dates, currency and breakdowns of each Insights row that is loaded
into the warehouse. This is a data
warehouse, so the breakdowns depend on what the user picks; `publisher_platform`, `age`, `gender`
and `country` are examples.

```solution-spec
name: Insights Dimensions
kind: field
display_values:
  - key: account_id
    value_type: STRING
  - key: campaign_id
    value_type: STRING
  - key: publisher_platform
    value_type: STRING
endpoint: <AD_OBJECT>/insights; <AD_REPORT_RUN_ID>/insights
fields:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
  - date_start
  - date_stop
  - account_currency
  - publisher_platform (example breakdown; the user picks the breakdowns)
  - age (example breakdown)
  - gender (example breakdown)
  - country (example breakdown)
granularity: One Insights row at the requested level time increment and valid breakdown combination.
time_window: Requested date preset or time range.
group_by:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
  - date_start
filters:
  - ad_account_id
  - level
  - date range
missing_data: Preserve missing dimensions and mark partial pages; do not replace unavailable rows with zero.
example:
  input:
    account_id: account-1
    campaign_id: campaign-1
    date_start: 2026-09-01
    publisher_platform: facebook
  expected:
    account_id: account-1
    campaign_id: campaign-1
    publisher_platform: facebook
```

#### Name: Warehouse Connection

**Description:** Show the warehouse the tool loads into: the connection's name, the type of
warehouse, its destination table, whether it's connected and when it was last tested. This is the
tool's own set-up, not data from the Meta API.

```solution-spec
name: Warehouse Connection
kind: field
display_values:
  - key: connection_name
    value_type: STRING
  - key: warehouse_type
    value_type: STRING
  - key: destination_table
    value_type: STRING
  - key: connection_status
    value_type: STRING
  - key: last_tested
    value_type: STRING
endpoint: the tool's warehouse connection settings (not the Meta API)
fields:
  - connection_name
  - warehouse_type
  - destination_table
  - connection_status
  - last_tested
granularity: One row per warehouse connection.
time_window: Current connection.
group_by:
  - connection_name
filters: []
missing_data: Show Not connected when no warehouse is set up, and block loading until one is.
example:
  input:
    connection_name: Agency warehouse
    warehouse_type: BigQuery
    destination_table: meta_insights.daily_campaigns
    connection_status: Connected
    last_tested: 2026-11-16 09:00
  expected:
    connection_name: Agency warehouse
    warehouse_type: BigQuery
    destination_table: meta_insights.daily_campaigns
    connection_status: Connected
    last_tested: 2026-11-16 09:00
```

#### Name: Warehouse Load

**Description:** For each report run, whether its results have been loaded into the warehouse
(Loaded, Failed or Not loaded) and when.

```solution-spec
name: Warehouse Load
kind: field
display_values:
  - key: report_run_id
    value_type: STRING
  - key: load_status
    value_type: STRING
  - key: loaded_at
    value_type: STRING
endpoint: the tool's load of <AD_REPORT_RUN_ID>/insights rows into the connected warehouse
fields:
  - report_run_id
  - load_status
  - loaded_at
granularity: One load per report run.
time_window: The report run's lifetime.
group_by:
  - report_run_id
filters:
  - ad_account_id
  - load_status
missing_data: Show Not loaded until a completed run's rows have been written; a run that isn't complete can't be loaded.
example:
  input:
    report_run_id: report-1
    load_status: Loaded
    loaded_at: 2026-10-01 00:05
  expected:
    report_run_id: report-1
    load_status: Loaded
    loaded_at: 2026-10-01 00:05
```

#### Name: Rows Loaded

**Description:** The number of rows from each report run's results written to the warehouse.

```solution-spec
name: Rows Loaded
kind: metric
value_type: INTEGER
endpoint: the tool's load of <AD_REPORT_RUN_ID>/insights rows into the connected warehouse
fields:
  - rows_loaded
formula: Count the rows from <AD_REPORT_RUN_ID>/insights, across all pages, that were written to the destination table.
unit: Rows.
granularity: One value per report run.
time_window: The report run's lifetime.
group_by:
  - report_run_id
filters:
  - ad_account_id
missing_data: Show unavailable until the load finishes, and mark the count partial when pagination was incomplete.
threshold: null
example:
  input:
    rows_loaded: 2
  expected: 2
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Report Run Tracker

A table of report runs, like a reporting tracker: each run's Report Run ID, ad account, status,
completion percentage, start and completion times, any error, what it requested (its fields,
breakdowns, level and date range), and whether its results have been loaded into the warehouse,
with the rows loaded. Users can filter by ad account and status, and open a run to see its details.

```solution-spec
name: Report Run Tracker
kind: widget
type: table
fields:
  - Insights Report Run
  - Report Run Request
  - Warehouse Load
metrics:
  - Report Run Completion
  - Rows Loaded
group_by:
  - account_id
  - report_run_id
accessible_name: Report runs with their status, completion, timing, errors, what each one requested and its warehouse load
```

#### Report Run Progress

For the report run the user selects, a doughnut showing its completion percentage, labelled with its
status, so it's easy to see how far a running report has got.

```solution-spec
name: Report Run Progress
kind: widget
type: doughnut
metrics:
  - Report Run Completion
fields:
  - Insights Report Run
group_by:
  - report_run_id
accessible_name: Completion percentage and status of the selected report run
```

#### Warehouse Connection Status

The warehouse the tool loads into: its name, type, destination table, connection status and when it
was last tested.

```solution-spec
name: Warehouse Connection Status
kind: widget
type: status_list
fields:
  - Warehouse Connection
group_by:
  - connection_name
accessible_name: The connected warehouse with its destination table and connection status
```

#### Report Builder

The form for a new report run: the ad account, level, date range, fields and breakdowns. It only
offers breakdowns that can be combined with the chosen fields, and **Start report run** starts the
asynchronous report run.

```solution-spec
name: Report Builder
kind: widget
type: form
inputs:
  - Ad account
  - Level
  - Date range
  - Fields
  - Breakdowns
submit: Start report run
accessible_name: Build a new report run
```

#### Warehouse Connection Form

The form for the warehouse connection: the warehouse type, the destination table and the
credentials, which are kept in the tool's config and never shown again once saved.

```solution-spec
name: Warehouse Connection Form
kind: widget
type: form
inputs:
  - Warehouse type
  - Destination table
  - Credentials
submit: Set up connection
accessible_name: Set up the warehouse connection
```

### User interface

This section specifies how the mock-up user interface combines the report tracker, report building,
the warehouse connection, filters and states.

#### Mock-up requirements

The main screen is the **report tracker**: the Report Run Tracker table of report runs, filtered by
business, ad account and status, with Report Run Progress showing the selected run's completion. The
user starts a new report run from the **report builder**, which sets the ad account, level, date
range, fields and breakdowns and checks that they can be combined. Opening a run shows **report run
details**: what it requested (Report Run Request) and its warehouse load, with **Load into
warehouse** for a completed run that hasn't been loaded. The **warehouse connection** screen sets up
the connection (warehouse type, destination table and credentials, kept in the tool's config),
tests it, and shows Warehouse Connection Status. Pagination and unavailable dimensions stay visible,
and each advertiser's data stays separate.

No-data, partial, rate-limited, failed, expired, not-connected, missing-permission and
missing-asset states are distinct. Rate limits keep the run for a delayed retry; failed or expired
runs need a new run.

```solution-spec
name: Insights Data Warehouse and Dashboard
kind: interface
solution: insights-data-warehouse-dashboard
journey:
  - screen: Report tracker
    includes:
      - Report Run Tracker
      - Report Run Progress
    actions:
      - Filter report runs
      - Select report run
      - Start new report run
      - Open report run details
  - screen: Report builder
    includes:
      - Report Builder
    actions:
      - Start report run
  - screen: Report run details
    includes:
      - Report Run Request
      - Warehouse load and rows loaded
    actions:
      - Load into warehouse
      - Back to report tracker
  - screen: Warehouse connection
    includes:
      - Warehouse Connection Status
      - Warehouse Connection Form
    actions:
      - Set up connection
      - Test connection
widgets:
  - Report Run Tracker
  - Report Run Progress
  - Warehouse Connection Status
  - Report Builder
  - Warehouse Connection Form
filters:
  - Ad account
  - Level
  - Date range
  - Breakdown
  - Report status
states:
  - state: Loading or pending
    response: Keep the report filters and show the run's completion percentage
  - state: No data
    response: Explain that no rows match the valid selected report definition
  - state: Partial data
    response: Identify incomplete pagination or unavailable dimensions
  - state: Rate limited
    response: Preserve the job and back off before retrying
  - state: Missing app permission
    response: Identify the Insights read permission requirement
  - state: Missing asset access
    response: Distinguish inaccessible ad accounts from app permission
  - state: Warehouse not connected
    response: Explain that results can't be loaded until a warehouse is connected, and link to the warehouse connection screen
  - state: Failed or expired report
    response: Show the returned error or explain expiration and require a new job
```
