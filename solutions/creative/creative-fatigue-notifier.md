## Creative Fatigue Notifier

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This solution creates a system to receive creative fatigue notifications in a
real-time basis, using webhooks. Creative fatigue notifications are identical to [those which appear in Ads Manager](https://www.facebook.com/business/help/1346816142327858?id=561906377587030).

**Strategic opportunity:** Reactively and proactively identify creative fatigue issues, reduction in wasted budget, improved campaign performance.

**KPIs:** improved campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Creative Fatigue Webhook](https://developers.facebook.com/documentation/ads-commerce/marketing-api/ads-webhooks/creative-fatigue) | Subscribe to creative fatigue as a webhook; notifies issues in real time via HTTPS. |
| [Ads API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-account) | Read and write of apps to ad-account subscriptions. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records creative-fatigue API constraints. The sections below define the exact fields,
calculations, widgets and interface behaviour.

- **Signal retrieval:** Combine proactive recommendation reads with reactive `creative_fatigue`
  webhook events. Preserve signal source and affected ad identity so duplicate notifications can be
  reconciled instead of creating duplicate alerts.
- **Webhook set-up:** The webhook needs two subscriptions, each made with a different access token.
  The app subscription tells Meta which fields to send and where to send them. The ad account
  subscription connects each ad account so its events are delivered. Show the health of each one
  separately. See the steps below.
- **Access:** Recommendation reads require `ads_read` (or `ads_management`) and access to the ad
  account. Missing app permission, missing ad-account access and an unconfigured webhook are distinct
  states.
- **Missing data:** Keep a webhook event whose ad cannot be resolved as partial; do not discard it
  or count it as a fully actionable alert.
- **Errors:** Retry transient retrieval or delivery failures with backoff. Correct subscription,
  permission and validation errors before retrying.

#### Setting up the webhook

Build getting the app access token, subscribing the app and connecting each ad account into the
tool, on a webhook set-up screen, so the user can set up the webhook without leaving it. Subscribing
the app and connecting the ad accounts use different access tokens, so make them back to back.

- **Create an HTTPS endpoint.** The callback URL must be public HTTPS with a valid certificate;
  self-signed certificates aren't supported. It must handle two requests:
  - A `GET` that verifies the endpoint when the app subscription is made. Check that
    `hub.verify_token` matches your verify token, then reply `200 OK` with the exact
    `hub.challenge` value. If it isn't echoed back, the subscription isn't created.
  - A `POST` for each notification. Check the `X-Hub-Signature-256` header (an HMAC-SHA256 of the
    raw body, keyed with the app secret) and reject the request if it doesn't match. Save the
    event, then reply `200 OK`. Meta retries failed deliveries for up to 36 hours, so remove
    duplicates.
- **Get an app access token.** From the server only, call `oauth/access_token` with `client_id`
  (app ID), `client_secret` (app secret) and `grant_type=client_credentials`. Never put the app
  secret or app token in client-side code.
- **Subscribe the app.** Call `<APP_ID>/subscriptions` with the app access token,
  `object=ad_account`, `callback_url`, `fields=creative_fatigue` and `verify_token`. This triggers
  the verification `GET` described above. The same subscription can be set up by hand in the App
  Dashboard, under the Webhooks product. Read `<APP_ID>/subscriptions` with the app access token to
  check that it's `active`.
- **Connect each ad account.** Call `act_<AD_ACCOUNT_ID>/subscribed_apps` with an access token from
  an admin of that ad account (a user or system user with `ads_management`). The ad account uses the
  fields set when the app was subscribed, so no `fields` are passed. Repeat for each ad account, and
  read the same edge to check that the app is connected. Events aren't delivered until this step is
  done.

#### Keeping access tokens safe

An access token works like a password: anyone who has it can act on the app or the ad accounts it
covers. The tool needs two:

- **App access token (to subscribe the app):** the server makes it from the app ID and app secret.
  Keep the app secret in a secrets store on the server. The app secret and app token never go to the
  browser and are never shown to the user.
- **Ad account admin token (to connect each ad account):** a token from someone who can manage the
  ad account, with `ads_management`. It's used once: to connect the ad account to creative fatigue
  alerts and to test the webhook. Get it with Facebook Login for Business: the user selects a
  "Continue with Facebook" button and grants the app access to their ad accounts. A short-lived user
  access token is enough for a one-off connection. See
  [Facebook Login for Business](https://developers.facebook.com/docs/facebook-login/facebook-login-for-business).
  If Facebook Login for Business isn't set up for the app, supply the token to the server by another
  secure means. Don't ask users to paste tokens into the tool.

Keep the admin token on the server only for the connection and the test, then delete it; don't save
it. If a call fails because the token has expired or is wrong, ask the user to continue with
Facebook again.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Creative Fatigue Signal

**Description:** Preserve the source and affected ad identifiers for webhook notifications and
proactive `CREATIVE_FATIGUE` recommendations.

```solution-spec
name: Creative Fatigue Signal
kind: field
display_values:
  - key: ad_id
    value_type: STRING
  - key: signal_source
    value_type: STRING
endpoint: ad_account creative_fatigue webhook; act_<AD_ACCOUNT_ID>/recommendations
fields:
  - object
  - field
  - value
  - entry[].changes[].value.adgroup_id
  - object_ids[]
  - type
  - recommendation_stage
granularity: One semantic signal per ad and source event.
time_window: Current received signal or recommendation response.
group_by:
  - ad_account_id
  - ad_id
  - signal_source
filters:
  - ad_account_id
  - signal_source
missing_data: Show an incomplete notification when the affected ad cannot be resolved; do not discard the webhook event.
example:
  input:
    signal_source: webhook
    field: creative_fatigue
    adgroup_id: ad-1
  expected:
    ad_id: ad-1
    signal_source: webhook
```

#### Name: Webhook Connection

**Description:** For each ad account, show whether the app subscription is active, whether the ad
account is connected, and when the last creative fatigue alert arrived.

```solution-spec
name: Webhook Connection
kind: field
display_values:
  - key: ad_account_id
    value_type: STRING
  - key: app_subscription_active
    value_type: BOOLEAN
  - key: ad_account_connected
    value_type: BOOLEAN
  - key: last_alert_time
    value_type: STRING
endpoint: <APP_ID>/subscriptions, act_<AD_ACCOUNT_ID>/subscribed_apps and stored webhook events
fields:
  - data[].object
  - data[].fields
  - data[].active
  - data[].id
  - entry[].time
granularity: One value per ad account.
time_window: Current subscription state; last alert time across all stored events.
group_by:
  - ad_account_id
filters:
  - ad_account_id
missing_data: Show "No alerts yet" when no event has arrived, and "Unknown" when a subscription check fails; don't show a failed check as not connected.
example:
  input: {ad_account_id: act_1001, active: true, subscribed_apps: [{id: app-1}], last_entry_time: 1792316520}
  expected: {ad_account_id: act_1001, app_subscription_active: true, ad_account_connected: true, last_alert_time: "2026-10-18 09:42 UTC"}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Webhook Connection Status

One row per ad account showing whether the webhook is working: the app subscription is active, the
ad account is connected, and the date and time of the last creative fatigue alert. It sits above
the alert queue so the user can tell a quiet ad account from a broken connection.

```solution-spec
name: Webhook Connection Status
kind: widget
type: status_list
fields:
  - Webhook Connection
group_by:
  - ad_account_id
accessible_name: Webhook connection and last alert time by ad account
```

#### Ad Account Connections

One row per ad account, each with a **Connect** button, so the user can connect the webhook to the
ad account they select. Pressing **Connect** calls `act_<AD_ACCOUNT_ID>/subscribed_apps` with the ad
account admin token (see "Setting up the webhook"), then reads the same edge back to check that
the app is connected, and the row shows the result. The button is disabled until the app
subscription is active, and an ad account that's already connected shows Connected instead
of the button.

```solution-spec
name: Ad Account Connections
kind: widget
type: status_list
fields:
  - Webhook Connection
group_by:
  - ad_account_id
accessible_name: Ad accounts with their webhook connection and a Connect button for each
```

#### Fatigue Alert Queue

List the creative-fatigue alerts by ad account, showing where each alert came from — a webhook
notification or a `CREATIVE_FATIGUE` recommendation — and the affected ads.

```solution-spec
name: Fatigue Alert Queue
kind: widget
type: status_list
fields:
  - Creative Fatigue Signal
group_by:
  - ad_account_id
  - signal_source
accessible_name: Creative fatigue alerts by ad account and signal source
```

#### Webhook Set-up Form

The form for subscribing the app (see "Setting up the webhook"): the callback URL Meta sends
notifications to, and the verify token Meta sends back to check it. **Subscribe app** subscribes the
app to the webhook.

```solution-spec
name: Webhook Set-up Form
kind: widget
type: form
inputs:
  - Callback URL
  - Verify token
submit: Subscribe app
accessible_name: Set up the creative fatigue webhook
```

### User interface

This section specifies how the mock-up user interface combines webhook set-up, alert triage,
filters, actions and states.

#### Mock-up requirements

The webhook set-up screen walks through the steps in "Setting up the webhook". It offers a
"Continue with Facebook" button for Facebook Login for Business. The mock-up uses dummy tokens only
and never shows a token. The user enters the callback URL and verify token, subscribes the app, then
connects each ad account with its **Connect** button in Ad Account Connections and tests the
webhook. The token is then deleted. Ad Account Connections shows the result for each ad account.

The webhook connection status sits at the top of the alert queue screen. The alert queue filters by
business, ad account and signal source. Selecting an alert opens the affected ad and preserves
whether the signal came from a recommendation or webhook.

Empty, partial and webhook-not-configured states are distinct. Missing permissions and asset access
identify the blocked capability, while retrieval errors preserve the alert and offer only safe
retries.

```solution-spec
name: Creative Fatigue Notifier
kind: interface
journey:
  - screen: Webhook set-up
    includes:
      - Continue with Facebook button
      - Webhook Set-up Form
      - Ad Account Connections
    actions:
      - Continue with Facebook
      - Subscribe app
      - Connect ad account
      - Test webhook
      - Check connection
  - screen: Alert queue
    includes:
      - Webhook Connection Status
      - Fatigue Alert Queue
    actions:
      - Open affected ad
widgets:
  - Ad Account Connections
  - Webhook Connection Status
  - Fatigue Alert Queue
  - Webhook Set-up Form
filters:
  - Ad account
  - Signal source
states:
  - state: Loading
    response: Preserve filters while alerts load
  - state: No data
    response: Explain that there are no fatigue alerts for the selected scope
  - state: Partial data
    response: Identify webhook events whose affected ad could not be resolved
  - state: Webhook not configured
    response: Show the missing app or ad account subscription step and link to the webhook set-up screen
  - state: Endpoint verification failed
    response: Explain that the callback URL didn't send back hub.challenge, and keep the entered URL and verify token
  - state: Token expired
    response: Ask the user to continue with Facebook again
  - state: Missing app permission
    response: Identify the permission required to read recommendations or connect an ad account
  - state: Missing asset access
    response: Explain the missing ad account access
  - state: Error
    response: Preserve the alert and offer a safe retry for retrieval failures
```
