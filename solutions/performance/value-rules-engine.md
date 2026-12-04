## Value Rules Engine

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A project to deploy, duplicate and edit Value Rules at scale.
*Note:* each ad account may have 6 Value Rule Sets, each containing 10 rules, and each rule may have up to 4 criteria.

> **Know which audiences are valuable before you start.** Value Rules tell Meta how much more or
> less an audience is worth to the business, so that value must come from outside Meta — for example
> the advertiser's own customer lifetime value or margin data. The advertiser or agency needs to know
> beforehand which demographics are more valuable, and by how much, before creating rules. Meta
> doesn't work this out for them.

**Strategic opportunity:** Opportunity to optimise towards client business objectives through adjusting bid caps and a reduction in time spent on rules management.

**KPIs:** improved campaign performance. *Note:* using Value Rules may increase CPMs, but the advertiser may gain increased business value by optimising towards more valuable users.

**References:**
| Reference | What it does |
| --- | --- |
| [Value Rules API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/bidding/value-rules) | Deploy and edit Value Rules. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records value-rule-specific API context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Retrieval and access:** Enumerate owned and shared ad accounts, then read each rule set and its
  target ad sets within the caller's asset scope. Follow pagination and distinguish a missing app
  permission from missing ad-account access. Reading and writing need both `ads_management` and
  `ads_read`.
- **Rule semantics:** Preserve rule order because only the first matching rule applies when
  audiences overlap. Enforce the documented adjustment ranges and capacity limits before a rule set
  reaches review.
- **Ads Manager compatibility:** Rule sets with more than two criteria, custom age ranges or certain
  placements become API-edit-only. Surface that consequence before saving rather than treating it
  as an error after the write.
- **Attachment eligibility:** Attach rules only to ad sets using LOWEST_COST_WITHOUT_CAP or
  COST_CAP, except OUTCOME_SALES ad sets with web and in-store conversion locations and
  OUTCOME_LEADS ad sets with web and call conversion locations. A missing attachment or unreadable
  bid strategy is unknown, not evidence that Value Rules are disabled.
- **Creating:** create a rule set with `POST act_<AD_ACCOUNT_ID>/value_rule_set`, sending `name`
  and `rules`. Each rule has a `name`, an `adjust_sign` (`INCREASE` or `DECREASE`), an
  `adjust_value` (1 to 1000 for `INCREASE`, 1 to 90 for `DECREASE`) and its list of criteria,
  sent as `criterias`. Each criterion has a `criteria_type`, an `operator` (only `CONTAINS`),
  `criteria_values` and `criteria_value_types`.
- **Criteria naming:** the parameter is `criterias`, in create and update calls and in read
  responses. The docs' parameter table calls it `criteria`, but `criterias` is correct.
- **Editing and publishing:** users edit a rule set's rules and criteria in Rule Set Detail. To
  update, read the set's current fields and IDs first, then `POST /{value-rule-set-id}` with the
  full set. Include the IDs of every rule and criterion to keep; leave a criterion out to remove
  it. Anything left out is removed. The docs describe no separate publish step: saving the update
  publishes it. Show the changes and get the user's confirmation before writing.
- **Copying to another ad account:** there is no dedicated copy endpoint. Read the set's rules and
  criteria in the source ad account, then create a new set in the target ad account with
  `POST act_<TARGET_AD_ACCOUNT_ID>/value_rule_set`. Don't copy rule set, rule or criterion IDs.
  Check that the target ad account has fewer than six rule sets first, and write only after the
  user confirms.
- **Deleting:** delete a rule set with `POST /{value-rule-set-id}/delete_rule_set`.
- **Attaching, replacing and detaching:** attach a set to an ad set by sending its
  `value_rule_set_id`, either when the ad set is created or later with `POST /{ad_set_id}`. Sending
  a different `value_rule_set_id` replaces the current set. To detach, send
  `value_rules_applied: false` and leave `value_rule_set_id` out: including a valid ID attaches that
  set even when `value_rules_applied` is `false`.
- **Write safety:** Create, publish, delete, copy and attach actions require an exact review and
  confirmation. Reconcile uncertain outcomes before retrying.
- **Errors:** Back off on transient and rate-limit failures. Correct validation, capacity, bid
  strategy or access errors before another write.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Value Rule Configuration

**Description:** Show each rule's name, adjustment and ordered criteria without treating semantic
configuration as a metric. Preserve rule order because only the first applicable rule is used when
audiences overlap.

```solution-spec
name: Value Rule Configuration
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: adjust_sign
    value_type: STRING
  - key: adjust_value
    value_type: INTEGER
  - key: criterion_count
    value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/value_rule_set or <VALUE_RULE_SET_ID>
fields:
  - id
  - rules.data[].id
  - rules.data[].name
  - rules.data[].adjust_sign
  - rules.data[].adjust_value
  - rules.data[].criterias.data[].criteria_type
  - rules.data[].criterias.data[].operator
  - rules.data[].criterias.data[].criteria_values
  - rules.data[].criterias.data[].criteria_value_types
granularity: One value per value rule and criterion.
time_window: Current configuration.
group_by:
  - account_id
  - rule_set_id
  - rule_id
filters:
  - account_id
  - rule_set_id
  - criteria_type
missing_data: Mark an incomplete rule invalid for submission and preserve its position in the draft.
example:
  input:
    name: Higher-value age group
    adjust_sign: INCREASE
    adjust_value: 20
    criterias:
      - {criteria_type: AGE, operator: CONTAINS, criteria_values: [18-24], criteria_value_types: [NONE]}
  expected:
    name: Higher-value age group
    adjust_sign: INCREASE
    adjust_value: 20
    criterion_count: 1
```

#### Name: Ad Set Value Rule Attachment

**Description:** Show whether an ad set is attached to a rule set and whether its bid strategy is
eligible for Value Rules.

```solution-spec
name: Ad Set Value Rule Attachment
kind: field
display_values:
  - key: attached
    value_type: BOOLEAN
  - key: eligible
    value_type: BOOLEAN
endpoint: <AD_SET_ID>
fields:
  - value_rule_set_id
  - bid_strategy
  - campaign{objective}
  - optimization_goal
  - promoted_object
granularity: One value per ad set.
time_window: Current configuration.
group_by:
  - account_id
  - adset_id
filters:
  - account_id
  - adset_id
  - bid_strategy
missing_data: Show attachment and eligibility as unknown when bid_strategy or value_rule_set_id is unavailable.
example:
  input: {value_rule_set_id: set-1, bid_strategy: LOWEST_COST_WITHOUT_CAP}
  expected: {attached: true, eligible: true}
```

#### Name: Ad Set Value Rule Set

**Description:** Show which value rule set each ad set has. An ad set has a rule set when its
`value_rule_set_id` is set.

```solution-spec
name: Ad Set Value Rule Set
kind: field
display_values:
  - key: adset_id
    value_type: STRING
  - key: adset_name
    value_type: STRING
  - key: value_rule_set_id
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>/adsets?fields=id,name,value_rule_set_id
fields:
  - data[].id
  - data[].name
  - data[].value_rule_set_id
granularity: One value per ad set.
time_window: Current configuration.
group_by:
  - account_id
  - adset_id
filters:
  - account_id
  - adset_id
  - rule_set_id
missing_data: Show "No rule set" when value_rule_set_id is empty, and unknown when the ad set can't be read.
example:
  input: {id: adset-1, name: Prospecting, value_rule_set_id: set-1}
  expected: {adset_id: adset-1, adset_name: Prospecting, value_rule_set_id: set-1}
```

#### Name: Value Rule Set Count

**Description:** Count rule sets configured for each ad account against the documented maximum of
six.

```solution-spec
name: Value Rule Set Count
kind: metric
value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/value_rule_set
fields:
  - data[].id
formula: Count returned value rule set IDs for the ad account.
unit: Rule sets.
granularity: One value per ad account.
time_window: Current configuration.
group_by:
  - account_id
filters:
  - account_id
missing_data: Show unavailable when the complete rule-set collection cannot be retrieved.
threshold:
  operator: <=
  value: 6
  meaning: Documented maximum rule sets per ad account.
example:
  input: [set-1, set-2]
  expected: 2
```

#### Name: Rule Count per Set

**Description:** Count rules in each set against the documented maximum of ten.

```solution-spec
name: Rule Count per Set
kind: metric
value_type: INTEGER
endpoint: <VALUE_RULE_SET_ID>
fields:
  - rules.data[].id
formula: Count rules in the selected value rule set.
unit: Rules.
granularity: One value per value rule set.
time_window: Current configuration.
group_by:
  - account_id
  - rule_set_id
filters:
  - account_id
  - rule_set_id
missing_data: Show unavailable when the complete rule collection cannot be retrieved.
threshold:
  operator: <=
  value: 10
  meaning: Documented maximum rules per value rule set.
example:
  input: [rule-1, rule-2]
  expected: 2
```

#### Name: Criterion Count per Rule

**Description:** Count criteria in each rule against the documented maximum of four.

```solution-spec
name: Criterion Count per Rule
kind: metric
value_type: INTEGER
endpoint: <VALUE_RULE_SET_ID>
fields:
  - rules.data[].criterias.data[]
formula: Count criteria in each rule.
unit: Criteria.
granularity: One value per value rule.
time_window: Current configuration.
group_by:
  - account_id
  - rule_set_id
  - rule_id
filters:
  - account_id
  - rule_set_id
missing_data: Show unavailable when the complete criterion collection cannot be retrieved.
threshold:
  operator: <=
  value: 4
  meaning: Documented maximum criteria per value rule.
example:
  input: [{criteria_type: AGE}, {criteria_type: LOCATION}]
  expected: 2
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Rule Set Capacity

A doughnut chart showing how many value rule sets the chosen ad account has, out of the maximum of
six. The rest of the ring is the sets still free, so it tells the user how many more they can
create.

```solution-spec
name: Rule Set Capacity
kind: widget
type: doughnut
metrics:
  - Value Rule Set Count
group_by:
  - account_id
accessible_name: Value rule sets configured for the selected ad account, out of six
```

#### Rule Set Detail

List the rules in the chosen rule set in order, each with its bid adjustment (increase or decrease,
and by how much) and its criteria. Order matters: when audiences overlap, only the first matching
rule applies. The number of rules (up to 10) and criteria per rule (up to 4) is shown against the
limits.

The user can edit each rule (name, increase or decrease, and by how much), add a criterion while
the rule has fewer than four, and remove a criterion. **Publish** opens a confirmation that shows
the changes; confirming saves the whole set, which publishes it.

```solution-spec
name: Rule Set Detail
kind: widget
type: table
fields:
  - Value Rule Configuration
metrics:
  - Rule Count per Set
  - Criterion Count per Rule
group_by:
  - rule_set_id
  - rule_id
accessible_name: Ordered value rules, bid adjustments and criteria
```

#### Ad Set Attachments

List the ad sets with whether each is attached to a value rule set and whether its bid strategy can
use Value Rules. Use it to find ad sets that could use a rule set, and ones that can't.

Each attached rule set has a **Copy to another ad account** action. The user chooses the target ad
account, reviews the rules and criteria to be copied, and confirms. The copy is blocked when the
target ad account already has six rule sets.

```solution-spec
name: Ad Set Attachments
kind: widget
type: table
fields:
  - Ad Set Value Rule Attachment
  - Ad Set Value Rule Set
group_by:
  - adset_id
accessible_name: Value Rule attachments and bid-strategy eligibility by ad set
```

### User interface

This section specifies how the mock-up user interface combines rule-set management, account-to-
account duplication, attachment review and states.

#### Mock-up requirements

The account overview shows rule-set capacity and attached ad sets. Selecting a set opens its ordered
rules and criteria. Create, publish, copy, delete and attach actions all open a confirmation screen
before a write.

In Rule Set Detail the user can edit a rule, add a criterion and remove a criterion. These changes
stay on screen until the user presses **Publish**. The confirmation screen shows what changed;
confirming sends the whole set to `POST /{value-rule-set-id}`, which publishes it straight away.
There is no separate publish step.

From Ad Set Attachments the user can copy a rule set to another ad account. The user chooses the
target ad account and reviews the rules and criteria; confirming creates a new set in the target
account with `POST act_<TARGET_AD_ACCOUNT_ID>/value_rule_set`, without the source IDs. It is not
presented as a dedicated API endpoint, and it is blocked when the target already has six rule sets.

The interface blocks invalid limits, adjustment values outside the documented ranges and
ineligible bid strategies. It warns when a rule set will be API-edit-only in Ads Manager and
preserves the warning during review.

```solution-spec
name: Value Rules Engine
kind: interface
journey:
  - screen: Account overview
    includes:
      - Rule Set Capacity
      - Ad Set Attachments
    actions:
      - Open rule set
      - Create rule set
      - Copy to another ad account
      - Choose target ad account
  - screen: Rule set detail
    includes:
      - Rule Set Detail
    actions:
      - Edit rule
      - Add criterion
      - Remove criterion
      - Publish
      - Delete rule set
      - Attach to ad set
  - screen: Change confirmation
    includes:
      - Value Rule Configuration
      - Ad Set Value Rule Attachment
    actions:
      - Confirm write
      - Cancel
widgets:
  - Rule Set Capacity
  - Rule Set Detail
  - Ad Set Attachments
filters:
  - Account
  - Rule set
  - Criterion type
  - Bid strategy
states:
  - state: Loading
    response: Preserve the selected account while rule sets load
  - state: No data
    response: Explain that no value rule sets exist for the selected account
  - state: Partial data
    response: Identify incomplete rule, criterion or ad-set attachment data
  - state: Missing app permission
    response: Block the affected read or write and identify the missing ads permission
  - state: Missing asset access
    response: Explain that access to the source or target ad account is missing
  - state: Limit reached
    response: Block submission and identify the documented account, set or rule limit, including the target account's six-set limit for a copy
  - state: Ineligible bid strategy
    response: Block attachment and identify the supported auto-bid or COST_CAP strategies
  - state: API-edit-only
    response: Warn that the rule set cannot be edited in Ads Manager
  - state: Write awaiting confirmation
    response: Make no API write until the practitioner confirms
  - state: Publish awaiting confirmation
    response: Show the changed rules and criteria and make no API write until the user confirms that saving publishes the set
  - state: Copy awaiting confirmation
    response: Show the source set, the target ad account and the rules and criteria to copy, and make no API write until the user confirms
  - state: Error
    response: Explain the failure and offer a safe retry only when write status is known
```
