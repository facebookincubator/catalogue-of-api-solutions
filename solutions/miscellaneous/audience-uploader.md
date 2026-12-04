## Audience Uploader

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** Scale upload of first-party audiences by leveraging the Audience API. The
tool covers the custom audience lifecycle: checking the terms, preparing the data (hashing and
formatting) from a data warehouse, uploading, applying audiences to
campaigns, and reporting their usage and performance.

**Strategic opportunity:** Enhanced audience strategy, with customer data read from the
advertiser's own data warehouse rather than files on local machines. Personal information is hashed
before it's sent to Meta; the keys that aren't hashed are listed under "Preparing the data".

**KPIs:** time saved.

**References:**
| Reference | What it does |
| --- | --- |
| [Audience API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences) | Create, update and delete audiences. See [Customer file custom audiences](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/guides/custom-audiences). |
| [Custom Audience Terms of Service](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/custom-audience-terms-of-service) | How the terms are accepted per user per business, how to check them, and which business they count for when an ad account is shared or acts on behalf of another business. |
| [Value Rules](https://developers.facebook.com/documentation/ads-commerce/marketing-api/bidding/value-rules) | Use audience labels as a value rule criterion, to bid more or less for labelled audiences. |
| [Insights API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights) | Report the performance of ad sets that use an audience. |

This module works well with [Targeting & Reach Estimate](targeting-reach-estimate.md): once an
audience is uploaded, the reach estimate for a targeting spec that includes it shows how many people
a campaign using it could reach.

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records customer-file audience API context and constraints. The sections below define
the exact fields, calculations, widgets and interface behaviour, which follow the audience
lifecycle.

- **Checking the terms:** customer data can't be uploaded until the Custom Audience Terms have
  been accepted. The terms are accepted per user per business, from inside one of the business's
  ad accounts; once a user accepts them for a business, they can manage customer file audiences in
  every ad account of that business. The tool reads two statuses in one call,
  `act_<AD_ACCOUNT_ID>?fields=tos_accepted,user_tos_accepted,business`:
  - **For the business:** `tos_accepted`, where a `custom_audience_tos` of `1` means the terms are
    signed for the business.
  - **For the user:** `user_tos_accepted`, whether the current user has signed the terms for the
    business that contains the ad account. It needs the user's own access token and doesn't work
    for system users. The docs don't show its response, so the tool shows it as returned.

  Neither response names the business the terms were signed for, so the tool works it out from how
  the ad account relates to the business:
  - **Owned by a business:** the terms are for the business that owns it (the ad account's
    `business`).
  - **Owned by one business and shared with another** (in the other business's
    `client_ad_accounts`): the terms are still for the business that owns it. For the other
    business to use Custom Audiences, a user accepts the terms from one of that business's own ad
    accounts.
  - **Acting on behalf of another business:** the terms are for the business it acts on behalf of.
    To accept them for the owning business, a user switches to one of its ad accounts that isn't
    acting on behalf of another business.

  The API can't tell the tool that an ad account acts on behalf of another business, so for such
  an ad account the business shown may be wrong; the tool links to the
  [Custom Audience Terms of Service](https://developers.facebook.com/documentation/ads-commerce/marketing-api/audiences/reference/custom-audience-terms-of-service)
  page, which describes each case. The tool shows both results, for example "Ad account A:
  accepted for Business A; you: accepted".
  Only a
  non-system user with a role on the ad account can accept the terms; a system user can read the
  status but can't accept them, and until they're accepted uploads fail with error `1870090`. The
  tool shows a flag on the ad account when the terms aren't accepted for the selected business, and
  holds uploads for it until they are.
- **Preparing the data:** the data comes from the advertiser's data warehouse. The user connects the
  warehouse of their choice; how the connection works depends on their own tech stack. The tool
  reads the data and prepares it on the server: it formats each key, hashes it where the API
  requires hashing, and sends only the prepared values. It doesn't show, log or store raw customer
  values or the requests that carry them. A column that already holds SHA-256 hashes (64
  hexadecimal characters) is sent as it is, without hashing it again.

  For each column the user maps to a key, the tool formats the value as below. Hashing is SHA-256,
  the only hashing the API accepts:

  | Key | Format | Hash before sending? |
  | --- | --- | --- |
  | Email (`EMAIL`) | Trim spaces and lowercase. | Yes |
  | Phone (`PHONE`) | Digits only, no leading zeros, with the country code in front when `COUNTRY` isn't sent. | Yes |
  | First name (`FN`), last name (`LN`), city (`CT`) | Lowercase letters, no punctuation. | Yes |
  | State (`ST`) | Lowercase two-letter code for US states; otherwise lowercase, no punctuation. | Yes |
  | Postcode (`ZIP`) | Lowercase, no spaces; first five digits for the US. | Yes |
  | Country (`COUNTRY`) | Lowercase two-letter ISO code. | Yes |
  | Birth year (`DOBY`) | Four digits. | Yes |
  | Gender (`GEN`) | `m` or `f`. | Yes |
  | Mobile advertiser ID (`MADID`) | Lowercase, with hyphens kept. | No: don't hash |
  | External ID (`EXTERN_ID`) | As held by the advertiser, in the same format every time. | No: don't hash |

  `MADID` and `EXTERN_ID` are never hashed, but any personal information sent with them, such as
  an email or a name, is hashed as above. Rows whose values don't fit the format are counted and
  left out, never shown. The columns chosen become the upload's `schema`, which must stay the same
  for every batch in a session.
- **Uploading in sequenced batches:** create the audience with
  `POST act_<AD_ACCOUNT_ID>/customaudiences`, `subtype=CUSTOM` and `customer_file_source`
  (`USER_PROVIDED_ONLY`, `PARTNER_PROVIDED_ONLY` or `BOTH_USER_AND_PARTNER_PROVIDED`), plus
  `audience_labels` if the user labels it now (see Applying the audience), then add the hashed rows
  with `POST <CUSTOM_AUDIENCE_ID>/users`. Each request takes up to 10,000 rows, so larger uploads
  are split into batches that share one `session` object: a `session_id` the tool generates (unique
  in the ad account), a `batch_seq` that starts at 1 and goes up by one for each batch, and
  `last_batch_flag: true` on the final batch (`estimated_num_total` is optional). The tool sends
  batches in order and records each one's result against its `batch_seq`, because one failed batch
  can fail the session: it only sends the last batch once every earlier batch has succeeded, and
  retries a failed batch with the same `session_id` and `batch_seq`. A session ends 90 minutes after
  its first batch even without `last_batch_flag`, and later batches are discarded, so a session that
  runs out of time starts again with a new `session_id`. Each response returns `num_received` (rows
  received in the session so far), `num_invalid_entries` (rows hashed wrongly, not an exact count)
  and up to 100 `invalid_entry_samples`, which the tool counts but never shows. To refresh an
  audience, `POST <CUSTOM_AUDIENCE_ID>/usersreplace` replaces all its rows in one session without
  resetting the learning phase of ad sets that use it; it needs `operation_status.code` `200`
  (normal) and fewer than 100 million people, and its errors use code `2650` (for example `1870158`
  when the session times out). Changes can take up to 24 hours to apply.
- **Replace sessions:** a replace session lasts at most 90 minutes from its first batch, and batches
  after that are rejected. A replace starts only when `operation_status.code` is `200` (normal).
  Only one replace can run at a time: while it runs, `operation_status.code` is `414` (the guide
  calls this `replace_in_progress`), and the tool doesn't start another replace or add or remove
  rows with `/users`. If the replace doesn't complete, `operation_status.code` becomes `415`
  (`replace_error`). The tool compares the numeric `code`, not the text. The schema of the first
  batch must stay the same for every batch. There's no API to resume part of a
  replace, so a replace that times out or fails is started again from the first batch with a new
  `session_id`, sending the whole list again, never only the remaining rows. An add session that
  times out can carry on with a new session for the remaining rows.
- **Refreshing on a schedule:** because the data comes from a warehouse connection, an audience can
  be kept up to date by running the prepare and upload steps on a schedule, for example a cron job
  that re-reads the warehouse table and replaces the audience's rows with `usersreplace`. How the
  schedule runs is deliberately left open: it depends on the agency's or advertiser's own tech
  stack.
- **Tracking upload sessions:** `GET <CUSTOM_AUDIENCE_ID>/sessions` lists the audience's upload
  sessions with `num_received`, `num_invalid_entries`, `stage` and `progress`, so the tool can
  confirm a session's outcome after the batches are sent. The docs don't list the values of `stage`
  or `progress`, so the tool shows them as returned; the sample data's `stage` follows the docs'
  wording for sessions, such as "Replace Session Finished". Once the upload is processed, the
  audience's size range (`approximate_count_lower_bound` and `approximate_count_upper_bound`) shows
  how many people it reaches.
- **Applying the audience:** two ways, both confirmed by the user before saving:
  - **Audience labels for value rules:** labels say what kind of people an audience contains, and
    value rules use them to bid more or less for every audience with a label, without a separate ad
    set for each audience. Set them with `audience_labels` when creating the audience, or later with
    `POST <CUSTOM_AUDIENCE_ID>`, and read them with `GET <CUSTOM_AUDIENCE_ID>?fields=audience_labels`.
    The allowed labels, from the audience guide, are the source of truth: `QUALIFIED_LEADS`,
    `DISQUALIFIED_LEADS`, `APP_USERS`, `TRIAL_USERS` and `ENGAGED_USERS` for engaged audiences, and
    `HIGH_VALUE_CUSTOMERS`, `LOW_VALUE_CUSTOMERS`, `AT_RISK`, `DISENGAGED` and `GENERAL_CUSTOMERS`
    for customers. For an audience shared with the ad account, pass `acting_account_id` on both the
    update and the read: the ad account then keeps its own labels on the audience, separate from the
    owner's, and the user needs edit permission on that ad account. To tell which audiences are
    shared, the audience's `sharing_status` gives its sharing status for the ad account, and
    `shared_account_info` lists the ad accounts and businesses it's shared with. The docs don't list
    the values of `sharing_status`, so the tool treats an audience as shared when
    `shared_account_info` lists the ad account, and shows `sharing_status` as returned.

    A value rule then bids more or less for every audience with a label through the
    `AUDIENCE_LABEL` criterion, with the `CONTAINS` operator and `criteria_value_types` of `NONE`
    (see [Value Rules Engine](../performance/value-rules-engine.md)).
  - **Ad set targeting:** add the audience to an ad set's `targeting.custom_audiences` (or
    `excluded_custom_audiences`) with `POST <ADSET_ID>`. The targeting spec is replaced as a whole,
    so read the current spec first, add the audience, and send it all back.
- **Reporting usage and performance:**
  - **Usage:** `GET act_<AD_ACCOUNT_ID>/customaudiences?fields=id,name,subtype,approximate_count_lower_bound,approximate_count_upper_bound,delivery_status,operation_status,time_content_updated,audience_labels`
    lists every custom audience in the ad account with its size range, status, labels and when its
    data was last refreshed (`time_content_updated`), and `GET <CUSTOM_AUDIENCE_ID>/ads` lists the
    ads that use each one. Follow the paging cursors to get every audience. To compare ad
    accounts, list the business's ad accounts with `<BUSINESS_ID>/owned_ad_accounts` and
    `<BUSINESS_ID>/client_ad_accounts`, then read each one's audiences and terms status.
  - **Audience status:** `delivery_status` and `operation_status` each return a `code` and a
    `description`. `delivery_status` says whether the audience can be used in ads: `200` ready,
    `300` too small (inactive), `400` or above not usable (for example a policy violation).
    `operation_status` gives the state of the last operation, including `200` normal, `100`
    expiring (unused in an active ad set for over two years), `450` out of date (not used in an ad
    for 30 days, or created over 90 days ago and never used), `410` no upload, `411` low match
    rate, `412` high rate of invalid entries, `414` replace in progress, `415` replace failed, `441`
    still being populated, `400` warning, `470` creating account inactive, `471` flagged for
    integrity reasons and `500` error. The tool shows each audience's codes and descriptions, and
    groups them into one status, checked in this order:

    | Status | Codes |
    | --- | --- |
    | **Not usable** | `delivery_status` `400` or above, or `operation_status` `470`, `471` or `500` |
    | **Too small** | `delivery_status` `300` |
    | **Upload issue** | `operation_status` `410`, `411`, `412` or `415` |
    | **Out of date** | `operation_status` `100` or `450` |
    | **In progress** | `operation_status` `414` or `441` |
    | **Warning** | `operation_status` `400` or `0` (status not available) |
    | **Ready** | `delivery_status` `200` and `operation_status` `200` |

    These statuses drive the summary widgets and charts.
  - **Performance:** the Insights API has no breakdown by custom audience or by audience label.
    The tool reports the performance of the ad sets that use the audience, from
    `act_<AD_ACCOUNT_ID>/insights` at `level=adset`; this only describes the audience on its own
    when it's the ad set's only included audience, so the tool marks ad sets that combine several.
    For Advantage+ shopping campaigns, `breakdowns=user_segment_key` splits results into new and
    existing customers, where existing customers are defined by a custom audience in the campaign's
    settings.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Custom Audience Terms Status

**Description:** For each ad account, whether the Custom Audience Terms have been accepted for the
business (`tos_accepted`, where a `custom_audience_tos` of `1` means signed) and by the current user
(`user_tos_accepted`, not available for system users), and which business they're accepted for,
shown as, for example, "Ad account A: accepted for Business A; you: accepted". The API doesn't name
the business, so it's worked out from the ad account: the business that owns it, whether or not it's
shared with another business, or the business it acts on behalf of. Only a non-system user with a
role on the ad account can accept the terms.

```solution-spec
name: Custom Audience Terms Status
kind: field
display_values:
  - key: terms_status
    value_type: STRING
  - key: accepted_for_business
    value_type: STRING
  - key: user_terms_status
    value_type: STRING
endpoint: act_<AD_ACCOUNT_ID>?fields=tos_accepted,user_tos_accepted,business
fields:
  - tos_accepted.custom_audience_tos
  - user_tos_accepted
  - business.name
granularity: One status per ad account.
time_window: Current response.
group_by:
  - ad_account_id
filters:
  - ad_account_id
missing_data: Show unknown and block customer-file audience writes when the terms status cannot be read. Show the business as unknown when it can't be worked out, and the user status as not available for a system user.
example:
  input:
    custom_audience_tos: 1
    user_tos_accepted: {custom_audience_tos: 1}
    business: {id: "123456789098765", name: Example retail business}
  expected: {terms_status: accepted, accepted_for_business: Example retail business, user_terms_status: accepted}
```

#### Name: Data Preparation Check

**Description:** For each mapped warehouse column, the key it maps to, how many rows were read, how
many were formatted and hashed, and how many were left out because their values didn't fit the
format. No customer values are shown.

```solution-spec
name: Data Preparation Check
kind: metric
display_values:
  - key: column
    value_type: STRING
  - key: key
    value_type: STRING
  - key: rows_read
    value_type: INTEGER
  - key: rows_prepared
    value_type: INTEGER
  - key: rows_left_out
    value_type: INTEGER
  - key: hashed
    value_type: BOOLEAN
endpoint: derived from the warehouse source and the tool's formatting and hashing
fields:
  - warehouse column
  - mapped key
  - row counts
formula: "Rows prepared: rows whose value fits the key's format after normalisation. Rows left out: rows read minus rows prepared. Hashed: for every key except MADID and EXTERN_ID, true once SHA-256 hashing has run, or when the column already held SHA-256 hashes. MADID and EXTERN_ID are never hashed, so there's no hashing check for them and hashed is null."
unit: Rows.
granularity: One value per mapped column and preparation run.
time_window: The preparation run.
group_by:
  - audience_id
  - key
filters:
  - ad_account_id
  - audience_id
missing_data: Show the check as pending until the warehouse read finishes; never show customer values.
threshold: null
example:
  input: {column: customer_email, key: EMAIL, rows_read: 25000, rows_fitting_format: 24620}
  expected: {column: customer_email, key: EMAIL, rows_read: 25000, rows_prepared: 24620, rows_left_out: 380, hashed: true}
```

#### Name: Audience Upload Session

**Description:** For each batch in an upload session, its sequence number, whether it's the last
batch, the rows sent, the session's received and invalid counts after it, and its outcome.

```solution-spec
name: Audience Upload Session
kind: field
display_values:
  - key: session_id
    value_type: STRING
  - key: batch_seq
    value_type: INTEGER
  - key: last_batch
    value_type: BOOLEAN
  - key: rows_sent
    value_type: INTEGER
  - key: num_received
    value_type: INTEGER
  - key: num_invalid_entries
    value_type: INTEGER
  - key: outcome
    value_type: STRING
endpoint: <CUSTOM_AUDIENCE_ID>/users
fields:
  - audience_id
  - session.session_id
  - session.batch_seq
  - session.last_batch_flag
  - session.estimated_num_total
  - payload.schema
  - num_received
  - num_invalid_entries
granularity: One value per upload batch.
time_window: One upload session.
group_by:
  - audience_id
  - session_id
  - batch_seq
filters:
  - ad_account_id
  - audience_id
  - session_id
missing_data: Show the batch as unknown when its response is unavailable; never assume it was received, and don't send the last batch until it's resolved.
example:
  input: {session_id: "7301", batch_seq: 3, last_batch_flag: false, rows_sent: 10000, num_received: 30000, num_invalid_entries: 150}
  expected: {session_id: "7301", batch_seq: 3, last_batch: false, rows_sent: 10000, num_received: 30000, num_invalid_entries: 150, outcome: Received}
```

#### Name: Upload Session Status

**Description:** For each upload session, its stage and progress, and the rows received and
invalid.

```solution-spec
name: Upload Session Status
kind: field
display_values:
  - key: session_id
    value_type: STRING
  - key: stage
    value_type: STRING
  - key: progress
    value_type: STRING
  - key: num_received
    value_type: INTEGER
  - key: num_invalid_entries
    value_type: INTEGER
endpoint: <CUSTOM_AUDIENCE_ID>/sessions
fields:
  - data[].session_id
  - data[].stage
  - data[].progress
  - data[].num_received
  - data[].num_invalid_entries
  - data[].start_time
  - data[].end_time
granularity: One value per upload session.
time_window: The session.
group_by:
  - audience_id
  - session_id
filters:
  - ad_account_id
  - audience_id
missing_data: Show the session as processing until the counts are returned; changes can take up to 24 hours.
example:
  input: {session_id: "7301", stage: finished, progress: "100", num_received: "41200", num_invalid_entries: "150"}
  expected: {session_id: "7301", stage: finished, progress: "100", num_received: 41200, num_invalid_entries: 150}
```

#### Name: Invalid Entry Rate

**Description:** The share of rows received in an upload session that were hashed or formatted
wrongly. `num_invalid_entries` isn't an exact count, so the rate is approximate.

```solution-spec
name: Invalid Entry Rate
kind: metric
value_type: FLOAT
endpoint: <CUSTOM_AUDIENCE_ID>/users and <CUSTOM_AUDIENCE_ID>/sessions
fields:
  - num_received
  - num_invalid_entries
formula: Divide num_invalid_entries by num_received, then multiply by 100, using the session totals.
unit: Percentage.
granularity: One value per audience upload session.
time_window: One upload session.
group_by:
  - audience_id
  - session_id
filters:
  - ad_account_id
  - audience_id
  - session_id
missing_data: Show unavailable when either count is absent or the denominator is zero.
threshold: null
example:
  input:
    num_received: 1000
    num_invalid_entries: 20
  expected: 2
```

#### Name: Audience Labels

**Description:** For each audience, its labels for this ad account, which value rules use to bid
more or less for it.

```solution-spec
name: Audience Labels
kind: field
display_values:
  - key: audience_id
    value_type: STRING
  - key: name
    value_type: STRING
  - key: audience_labels
    value_type: STRING
endpoint: <CUSTOM_AUDIENCE_ID>?fields=name,audience_labels&acting_account_id=<AD_ACCOUNT_ID>
fields:
  - id
  - name
  - audience_labels
granularity: One value per audience.
time_window: Current audience.
group_by:
  - audience_id
filters:
  - ad_account_id
  - audience_id
missing_data: Show No labels when none are set, and unavailable when the audience can't be read.
example:
  input: {id: "120200000009001", name: Loyalty members, audience_labels: [HIGH_VALUE_CUSTOMERS]}
  expected: {audience_id: "120200000009001", name: Loyalty members, audience_labels: HIGH_VALUE_CUSTOMERS}
```

#### Name: Audience Usage

**Description:** For every custom audience in the ad account, its type, size range, delivery and
operation status, labels, when its data was last refreshed, and how many ads use it. Labels are
shown as the API returns them, and can only be the documented values: `QUALIFIED_LEADS`,
`DISQUALIFIED_LEADS`, `APP_USERS`, `TRIAL_USERS`, `ENGAGED_USERS`, `HIGH_VALUE_CUSTOMERS`,
`LOW_VALUE_CUSTOMERS`, `AT_RISK`, `DISENGAGED` and `GENERAL_CUSTOMERS`.

```solution-spec
name: Audience Usage
kind: field
display_values:
  - key: audience_id
    value_type: STRING
  - key: name
    value_type: STRING
  - key: subtype
    value_type: STRING
  - key: size_lower
    value_type: INTEGER
  - key: size_upper
    value_type: INTEGER
  - key: delivery_status
    value_type: STRING
  - key: operation_status
    value_type: STRING
  - key: labels
    value_type: STRING
  - key: last_refreshed
    value_type: STRING
  - key: ads_using
    value_type: INTEGER
endpoint: act_<AD_ACCOUNT_ID>/customaudiences?fields=id,name,subtype,approximate_count_lower_bound,approximate_count_upper_bound,delivery_status,operation_status,time_content_updated,audience_labels and <CUSTOM_AUDIENCE_ID>/ads
fields:
  - data[].id
  - data[].name
  - data[].subtype
  - data[].audience_labels
  - approximate_count_lower_bound
  - approximate_count_upper_bound
  - delivery_status
  - operation_status
  - time_content_updated
  - ads.data[].id
granularity: One value per custom audience in the ad account.
time_window: Current audience.
group_by:
  - audience_id
filters:
  - ad_account_id
  - audience_id
  - subtype
missing_data: Show the size as unavailable while the audience is still processing.
example:
  input: {id: "120200000009001", name: Loyalty members, subtype: CUSTOM, audience_labels: [HIGH_VALUE_CUSTOMERS], approximate_count_lower_bound: 26000, approximate_count_upper_bound: 31000, delivery_status: {code: 200}, operation_status: {code: 200}, time_content_updated: 1793001600, ads: [{id: "1"}, {id: "2"}, {id: "3"}]}
  expected: {audience_id: "120200000009001", name: Loyalty members, subtype: CUSTOM, size_lower: 26000, size_upper: 31000, delivery_status: "200", operation_status: "200", labels: HIGH_VALUE_CUSTOMERS, last_refreshed: "2026-10-26", ads_using: 3}
```

#### Name: Audience Status Counts

**Description:** For each ad account, how many custom audiences are in each status, grouped from
their `delivery_status` and `operation_status` codes: Not usable, Too small, Upload issue, Out of
date, In progress, Warning or Ready.

```solution-spec
name: Audience Status Counts
kind: metric
value_type: INTEGER
endpoint: derived from Audience Usage
fields:
  - delivery_status.code
  - operation_status.code
formula: "Give each audience one status, checked in order: Not usable when delivery_status.code is 400 or above or operation_status.code is 470, 471 or 500; Too small when delivery_status.code is 300; Upload issue when operation_status.code is 410, 411, 412 or 415; Out of date when it's 100 or 450; In progress when it's 414 or 441; Warning when it's 400 or 0; Ready when both codes are 200. Count audiences by ad account and status."
unit: Audiences.
granularity: One value per ad account and status.
time_window: Current audiences.
group_by:
  - ad_account_id
  - status
filters:
  - ad_account_id
  - subtype
missing_data: Count an audience whose status can't be read as Warning, and show the count as partial.
threshold: null
example:
  input:
    ad_account_id: act_1001
    audiences:
      - {delivery_status: {code: 200}, operation_status: {code: 200}}
      - {delivery_status: {code: 200}, operation_status: {code: 450}}
      - {delivery_status: {code: 300}, operation_status: {code: 200}}
  expected: {Ready: 1, Out of date: 1, Too small: 1}
```

#### Name: Ad Accounts with Terms Not Accepted

**Description:** Across the business's ad accounts, how many haven't accepted the Custom Audience
Terms, out of the total.

```solution-spec
name: Ad Accounts with Terms Not Accepted
kind: metric
value_type: INTEGER
endpoint: derived from Custom Audience Terms Status for each ad account in <BUSINESS_ID>/owned_ad_accounts and <BUSINESS_ID>/client_ad_accounts
fields:
  - tos_accepted.custom_audience_tos
formula: Count the business's ad accounts whose custom_audience_tos isn't accepted.
unit: Ad accounts.
granularity: One value per business.
time_window: Current response.
group_by:
  - business_id
filters: []
missing_data: Count an ad account whose terms status can't be read as not accepted, and show the count as partial.
threshold: null
example:
  input:
    ad_accounts:
      - {id: act_1001, custom_audience_tos: 1}
      - {id: act_1002, custom_audience_tos: 0}
      - {id: act_1003, custom_audience_tos: 1}
  expected: 1
```

#### Name: Audience Performance

**Description:** For each audience, the ad sets that use it, with their spend and results, and
whether the audience is the ad set's only included audience (the only case where the results
describe the audience on its own).

```solution-spec
name: Audience Performance
kind: metric
display_values:
  - key: audience_id
    value_type: STRING
  - key: adset_id
    value_type: STRING
  - key: adset_name
    value_type: STRING
  - key: only_audience
    value_type: BOOLEAN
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
endpoint: <CUSTOM_AUDIENCE_ID>/ads, <ADSET_ID>?fields=targeting and act_<AD_ACCOUNT_ID>/insights?level=adset
fields:
  - adset_id
  - adset_name
  - targeting.custom_audiences
  - spend
  - actions
  - cost_per_action_type
formula: Use as returned.
unit: As returned by the Insights API.
granularity: One value per audience and ad set.
time_window: The selected reporting window.
group_by:
  - audience_id
  - adset_id
filters:
  - ad_account_id
  - audience_id
missing_data: Show unavailable for an ad set with no delivery in the window; never show zero.
threshold: null
example:
  input: {audience_id: "120200000009001", adset_id: "120200000000201", adset_name: Loyalty retargeting, targeting: {custom_audiences: [{id: "120200000009001"}]}, spend: "1500.00", actions: [{action_type: purchase, value: "60"}]}
  expected: {audience_id: "120200000009001", adset_id: "120200000000201", adset_name: Loyalty retargeting, only_audience: true, spend: 1500, results: 60, cost_per_result: 25}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Data Preparation

A list of the mapped columns, each with its key, rows read, rows prepared, rows left out and whether
it's hashed. It shows the data is ready to upload without showing any customer values.

```solution-spec
name: Data Preparation
kind: widget
type: status_list
metrics:
  - Data Preparation Check
group_by:
  - key
accessible_name: Mapped columns with their key, row counts and hashing status
```

#### Upload Progress

A table of the batches in an upload session, in sequence order, with the rows sent, the session's
received and invalid counts after each batch, and each batch's outcome. A failed batch is marked,
and the last batch waits until every earlier batch has succeeded.

```solution-spec
name: Upload Progress
kind: widget
type: table
fields:
  - Audience Upload Session
group_by:
  - session_id
  - batch_seq
accessible_name: Upload batches in sequence order with their counts and outcome
```

#### Session Results

For each upload session, its stage and progress and its invalid entry rate, with the audience's size
range once the upload is processed. A high invalid rate usually means the data wasn't formatted or
hashed correctly.

```solution-spec
name: Session Results
kind: widget
type: bar
fields:
  - Upload Session Status
  - Audience Usage
metrics:
  - Invalid Entry Rate
group_by:
  - session_id
accessible_name: Invalid entry rate by upload session, with the audience's size range
```

#### Audience Labels

A table of the audiences with their labels, where the user can add or change labels for value
rules, choosing from the audience guide's labels. Shared audiences are marked, and their labels are this ad
account's own.

```solution-spec
name: Audience Labels
kind: widget
type: table
fields:
  - Audience Labels
group_by:
  - audience_id
accessible_name: Audiences with their labels for value rules
```

#### Audience Summary

A row of widgets at the top of the overview: the total number of custom audiences, how many need
attention (any status other than Ready), and how many of the business's ad accounts haven't accepted
the Custom Audience Terms. Each widget opens the audiences or ad accounts behind it.

```solution-spec
name: Audience Summary
kind: widget
type: number
metrics:
  - Audience Status Counts
  - Ad Accounts with Terms Not Accepted
group_by:
  - status
accessible_name: Total audiences, audiences needing attention and ad accounts with terms not accepted
```

#### Audiences by Status

A doughnut chart of the selected ad account's audiences (or all ad accounts' audiences) by status:
Ready, Not usable, Too small, Upload issue, Out of date, In progress and Warning, with the count in
the middle. Selecting a slice filters the overview table to those audiences.

```solution-spec
name: Audiences by Status
kind: widget
type: doughnut
metrics:
  - Audience Status Counts
group_by:
  - status
accessible_name: Custom audiences by status, as a doughnut chart
```

#### Status by Ad Account

One stacked bar per ad account in the business, split by audience status, with ad accounts whose
terms aren't accepted flagged. Use it to see which ad accounts have the most audiences needing
attention.

```solution-spec
name: Status by Ad Account
kind: widget
type: stacked_bar
metrics:
  - Audience Status Counts
group_by:
  - ad_account_id
  - status
accessible_name: Custom audiences by status for each ad account
```

#### Audiences Overview

For the selected ad account (or all ad accounts), a table of every custom audience: its status,
name and type, size range, delivery and operation status, labels, when it was last refreshed, and
how many ads use it. Audiences that need attention are highlighted. The user can sort and filter the
table, and open an audience to upload to it, label it or see its performance.

```solution-spec
name: Audiences Overview
kind: widget
type: table
fields:
  - Audience Usage
group_by:
  - audience_id
accessible_name: Every custom audience in the ad account with its size, status, labels, last refresh and ads using it
```

#### Audience Performance

A table of the ad sets that use each audience, with their spend, results and cost per result. Ad
sets where the audience isn't the only included audience are marked, since their results also
reflect the other audiences.

```solution-spec
name: Audience Performance
kind: widget
type: table
metrics:
  - Audience Performance
group_by:
  - audience_id
  - adset_id
accessible_name: Ad sets using each audience with their spend, results and cost per result
```

#### Data Source Form

The form for the audience's data: the warehouse source (the connection and table) and the key each
column maps to. **Prepare and hash data** formats and hashes the data; no
customer values are shown.

```solution-spec
name: Data Source Form
kind: widget
type: form
inputs:
  - Warehouse source
  - Column mapping
submit: Prepare and hash data
accessible_name: Choose and map the audience data
```

### User interface

This section specifies how the mock-up user interface combines the audiences overview, the audience
lifecycle steps and states.

#### Mock-up requirements

A **business selector** and an **ad account selector** sit at the top of every screen; the ad
account selector also offers **All ad accounts** on the overview. When an ad account hasn't
accepted the Custom Audience Terms for the selected business, a **terms flag** shows next to it,
saying which business the terms are accepted for, if any, and whether the current user has
accepted them (for example "Ad account A: accepted for Business A; you: not accepted"), and that a
non-system user with a role on the ad account must accept them, with a link to the Custom Audience
Terms of Service page; uploads are held until the terms are accepted.

1. **Audiences overview:** the home view. **Audience Summary** widgets sit at the top, with
   **Audiences by Status** (a doughnut chart) and, for all ad accounts, **Status by Ad Account**
   beside it. **Audiences Overview** lists every custom audience with its status, last refresh and
   other figures; selecting a widget, slice or bar filters it. **New audience** starts the steps
   below, and opening an audience goes to the step the user picks for it.
2. **Prepare data:** the user connects a **warehouse source** (the connection and table), then maps
   each column to a key, and the tool formats and hashes the data on the server. **Data
   Preparation** shows the row counts and hashing status. No customer values are shown at any step.
3. **Upload:** the user creates an audience (name, customer file source and optional labels) or
   picks an existing one, and chooses to add rows or replace all rows, and optionally a refresh
   schedule for keeping it up to date. A confirmation names the audience, the session and the
   number of batches. **Upload Progress** shows each batch in sequence, and **Session Results**
   shows the invalid rate and, once processed, the audience's size range. A failed batch can be
   retried with the same sequence number; the last batch is held until every earlier one succeeds.
4. **Apply:** **Audience Labels**, where the user adds labels for value rules from the audience
   guide's list, and **Add to ad set**, which adds the audience to an ad set's targeting after a
   confirmation showing the ad set's full targeting before and after. A link to Targeting & Reach
   Estimate shows the reach for a targeting spec that includes the audience.
5. **Report:** **Audience Performance**, with a reporting window filter.

Terms not accepted, data not ready, a failed batch, a session that ran out of time, a session still
processing, missing permission and missing asset access each have their own state, and none of them
shows customer data.

```solution-spec
name: Audience Uploader
kind: interface
solution: audience-uploader
journey:
  - screen: Audiences overview
    includes:
      - Business selector
      - Ad account selector
      - Terms flag
      - Audience Summary
      - Audiences by Status
      - Status by Ad Account
      - Audiences Overview
    actions:
      - Select business
      - Select ad account
      - Select all ad accounts
      - Filter by status
      - Sort and filter audiences
      - Open audience
      - New audience
  - screen: Prepare data
    includes:
      - Data Source Form
      - Data Preparation
    actions:
      - Connect warehouse source
      - Map column to key
      - Prepare and hash data
  - screen: Upload
    includes:
      - Audience selector
      - Upload Progress
      - Session Results
    actions:
      - Create customer-file audience
      - Select existing audience
      - Choose add or replace
      - Set refresh schedule
      - Confirm upload
      - Retry failed batch
  - screen: Apply
    includes:
      - Audience Labels
      - Ad set targeting
    actions:
      - Edit audience labels
      - Add to ad set
      - Confirm targeting change
      - Open reach estimate
  - screen: Report
    includes:
      - Audience Performance
    actions:
      - Choose reporting window
widgets:
  - Audience Summary
  - Audiences by Status
  - Status by Ad Account
  - Audiences Overview
  - Data Preparation
  - Upload Progress
  - Session Results
  - Audience Labels
  - Audience Performance
  - Data Source Form
filters:
  - Ad account
  - Audience status
  - Audience
  - Audience type
  - Upload session
  - Reporting window
states:
  - state: Loading
    response: Keep the ad account, audience and session while data loads
  - state: Terms not accepted
    response: Show the terms flag on the ad account, say which business the status applies to, and hold uploads until a non-system user with a role on the ad account accepts the terms
  - state: Data not ready
    response: Show the row counts left out by key without showing any customer values
  - state: Batch failed
    response: Mark the batch, hold the last batch, and offer a retry with the same sequence number
  - state: Session timed out
    response: Explain that the 90-minute session ended; for an add, start a new session for the remaining rows; for a replace, start a new replace session that sends the whole list again from the first batch
  - state: Session processing
    response: Explain that the session's counts can take up to 24 hours
  - state: Missing app permission
    response: Identify the permission required for the requested audience operation
  - state: Missing asset access
    response: Distinguish ad account and audience access from app permission
```
