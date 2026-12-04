## Conversions API Gateway Control Panel

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** This solution enables the scaled control over a Conversions API Gateway
instance. This is particularly useful for agencies who have a significant investment into
Conversions API Gateway and wish to integrate the mechanisms of the instance into their internal
platform/s.

**Strategic opportunity:** Increased customised control of Conversions API Gateway, enables one-click integration into Gateway, more efficient workflows, saves time on repetitive tasks.

**KPIs:** standardisation of best practices.

**References:**
| Reference | What it does |
| --- | --- |
| [Control Plane API](https://developers.facebook.com/documentation/ads-commerce/gateway-products/gateway-control-plane-api) | The Control Plane API enables the programmatic control of users, accounts and pixels with respect to a Gateway instance. |
| [Control Plane API: Pixel Management](https://developers.facebook.com/documentation/ads-commerce/gateway-products/gateway-control-plane-api/pixel-management) | Connect a dataset (pixel) to a Gateway account, list the connected datasets, and turn publishing on or off for each event. |
| [Control Plane API: Account Event Metrics](https://developers.facebook.com/documentation/ads-commerce/gateway-products/gateway-control-plane-api/account-event-metrics) | List each dataset's events with how many were received and published. |
| [Business Management API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/business/adspixels) | List the business's datasets, so the user can choose one to connect. |
| [Ads Pixel stats](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ads-pixel/stats) | Read each dataset's server event totals, to find datasets using the Conversions API through another method. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

- The Control Plane API is GraphQL against the Gateway domain. Account and user operations use
  `https://{capig_domain}/hub/graphql/`; pixel operations use
  `https://{capig_domain}/capig/graphql/`.
- Obtain a client-credentials token from `POST https://{capig_domain}/clients/token`. It expires
  every ten hours; refresh it before a batch operation and never expose credentials or tokens in
  the interface, logs or fixtures.
- Preserve the API term `tenantId` for Gateway accounts. Partial integration supports account
  creation and usage without advertiser authorisation; Full integration supports the full API set.
- Read `tenantQueries.account.signalConfigs` before offering writes. Treat an inaccessible tenant
  separately from an empty tenant.
- **Conversions API through another method:** a dataset uses the Conversions API if
  `<PIXEL_ID>/stats` with `aggregation=event_total_counts` and `event_source=SERVER_ONLY` returns
  server events. That edge keeps only seven days of data. A dataset with server events that isn't
  connected to the Gateway is counted as using another integration method. A dataset connected to
  the Gateway is counted as Gateway, even if it also uses another method, because the API can't tell
  them apart.
- **Connecting a dataset:** a dataset ID is the same as its pixel ID. List the business's datasets
  with `<BUSINESS_ID>/adspixels` (the same endpoint the Signals Health Dashboard uses), and mark a
  dataset as connected when its ID is in the Gateway's `signalConfigs`. The connection is the Create Pixel Connection mutation,
  `tenantMutations(tenantId) { signalMutations { setupPixelSignalConfig(input) } }` on
  `https://{capig_domain}/capig/graphql/`. Its input needs `businessId`, `pixelId`, `externalId`
  and an `accessToken` from the Meta Business Extension set-up or generated in Events Manager; `name`
  and `apiVersion` are optional. It returns the new signal configuration and its
  `connectionStatus`. Errors are 400 for invalid input, 401 when the user isn't authorised to set up
  the pixel, and 500 for a server error.
- **Turning events on or off:** for a connected dataset, list its events with
  `tenantQueries(tenantId) { eventMetrics(pixelIds, timeWindowMin) { activity { name receivedCount
  publishedCount } } }`. Turn an event's publishing on or off with the "Activate/Deactivate Pixel
  Event Publishing Status by Event Name" mutation,
  `tenantMutations(tenantId) { updateEventFilter(input) }`, where the input is `eventName`,
  `pixelIds` and `filterState` (`PUBLISH` or `DROP`). Always pass the one dataset's ID in `pixelIds`:
  leaving it out changes the event for every dataset in the account. When an event is set to `DROP`,
  the Gateway discards it and doesn't publish it to Meta. The response returns the updated filter
  with its `filterState`; `MIXED` means the event has different states across datasets. Errors are
  401 when the user isn't authorised to update event filters, and 500 for a server error.
- **Current on/off state of each event:** read it from `<PIXEL_ID>/stats` with `aggregation=event`
  and `event_source=SERVER_ONLY`, for the same time window as the event counts. An event is **On**
  when Meta received server events for it in that window, and **Off** when the Gateway received the
  event but Meta received none. The stats edge returns the top 100 events, broken down by hour, and
  keeps seven days of data. Show Unknown when the stats can't be read or the event isn't in them.
  Right after a toggle, show the state returned by `updateEventFilter` until the stats confirm it.
- User, tenant and signal mutations are explicit writes. Confirm the target and proposed change,
  avoid unattended bulk writes, and never automatically repeat a write with an unknown outcome.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Number of Datasets

**Description:** Count the business's datasets.

```solution-spec
name: Number of Datasets
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/adspixels
fields:
  - data[].id
formula: Count the datasets returned, following every page.
unit: Datasets.
granularity: One value per business.
time_window: Current API response.
group_by:
  - business_id
filters: []
missing_data: Show unavailable when the dataset list is incomplete or can't be read.
threshold: null
example:
  input: {data: [{id: pixel-1}, {id: pixel-2}, {id: pixel-3}, {id: pixel-4}]}
  expected: 4
```

#### Name: Datasets Connected to the Gateway

**Description:** Count the business's datasets that are connected to this Conversions API Gateway.

```solution-spec
name: Datasets Connected to the Gateway
kind: metric
value_type: INTEGER
endpoint: <BUSINESS_ID>/adspixels and tenantQueries.account.signalConfigs
fields:
  - data[].id
  - signalConfigs[].connectionStatus.pixelID
formula: Count the business's datasets whose ID appears in the Gateway's signalConfigs.
unit: Datasets.
granularity: One value per business and tenant.
time_window: Current API response.
group_by:
  - business_id
  - tenant_id
filters:
  - tenant_id
missing_data: Show unavailable when the dataset list or the Gateway's signalConfigs can't be read.
threshold: null
example:
  input: {datasets: [pixel-1, pixel-2, pixel-3, pixel-4], gateway_pixels: [pixel-1, pixel-2]}
  expected: 2
```

#### Name: Datasets on the Conversions API through Another Method

**Description:** Count the business's datasets that receive Conversions API (server) events but
aren't connected to this Gateway, for example through a direct integration or a partner.

```solution-spec
name: Datasets on the Conversions API through Another Method
kind: metric
value_type: INTEGER
endpoint: <PIXEL_ID>/stats and tenantQueries.account.signalConfigs
fields:
  - aggregation=event_total_counts
  - event_source=SERVER_ONLY
  - signalConfigs[].connectionStatus.pixelID
formula: Count the datasets that have server events in the last seven days and are not in the Gateway's signalConfigs.
unit: Datasets.
granularity: One value per business and tenant.
time_window: Last seven days.
group_by:
  - business_id
  - tenant_id
filters:
  - tenant_id
missing_data: Show unavailable when any dataset's server event totals can't be read, rather than counting it as not using the Conversions API.
threshold: null
example:
  input: {server_events: {pixel-3: 450, pixel-4: 0}, gateway_pixels: [pixel-1, pixel-2]}
  expected: 1
```

#### Name: Business Datasets

**Description:** List each of the business's datasets by name and ID.

```solution-spec
name: Business Datasets
kind: field
display_values:
  - key: name
    value_type: STRING
  - key: id
    value_type: STRING
endpoint: <BUSINESS_ID>/adspixels
fields:
  - data[].id
  - data[].name
granularity: One value per dataset.
time_window: Current API response.
group_by:
  - business_id
filters:
  - search
missing_data: Show that the list couldn't be loaded and offer a retry.
example:
  input: {data: [{id: "pixel-3", name: Web store}]}
  expected: {id: pixel-3, name: Web store}
```

#### Name: Dataset Connection Result

**Description:** After the user confirms, show whether the dataset was connected to the Gateway:
Connected, Not connected with the reason, or Unknown when the result couldn't be confirmed.

```solution-spec
name: Dataset Connection Result
kind: field
display_values:
  - key: status
    value_type: STRING
  - key: reason
    value_type: STRING
endpoint: tenantMutations(tenantId).signalMutations.setupPixelSignalConfig
fields:
  - signalConfig.connectionStatus.pixelID
  - signalConfig.connectionStatus.active
  - signalConfig.connectionStatus.publishingEnabled
  - signalConfig.connectionStatus.apiErrorCode
granularity: One value per connection request.
time_window: The latest connection request.
group_by:
  - tenant_id
  - pixel_id
filters:
  - tenant_id
missing_data: When the result is unknown, for example after a timeout, show Unknown and check the connected datasets before offering another attempt.
example:
  input: {error: {code: 401, message: User is not authorized to set up Pixel configuration}}
  expected: {status: Not connected, reason: User is not authorized to set up Pixel configuration}
```

#### Name: Event Publishing Controls

**Description:** For the chosen connected dataset, list each event with how many were received and
published, and whether it's currently sent to Meta through the Conversions API, read from the pixel
stats. The on/off toggle sits underneath each event name.

```solution-spec
name: Event Publishing Controls
kind: field
display_values:
  - key: event_name
    value_type: STRING
  - key: received_count
    value_type: INTEGER
  - key: published_count
    value_type: INTEGER
  - key: publishing
    value_type: STRING
endpoint: tenantQueries(tenantId).eventMetrics, <PIXEL_ID>/stats and tenantMutations(tenantId).updateEventFilter
fields:
  - eventMetrics.activity[].name
  - eventMetrics.activity[].receivedCount
  - eventMetrics.activity[].publishedCount
  - aggregation=event
  - event_source=SERVER_ONLY
  - updateEventFilter.updatedFilter.eventName
  - updateEventFilter.updatedFilter.pixelId
  - updateEventFilter.updatedFilter.filterState
granularity: One value per dataset and event name.
time_window: The chosen time window (60 minutes by default), used for both the counts and the stats.
group_by:
  - tenant_id
  - pixel_id
  - event_name
filters:
  - tenant_id
  - pixel_id
missing_data: Show Unknown for publishing when the stats can't be read or don't include the event, and unavailable for counts that couldn't be read.
example:
  input: {activity: {name: PageView, receivedCount: 1500, publishedCount: 0}, server_stats: {PageView: 0}}
  expected: {event_name: PageView, received_count: 1500, published_count: 0, publishing: "Off"}
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Datasets

Show every business dataset as a row in a table with three columns: **Name**, **Dataset ID** and
**Gateway**. In the Gateway column, a dataset that isn't connected has its own **Connect to Gateway**
button; a dataset whose ID is in the Gateway's `signalConfigs` shows a tick and a greyed-out button
that can't be pressed.

```solution-spec
name: Datasets
kind: widget
type: table
fields:
  - Business Datasets
group_by:
  - business_id
  - pixel_id
accessible_name: Business datasets by name and dataset ID, with a Connect to Gateway button, ticked when already connected
```

#### Number of Datasets

A single number showing how many datasets the business has.

```solution-spec
name: Number of Datasets
kind: widget
type: number
metrics:
  - Number of Datasets
group_by:
  - business_id
accessible_name: Number of datasets in the business
```

#### Connected to the Gateway

A single number showing how many of the business's datasets are connected to this Conversions API
Gateway.

```solution-spec
name: Connected to the Gateway
kind: widget
type: number
metrics:
  - Datasets Connected to the Gateway
group_by:
  - business_id
accessible_name: Number of datasets connected to Conversions API Gateway
```

#### Conversions API through Another Method

A single number showing how many datasets receive Conversions API events without this Gateway, for
example through a direct integration or a partner. Read the three numbers together to see how many
datasets still have no Conversions API connection.

```solution-spec
name: Conversions API through Another Method
kind: widget
type: number
metrics:
  - Datasets on the Conversions API through Another Method
group_by:
  - business_id
accessible_name: Number of datasets on the Conversions API through another integration method
```

#### Event Publishing

Show the chosen dataset's events as a list of event names. Each event name opens like a drop-down;
underneath it are the received and published counts and the on/off publishing toggle for that
event.

```solution-spec
name: Event Publishing
kind: widget
type: status_list
fields:
  - Event Publishing Controls
group_by:
  - pixel_id
  - event_name
accessible_name: Event names for the chosen dataset, each opening to show its counts and on/off publishing toggle
```

### User interface

This section specifies how the mock-up user interface combines the tenant overview, connecting a
dataset, filters and states.

#### Mock-up requirements

Build one screen: the tenant overview. It shows the number of datasets, how many are connected to
this Gateway and how many use the Conversions API through another method, filtered by tenant,
business and dataset.

The Datasets table has separate Name and Dataset ID columns, and a Gateway column with each
dataset's own **Connect to Gateway** button. A dataset that's already connected shows a tick, and its button is greyed out and can't be
pressed. Pressing Connect to Gateway shows a warning that names the tenant and the dataset and
explains that the dataset will be connected to this Gateway and the Gateway will start publishing
its events to Meta. The user confirms or cancels. After confirming, the credentials are refreshed,
the connection is requested and the Dataset Connection Result is shown. The dataset then shows a
tick, is counted in Connected to the Gateway and can be chosen for Event Publishing. An unknown
result is checked against the connected datasets before the button is offered again.

Choosing a connected dataset in the Datasets list shows its Event Publishing list of event names.
Each event name opens like a drop-down, and underneath it are how many were received and published
and the on/off publishing toggle for that event. Turning an event off shows a warning that the
Gateway will discard that event for this dataset and not publish it to Meta; turning it on explains
that publishing resumes. The change is sent only after the user confirms, for that one dataset, and
the event then shows its new state.

Empty, expired-token, missing-permission and missing-asset states remain distinct. Transient read
failures preserve selection and back off; non-retriable or uncertain writes explain the outcome
without repeating the mutation.

```solution-spec
name: Conversions API Gateway Control Panel
kind: interface
solution: conversions-api-gateway-control-panel
journey:
  - screen: Tenant overview
    includes:
      - Number of Datasets
      - Connected to the Gateway
      - Conversions API through Another Method
      - Datasets
      - Event Publishing
      - Dataset Connection Result
    actions:
      - Connect to Gateway
      - Confirm connection
      - Cancel
      - Choose dataset
      - Open event
      - Turn event publishing on
      - Turn event publishing off
      - Confirm event change
widgets:
  - Number of Datasets
  - Connected to the Gateway
  - Conversions API through Another Method
  - Datasets
  - Event Publishing
filters:
  - Tenant
  - Dataset
states:
  - state: Loading
    response: Preserve selection while data loads
  - state: No data
    response: Distinguish an empty tenant from an inaccessible tenant
  - state: Connection awaiting confirmation
    response: Warn that the dataset will be connected to this Gateway and make no write until the user confirms
  - state: Dataset already connected
    response: Show a tick and a greyed-out Connect to Gateway button that can't be pressed
  - state: Event change awaiting confirmation
    response: Warn what turning the event on or off does for this dataset and make no write until the user confirms
  - state: Missing app permission
    response: Explain that the current integration cannot perform the requested operation
  - state: Missing asset access
    response: Identify the inaccessible tenant business or dataset
  - state: Expired token
    response: Refresh credentials before a new confirmed operation
  - state: Transient error
    response: Retry reads with backoff and retry writes only when their status is known
  - state: Non-retriable or uncertain write
    response: Explain the outcome without repeating the mutation
```
