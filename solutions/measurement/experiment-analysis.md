## Experiment Analysis

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This project enables agencies to standardise read and write experiments
across businesses.

**Strategic opportunity:** Once experiments are standardised: increased speed to insights, increased analytical capabilities, better planning.

**KPIs:** increased campaign performance (through better analysis).

**References:**
| Reference | What it does |
| --- | --- |
| [Ad Studies API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study) | Read and write to various experiment types. |
| [Conversion Lift Measurement](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/lift-studies) | Read a lift study's incremental results for each cell. |
| [Split Testing](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing) | Read A/B and creative test results, and how to compare them. |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Read each test cell's cost per result over the experiment's dates. |
| [Business Management API](https://developers.facebook.com/docs/business-management-apis/) | List the business's studies (`<BUSINESS_ID>/ad_studies`). |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records experiment-analysis API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Find the study ID first, then the results:** results can't be read from a study directly. The
  tool works down in four steps:
  - **List the studies:** `GET <BUSINESS_ID>/ad_studies` returns the business's studies with their
    IDs.
  - **Read each study:** `GET <STUDY_ID>?fields=name,description,type,start_time,end_time,observation_end_time,results_first_available_date`
    gives its name, type and dates.
  - **Read its cells and objectives:** `GET <STUDY_ID>/cells?fields=id,name,treatment_percentage,campaigns,adsets,adaccounts`
    gives the groups being compared and what each one ran, and
    `GET <STUDY_ID>/objectives?fields=id,name,type,is_primary` gives the outcomes being measured,
    each with its own objective ID.
  - **Read the results:** `GET <OBJECTIVE_ID>?fields=results&breakdowns=["cell_id"]` returns the
    results for that objective, one entry per cell. Without `cell_id` in `breakdowns`, results
    aren't split by cell. Each entry in `results` can come back as a JSON string, so parse it
    before reading the values.

  Results only exist from `results_first_available_date`; before then the study shows results
  pending, not empty.
- **Finding studies:** `name` is free text, so two studies testing the same thing can be named
  differently. The user finds studies with these filters:
  - **Study name:** a text box that searches `name`.
  - **Study type:** `type` (below).
  - **Result:** the objective being measured, from the objective's `name`, for example Purchase or
    AddToCart.
  - **Date range:** a start and end date; a study matches when it runs at any point between them,
    from its `start_time` to its `end_time`.

  The cells' names, such as Test and Control, only label the groups inside one study, so they can't
  be used to filter across studies.
- **Results differ by study type:** `type` is `LIFT` for conversion lift, `SPLIT_TEST` for a
  classic A/B test and `SPLIT_TEST_V2` for a creative test. Each returns different results:
  - **Lift studies** return incrementality for each cell: `conversions_test` (conversions in the
    test group), `conversions_control_scaled` (the control group's conversions scaled to the test
    group's size), `conversions_incremental` (the difference, with `conversions_incremental_lower`
    and `conversions_incremental_upper` as its range), `conversions_incremental_share`,
    `conversions_confidence`, `conversions_CPiC` (cost per incremental conversion) and `spend`.
  - **Creative tests** return `high_performer_ids`, the ads judged high performers, which is the
    test's outcome, and `confidence_by_ad_object_id`, the confidence for each ad;
    `winner_ad_object_id` and `winner_confidence` are always null for this type.
  - **Classic A/B tests** return their results through the same objective `results` field, one
    entry per cell. The docs list result metrics only for lift and creative tests, so the tool shows
    each metric name and value as returned rather than expecting fixed names, and also compares the
    cells by cost per result (below).
- **Comparing A/B tests:** the best cell in an A/B or creative test is the one with the best
  efficiency metric for the test's objective, for example the lowest cost per action for a
  conversions objective. The results don't include it, so the tool reads each test cell's cost per
  result from Insights: `GET <CAMPAIGN_ID>/insights?fields=spend,actions,cost_per_action_type` (or
  the cell's ad sets) with `time_range` set to the study's `start_time` and `end_time`. A
  comparison is only fair when the cells had similar group and audience sizes; when they didn't,
  scale volume metrics such as conversions to the group size before comparing.
- **No demographics:** lift results can be broken down by `age`, `gender` and `country`, but only
  for studies that started before 13 July 2021, so this project doesn't show demographics.
- **Benchmarks:** the API returns no benchmarks, so the tool works them out across the studies
  that match the current filters. Results differ (Purchase, AddToCart and so on), so each benchmark
  is worked out separately for each result: the average lift and the cost per incremental
  conversion across the filtered lift studies with that result, and the cost per result across the
  filtered test cells with that result. Each study is shown against the benchmark for its result.
  A benchmark is only meaningful when the studies test one variable each and were set up with
  comparable confidence levels, budgets and attribution, so the tool shows each study's result and
  type next to the benchmark.
- **New studies are drafts first:** the API has no draft state. `POST <BUSINESS_ID>/ad_studies`
  creates the study straight away, and it starts at its `start_time`.
  So the tool keeps a new study as a draft until a practitioner reviews the type, dates, cells,
  their measured campaigns and the objectives, and only then sends the create call. Each cell's
  `treatment_percentage` must be at least 10 and they must add up to 100 or less, and each cell
  needs at least one ad account, campaign or ad set. Once a study starts, its `start_time` and cell
  percentages can't change and its campaigns, ad sets and ad accounts can't be removed. Until it
  ends, its `end_time` can be moved later and new campaigns, ad sets or ad accounts can be added
  to its cells.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Experiment Timeline

**Description:** For each experiment, its name, type, start and end dates, and its cells and
objectives.

```solution-spec
name: Experiment Timeline
kind: field
display_values:
  - key: study_id
    value_type: STRING
  - key: name
    value_type: STRING
  - key: type
    value_type: STRING
  - key: start_time
    value_type: STRING
  - key: end_time
    value_type: STRING
  - key: cells
    value_type: STRING
  - key: objectives
    value_type: STRING
endpoint: <BUSINESS_ID>/ad_studies, <STUDY_ID>, <STUDY_ID>/cells and <STUDY_ID>/objectives
fields:
  - data[].id
  - name
  - description
  - type
  - start_time
  - end_time
  - observation_end_time
  - results_first_available_date
  - cells[].name
  - cells[].treatment_percentage
  - objectives[].name
granularity: One value per experiment.
time_window: The experiment's start and end dates.
group_by:
  - study_id
filters:
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Show cells or objectives as unavailable when they can't be read, and still show the study.
example:
  input: {id: "120200000005001", name: "Q3 retargeting lift - UK", type: LIFT, start_time: "2026-07-01T00:00:00+0000", end_time: "2026-07-28T00:00:00+0000", cells: [{name: Test}], objectives: [{name: Purchase}]}
  expected: {study_id: "120200000005001", name: "Q3 retargeting lift - UK", type: LIFT, start_time: "2026-07-01", end_time: "2026-07-28", cells: Test, objectives: Purchase}
```

#### Name: Incrementality Results

**Description:** For each lift study cell, the conversions the ads caused: test conversions, the
control group's scaled conversions, incremental conversions with their range, the incremental share,
confidence and cost per incremental conversion.

```solution-spec
name: Incrementality Results
kind: metric
display_values:
  - key: cell
    value_type: STRING
  - key: conversions_test
    value_type: INTEGER
  - key: conversions_control_scaled
    value_type: FLOAT
  - key: conversions_incremental
    value_type: FLOAT
  - key: conversions_incremental_share
    value_type: FLOAT
  - key: conversions_confidence
    value_type: FLOAT
  - key: conversions_CPiC
    value_type: FLOAT
    format:
      style: currency
endpoint: <OBJECTIVE_ID>?fields=results&breakdowns=["cell_id"]
fields:
  - results[].cell_id
  - results[].conversions_test
  - results[].conversions_control_scaled
  - results[].conversions_incremental
  - results[].conversions_incremental_lower
  - results[].conversions_incremental_upper
  - results[].conversions_incremental_share
  - results[].conversions_confidence
  - results[].conversions_CPiC
  - results[].spend
formula: Use as returned.
unit: Conversions and ad account currency.
granularity: One value per lift study, objective and cell.
time_window: The study's dates, up to the latest results update.
group_by:
  - study_id
  - objective_id
  - cell
filters:
  - study_id
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Show Results pending before results_first_available_date, and unavailable when a value isn't returned; never show zero.
threshold: null
example:
  input: {cell_id: "120200000006001", conversions_test: 1840, conversions_control_scaled: 1520.4, conversions_incremental: 319.6, conversions_incremental_share: 0.1737, conversions_confidence: 0.97, conversions_CPiC: 31.29}
  expected: {cell: "120200000006001", conversions_test: 1840, conversions_control_scaled: 1520.4, conversions_incremental: 319.6, conversions_incremental_share: 0.1737, conversions_confidence: 0.97, conversions_CPiC: 31.29}
```

#### Name: Creative Test High Performers

**Description:** For each creative test, the ads judged high performers and the confidence for each
ad.

```solution-spec
name: Creative Test High Performers
kind: field
display_values:
  - key: high_performer_ids
    value_type: STRING
  - key: confidence_by_ad
    value_type: STRING
endpoint: <OBJECTIVE_ID>?fields=results
fields:
  - results.high_performer_ids
  - results.confidence_by_ad_object_id
granularity: One value per test and objective.
time_window: The test's dates.
group_by:
  - study_id
  - objective_id
filters:
  - study_id
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Show unavailable when no high performers are returned; never show a tie.
example:
  input: {type: SPLIT_TEST_V2, high_performer_ids: ["120200000007002"], confidence_by_ad_object_id: {"120200000007002": 0.68}}
  expected: {high_performer_ids: "120200000007002", confidence_by_ad: "120200000007002: 0.68"}
```

#### Name: Cost per Result by Cell

**Description:** For each A/B or creative test cell, its spend, results and cost per result over the
test's dates, the efficiency metric the guide says to compare cells by.

```solution-spec
name: Cost per Result by Cell
kind: metric
display_values:
  - key: cell
    value_type: STRING
  - key: spend
    value_type: FLOAT
    format:
      style: currency
  - key: results
    value_type: INTEGER
  - key: cost_per_result
    value_type: FLOAT
    format:
      style: currency
endpoint: <CAMPAIGN_ID>/insights?fields=spend,actions,cost_per_action_type&time_range={"since":"<START>","until":"<END>"}
fields:
  - data[].spend
  - data[].actions
  - data[].cost_per_action_type
formula: Use as returned.
unit: Ad account currency.
granularity: One value per test and cell.
time_window: The test's start and end dates.
group_by:
  - study_id
  - cell
filters:
  - study_id
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Show unavailable when the cell's campaigns return no row; never show zero.
threshold: null
example:
  input: {cell: Video B, spend: "3000.00", actions: [{action_type: purchase, value: "150"}]}
  expected: {cell: Video B, spend: 3000, results: 150, cost_per_result: 20}
```

#### Name: Lift Benchmark

**Description:** The average incremental share across the filtered lift studies with the same
result (objective), to compare each study against.

```solution-spec
name: Lift Benchmark
kind: metric
value_type: FLOAT
endpoint: derived from Incrementality Results
fields:
  - conversions_incremental_share
  - objectives[].name
formula: Average conversions_incremental_share across the test cells of the filtered lift studies with this result that have results.
unit: Incremental share.
granularity: One value per result (objective).
time_window: The studies that match the current filters.
group_by:
  - result
filters:
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Leave out studies without results and mark the benchmark partial; show unavailable when no filtered study with this result has results.
threshold: null
example:
  input:
    result: Purchase
    conversions_incremental_share: [0.1737, 0.1263]
  expected: 0.15
```

#### Name: Cost per Incremental Conversion Benchmark

**Description:** The cost per incremental conversion across the filtered lift studies with the same
result (objective): their total spend divided by their total incremental conversions.

```solution-spec
name: Cost per Incremental Conversion Benchmark
kind: metric
value_type: FLOAT
format:
  style: currency
endpoint: derived from Incrementality Results
fields:
  - spend
  - conversions_incremental
  - objectives[].name
formula: Total spend divided by total conversions_incremental across the test cells of the filtered lift studies with this result that have results.
unit: Ad account currency.
granularity: One value per result (objective).
time_window: The studies that match the current filters.
group_by:
  - result
filters:
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Leave out cells without results and mark the benchmark partial; show unavailable when total incremental conversions are zero or negative.
threshold: null
example:
  input:
    result: Purchase
    spend: [10000, 6000]
    conversions_incremental: [319.6, 180.4]
  expected: 32
```

#### Name: Cost per Result Benchmark

**Description:** The cost per result across the filtered A/B and creative test cells with the same
result (objective): their total spend divided by their total results.

```solution-spec
name: Cost per Result Benchmark
kind: metric
value_type: FLOAT
format:
  style: currency
endpoint: derived from Cost per Result by Cell
fields:
  - spend
  - results
  - objectives[].name
formula: Total spend divided by total results across the test cells of the filtered A/B and creative tests with this result.
unit: Ad account currency.
granularity: One value per result (objective).
time_window: The tests that match the current filters.
group_by:
  - result
filters:
  - name
  - type
  - result
  - start_time
  - end_time
missing_data: Leave out cells without results and mark the benchmark partial; show unavailable when total results are zero.
threshold: null
example:
  input:
    result: Purchase
    spend: [3000, 3200, 2800]
    results: [150, 120, 100]
  expected: 24.32
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Experiment Timeline

A timeline in the style of a Gantt chart: one horizontal bar per study, running from its
`start_time` to its `end_time`, labelled with its name and coloured by study type. Hovering or
selecting a bar shows its cells, objectives and results. Use it to see what was tested when, and
which studies overlapped.

```solution-spec
name: Experiment Timeline
kind: widget
type: bar
fields:
  - Experiment Timeline
group_by:
  - study_id
accessible_name: Timeline with one bar per study from start to end date, coloured by study type
```

#### Incrementality vs Benchmark

For the filtered studies, grouped by result (objective): one bar per lift study showing its
incremental share, with a line at the lift benchmark for that result, and its cost per incremental
conversion against the benchmark for that result. Use it to see which studies drove more
incremental conversions than usual.

```solution-spec
name: Incrementality vs Benchmark
kind: widget
type: bar
metrics:
  - Lift Benchmark
  - Cost per Incremental Conversion Benchmark
  - Incrementality Results
group_by:
  - result
  - study_id
accessible_name: Each filtered lift study's incremental share and cost per incremental conversion against the benchmark for its result
```

#### A/B Tests vs Benchmark

For the filtered tests, grouped by result (objective): one bar per A/B or creative test cell
showing its cost per result, with a line at the cost per result benchmark for that result, and the
high-performing or winning ad marked. Use it to see which test cells beat the usual cost per result.

```solution-spec
name: A/B Tests vs Benchmark
kind: widget
type: bar
fields:
  - Creative Test High Performers
metrics:
  - Cost per Result Benchmark
  - Cost per Result by Cell
group_by:
  - result
  - study_id
  - cell
accessible_name: Each filtered A/B or creative test cell's cost per result against the benchmark for its result, with the winning ads marked
```

#### Draft Experiment Form

The form for a new experiment: the study type, the start and end dates, the cells with their
campaigns and percentages, and the objectives. **Review draft** checks the cell rules and opens the
confirmation screen.

```solution-spec
name: Draft Experiment Form
kind: widget
type: form
inputs:
  - Study type
  - Start date
  - End date
  - Cells
  - Objectives
submit: Review draft
accessible_name: Draft a new experiment
```

### User interface

This section specifies how the mock-up user interface combines the timeline, filters, results,
benchmarks, the draft flow and states.

#### Mock-up requirements

Build one screen with a **business selector** and **filters** at the top: a study name search box,
study type, result (the objective, for example Purchase or AddToCart) and date range (start and end
date).

1. **Experiment Timeline:** one bar per filtered study from its start to its end date, coloured by
   study type.
2. **Experiment detail:** selecting a bar shows the experiment's cells and objectives, and its
   results: Incrementality Results for a lift study, Creative Test High Performers for a creative
   test, and Cost per Result by Cell for an A/B or creative test.
3. **Incrementality vs Benchmark** and **A/B Tests vs Benchmark** for the filtered studies,
   grouped by result, each study against the benchmarks for its result, with each study's result
   and type shown so the user can see whether the studies are comparable.
4. **New experiment:** a draft form for the study type, dates, cells (with their campaigns and
   percentages) and objectives. It checks the cell rules, then a confirmation screen shows the
   draft for review; the study is created only when the user confirms.

Loading keeps the filters. No experiments, results pending, partial data, missing
permissions and missing business access each have their own state; a validation error keeps the
draft editable, and an unknown create result is checked before the user can create again.

```solution-spec
name: Experiment Analysis
kind: interface
solution: experiment-analysis
journey:
  - screen: Experiments
    includes:
      - Business selector
      - Filters
      - Experiment Timeline
      - Experiment detail
      - Incrementality vs Benchmark
      - A/B Tests vs Benchmark
    actions:
      - Select business
      - Search study name
      - Apply filters
      - Select experiment
      - New experiment
  - screen: Draft experiment
    includes:
      - Draft Experiment Form
    actions:
      - Review draft
      - Cancel
  - screen: Confirm experiment
    actions:
      - Create experiment
      - Return to edit
widgets:
  - Experiment Timeline
  - Incrementality vs Benchmark
  - A/B Tests vs Benchmark
  - Draft Experiment Form
filters:
  - Study name
  - Study type
  - Result
  - Date range
states:
  - state: Loading
    response: Keep the filters while studies, cells, objectives and results load
  - state: No data
    response: Explain that no studies match the selected business and filters
  - state: Results pending
    response: Show the date results become available instead of empty results
  - state: Partial data
    response: Identify unavailable cells, objectives, results or cost per result
  - state: Missing app permission
    response: Identify the permission required for the selected read or write
  - state: Missing asset access
    response: Distinguish business access from app permission
  - state: Validation error
    response: Keep the draft editable and identify the invalid cell or date
  - state: Unknown result
    response: Check the business's studies before offering to create the study again
```
