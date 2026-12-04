## Marketing Mix Modelling (Robyn)

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This solution harnesses Meta's open-source MMM code library Robyn in
conjunction with Meta Marketing API to create a full end-to-end MMM solution.

**Strategic opportunity:** Increased speed to insights, increased analytical capabilities, more efficient budget allocation.

**KPIs:** increased campaign performance (through more efficient budget allocation).

**References:**
| Reference | What it does |
| --- | --- |
| [Robyn](https://facebookexperimental.github.io/Robyn/) | Meta's open-source MMM code library. |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/marketing-mix-modeling) | Extract data required for scaled MMM analysis. |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Read each campaign's objective, for the campaign objective breakout. |
| [Prophet](https://github.com/facebook/prophet) | Meta's open-source forecasting library, which Robyn uses for trend, seasonality and holidays. |
| [siMMMulator](https://facebookexperimental.github.io/siMMMulator/) | Meta's open-source R package that simulates MMM data with known effects, to validate a model. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records MMM data and Robyn context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour. The tool works in four stages:
the Insights API gives the MMM data, the tool evaluates each data pull, Robyn runs the model with
the model inputs, and the interface brings the results together.

- **The MMM data is an Insights breakdown:** there's no separate MMM endpoint. Request it with
  `POST act_<AD_ACCOUNT_ID>/insights` and `breakdowns=mmm`, `level=adset`, `export_format=csv`,
  `time_increment=1` for daily rows, and a `time_range`. `mmm` can't be combined with other
  `breakdowns` or `action_breakdowns`, and it only works at ad set level. There's no
  business-level export, so request each of the selected business's ad accounts
  (`<BUSINESS_ID>/owned_ad_accounts` and `<BUSINESS_ID>/client_ad_accounts`). The call needs
  `ads_read`.
- **What the export contains:** one CSV row per ad set, day and breakdown, with exactly these
  columns: `account_id`, `campaign_id`, `adset_id`, `date_start`, `date_stop`, `impressions`,
  `spend`, `country`, `region`, `dma`, `device_platform`, `platform_position`, `publisher_platform`
  and `creative_media_type`. `spend` is estimated. The breakdowns docs describe `device_platform`
  as mobile or desktop, and the Instagram ads insights guide shows `platform_position` values such
  as `feed`, `instagram_explore`, `instagram_reels` and `instagram_stories`. The docs don't list the
  values of `creative_media_type`, so the tool shows them as returned. The export has no sales or
  conversions and no other media, so the user uploads the outcome the model explains (for example
  daily revenue) and any other channels' spend. The set of columns can change, so the tool reads
  them by name from the CSV header rather than by position.
- **Export status:** the request returns a `report_run_id`. Read
  `<REPORT_RUN_ID>?fields=async_status,async_percent_completion` until `async_status` is
  `Job Completed`, then read `async_report_url` and download the CSV. If the download says the
  content isn't available, add `&access_token=<ACCESS_TOKEN>` to the link. A large export can time
  out; narrow the `time_range` or use `filtering`, which only accepts `campaign.id` and `adset.id`
  (`IN`, `NOT_IN`), `campaign.name` and `adset.name` (`CONTAIN`, `NOT_CONTAIN`), and `country`,
  `region`, `dma`, `device_platform`, `publisher_platform` and `platform_position` (`IN`). For
  longer history, the docs point to the Marketing Mix Modeling data export in Ads Reporting.
- **Currency:** each ad account reports spend in its own currency, read from the ad account's
  `currency` (`act_<AD_ACCOUNT_ID>?fields=currency`) and shown with each export job. A model setup
  uses one currency: every ad account in it must have the same currency, and the uploaded spend
  and revenue must be in that currency too. An ad account or upload in another currency is flagged,
  and the setup isn't ready to model until it matches. Spend is only added up within one currency,
  never across currencies.
- **Scheduled pulls:** the tool requests the export on a schedule (daily, weekly or monthly) for
  each onboarded advertiser and adds the new days to that advertiser's stored data, so the model can
  be refreshed without a full re-export.
- **Evaluating the data pulls:** before the channels are grouped, the tool summarises the export
  so the user can see whether anything is wrong. For each export job and for each model setup it
  shows the date range and number of days covered, the number of ad accounts, campaigns and ad sets,
  total spend and impressions, and the days missing, all counted from the CSV's `account_id`,
  `campaign_id`, `adset_id`, `date_start`, `spend` and `impressions` columns. It also checks
  whether the setup's data is ready to model:
  - **Complete:** every ad account in the setup has a completed export, and every day in the
    modelling window is present; missing accounts or days are listed.
  - **Long enough:** the window covers at least the tool's minimum history setting.
  - **Varied enough:** each paid media variable's spend changes over the window by more than the
    tool's variation setting.
  - **Joined:** the uploaded outcome and other channels cover the same dates as the export.

  Issues are of two kinds:
  - **Blocking:** an ad account or upload whose currency is missing or isn't the setup's currency.
    The setup can't run until it's fixed, and there's no option to run anyway.
  - **Warnings:** missing days, too little history, low variation, or dates that don't line up.
    The user can still run the setup, and each warning is shown next to its results.

  The tool checks the currency again whenever a model run or a budget allocation starts, and stops
  if any ad account or upload doesn't use the setup's currency.
- **Model setups and the modelling mix:** for each business, the user sets up one or more models.
  Each model setup has a name, the outcome it explains (`dep_var`, from the user's upload, with
  `dep_var_type` `revenue` or `conversion`), its currency, whether it runs Robyn in R or Python, its
  ad accounts,
  its schedule, its runs, and the variables it uses, at two levels:
  - **Inter-channel:** each media channel is its own variable, for example Meta, paid search, TV,
    email and other short-form video such as TikTok or YouTube Shorts, with the non-Meta channels
    coming from the user's upload.
  - **Intra-channel:** Meta is broken out in two standard ways, which the tool offers for every
    model:
    - **Short-form video:** Instagram Reels and Facebook Reels as their own variable, split from
      the rest of Meta by `platform_position`, so they can be modelled against other short-form
      video. The Reels ads guide shows `instagram_reels` for Instagram Reels; for Facebook Reels
      the docs only give the placement name `facebook_reels`, so the tool uses it and checks it
      against the values in the export.
    - **Campaign objective:** Meta split by its campaigns' objectives: awareness, traffic,
      engagement, leads, app promotion and sales. The export only has `campaign_id`, so the tool
      reads each campaign's objective with `GET <CAMPAIGN_ID>?fields=objective` (`OUTCOME_AWARENESS`,
      `OUTCOME_TRAFFIC`, `OUTCOME_ENGAGEMENT`, `OUTCOME_LEADS`, `OUTCOME_APP_PROMOTION` or
      `OUTCOME_SALES`) and joins it to the rows. Each objective can then be modelled against the
      matching offering in other channels, for example sales against paid search, or leads
      against email.

    A breakout only becomes its own variable when it had meaningful spend in the modelling window;
    otherwise it stays in the rest of Meta. The user can add other breakouts from the export's
    columns, such as Facebook and Instagram (`publisher_platform`).

  The user can also build variables by hand: select several campaigns or channels and group them
  into one variable, or drag a campaign or channel from one variable to another. The tool reads
  each campaign's name with its objective (`GET <CAMPAIGN_ID>?fields=name,objective`) so the user
  can tell the campaigns apart.
- **Running Robyn in R or Python:** Robyn is open source in two languages: the original R package
  (`Robyn`, from the `facebookexperimental/Robyn` repository on GitHub) and a Python version
  (`robynpy`). The user chooses either language for each model setup, and the tool runs it at a
  pinned version in its back end. For each run it aggregates the stored data to the setup's
  modelling mix, joins the uploaded outcome and channels by date, and passes the model inputs,
  which have the same names in both languages: `date_var`, `dep_var`, `dep_var_type`,
  `paid_media_spends`, `paid_media_vars`, `organic_vars`, `context_vars`, `prophet_vars` (`trend`,
  `season`, `holiday`, `monthly` or `weekday`, from Prophet), the adstock type (`geometric` or
  Weibull) and the modelling window. The steps have different names in each language:

  | Step | R | Python |
  | --- | --- | --- |
  | Set the model inputs | `robyn_inputs()` | `Robyn.initialize()`, then `feature_engineering()` |
  | Try thousands of candidate solutions | `robyn_run()` | `train_models()` |
  | Keep the best solutions and cluster them | `robyn_outputs()` | `evaluate_models()` |
  | Build budget scenarios across the channels and breakouts | `robyn_allocator()` | `optimize_budget()` |

  A run takes minutes to hours, so it runs in the background with its own status, and each setup is
  refreshed on its schedule (for example monthly or quarterly).
- **Calibrating with experiments:** Robyn can calibrate a model with experiment results through
  `calibration_input`, for example incremental conversions from a Meta conversion lift study (see
  [Experiment Analysis](experiment-analysis.md)), which adds MAPE to how solutions are chosen.
- **Validating with simulated data (optional):** siMMMulator generates a simulated dataset (daily
  spend and impressions for each channel, and an outcome) where each channel's true effect is known,
  shaped like the model setup's mix, window and spend levels. The tool runs the same setup through
  Robyn on that data and compares what Robyn recovers with the true values, which shows how far the
  setup's results can be trusted before it's run on real data. The same simulation can quantify the
  value of a change to the setup, such as adding a breakout or changing the adstock type, by
  running both versions, and test different business scenarios. Simulated data is kept separate
  from the real data pulls and is never mixed into a real run.
- **Choosing a solution:** each candidate solution has an ID (`solID` in R, `sol_id` in Python).
  Robyn keeps the solutions on the Pareto front, where neither prediction error (`nrmse`) nor the
  gap between each channel's share of effect and share of spend (`decomp.rssd`) can be lowered
  without raising the other, plus `mape` when calibrated. The user picks one solution to see its results.
- **Robyn has no p-values:** Robyn doesn't test whether each variable is statistically significant,
  and its outputs have no p-values. It fits a ridge regression, which deliberately shrinks the
  coefficients of variables with little evidence towards zero (the penalty strength, lambda, is one
  of the settings Robyn searches), and p-values aren't valid for that kind of regression. Paid and
  organic media can't have a negative effect by default, so a channel the data can't support ends
  up with zero effect. Instead of significance tests, Robyn judges variables by:
  - **Effect:** each channel's share of effect and contribution, and whether it's zero.
    `rssd_zero_penalty` can make Robyn prefer solutions that don't zero out channels.
  - **Confidence:** each channel's 95% confidence interval for ROAS or CPA, bootstrapped across
    the clustered solutions. This measures how consistent the channel is across good solutions; it
    isn't a test of the channel against zero.
  - **Calibration:** experiment results, which are the strongest evidence that a channel works.
- **Refining the variables:** to identify and refine the variables the model can support, the tool
  flags each paid media variable in the chosen solution that has zero effect, a 95% interval
  reaching zero (`ci_low` of 0; for CPA, no effect in the clustered solutions), or spend below the
  tool's setting. The user can group a flagged variable with a related one (for example a small
  campaign objective breakout back into the rest of Meta) or drop it, then run again. This is
  Robyn's equivalent of removing variables that aren't statistically significant.
- **Solution outputs:** for each solution Robyn reports:
  - **Fit:** adjusted R-squared (`rsq_train`, `rsq_val`, `rsq_test`) and NRMSE (`nrmse_train`,
    `nrmse_val`, `nrmse_test`) for the training, validation and test periods, `decomp.rssd`,
    `mape` when calibrated, and the training share of the data (`train_size`).
  - **Attribution:** for each paid media variable, its share of spend (`spend_share`), share of
    effect (`effect_share`), contribution to the outcome (`xDecompAgg`), and ROAS (`roi_total`) for
    a revenue outcome or CPA (`cpa_total`) for a conversion outcome. Clustering bootstraps each
    channel's ROAS or CPA into a 95% confidence interval (`boot_mean`, `ci_low`, `ci_up`, with
    `ci_low` never below 0); a cluster needs at least three solutions for this.
  - **Decomposition:** every variable's contribution and share (`xDecompAgg`, `xDecompPerc`),
    including the baseline (intercept, trend, season, holidays and context).
  - **Actual vs predicted:** for each date, the actual outcome (`dep_var`) and the predicted
    outcome (`depVarHat`).
  - **Carryover and adstock:** for each paid media variable, the share of its effect that's
    immediate and the share that carries over, and its adstock decay: `thetas` for geometric
    adstock, or the Weibull shape and scale.
  - **Response curves:** the predicted response at each level of spend, with the average spend
    marked.
  - **Budget allocation:** the allocator runs a budget scenario on the chosen solution's
    response curves, either `max_response` (the most response for a total budget) or
    `target_efficiency` (the spend that hits a target ROAS or CPA), within spend limits the user
    sets for each channel. It returns each channel's current and optimised spend and response.

  Most output names are the same in R and Python, for example `rsq_train`, `decomp.rssd`,
  `xDecompAgg`, `roi_total` and `ci_low`. R writes its outputs to CSV files, while Python returns
  them as tables on the `Robyn` object, and some names differ, so the tool reads the names for the
  language the setup uses:

  | Output | R | Python |
  | --- | --- | --- |
  | Solution ID | `solID` | `sol_id` |
  | Fit and attribution for each solution | `pareto_aggregated.csv` | `pareto_result.x_decomp_agg` |
  | Decomposition by date | `pareto_alldecomp_matrix.csv` | `pareto_result.x_decomp_vec_collect` |
  | Media transforms and response | `pareto_media_transform_matrix.csv`, or `robyn_response()` | `pareto_result.media_vec_collect` |
  | Confidence intervals | the cluster outputs of `robyn_outputs()` | `cluster_result` |
  | Budget allocation | `initSpendUnit`, `optmSpendUnit`, `initResponseUnit`, `optmResponseUnit` | `init_spend_unit`, `optm_spend_unit`, `init_response_unit`, `optm_response_unit` |
- **Data isolation:** each business is onboarded with its own storage, and its data stays separate
  through extraction, storage, Robyn runs and outputs, so a user only sees the businesses they work
  on.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Model Setup

**Description:** For the selected business, each model the user has set up: its name, the outcome it
explains, its currency, whether it runs Robyn in R or Python, its ad accounts, its data pull and
refresh schedules, and the status and date of its latest run.

```solution-spec
name: Model Setup
kind: field
display_values:
  - key: model_name
    value_type: STRING
  - key: outcome
    value_type: STRING
  - key: dep_var_type
    value_type: STRING
  - key: currency
    value_type: STRING
  - key: robyn_language
    value_type: STRING
  - key: ad_accounts
    value_type: STRING
  - key: schedule
    value_type: STRING
  - key: latest_run
    value_type: STRING
endpoint: the business's saved model setups
fields:
  - model_name
  - dep_var
  - dep_var_type
  - currency
  - robyn_language
  - ad_account_ids
  - data_pull_schedule
  - model_refresh_schedule
  - latest_run_status
  - latest_run_date
granularity: One value per model setup.
time_window: Current setup.
group_by:
  - business_id
  - model_name
filters: []
missing_data: Show Not run yet for a setup with no completed run.
example:
  input: {model_name: UK revenue model, dep_var: revenue, dep_var_type: revenue, currency: GBP, robyn_language: R, ad_account_ids: ["1001", "1002"], data_pull_schedule: weekly, model_refresh_schedule: monthly, latest_run_status: Completed, latest_run_date: "2026-11-02"}
  expected: {model_name: UK revenue model, outcome: revenue, dep_var_type: revenue, currency: GBP, robyn_language: R, ad_accounts: "1001, 1002", schedule: "Data weekly, model monthly", latest_run: "Completed, 2026-11-02"}
```

#### Name: MMM Export Job

**Description:** For each ad account's export, its report run ID, the ad account's currency, status
and progress, and whether the CSV is ready to download.

```solution-spec
name: MMM Export Job
kind: field
display_values:
  - key: account_id
    value_type: STRING
  - key: report_run_id
    value_type: STRING
  - key: currency
    value_type: STRING
  - key: async_status
    value_type: STRING
  - key: async_percent_completion
    value_type: INTEGER
  - key: ready_to_download
    value_type: BOOLEAN
endpoint: act_<AD_ACCOUNT_ID>/insights (POST), act_<AD_ACCOUNT_ID>?fields=currency and <REPORT_RUN_ID>?fields=async_status,async_percent_completion,async_report_url
fields:
  - currency
  - report_run_id
  - async_status
  - async_percent_completion
  - async_report_url
granularity: One value per ad account and export request.
time_window: The requested time range.
group_by:
  - account_id
  - report_run_id
filters:
  - ad_account_id
  - async_status
missing_data: Keep the job pending until Job Completed; show unavailable when the job has expired or can't be read.
example:
  input: {account_id: "1001", currency: GBP, report_run_id: "6100000000001", async_status: Job Completed, async_percent_completion: 100}
  expected: {account_id: "1001", report_run_id: "6100000000001", currency: GBP, async_status: Job Completed, async_percent_completion: 100, ready_to_download: true}
```

#### Name: Export Job Summary

**Description:** For each completed export job, summary statistics of its CSV, so the user can see
whether anything is wrong: the date range and number of days in it, the number of campaigns and ad
sets, and total spend and impressions.

```solution-spec
name: Export Job Summary
kind: metric
display_values:
  - key: account_id
    value_type: STRING
  - key: report_run_id
    value_type: STRING
  - key: date_range
    value_type: STRING
  - key: days
    value_type: INTEGER
  - key: campaigns
    value_type: INTEGER
  - key: ad_sets
    value_type: INTEGER
  - key: total_spend
    value_type: FLOAT
    format:
      style: currency
  - key: total_impressions
    value_type: INTEGER
endpoint: derived from each export job's CSV (async_report_url, breakdowns=mmm)
fields:
  - account_id
  - campaign_id
  - adset_id
  - date_start
  - spend
  - impressions
formula: "Date range: the first and last date_start in the CSV. Days: distinct date_start values. Campaigns and ad sets: distinct campaign_id and adset_id values. Total spend and impressions: the sum of spend and impressions over all rows."
unit: Days, counts, the ad account's currency and impressions.
granularity: One value per export job.
time_window: The requested time range.
group_by:
  - account_id
  - report_run_id
filters:
  - ad_account_id
missing_data: Show the summary as pending until the job is Job Completed; show a total as unavailable when the CSV has no column for it.
threshold: Days should equal the number of days in the requested time range; fewer means days are missing.
example:
  input: {account_id: "1001", report_run_id: "6100000000001", first_date_start: "2026-09-01", last_date_start: "2026-09-03", distinct_date_start: 3, distinct_campaign_id: 1, distinct_adset_id: 2, sum_spend: 464.6, sum_impressions: 4640}
  expected: {account_id: "1001", report_run_id: "6100000000001", date_range: "2026-09-01 to 2026-09-03", days: 3, campaigns: 1, ad_sets: 2, total_spend: 464.6, total_impressions: 4640}
```

#### Name: Data Pull Evaluation

**Description:** For the selected model setup, summary statistics of its export and whether its
data is ready to model: the date range, days covered and days missing, the number of ad accounts,
campaigns and ad sets, total spend and impressions, the years of history, the paid media variables
whose spend barely changes, and an overall status.

```solution-spec
name: Data Pull Evaluation
kind: metric
display_values:
  - key: date_range
    value_type: STRING
  - key: days_covered
    value_type: INTEGER
  - key: days_missing
    value_type: INTEGER
  - key: ad_accounts
    value_type: INTEGER
  - key: campaigns
    value_type: INTEGER
  - key: ad_sets
    value_type: INTEGER
  - key: total_spend
    value_type: FLOAT
    format:
      style: currency
  - key: total_impressions
    value_type: INTEGER
  - key: history_years
    value_type: FLOAT
    format:
      style: number
      decimals: 1
  - key: low_variation_variables
    value_type: STRING
  - key: status
    value_type: STRING
endpoint: derived from MMM Export Job, the export CSVs (breakdowns=mmm) and the uploaded data
fields:
  - async_status
  - account_id
  - campaign_id
  - adset_id
  - date_start
  - spend
  - impressions
  - currency
  - uploaded outcome dates
  - uploaded spend and revenue currency
formula: "Date range: the first and last date_start across the setup's exports. Days covered: distinct dates with rows for every ad account in the setup and an uploaded outcome. Days missing: dates in the modelling window without them. Ad accounts, campaigns and ad sets: distinct account_id, campaign_id and adset_id values. Total spend and impressions: the sum of spend and impressions, adding spend only when every ad account and upload in the setup uses the setup's currency. History years: days covered divided by 365. Low variation: paid media variables whose daily spend has a coefficient of variation below the tool's setting. Status: Blocked when any ad account or upload has a missing currency or one that isn't the setup's currency, listing them; otherwise Ready when nothing is missing, history meets the tool's minimum history setting and no variable is low variation; otherwise Needs attention, listing why."
unit: Days, counts, the setup's currency, impressions and years.
granularity: One value per model setup and data pull.
time_window: The setup's modelling window.
group_by:
  - model_name
filters:
  - model_name
missing_data: Show the evaluation as pending until every export in the setup has completed; show a total as unavailable when the CSV has no column for it, and total spend as unavailable when the setup mixes currencies.
threshold: The tool's minimum history and variation settings; no missing days.
example:
  input: {first_date_start: "2024-09-01", last_date_start: "2026-09-03", window_days: 733, dates_with_all_accounts_and_outcome: 729, distinct_account_id: 2, distinct_campaign_id: 14, distinct_adset_id: 52, sum_spend: 1250400.5, sum_impressions: 98200000, low_variation: [meta_awareness]}
  expected: {date_range: "2024-09-01 to 2026-09-03", days_covered: 729, days_missing: 4, ad_accounts: 2, campaigns: 14, ad_sets: 52, total_spend: 1250400.5, total_impressions: 98200000, history_years: 2.0, low_variation_variables: meta_awareness, status: Needs attention}
```

#### Name: Modelling Mix

**Description:** The variables in the model: each one's name, type (paid media, organic or
context), whether it's a channel or a breakout (short-form video, campaign objective or one the user
added), where its data comes from (the MMM export with its split, or the user's upload), the
campaigns or channels grouped into it, and its share of spend.

```solution-spec
name: Modelling Mix
kind: field
display_values:
  - key: variable
    value_type: STRING
  - key: type
    value_type: STRING
  - key: level
    value_type: STRING
  - key: source
    value_type: STRING
  - key: split
    value_type: STRING
  - key: members
    value_type: STRING
  - key: spend_share
    value_type: FLOAT
    format:
      style: percent
endpoint: the modelling mix, built from the MMM export, each campaign's name and objective (<CAMPAIGN_ID>?fields=name,objective) and the uploaded data
fields:
  - variable
  - type
  - level
  - source
  - split
  - campaign_id
  - name
  - objective
  - spend
granularity: One value per model variable.
time_window: The modelling window.
group_by:
  - level
  - variable
filters:
  - model_name
missing_data: Show a variable with no data in the modelling window as empty and block the model run until it's removed or filled.
example:
  input: {variable: meta_reels, type: paid media, level: Short-form video breakout, source: MMM export, split: "platform_position in (instagram_reels, facebook_reels)", campaigns: ["Autumn sale (120200000000001)"], spend: 42000, total_spend: 168000}
  expected: {variable: meta_reels, type: paid media, level: Short-form video breakout, source: MMM export, split: "platform_position in (instagram_reels, facebook_reels)", members: "Autumn sale (120200000000001)", spend_share: 25}
```

#### Name: Solution Fit

**Description:** For each solution Robyn keeps, how well it fits: adjusted R-squared and NRMSE for
the training, validation and test periods, DECOMP.RSSD (the gap between share of effect and share
of spend), MAPE when calibrated, and the training share of the data.

```solution-spec
name: Solution Fit
kind: metric
display_values:
  - key: solution_id
    value_type: STRING
  - key: rsq_train
    value_type: FLOAT
  - key: rsq_val
    value_type: FLOAT
  - key: rsq_test
    value_type: FLOAT
  - key: nrmse_train
    value_type: FLOAT
  - key: nrmse_val
    value_type: FLOAT
  - key: nrmse_test
    value_type: FLOAT
  - key: decomp_rssd
    value_type: FLOAT
  - key: mape
    value_type: FLOAT
  - key: train_size
    value_type: FLOAT
endpoint: Robyn output pareto_aggregated.csv (R) or pareto_result.x_decomp_agg (Python)
fields:
  - solID (R) or sol_id (Python)
  - rsq_train
  - rsq_val
  - rsq_test
  - nrmse_train
  - nrmse_val
  - nrmse_test
  - nrmse
  - decomp.rssd
  - mape
  - train_size
formula: Use as returned by Robyn.
unit: Ratios.
granularity: One value per solution.
time_window: The modelling window, split into training, validation and test periods.
group_by:
  - solID
filters:
  - model_name
  - model_run
missing_data: Show MAPE as not calibrated when the run had no calibration input, and validation and test values as unavailable when the run didn't hold out those periods.
threshold: null
example:
  input: {solID: "3_142_5", rsq_train: 0.91, rsq_val: 0.86, rsq_test: 0.84, nrmse_train: 0.065, nrmse_val: 0.081, nrmse_test: 0.088, decomp.rssd: 0.052, mape: null, train_size: 0.8}
  expected: {solution_id: "3_142_5", rsq_train: 0.91, rsq_val: 0.86, rsq_test: 0.84, nrmse_train: 0.065, nrmse_val: 0.081, nrmse_test: 0.088, decomp_rssd: 0.052, mape: null, train_size: 0.8}
```

#### Name: Channel Attribution

**Description:** For the selected solution, what it attributes to each paid media variable: its
share of spend, share of effect, contribution to the outcome, and ROAS (revenue outcome) or CPA
(conversion outcome), with the bootstrapped 95% confidence interval for that ROAS or CPA.

```solution-spec
name: Channel Attribution
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: spend_share
    value_type: FLOAT
    format:
      style: percent
  - key: effect_share
    value_type: FLOAT
    format:
      style: percent
  - key: contribution
    value_type: FLOAT
  - key: performance
    value_type: FLOAT
  - key: performance_type
    value_type: STRING
  - key: ci_low
    value_type: FLOAT
  - key: ci_up
    value_type: FLOAT
endpoint: Robyn output pareto_aggregated.csv (R) or pareto_result.x_decomp_agg (Python), and the cluster confidence intervals
fields:
  - rn
  - spend_share
  - effect_share
  - xDecompAgg
  - roi_total
  - cpa_total
  - boot_mean
  - ci_low
  - ci_up
formula: "Robyn returns spend_share and effect_share as fractions, so spend_share = spend_share * 100 and effect_share = effect_share * 100, in percentage points (0.12 becomes 12). contribution = xDecompAgg. performance = roi_total with performance_type ROAS when dep_var_type is revenue, or cpa_total with performance_type CPA when it's conversion. ci_low and ci_up are used as returned."
unit: Shares, outcome units, and ROAS or CPA.
granularity: One value per solution and paid media variable.
time_window: The modelling window.
group_by:
  - solID
  - variable
filters:
  - model_name
  - model_run
missing_data: Show the confidence interval as unavailable when the solution's cluster had fewer than three solutions.
threshold: null
example:
  input: {rn: meta_reels, spend_share: 0.12, effect_share: 0.17, xDecompAgg: 310000, roi_total: 3.4, ci_low: 2.6, ci_up: 4.1, dep_var_type: revenue}
  expected: {variable: meta_reels, spend_share: 12, effect_share: 17, contribution: 310000, performance: 3.4, performance_type: ROAS, ci_low: 2.6, ci_up: 4.1}
```

#### Name: Response Decomposition

**Description:** For the selected solution, every variable's contribution to the outcome and its
share, including the baseline (intercept, trend, season, holidays and context).

```solution-spec
name: Response Decomposition
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: contribution
    value_type: FLOAT
  - key: share
    value_type: FLOAT
    format:
      style: percent
endpoint: Robyn output pareto_aggregated.csv (R) or pareto_result.x_decomp_agg (Python)
fields:
  - rn
  - xDecompAgg
  - xDecompPerc
formula: "contribution = xDecompAgg. Robyn returns xDecompPerc as a fraction, so share = xDecompPerc * 100, in percentage points (0.38 becomes 38)."
unit: Outcome units and shares.
granularity: One value per solution and variable.
time_window: The modelling window.
group_by:
  - solID
  - variable
filters:
  - model_name
  - model_run
missing_data: Show a variable the solution didn't include as absent, not zero.
threshold: null
example:
  input: {rn: trend, xDecompAgg: 940000, xDecompPerc: 0.38}
  expected: {variable: trend, contribution: 940000, share: 38}
```

#### Name: Actual vs Predicted

**Description:** For the selected model, the actual outcome and the model's predicted outcome for
each date, and the difference between them (the residual).

```solution-spec
name: Actual vs Predicted
kind: metric
display_values:
  - key: date
    value_type: STRING
  - key: actual
    value_type: FLOAT
  - key: predicted
    value_type: FLOAT
  - key: residual
    value_type: FLOAT
endpoint: Robyn output pareto_alldecomp_matrix.csv (R) or pareto_result.x_decomp_vec_collect (Python)
fields:
  - ds
  - dep_var
  - depVarHat
formula: "actual = dep_var, predicted = depVarHat, and residual = actual - predicted (182000 - 176500 = 5500)."
unit: Outcome units.
granularity: One value per model and date.
time_window: The modelling window.
group_by:
  - solID
  - date
filters:
  - model_name
  - model_run
missing_data: Show a date with no actual outcome as a gap; never show zero.
threshold: null
example:
  input: {ds: "2026-09-07", dep_var: 182000, depVarHat: 176500}
  expected: {date: "2026-09-07", actual: 182000, predicted: 176500, residual: 5500}
```

#### Name: Carryover and Adstock

**Description:** For the selected solution and each paid media variable, the share of its effect
that's immediate and the share that carries over into later days, and its adstock decay.

```solution-spec
name: Carryover and Adstock
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: immediate_share
    value_type: FLOAT
    format:
      style: percent
  - key: carryover_share
    value_type: FLOAT
    format:
      style: percent
  - key: adstock_decay
    value_type: STRING
endpoint: Robyn solution outputs (immediate and carryover response, and the adstock hyperparameters)
fields:
  - rn
  - carryover_pct
  - <channel>_thetas
  - <channel>_shapes
  - <channel>_scales
formula: "Robyn returns carryover_pct as a fraction, so carryover_share = carryover_pct * 100, in percentage points (0.35 becomes 35), and immediate_share = 100 - carryover_share (65). adstock_decay names the adstock type with its parameters: theta for geometric, or shape and scale for Weibull."
unit: Shares and adstock parameters.
granularity: One value per solution and paid media variable.
time_window: The modelling window.
group_by:
  - solID
  - variable
filters:
  - model_name
  - model_run
missing_data: Show the adstock decay as unavailable when the solution's hyperparameters can't be read.
threshold: null
example:
  input: {rn: meta_reels, carryover_pct: 0.35, adstock: geometric, meta_reels_thetas: 0.3}
  expected: {variable: meta_reels, immediate_share: 65, carryover_share: 35, adstock_decay: "Geometric, theta 0.3"}
```

#### Name: Simulation Validation

**Description:** For a validation run on siMMMulator data, each paid media variable's true ROAS or
CPA from the simulation, the value Robyn recovered, the difference, and whether the true value falls
inside Robyn's confidence interval.

```solution-spec
name: Simulation Validation
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: true_value
    value_type: FLOAT
  - key: recovered_value
    value_type: FLOAT
  - key: difference
    value_type: FLOAT
    format:
      style: percent
      decimals: 1
  - key: within_interval
    value_type: BOOLEAN
endpoint: derived from the siMMMulator simulation's true effects and the validation run's Channel Attribution
fields:
  - true ROAS or CPA per channel (simulation)
  - roi_total or cpa_total
  - ci_low
  - ci_up
formula: "Difference: (recovered value - true value) / true value x 100. Within interval: true value is between ci_low and ci_up."
unit: Percentage.
granularity: One value per validation run and paid media variable.
time_window: The simulated modelling window.
group_by:
  - model_name
  - variable
filters:
  - model_name
missing_data: Show the comparison as unavailable when the validation run failed or the variable has no confidence interval.
threshold: null
example:
  input: {variable: meta_reels, true_value: 3.0, recovered_value: 3.3, ci_low: 2.6, ci_up: 4.1}
  expected: {variable: meta_reels, true_value: 3.0, recovered_value: 3.3, difference: 10, within_interval: true}
```

#### Name: Variable Refinement

**Description:** For the chosen solution, each paid media variable's share of spend, share of
effect and 95% interval, and whether it's flagged for refinement: zero effect, an interval reaching
zero, or low spend.

```solution-spec
name: Variable Refinement
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: spend_share
    value_type: FLOAT
    format:
      style: percent
  - key: effect_share
    value_type: FLOAT
    format:
      style: percent
  - key: ci_low
    value_type: FLOAT
  - key: ci_up
    value_type: FLOAT
  - key: flag
    value_type: STRING
endpoint: derived from Channel Attribution
fields:
  - rn
  - spend_share
  - effect_share
  - ci_low
  - ci_up
formula: "Flag Zero effect when effect_share rounds to 0; Interval reaches zero when ci_low is 0 (for CPA, when the variable has no effect in the clustered solutions); Low spend when spend_share is below the tool's setting; otherwise no flag."
unit: Percentage.
granularity: One value per solution and paid media variable.
time_window: The modelling window.
group_by:
  - solID
  - variable
filters:
  - model_name
  - model_run
missing_data: Show the interval as unavailable, and judge only effect and spend, when the solution's cluster had fewer than three solutions.
threshold: "95% confidence interval; low spend below the tool's setting."
example:
  input: {rn: tiktok, spend_share: 0.10, effect_share: 0.08, ci_low: 0, ci_up: 2.6}
  expected: {variable: tiktok, spend_share: 10, effect_share: 8, ci_low: 0, ci_up: 2.6, flag: Interval reaches zero}
```

#### Name: Response Curve

**Description:** For the selected model and each paid media variable, the predicted response at
each level of spend, showing where extra spend starts to return less.

```solution-spec
name: Response Curve
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: spend
    value_type: FLOAT
  - key: response
    value_type: FLOAT
endpoint: Robyn output pareto_media_transform_matrix.csv or robyn_response() (R), or pareto_result.media_vec_collect (Python)
fields:
  - channel
  - spend
  - response
formula: Use as returned by Robyn.
unit: Spend and outcome units.
granularity: One value per model, variable and spend level.
time_window: The modelling window.
group_by:
  - solID
  - variable
  - spend
filters:
  - model_name
  - model_run
missing_data: Show the curve as unavailable for a variable the model didn't include.
threshold: null
example:
  input: {channel: meta_instagram, spend: 2000, response: 6400}
  expected: {variable: meta_instagram, spend: 2000, response: 6400}
```

#### Name: Budget Allocation

**Description:** For a budget scenario on the selected solution, each paid media variable's current
spend and response, and the optimised spend and response the scenario recommends.

```solution-spec
name: Budget Allocation
kind: metric
display_values:
  - key: variable
    value_type: STRING
  - key: scenario
    value_type: STRING
  - key: current_spend
    value_type: FLOAT
  - key: optimised_spend
    value_type: FLOAT
  - key: current_response
    value_type: FLOAT
  - key: optimised_response
    value_type: FLOAT
endpoint: Robyn allocator output, robyn_allocator() (R) or optimize_budget() (Python)
fields:
  - channels
  - scenario
  - initSpendUnit (R) or init_spend_unit (Python)
  - optmSpendUnit (R) or optm_spend_unit (Python)
  - initResponseUnit (R) or init_response_unit (Python)
  - optmResponseUnit (R) or optm_response_unit (Python)
formula: Use as returned by Robyn.
unit: Spend and outcome units.
granularity: One value per budget scenario and paid media variable.
time_window: The scenario's date range.
group_by:
  - scenario
  - variable
filters:
  - model_name
  - model_run
missing_data: Show the scenario as unavailable when the allocator couldn't find a solution within the spend limits.
threshold: null
example:
  input: {channels: meta_reels, scenario: max_response, initSpendUnit: 1500, optmSpendUnit: 2100, initResponseUnit: 5100, optmResponseUnit: 6600}
  expected: {variable: meta_reels, scenario: max_response, current_spend: 1500, optimised_spend: 2100, current_response: 5100, optimised_response: 6600}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Model Setups

A list of the selected business's model setups, each with its outcome, Robyn language (R or Python),
ad accounts, schedule and latest run. The user picks a setup here, or creates a new one; everything
below is for that setup.

```solution-spec
name: Model Setups
kind: widget
type: status_list
fields:
  - Model Setup
group_by:
  - model_name
accessible_name: The business's model setups with their outcome, schedule and latest run
```

#### Export Status

A list of the MMM exports by ad account, each with its status (not started, running, completed or
failed), progress and a download when it's ready. Exports run in the background, so this shows when
the data is ready to model. Each completed export also shows its summary statistics: date range,
days, campaigns, ad sets, total spend and total impressions.

```solution-spec
name: Export Status
kind: widget
type: status_list
fields:
  - MMM Export Job
metrics:
  - Export Job Summary
group_by:
  - account_id
  - report_run_id
accessible_name: MMM export status by ad account, with each export's days, campaigns, ad sets, spend and impressions
```

#### Data Pull Evaluation

For the selected setup, whether its data is ready to model: days covered and missing, years of
history, low-variation variables and the overall status, with each issue listed.

```solution-spec
name: Data Pull Evaluation
kind: widget
type: status_list
metrics:
  - Data Pull Evaluation
group_by:
  - model_name
accessible_name: Whether the selected model setup's data is ready to model, and why not
```

#### MMM Data Check

A row of summary figures for the selected setup's export: date range, days covered, days missing,
ad accounts, campaigns, ad sets, total spend and total impressions. Use it to check the export
looks right before grouping the channels.

```solution-spec
name: MMM Data Check
kind: widget
type: number
metrics:
  - Data Pull Evaluation
group_by:
  - model_name
accessible_name: Summary statistics of the selected model setup's MMM export
```

#### Modelling Mix

A table of the model's variables, grouped into channels and the breakouts split from them (the
standard short-form video and campaign objective breakouts, and any the user added), with each one's
type, source, split, the campaigns or channels in it and its share of spend. The user can group
campaigns and channels into variables here: select several and choose **Group**, or drag a campaign
or channel from one variable onto another. **Ungroup** splits a variable back into its parts. Use it
to define and review the mix before a run.

```solution-spec
name: Modelling Mix
kind: widget
type: table
fields:
  - Modelling Mix
group_by:
  - level
  - variable
accessible_name: Model variables by channel and breakout with their source, split, members and share of spend
```

#### Solution Selection

A scatter chart of the run's candidate solutions, with NRMSE across and DECOMP.RSSD up, and the
Pareto-front solutions highlighted (coloured by MAPE when calibrated). The user picks a solution
here or from Solution Fit.

```solution-spec
name: Solution Selection
kind: widget
type: scatter
metrics:
  - Solution Fit
group_by:
  - solID
accessible_name: Candidate solutions by NRMSE and DECOMP.RSSD with the Pareto front highlighted
```

#### Solution Fit

A table of the Pareto-front solutions with their adjusted R-squared and NRMSE for training,
validation and test, DECOMP.RSSD, MAPE and training share. The selected solution's figures also
show above its charts, as in Robyn's one-pager.

```solution-spec
name: Solution Fit
kind: widget
type: table
metrics:
  - Solution Fit
group_by:
  - solID
accessible_name: Solutions with their adjusted R-squared, NRMSE, DECOMP.RSSD, MAPE and training share
```

#### Share of Spend, Effect and Performance

For the selected solution, one pair of bars per paid media variable, its share of spend and share
of effect, with its ROAS or CPA. A view switch shows Meta as one channel, with short-form video
broken out, or by campaign objective, each next to the comparable channels.

```solution-spec
name: Share of Spend, Effect and Performance
kind: widget
type: bar
metrics:
  - Channel Attribution
group_by:
  - variable
accessible_name: Share of spend and share of effect by paid media variable, with ROAS or CPA
```

#### Response Decomposition Waterfall

A waterfall of the selected solution's outcome, built up from the baseline and each variable's
contribution, each labelled with its share.

```solution-spec
name: Response Decomposition Waterfall
kind: widget
type: bar
metrics:
  - Response Decomposition
group_by:
  - variable
accessible_name: Waterfall of the outcome by variable contribution for the selected solution
```

#### Actual vs Predicted

A line chart of the actual outcome and the selected model's predicted outcome over time. The closer
the lines, the better the model explains the outcome.

```solution-spec
name: Actual vs Predicted
kind: widget
type: line
metrics:
  - Actual vs Predicted
group_by:
  - date
accessible_name: Actual and predicted outcome over time for the selected model
```

#### Fitted vs Residual

A scatter chart of the selected model's predicted values against its residuals. Points spread
evenly around zero mean the model has no obvious pattern left unexplained.

```solution-spec
name: Fitted vs Residual
kind: widget
type: scatter
metrics:
  - Actual vs Predicted
group_by:
  - date
accessible_name: Predicted values against residuals for the selected model
```

#### Immediate vs Carryover Response

One stacked bar per paid media variable showing the share of its effect that's immediate and the
share that carries over.

```solution-spec
name: Immediate vs Carryover Response
kind: widget
type: stacked_bar
metrics:
  - Carryover and Adstock
group_by:
  - variable
accessible_name: Immediate and carryover share of each paid media variable's effect
```

#### Adstock Decay

One bar per paid media variable showing its adstock decay: theta for geometric adstock, or the
Weibull shape and scale. A higher decay means the effect lasts longer.

```solution-spec
name: Adstock Decay
kind: widget
type: bar
metrics:
  - Carryover and Adstock
group_by:
  - variable
accessible_name: Adstock decay by paid media variable for the selected solution
```

#### Bootstrapped Performance

One bar per paid media variable showing its bootstrapped ROAS or CPA, with error bars from the
confidence interval. A wide interval means the estimate is uncertain.

```solution-spec
name: Bootstrapped Performance
kind: widget
type: bar
metrics:
  - Channel Attribution
group_by:
  - variable
accessible_name: Bootstrapped ROAS or CPA by paid media variable with confidence intervals
```

#### Simulation Validation

For a validation run, one pair of bars per paid media variable: the true ROAS or CPA from the
siMMMulator simulation and the value Robyn recovered, with Robyn's confidence interval. Bars that
match, with the true value inside the interval, mean the setup recovers effects reliably.

```solution-spec
name: Simulation Validation
kind: widget
type: bar
metrics:
  - Simulation Validation
group_by:
  - variable
accessible_name: True and recovered ROAS or CPA by paid media variable for the simulated validation run
```

#### Variable Refinement

For the chosen solution, a list of the paid media variables with their share of spend, share of
effect and 95% interval, with flagged variables at the top and the reason for each flag. Each
flagged variable has **Group** and **Drop** actions, and **Run again** reruns the setup with the
changes.

```solution-spec
name: Variable Refinement
kind: widget
type: status_list
metrics:
  - Variable Refinement
group_by:
  - variable
accessible_name: Paid media variables with their spend share, effect share, 95% interval and refinement flags
```

#### Response Curves

A line chart with one curve per paid media variable, showing the predicted response as spend rises,
with the current average spend marked. Use it to see which channels have room to grow.

```solution-spec
name: Response Curves
kind: widget
type: line
metrics:
  - Response Curve
group_by:
  - variable
  - spend
accessible_name: Response curves by paid media variable for the selected model
```

#### Budget Allocation

For a budget scenario, one pair of bars per paid media variable for spend (current and optimised)
and one for response, with the scenario's total change in response. Use it to plan how to move
budget between channels and breakouts.

```solution-spec
name: Budget Allocation
kind: widget
type: bar
metrics:
  - Budget Allocation
group_by:
  - variable
accessible_name: Current and optimised spend and response by paid media variable for the budget scenario
```

#### Run Settings

The form for a model run: the Robyn language (R or Python), the conversion lift results to
calibrate with, the adstock type, the modelling window and the model refresh schedule.

```solution-spec
name: Run Settings
kind: widget
type: form
inputs:
  - Robyn language
  - Calibration results
  - Adstock type
  - Modelling window
  - Model refresh schedule
submit: Run model
accessible_name: Set up and run the model
```

### User interface

This section specifies how the mock-up user interface groups the model stages, from data pull to
model outputs, and their states.

#### Mock-up requirements

Under the business selector (see [CONVENTIONS.md](../../CONVENTIONS.md#business-filter)), a **model
setup selector** sits at the top of every screen. It lists the models the user has set up for that
business, with **New model setup**. The screens follow the model stages in order, with a step bar to
move between them:

1. **Data pull:** **Model Setups** for the business; **Export Status** for each ad account's MMM
   export, with **Start MMM export**, a download when ready and each export job's summary statistics
   (date range, days, campaigns, ad sets, spend and impressions); **Upload data** for the outcome
   and other channels; and the data pull schedule. If a job's summary looks wrong, for example days
   are missing, **Request narrower export** starts a new export for that ad account with a shorter
   date range, which is less likely to fail or time out.
2. **Data check:** a screen for checking the exported data is correct before the channels are
   grouped. **MMM Data Check** shows the export's summary figures for the whole setup, and **Data
   Pull Evaluation** says whether the data is ready to model and lists each issue. If something
   looks wrong, the user goes back to Data pull; otherwise they confirm the data to move on.
3. **Channel groupings:** **Modelling Mix**, with the channels from the upload and Meta's two
   standard breakouts, short-form video and campaign objective, each with its share of spend and
   marked when too low to model separately. The user can add other breakouts, and group campaigns
   and channels into variables by selecting several and choosing **Group**, or by drag and drop.
4. **Calibration and run:** the Robyn language (R or Python), the conversion lift results to
   calibrate with, the adstock type, the modelling window and the model refresh schedule, then
   **Run model**, with the run's status until
   it finishes, and optionally **Validate with simulated data**.
5. **Validation and selection:** **Solution Selection** and **Solution Fit** show the run's
   solutions with their fit; **Simulation Validation** shows how well the setup recovered known
   effects, when a validation run exists. The user picks a solution, and **Variable Refinement**
   flags the variables it can't support, with a note that Robyn has no p-values and uses effect,
   95% intervals and calibration instead; the user can group or drop flagged variables and run
   again.
6. **Model outputs:** for the chosen solution, its fit figures and Robyn's one-pager charts:
   **Share of Spend, Effect and Performance** (with views for short-form video and campaign
   objective), **Response Decomposition Waterfall**, **Actual vs Predicted**, **Fitted vs
   Residual**, **Immediate vs Carryover Response**, **Adstock Decay**, **Bootstrapped
   Performance** and **Response Curves**; then **Budget Allocation**, where the user picks a
   scenario (most response for a budget, or a target ROAS or CPA), sets the budget and each
   channel's spend limits, and sees the recommended split.

Export pending, export failed, a currency that doesn't match, data not ready, an invalid upload, a
model run or validation in progress, a failed run, missing permission and missing ad account access
each have their own state. A failed export offers a narrower request rather than repeating the same
one. A currency that doesn't match blocks the run, with no option to run anyway.

```solution-spec
name: Marketing Mix Modelling Robyn
kind: interface
solution: marketing-mix-modelling-robyn
journey:
  - screen: Data pull
    includes:
      - Model setup selector
      - Model Setups
      - Export Status
    actions:
      - Select model setup
      - New model setup
      - Start MMM export
      - Download export
      - Request narrower export
      - Upload data
      - Set data pull schedule
  - screen: Data check
    includes:
      - MMM Data Check
      - Data Pull Evaluation
    actions:
      - Confirm data
  - screen: Channel groupings
    includes:
      - Modelling Mix
    actions:
      - Add channel
      - Turn breakout on or off
      - Add breakout
      - Select and group campaigns or channels
      - Drag a campaign or channel into a variable
      - Ungroup variable
  - screen: Calibration and run
    includes:
      - Run Settings
      - Run status
    actions:
      - Choose R or Python
      - Add calibration results
      - Set model refresh schedule
      - Run model
      - Validate with simulated data
  - screen: Validation and selection
    includes:
      - Solution Selection
      - Solution Fit
      - Simulation Validation
      - Variable Refinement
    actions:
      - Select solution
      - Group variable
      - Drop variable
      - Run again
  - screen: Model outputs
    includes:
      - Share of Spend, Effect and Performance
      - Response Decomposition Waterfall
      - Actual vs Predicted
      - Fitted vs Residual
      - Immediate vs Carryover Response
      - Adstock Decay
      - Bootstrapped Performance
      - Response Curves
      - Budget Allocation
    actions:
      - Switch breakout view
      - Choose budget scenario
      - Set budget and spend limits
widgets:
  - Model Setups
  - Export Status
  - Data Pull Evaluation
  - MMM Data Check
  - Modelling Mix
  - Solution Selection
  - Solution Fit
  - Simulation Validation
  - Variable Refinement
  - Share of Spend, Effect and Performance
  - Response Decomposition Waterfall
  - Actual vs Predicted
  - Fitted vs Residual
  - Immediate vs Carryover Response
  - Adstock Decay
  - Bootstrapped Performance
  - Response Curves
  - Budget Allocation
  - Run Settings
filters:
  - Model setup
  - Date range
states:
  - state: Export pending
    response: Show each export's progress and keep checking its status
  - state: Export failed
    response: Show the failure and offer a narrower date range or filter
  - state: Currency doesn't match
    response: List the ad accounts and uploads whose currency is missing or isn't the setup's currency, and don't allow a model run or budget allocation until they match
  - state: Data not ready
    response: List the data pull warnings and let the user run anyway or fix them first
  - state: Invalid upload
    response: Explain what's wrong with the uploaded file without starting a model
  - state: Model running
    response: Show the model run's progress and keep the model inputs read-only
  - state: Validation running
    response: Show the simulated validation run's progress, labelled as simulated data
  - state: Model failed
    response: Show why the run failed and keep the model inputs for editing
  - state: Missing app permission
    response: Identify ads_read
  - state: Missing asset access
    response: Distinguish inaccessible ad accounts from app permission
```
