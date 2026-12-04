## Opportunity Score Dashboard — Measure

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

> Part of the [Opportunity Score Dashboard](SOLUTION-DESIGN.md) solution set. The solution design
> covers the shared recommendation categorisation, field reference and access model. This module
> tests the recommendations adopted through [Apply](apply.md).

**Solution overview:** An experimentation lens over recommendation adoption. Rather than trusting the score alone, you run a controlled split test between ad sets with and without a recommendation applied — turning "Meta suggested this" into a measured outcome you can show a client. Because experiments spend real budget and are near-immutable once running, the tool composes each one as a shell for a human to review and launch.

**Strategic opportunity:** Proof of value to clients, evidence-based attribution of performance gains, ability to create benchmarked meta-analysis on multiple experiment outcomes.

**KPIs:** incremental lift (CPA / cost per result vs. control), win rate of tested recommendations, client retention backed by evidence.

**References:**
| Reference | What it does |
| --- | --- |
| [Ad Study API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-study) | Create and run a controlled [split test](https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing) (control vs. treatment cells) to measure the incremental effect of an applied recommendation on real business outcomes. |
| [Performance Recommendations API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview/performance-recommendations) | Apply the tested recommendation into the treatment cell. |

> **Prerequisites:** an access token with `ads_read` and `ads_management`, or `ads_management` on its own — it covers the writes this module makes (creating studies, applying into the treatment cell) as well as the reads. With **Standard Access**, the app works only for people who have a role on the app. **Advanced Access**, via App Review, lets people without a role on the app use it, for example to manage other businesses' ad accounts. Either way, the user or system user must hold `Full Control` on the ad account. See the [solution design](SOLUTION-DESIGN.md#access-and-permissions) for the full model.

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records experiment-specific API constraints. The sections below define the exact
fields, calculations, widgets and interface behaviour.

- **Access and scope:** Study creation and recommendation application require `ads_management`,
  Advanced Access for advertiser-owned accounts and Full Control on the ad account. Keep missing
  app permission distinct from missing business or asset access.
- **Study design:** Build a reviewable split-test shell from eligible recommendation targets. Each
  cell needs at least one object and at least 10 percent treatment allocation; allocations may not
  exceed 100 percent in total. Keep the control cell unchanged and apply the recommendation only to
  the treatment cell.
- **Result availability:** Read the study, cells and objectives after creation. Keep results pending
  until the API reports that they are available, and keep missing cell composition partial rather
  than inferring assignments.
- **Past experiments:** List past studies with `act_<AD_ACCOUNT_ID>/impacting_ad_studies` (the
  studies that contain the ad account or any of its campaigns, ad sets or ads), or
  `<BUSINESS_ID>/ad_studies` across the portfolio. The tool doesn't link studies to the Opportunity
  Score; the study name can say what was tested.
- **Experiment results:** Read each study's objectives with `<STUDY_ID>/objectives`, then each
  objective's results with `<OBJECTIVE_ID>?fields=results&breakdowns=["cell_id"]`, which returns one
  entry per cell so the control and treatment cells can be compared. Without `cell_id` in
  `breakdowns`, results aren't split by cell. Each entry in `results` can come back as a JSON string,
  so parse it before reading the values. The docs list result metrics only for lift and creative
  tests, not for split tests, so the tool shows each metric name and value as returned rather than
  expecting fixed names, and shows results as unavailable, not zero, when none are returned.
- **Write safety:** A practitioner must confirm both study creation and application to the treatment
  cell. Surface that start time, treatment allocation and removal of associated objects are
  constrained after launch; never publish a study unattended or repeat an uncertain write.
- **Errors:** Retry transient reads with backoff. Correct validation, access or eligibility errors
  before retrying, and reconcile an uncertain create or apply result before another submission.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Experiment Configuration and Status

**Description:** Show the study name and type, the reviewed study window, cell allocation,
associated objects and result availability without treating identifiers or statuses as metrics.

```solution-spec
name: Experiment Configuration and Status
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: type
    value_type: STRING
  - key: status
    value_type: STRING
  - key: cell_count
    value_type: INTEGER
endpoint: <AD_STUDY_ID> and <AD_STUDY_ID>/cells
fields:
  - id
  - type
  - name
  - start_time
  - end_time
  - results_first_available_date
  - cells[].name
  - cells[].treatment_percentage
  - cells[].campaigns
  - cells[].adsets
  - cells[].adaccounts
granularity: One study record plus one value per study cell.
time_window: The configured study window and current study status.
group_by:
  - study_id
  - cell_name
filters:
  - account_id
  - study_id
  - study_status
  - study_type
missing_data: Show results pending until results_first_available_date and mark missing cell composition as partial.
example:
  input:
    id: study-1
    name: Creative fatigue recommendation test
    type: SPLIT_TEST
    results_first_available_date: 2026-10-10
    cells:
      - {name: Control, treatment_percentage: 50, adsets: [adset-control]}
      - {name: Treatment, treatment_percentage: 50, adsets: [adset-treatment]}
  expected:
    name: Creative fatigue recommendation test
    type: SPLIT_TEST
    status: Results pending
    cell_count: 2
```

#### Name: Experiment Results

**Description:** Show the results the Ad Study API returns for each study objective and cell, or
that they aren't available yet. Users can filter by the result, meaning the objective name (for
example Purchases), and by study name with a text box.

```solution-spec
name: Experiment Results
kind: field
display_values:
  - key: objective_name
    value_type: STRING
  - key: cell
    value_type: STRING
  - key: results
    value_type: STRING
endpoint: <STUDY_ID>/objectives and <OBJECTIVE_ID>?fields=results&breakdowns=["cell_id"]
fields:
  - data[].id
  - data[].name
  - results[].cell_id
  - results
granularity: One result set per study objective and cell.
time_window: The study window.
group_by:
  - study_id
  - objective_id
  - cell
filters:
  - account_id
  - study_id
  - objective_name
  - name
missing_data: Show Results pending until results_first_available_date, and unavailable when the API returns no results for the objective.
example:
  input: {objective: {id: objective-1, name: Purchases}, cell_id: cell-treatment, results: {conversions_test: "1840", conversions_incremental: "319.6"}}
  expected: {objective_name: Purchases, cell: cell-treatment, results: "conversions_test 1840, conversions_incremental 319.6"}
```

#### Name: Past Experiments

**Description:** List every past experiment across the portfolio or within one ad account, with
its name, type, dates and status. Users can filter by study name with a text box.

```solution-spec
name: Past Experiments
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: type
    value_type: STRING
  - key: start_date
    value_type: STRING
  - key: status
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/impacting_ad_studies and <BUSINESS_ID>/ad_studies
fields:
  - data[].id
  - data[].name
  - data[].type
  - data[].start_time
  - data[].end_time
  - data[].results_first_available_date
granularity: One row per study.
time_window: All past studies.
group_by:
  - account_id
  - study_id
filters:
  - account_id
  - name
missing_data: Show Results pending until results_first_available_date, and Running while the study window is open.
example:
  input: {name: Creative fatigue recommendation test, type: SPLIT_TEST, start_time: "2026-10-01T00:00:00+0000", results_first_available_date: 2026-10-10}
  expected: {name: Creative fatigue recommendation test, type: SPLIT_TEST, start_date: 2026-10-01, status: Completed}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Past Experiments

A table of past experiments across the portfolio or within one ad account: name, type, start date,
status and results. Users can filter it by study name with a text box.

```solution-spec
name: Past Experiments
kind: widget
type: table
fields:
  - Past Experiments
  - Experiment Results
group_by:
  - account_id
  - study_id
accessible_name: Past experiments with their status and results, filterable by study name
```

#### Experiment Results

For the experiment the user opened, list each objective with the results the Ad Study API returns
for each cell, so the control and treatment cells sit side by side. An objective whose results
aren't ready yet shows Results pending; one with no results returned shows unavailable. Users can
filter it by result (objective name, for example Purchases) and by study name with a text box.

```solution-spec
name: Experiment Results
kind: widget
type: table
fields:
  - Experiment Results
group_by:
  - objective_id
  - cell
accessible_name: Results for each objective and cell of the selected experiment
```

### User interface

This section specifies how the mock-up user interface combines the widgets, launch review,
past experiments, results and states.

#### Mock-up requirements

The experiment manager has two parts: launching new experiments, and a history of past ones.

To launch, it first creates a reviewable shell containing the proposed cells, object assignment,
split, window and success metric. A practitioner must explicitly confirm both study creation and
application to the treatment cell. The interface must disclose the post-launch limits before
confirmation and must never publish an experiment unattended.

Past experiments is a table of experiments across the portfolio or within one ad account, with
each experiment's name, type, start date, status and results. The user compares them to benchmark
what was tested; the tool doesn't link experiments to the Opportunity Score. Opening an experiment
shows its results.

Past experiments and experiment results can be filtered by study name with a text box. Experiment
results can also be filtered by result, meaning the objective (for example Purchases). Experiment
configuration and status, which shows each study's name and type, can be filtered by study type.

```solution-spec
name: Opportunity Score Measure
kind: interface
journey:
  - screen: Past experiments
    includes:
      - Past Experiments
    actions:
      - Search experiments
      - Open experiment
      - New experiment
  - screen: Experiment draft
    includes:
      - Experiment Configuration and Status
    actions:
      - Review experiment
      - Cancel
  - screen: Launch review
    includes:
      - Experiment Configuration and Status
      - Post-launch limits
    actions:
      - Confirm study creation
      - Confirm treatment application
      - Return to draft
  - screen: Outcome measurement
    includes:
      - Experiment Results
    actions:
      - Back to past experiments
widgets:
  - Past Experiments
  - Experiment Results
filters:
  - Account
  - Study
  - Study status
  - Study type
  - Study name (text search)
  - Result
states:
  - state: Draft awaiting review
    response: Make no API write until a practitioner confirms the proposed study
  - state: Results pending
    response: Show results_first_available_date and do not show results
  - state: Partial data
    response: Identify the missing cells, objectives or results
  - state: Missing app permission
    response: Block launch and identify `ads_management`
  - state: Missing asset access
    response: Block launch and identify the Full Control requirement
  - state: Transient error
    response: Preserve the draft and offer a retry only when write status is known
  - state: Error
    response: Explain non-retriable or uncertain writes without offering an automatic retry
```
