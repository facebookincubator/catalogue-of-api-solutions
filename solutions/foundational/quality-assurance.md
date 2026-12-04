## Quality Assurance

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A quality assurance tool that may check and monitor the quality of campaign
set-ups. Things to check: best practices, overspend risks and naming taxonomies.

**Strategic opportunity:** Scales Meta best practices across ad accounts, standardise best practice and save time on repetitive tasks.

**KPIs:** reduction in overspend, increased campaign performance (from best practice adoption).

> **This tool depends on how each business is organised.** The checks, fields and values in this
> file are illustrative. Whoever uses this file defines their own checks and thresholds, to match
> how their business sets up, names and budgets its campaigns.

**References:**
| Reference | What it does |
| --- | --- |
| [Campaign Structure](https://developers.facebook.com/documentation/ads-commerce/marketing-api/overview) | Reference for how the ad campaign structure works. |
| [Ads API (Campaign)](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign-group) | Read and write changes to campaigns. |
| [Ads API (Ad Set)](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign) | Read and write changes to ad sets. |
| [Ads API (Ad)](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/adgroup) | Read and write changes to ads. |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Read campaign metrics. |
| [Ad Rules Engine API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ad-rules) | Efficient management of ads via rules. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records campaign-QA and automated-rule context and constraints. The sections below
define the exact fields, calculations, widgets and interface behaviour.

- **Retrieval:** Enumerate campaigns for each accessible account, then read the campaign tree and
  Insights data at the level required by each check. Follow cursor pagination and preserve account,
  campaign, ad-set and ad identity across pages.
- **Data interpretation:** Keep configured and effective delivery status separate. Treat budgets
  and spend as minor currency units and do not compare values from different account currencies.
- **Automated rules:** Trigger and scheduled rules share the Ad Rules Engine and its library edge.
  Trigger-based rules are API-only, so the catalogue interface must remain the source of visibility
  and review for them.
- **Missing data:** A missing child object or Insights row makes the affected check partial; it does
  not prove the object passed. Keep unavailable budget, spend and status values distinct from zero.
- **Write safety:** Validate rule schedules, filters, execution bounds and target objects before a
  practitioner confirms creation or change. Show the exact target and action, and do not repeat a
  write whose result is unknown.
- **Errors:** Back off on rate limits and retry transient reads. Correct permission, validation and
  ineligibility errors before retrying; keep missing app permission distinct from asset access.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

> **These blocks are simple on purpose.** They cover the campaign, ad set, ad and rule attributes
> that most quality checks use, as a starting point. What counts as QA is different for every agency
> and advertiser, so before building, decide which attributes matter to you — for example your
> naming taxonomy, required bid strategies, budget limits or placements — and add them as your own
> checks. The tool doesn't invent Meta thresholds for these; QA Issue Count counts only the checks
> you define.

#### Name: Campaign QA Attributes

**Description:** Show the campaign configuration values a practitioner checks for consistency.
Keep configured and effective status distinct.

```solution-spec
name: Campaign QA Attributes
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: status
    value_type: STRING
  - key: effective_status
    value_type: STRING
  - key: buying_type
    value_type: STRING
endpoint: <CAMPAIGN_ID>
fields:
  - name
  - objective
  - status
  - effective_status
  - buying_type
  - bid_strategy
  - special_ad_categories
  - daily_budget
  - lifetime_budget
  - spend_cap
granularity: One value per campaign field.
time_window: Current campaign configuration snapshot.
group_by:
  - account_id
  - campaign_id
filters:
  - account_id
  - campaign_id
  - effective_status
missing_data: Mark the campaign as partial and do not infer a missing configured value from effective_status.
example:
  input: {name: Prospecting, status: ACTIVE, effective_status: WITH_ISSUES, buying_type: AUCTION}
  expected: {name: Prospecting, status: ACTIVE, effective_status: WITH_ISSUES, buying_type: AUCTION}
```

#### Name: Campaign Budget Setting

**Description:** Show which budget is set on each campaign: Daily budget, Lifetime budget, Both set
or Neither set. Daily and lifetime budgets are mutually exclusive, so flag Both set and Neither set
for review. Also show whether a spend cap is set.

```solution-spec
name: Campaign Budget Setting
kind: field
display_values:
  - key: budget_setting
    value_type: STRING
  - key: spend_cap_set
    value_type: BOOLEAN
endpoint: <CAMPAIGN_ID>
fields:
  - daily_budget
  - lifetime_budget
  - spend_cap
granularity: One budget setting per campaign.
time_window: Current campaign configuration snapshot.
group_by:
  - account_id
  - campaign_id
filters:
  - account_id
  - campaign_id
missing_data: Show the setting as unavailable when the campaign could not be read; a budget field that is absent from a successful response counts as not set.
example:
  input: {daily_budget: 10000, lifetime_budget: null, spend_cap: null}
  expected: {budget_setting: Daily budget, spend_cap_set: false}
```

#### Name: Ad Set QA Attributes

**Description:** Show delivery, bidding and targeting values that need practitioner review.

```solution-spec
name: Ad Set QA Attributes
kind: field
display_values:
  - key: optimization_goal
    value_type: STRING
  - key: billing_event
    value_type: STRING
  - key: bid_strategy
    value_type: STRING
endpoint: <CAMPAIGN_ID>/adsets
fields:
  - adsets[].optimization_goal
  - adsets[].billing_event
  - adsets[].bid_strategy
  - adsets[].targeting.publisher_platforms
  - adsets[].targeting.facebook_positions
  - adsets[].targeting.instagram_positions
  - adsets[].targeting
granularity: One value per ad set field.
time_window: Current ad set configuration snapshot.
group_by:
  - account_id
  - campaign_id
  - adset_id
filters:
  - account_id
  - campaign_id
  - adset_id
missing_data: Mark the ad set as partial and keep the missing field visible for manual review.
example:
  input: {optimization_goal: OFFSITE_CONVERSIONS, billing_event: IMPRESSIONS, bid_strategy: LOWEST_COST_WITH_BID_CAP}
  expected: {optimization_goal: OFFSITE_CONVERSIONS, billing_event: IMPRESSIONS, bid_strategy: LOWEST_COST_WITH_BID_CAP}
```

#### Name: Ad QA Attributes

**Description:** Show the ad's creative reference and effective delivery status.

```solution-spec
name: Ad QA Attributes
kind: field
display_values:
  - key: creative
    value_type: STRING
  - key: effective_status
    value_type: STRING
endpoint: <AD_ID>
fields:
  - creative
  - effective_status
granularity: One value per ad field.
time_window: Current ad configuration snapshot.
group_by:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
filters:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
  - effective_status
missing_data: Mark the ad as partial and do not treat a missing status as active delivery.
example:
  input: {creative: creative-1, effective_status: ACTIVE}
  expected: {creative: creative-1, effective_status: ACTIVE}
```

#### Name: Bid Amounts

**Description:** Show the bid amount set on each ad set and ad, for practitioner review.

```solution-spec
name: Bid Amounts
kind: metric
display_values:
  - key: adset_bid_amount
    value_type: INTEGER
    format:
      style: currency
      source_units: minor
  - key: ad_bid_amount
    value_type: INTEGER
    format:
      style: currency
      source_units: minor
endpoint: <CAMPAIGN_ID>/adsets; <AD_ID>
fields:
  - adsets[].bid_amount
  - bid_amount
formula: No calculation. Show each bid amount as returned, converted from the currency's smallest unit.
unit: Ad-account currency.
granularity: One value per ad set or ad.
time_window: Current ad set and ad configuration snapshot.
group_by:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
filters:
  - account_id
  - campaign_id
  - adset_id
  - ad_id
missing_data: Show unavailable when no bid amount is returned; do not replace it with zero.
threshold: null
example:
  input: {adset_bid_amount: 250, ad_bid_amount: 250}
  expected: {adset_bid_amount: 250, ad_bid_amount: 250}
```

#### Name: Automated Rule Configuration

**Description:** Show how each Ad Rules Engine rule is evaluated, scheduled and executed. Trigger
rules remain visible here even though they are not shown in Ads Manager.

```solution-spec
name: Automated Rule Configuration
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: evaluation_type
    value_type: STRING
  - key: execution_type
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/adrules_library
fields:
  - name
  - evaluation_spec.evaluation_type
  - evaluation_spec.filters[].field
  - evaluation_spec.filters[].value
  - evaluation_spec.filters[].operator
  - execution_spec.execution_type
  - schedule_spec.schedule_type
  - execution_spec.execution_options[].field (execution_count_limit, action_frequency; CHANGE_BUDGET and CHANGE_BID rules only)
  - execution_spec.execution_options[].value
granularity: One value per automated rule.
time_window: Current rule configuration.
group_by:
  - account_id
  - evaluation_type
  - execution_type
filters:
  - account_id
  - evaluation_type
  - execution_type
missing_data: Mark an incomplete rule as invalid for submission and preserve it as a draft.
example:
  input: {name: Overspend notification, evaluation_type: TRIGGER, execution_type: NOTIFICATION}
  expected: {name: Overspend notification, evaluation_type: TRIGGER, execution_type: NOTIFICATION}
```

#### Name: Budget Consumption

**Description:** Compare spend with the applicable configured budget while keeping daily and
lifetime windows separate.

```solution-spec
name: Budget Consumption
kind: metric
value_type: FLOAT
endpoint: Insights API and <CAMPAIGN_ID>
fields:
  - spend
  - daily_budget
  - lifetime_budget
formula: Divide spend for the selected budget window by the configured budget for that same window, then multiply by 100. Never compare a daily spend window with lifetime_budget or a lifetime spend window with daily_budget.
unit: Percentage.
granularity: One value per campaign and aligned budget window.
time_window: Selected daily or lifetime budget window.
group_by:
  - account_id
  - campaign_id
  - budget_type
filters:
  - account_id
  - campaign_id
  - date
  - budget_type
missing_data: Show unavailable when the matching spend or budget is absent or the budget is zero.
threshold: null
example:
  input: {spend: 7500, budget: 10000}
  expected: 75
```

#### Name: QA Issue Count

**Description:** Count the configured quality checks that fail for the selected entity snapshot.
The application owns the check definitions; it must not invent a Meta acceptance threshold.

```solution-spec
name: QA Issue Count
kind: metric
value_type: INTEGER
endpoint: local_qa_results
fields:
  - checks[].entity_id
  - checks[].check_name
  - checks[].outcome
formula: Count checks whose outcome is failed.
unit: Failed checks.
granularity: One count per entity snapshot.
time_window: Current QA snapshot.
group_by:
  - account_id
  - entity_type
  - entity_id
filters:
  - account_id
  - entity_type
  - outcome
missing_data: Mark the QA snapshot as partial when any configured check could not be evaluated.
threshold: null
example:
  input: [{outcome: passed}, {outcome: failed}, {outcome: failed}]
  expected: 2
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Campaign QA Table

List each campaign, with its ad sets and ads underneath, showing the configuration values being
checked and how many quality checks failed for each. Configured status and effective (delivery)
status are shown separately, because they can differ. Each campaign also shows which budget is set
and whether a spend cap is set, with Both set and Neither set flagged, and its budget consumption:
spend as a percentage of the budget for the chosen daily or lifetime window.

```solution-spec
name: Campaign QA Table
kind: widget
type: table
fields:
  - Campaign QA Attributes
  - Campaign Budget Setting
  - Ad Set QA Attributes
  - Ad QA Attributes
metrics:
  - QA Issue Count
  - Bid Amounts
  - Budget Consumption
group_by:
  - campaign_id
  - adset_id
  - ad_id
accessible_name: Campaign, ad set and ad quality checks
```

#### Automated Rules

List the account's automated rules with how each one is evaluated (triggered or scheduled), what it
does when it runs, and its schedule. Trigger-based rules are listed too, even though Ads Manager
doesn't show them.

```solution-spec
name: Automated Rules
kind: widget
type: table
fields:
  - Automated Rule Configuration
group_by:
  - evaluation_type
  - execution_type
accessible_name: Trigger-based and scheduled automated rules
```

### User interface

This section specifies how the mock-up user interface combines campaign review, automated-rule
management, filters and states.

#### Mock-up requirements

The account overview highlights failed checks, budget consumption and campaigns where both or
neither of the daily and lifetime budgets are set. Selecting a campaign opens campaign, ad set and ad details without
conflating configured status with effective status. The automated-rules view includes API-only
trigger rules. Creating or changing a rule requires a review screen and explicit confirmation before
the write.

```solution-spec
name: Quality Assurance
kind: interface
journey:
  - screen: Account QA overview
    includes:
      - Campaign QA Table
    actions:
      - Open campaign detail
      - Open automated rules
  - screen: Campaign detail
    includes:
      - Campaign QA Table
  - screen: Automated rules
    includes:
      - Automated Rules
    actions:
      - Review rule
  - screen: Rule confirmation
    includes:
      - Automated Rule Configuration
    actions:
      - Confirm rule write
      - Cancel
widgets:
  - Campaign QA Table
  - Automated Rules
filters:
  - Account
  - Campaign
  - Entity type
  - Effective status
  - QA outcome
  - Date
states:
  - state: Loading
    response: Preserve the selected account and filters while QA data loads
  - state: No data
    response: Explain that no campaigns are available for the selected account
  - state: Partial data
    response: Identify the fields or checks that could not be evaluated
  - state: Missing app permission
    response: Block the affected read or write and identify the missing ads permission
  - state: Missing asset access
    response: Explain that access to the selected ad account or object is missing
  - state: Write awaiting confirmation
    response: Make no Ad Rules Engine write until the practitioner confirms
  - state: Error
    response: Explain the failure and offer a safe retry only when write status is known
```
