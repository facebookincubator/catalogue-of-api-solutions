## Leads Retrieval Set-up & Checker

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** An overview of an advertiser's Pages and whether each is set up to send leads
through a webhook, with a set-up wizard for any Page that isn't. Subscribing an app to a Page for lead retrieval is a multi-step process that
needs both an app access token and a Page access token; this tool walks through each step, makes the
calls and checks the result. It also enables more efficient troubleshooting of leads retrieval
issues.

**Strategic opportunity:** Reduction in number of lead ads issues, increased quality of leads.

**KPIs:** increased campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [App API](https://developers.facebook.com/docs/graph-api/reference/application/) | Read and write changes to developer apps. |
| [Pages API](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-pages) | Install apps (webhook connections) enabling leads retrieval. |
| [Lead Ads retrieval](https://developers.facebook.com/docs/marketing-api/guides/lead-ads/retrieving#webhooks) | The end-to-end guide to retrieving leads by webhook or bulk read. |
| [Webhooks for Leadgen](https://developers.facebook.com/docs/graph-api/webhooks/getting-started/webhooks-for-leadgen) | Subscribe an app to the `leadgen` webhook and install it on a Page. |
| [App subscriptions](https://developers.facebook.com/docs/graph-api/reference/application/subscriptions) | Create and read the app's webhook subscriptions (needs an app access token). |
| [Page subscribed apps](https://developers.facebook.com/docs/graph-api/reference/page/subscribed_apps) | Install the app on a Page and check it's installed (needs a Page access token). |
| [Lead Ads testing](https://developers.facebook.com/docs/marketing-api/guides/lead-ads/testing-troubleshooting/) | Send a test lead to confirm the webhook works. |

> *Note:* [sample apps](https://developers.facebook.com/docs/graph-api/webhooks/sample-apps/) are provided on GitHub.

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records end-to-end lead-retrieval constraints. The sections below define the exact
fields, calculations, widgets and interface behaviour.

- **Pages overview:** list the user's Pages with `GET /me/accounts?fields=id,name,tasks,access_token`
  and a user access token with `pages_show_list`. Each Page comes with its Page access token, used for
  that Page's calls and never shown. A Page is set up when `GET /{page-id}/subscribed_apps` lists the
  app with `leadgen` in its `subscribed_fields`.
- **Webhook set-up steps:** the wizard guides these steps in order for one Page, and checks each one:
  - **App ready:** the developer app must be a Business app. If the app and Page are owned by the
    same business, Standard Access is enough; if another business owns the Page, the app needs
    Advanced Access. The API doesn't report these, so the user confirms them.
  - **Subscribe the app to the `leadgen` webhook:** `POST /{app-id}/subscriptions` with
    `object=page`, `fields=leadgen`, `callback_url` and `verify_token`, using an **app access
    token**. The callback URL must complete the verification handshake. Read the current
    subscriptions first with `GET /{app-id}/subscriptions`.
  - **Install the app on the Page:** `POST /{page-id}/subscribed_apps` with
    `subscribed_fields=leadgen`, using a **Page access token** from a person who can advertise on
    the Page. It needs `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`,
    `pages_read_engagement` and `ads_management`. Use the Page's access token from `/me/accounts`, or
    one the user pastes from the Graph API Explorer.
  - **Check the Page subscription:** `GET /{page-id}/subscribed_apps`, with the Page access token,
    must list the app with `leadgen` in its `subscribed_fields`.
  - **Send a test lead** with `POST /{form-id}/test_leads` to confirm a lead reaches the webhook
    (see the test-lead lifecycle below).
  The app subscription is made once per app; for later Pages it already shows as done.
- **Tokens:** the app access token comes from `GET /oauth/access_token` with the app ID, app secret
  and `grant_type=client_credentials`, made on the server so the secret never reaches the page. The
  user access token comes from Facebook Login or is pasted by the user. Never show a token after it's
  entered, and never put it in code, logs or sample data.
- **Bulk read instead of a webhook:** reading leads in bulk needs the `leads_retrieval` permission
  through App Review, with `pages_manage_ads` and `pages_read_engagement`, and the client must have
  signed the lead ads terms.
- **Access chain:** Check the app permission, app webhook subscription, Page installation and Page
  or form access separately. A blocked prerequisite produces a not-checked state for downstream
  checks rather than a cascade of failures.
- **Webhook verification:** The app endpoint must complete the verification handshake and retain
  each lead event durably before acknowledging it. Preserve unresolved events as partial instead of
  discarding them.
- **Test-lead lifecycle:** A form supports one test lead at a time, and an existing test lead must
  be deleted before another is created. Read it with `GET /{form-id}/test_leads`, delete it with
  `DELETE /{lead-id}` (only the lead's owner can delete it), then create a new one with
  `POST /{form-id}/test_leads`. Creating needs a Page access token from someone with the Advertiser
  role or above on the Page. Deletion is an explicit, confirmed step, never automatic.
- **Lead retrieval:** Bulk reads belong to the ad and form edges, not the ad-set edge. Follow
  pagination, pace reads against the Page-specific limit and keep form-level and ad-level results
  attributable to their source.
- **Missing data:** A check that could not run is unavailable, not failed. Keep a webhook delivery,
  retrievability failure and empty accessible lead set as different outcomes.
- **Write safety and errors:** Confirm the app subscription, the Page installation and test-lead
  creation or deletion before each write. Error codes for the Page installation are listed on the
  Page subscribed apps reference.
  Retry transient checks with backoff; correct permissions, subscriptions and validation errors
  before retrying, and never repeat a write with an unknown result.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Pages

**Description:** List the user's Pages by name and Page ID.

```solution-spec
name: Pages
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: id
    value_type: STRING
endpoint: /me/accounts?fields=id,name,tasks,access_token
fields:
  - data[].id
  - data[].name
  - data[].tasks
granularity: One value per Page.
time_window: Current API response.
group_by:
  - page_id
filters:
  - page_id
missing_data: Show that the Pages couldn't be loaded and offer a retry.
example:
  input: {data: [{id: page-2, name: Summer offers, tasks: [ADVERTISE, MANAGE]}]}
  expected: {name: Summer offers, id: page-2}
```

#### Name: Number of Pages

**Description:** Count the user's Pages.

```solution-spec
name: Number of Pages
kind: metric
value_type: INTEGER
endpoint: /me/accounts
fields:
  - data[].id
formula: Count the Pages returned, following every page of results.
unit: Pages.
granularity: One value per user.
time_window: Current API response.
group_by:
  - user
filters:
  - page_id
missing_data: Show unavailable when the Page list is incomplete or can't be read.
threshold: null
example:
  input: {data: [{id: page-1}, {id: page-2}, {id: page-3}]}
  expected: 3
```

#### Name: Pages Set Up for Leads

**Description:** Count the Pages where the app is installed with the `leadgen` webhook.

```solution-spec
name: Pages Set Up for Leads
kind: metric
value_type: INTEGER
endpoint: /me/accounts; /{page-id}/subscribed_apps for each Page
fields:
  - data[].id
  - subscribed_apps.data[].id
  - subscribed_apps.data[].subscribed_fields
formula: Count the Pages whose subscribed apps include the app with leadgen in subscribed_fields.
unit: Pages.
granularity: One value per user and app.
time_window: Current API response.
group_by:
  - user
  - app_id
filters:
  - page_id
missing_data: Show unavailable when any Page's subscribed apps can't be read, rather than counting it as not set up.
threshold: null
example:
  input: {pages: [page-1, page-2, page-3], set_up: [page-1]}
  expected: 1
```

#### Name: Leads Retrieval Check

**Description:** Show the result of each set-up step for a Page: app ready, app subscribed to
`leadgen`, app installed on the Page, Page subscription checked and test lead received. The tool
records the step name and its status (done, to do, failed or not checked) from the API responses.

```solution-spec
name: Leads Retrieval Check
kind: field
display_values:
  - key: check_name
    value_type: STRING
  - key: status
    value_type: STRING
endpoint: /{app-id}/subscriptions; /{page-id}/subscribed_apps; /{form-id}/test_leads; /{form-id}/leads
fields:
  - subscriptions.data[].object
  - subscriptions.data[].fields
  - subscribed_apps.data[].id
  - subscribed_apps.data[].subscribed_fields
  - test_leads.data[].id
  - test_leads.data[].created_time
  - leads.data[].id
  - error.code
granularity: One result per Page, form and set-up step.
time_window: Current checker run.
group_by:
  - page_id
  - form_id
  - check_name
filters:
  - page_id
  - form_id
  - status
missing_data: Show not checked when an earlier step isn't done; do not report it as failed.
example:
  input:
    check_name: page_subscription
    page_id: page-1
    subscribed_apps: [{id: app-1, subscribed_fields: [leadgen]}]
  expected:
    check_name: page_subscription
    status: done
```

#### Name: App Webhook Subscription

**Description:** Show the app's webhook subscription for Pages: whether it includes the `leadgen`
field, its callback URL and whether it's active.

```solution-spec
name: App Webhook Subscription
kind: field
display_values:
  - key: object
    value_type: STRING
  - key: fields
    value_type: STRING
  - key: callback_url
    value_type: STRING
  - key: active
    value_type: BOOLEAN
endpoint: /{app-id}/subscriptions
fields:
  - data[].object
  - data[].fields
  - data[].callback_url
  - data[].active
granularity: One value per app and object type.
time_window: Current configuration.
group_by:
  - app_id
  - object
filters:
  - app_id
missing_data: Show not subscribed when no page subscription is returned, and unknown when the app access token can't read subscriptions.
example:
  input: {data: [{object: page, fields: [leadgen], callback_url: "https://example.com/webhook", active: true}]}
  expected: {object: page, fields: leadgen, callback_url: "https://example.com/webhook", active: true}
```

#### Name: Page Subscribed Apps

**Description:** Show the apps installed on the Page and the webhook fields each one receives, to
confirm the app is installed with `leadgen`.

```solution-spec
name: Page Subscribed Apps
kind: field
display_values:
  - key: app_name
    value_type: STRING
  - key: app_id
    value_type: STRING
  - key: subscribed_fields
    value_type: STRING
endpoint: /{page-id}/subscribed_apps
fields:
  - data[].id
  - data[].name
  - data[].subscribed_fields
granularity: One value per Page and installed app.
time_window: Current configuration.
group_by:
  - page_id
  - app_id
filters:
  - page_id
missing_data: Show not installed when the app isn't listed, and unknown when the Page access token can't read the installed apps.
example:
  input: {data: [{id: app-1, name: Leads connector, subscribed_fields: [leadgen]}]}
  expected: {app_name: Leads connector, app_id: app-1, subscribed_fields: leadgen}
```

#### Name: Setup Completion

**Description:** Show the share of runnable end-to-end checks that succeeded.

```solution-spec
name: Setup Completion
kind: metric
value_type: FLOAT
endpoint: Calculated from Leads Retrieval Check; no extra API call
fields:
  - check_name
  - status
formula: Divide successful checks by checks that ran, then multiply by 100. Exclude checks marked not checked because a prerequisite was unavailable.
unit: Percentage.
granularity: One value per Page and lead form.
time_window: Current checker run.
group_by:
  - page_id
  - form_id
filters:
  - page_id
  - form_id
missing_data: Show unavailable when no checks could run and mark partial when one or more checks were blocked.
threshold: null
example:
  input:
    successful_checks: 4
    executed_checks: 5
  expected: 80
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Number of Pages

A single number showing how many Pages the user has.

```solution-spec
name: Number of Pages
kind: widget
type: number
metrics:
  - Number of Pages
group_by:
  - user
accessible_name: Number of Pages
```

#### Set Up for Leads

A single number showing how many of those Pages have the app installed with the `leadgen` webhook,
so leads reach the webhook. Read it against Number of Pages to see how many still need setting up.

```solution-spec
name: Set Up for Leads
kind: widget
type: number
metrics:
  - Pages Set Up for Leads
group_by:
  - user
accessible_name: Number of Pages set up to send leads through the webhook
```

#### Pages Overview

A table with three columns: **Name**, **Page ID** and **Leads webhook**. In the Leads webhook
column, a Page that isn't set up has its own **Set up leads webhook** button; a Page that is set up
shows a tick and a greyed-out button that can't be pressed. Whether a Page is set up comes from its
Page Subscribed Apps.

```solution-spec
name: Pages Overview
kind: widget
type: table
fields:
  - Pages
group_by:
  - page_id
accessible_name: Pages by name and Page ID, with a Set up leads webhook button, ticked when already set up
```

#### Webhook Set-up Steps

The set-up wizard for one Page. Show the five steps in order — app ready, subscribe the app to
`leadgen`, install the app on the Page, check the Page subscription, send a test lead — each with its
status and the button for that step. Under the subscribe and install steps, show the App Webhook Subscription and Page
Subscribed Apps results. Show Setup Completion at the top.

```solution-spec
name: Webhook Set-up Steps
kind: widget
type: status_list
fields:
  - Leads Retrieval Check
  - App Webhook Subscription
  - Page Subscribed Apps
metrics:
  - Setup Completion
group_by:
  - page_id
  - form_id
  - check_name
accessible_name: Webhook set-up steps for leads retrieval with the status of each and overall completion
```

### User interface

This section specifies how the mock-up user interface combines the setup scorecard, check details,
filters, actions and states.

#### Mock-up requirements

Build one screen: the Pages overview. It shows the Number of Pages and how many are Set Up for
Leads, then the Pages Overview table with separate Name and Page ID columns and a Leads webhook
column. A Page that isn't set up has a **Set up leads webhook** button; a Page that's set up shows a
tick and a greyed-out button.

Pressing Set up leads webhook opens the set-up wizard for that Page on the same screen. It shows the
five steps in order, each with its status (done, to do, failed or not checked) and one button:

1. **App ready:** the user confirms the app is a Business app with the right access level.
2. **Subscribe the app to leadgen:** the user enters the callback URL and verify token; the tool
   shows what it will create and asks for confirmation. Already done if the app is subscribed.
3. **Install the app on the Page:** the tool asks for confirmation, then installs the app with
   `leadgen` using the Page's access token.
4. **Check the Page subscription:** the tool reads the Page Subscribed Apps and confirms the app is
   listed with `leadgen`.
5. **Send a test lead:** an existing test lead must be deleted before another is created.

A step that depends on an earlier step that isn't done shows as not checked, not failed. Selecting a
failed step shows what the API returned and the next thing to do. When all steps are done, the Page
shows a tick in the overview and is counted in Set Up for Leads. Tokens are never shown.

No-data, partial, missing-permission and missing-asset states remain distinct. Errors identify the
failing step and offer a retry only when it cannot duplicate a write.

```solution-spec
name: Leads Retrieval Set-up Checker
kind: interface
journey:
  - screen: Pages overview
    includes:
      - Number of Pages
      - Set Up for Leads
      - Pages Overview
      - Webhook Set-up Steps
    actions:
      - Set up leads webhook
      - Check app
      - Subscribe app to leadgen
      - Install app on Page
      - Check Page subscription
      - Create test lead
      - Delete existing test lead
      - Confirm write
      - Cancel
      - Open failed step
widgets:
  - Number of Pages
  - Set Up for Leads
  - Pages Overview
  - Webhook Set-up Steps
filters:
  - Page
  - Set-up status
states:
  - state: Loading
    response: Preserve the selected Page while checks run
  - state: No data
    response: Explain that the user has no Pages to set up
  - state: Partial data
    response: Identify steps not checked because an earlier step isn't done
  - state: Page already set up
    response: Show a tick and a greyed-out Set up leads webhook button that can't be pressed
  - state: Write awaiting confirmation
    response: Show the subscription or installation that will be made and make no write until the user confirms
  - state: Existing test lead
    response: Require deletion of the existing test lead before creating another
  - state: Missing app permission
    response: Identify the missing app permission or access level
  - state: Missing asset access
    response: Explain the missing Page or form access
  - state: Error
    response: Show the failing step and offer a safe retry when appropriate
```
