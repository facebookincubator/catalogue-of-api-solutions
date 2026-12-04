## Catalogue Batch & Feed Optimiser

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A feed optimiser tool which enables the automated process of updating large
catalogue and checking the status and error handling of uploads.

**Strategic opportunity:** Increased quality of catalogues (increased product consistency), improved campaign performance, proactive reduction in errors.

**KPIs:** improved campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Catalogue Batch API](https://developers.facebook.com/documentation/ads-commerce/catalog/guides/manage-catalog-items/catalog-batch-api) | Automated creation, update and deletion of product metadata. |
| [Feed API](https://developers.facebook.com/documentation/ads-commerce/catalog/guides/feed-api#error_report) | Automated uploading and error handling of product feed uploads. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### How catalogue uploads work

A catalogue holds products, and each product has metadata such as its title, URL and video link.
Products reach the catalogue in one of two ways:

- **Batch API:** the tool sends products directly in batches. Recommended for very large catalogues.
- **Feed:** a file such as an XML or CSV feed, uploaded once or on a schedule. This is the more
  common route.

Whichever route is used, every upload is checked for product video coverage: whether each product in
that upload has a video. Video presence matters for performance, so each batch and each feed upload
shows the share of its products with a video, the products without one, and how many of those are
top products that Meta has flagged as missing a video.

### API data retrieval and handling

This section records catalogue-ingestion API constraints. The sections below define the exact
fields, calculations, widgets and interface behaviour.

- **Ownership and access:** Discover both catalogues owned by the selected business and client
  catalogues shared with it. Treat an inaccessible catalogue separately from an accessible empty
  catalogue.
- **Route selection:** Use the batch API for high-volume item changes and the Feed API for file-
  based or scheduled ingestion. Batch requests are limited to 5,000 records and 28 MB; feed
  replacement can delete omitted items, whereas update schedules only create or update.
- **Asynchronous processing:** A submission is not success. `POST /{catalog_id}/items_batch`
  returns `handles` (a list with zero or one batch tracking ID; an empty list means nothing was
  taken in) and each item's `validation_status`. Poll
  `/{catalog_id}/check_batch_request_status` with the handle, and feed uploads, until they finish;
  preserve warnings separately from fatal errors and keep missing status pending. Show the handle to
  users as the Batch ID.
- **Video ingestion:** Product video URLs must be direct downloads. Do not mix legacy and indexed
  video columns in one feed. When reading products back, the field is `videos` (not the `video`
  column used when sending them); it lists the supplied video URLs whether or not they've been
  fetched. Do not use `video_fetch_status` as proof that an item has or lacks video; fetching may
  occur reactively.
- **Video coverage per upload:** the tool knows the `retailer_id` of every product in each batch it
  sends and each feed file it uploads. After the upload is processed, read those products back with
  `<CATALOG_ID>/products`, a `filter` on their `retailer_id`s and
  `fields=retailer_id,videos,video_fetch_status`. Don't page through `<FEED_ID>/products` for this:
  the docs warn its paging can miss or repeat products.
- **Top products without video:** Meta flags its top products that have no video with the
  `TOP_PRODUCT_WITHOUT_VIDEOS` issue. Read them with the same `<CATALOG_ID>/products` call plus
  `error_type=TOP_PRODUCT_WITHOUT_VIDEOS`, filtered to the upload's products. These are the products
  most worth fixing first.
- **Write safety:** Validate item type, operation, payload size and destructive feed semantics before
  confirmation. Do not repeat a batch or upload when its outcome is unknown.
- **Errors:** Back off on catalogue throttling errors `80014` (sending a batch) and `80009`
  (checking batch status) and other transient failures. Correct malformed items, inaccessible
  assets and fatal validation errors before resubmission.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Batch Status

**Description:** Show each submitted batch by its Batch ID (the `handle` Meta returns) and its
outcome: processing, finished with no issues, finished with warnings, or finished with errors.

```solution-spec
name: Batch Status
kind: field
display_values:
  - key: handle
    value_type: STRING
  - key: outcome
    value_type: STRING
endpoint: <CATALOG_ID>/items_batch (response); <CATALOG_ID>/check_batch_request_status?handle=<HANDLE>&load_ids_of_invalid_requests=true
fields:
  - handles[]
  - validation_status[].retailer_id
  - validation_status[].errors[]
  - validation_status[].warnings[]
  - data[].status
  - data[].errors_total_count
  - data[].warnings[]
  - data[].ids_of_invalid_requests
granularity: One status per catalogue batch, with item-level detail.
time_window: Current batch processing response.
group_by:
  - catalogue_id
  - handle
filters:
  - catalogue_id
  - handle
missing_data: Keep a submitted batch pending until check_batch_request_status reports it finished; do not treat it as successful.
example:
  input:
    handle: batch-1
    status: finished
    errors_total_count: 0
    warnings:
      - message: A required field is missing
  expected:
    handle: batch-1
    outcome: warning
```

#### Name: Feed Upload Status

**Description:** Show each feed upload session and its status. Show `status` as processing while
`end_time` is empty, otherwise finished (with errors or warnings when the counts are above 0). Show
a sample of errors and warnings from `<UPLOAD_SESSION_ID>/errors`. For the full report, POST
`<UPLOAD_SESSION_ID>/error_report`, then read `error_report.report_status` and
`error_report.file_handle`.

```solution-spec
name: Feed Upload Status
kind: field
display_values:
  - key: upload_session_id
    value_type: STRING
  - key: status
    value_type: STRING
endpoint: <FEED_ID>/uploads; <UPLOAD_SESSION_ID>/errors
fields:
  - data[].id
  - data[].start_time
  - data[].end_time
  - data[].error_count
  - data[].warning_count
  - data[].num_invalid_items
  - errors.data[].severity
  - errors.data[].summary
  - errors.data[].description
  - errors.data[].samples.data[].retailer_id
granularity: One status per feed upload session, with sampled errors and warnings.
time_window: Current upload response.
group_by:
  - catalogue_id
  - feed_id
  - upload_session_id
filters:
  - catalogue_id
  - feed_id
missing_data: Show processing when an upload is known but no terminal result is available; show unavailable when access fails.
example:
  input:
    upload_session_id: upload-1
    end_time: 2019-07-15T12:38:47+0000
    error_count: 0
    warning_count: 0
  expected:
    upload_session_id: upload-1
    status: finished
```

#### Name: Product Video Status

**Description:** For each product in an upload, show whether it has a video, whether Meta flags it
as a top product without a video, and the video's processing status. A product has a video when its
`videos` list isn't empty, whatever its `video_fetch_status`.

```solution-spec
name: Product Video Status
kind: field
display_values:
  - key: retailer_id
    value_type: STRING
  - key: has_video
    value_type: BOOLEAN
  - key: top_product
    value_type: BOOLEAN
  - key: fetch_status
    value_type: STRING
endpoint: <CATALOG_ID>/products?fields=retailer_id,videos,video_fetch_status&filter=<products in the upload>; the same call with error_type=TOP_PRODUCT_WITHOUT_VIDEOS
fields:
  - data[].retailer_id
  - data[].videos[].url
  - data[].video_fetch_status
granularity: One value per product in an upload.
time_window: The products in the chosen batch or feed upload, after it's processed.
group_by:
  - upload_id
  - retailer_id
filters:
  - catalogue_id
  - upload_id
  - video_fetch_status
missing_data: Decide whether a product has a video from the videos list, never from a missing video_fetch_status; show unknown for a product that couldn't be read back.
example:
  input:
    retailer_id: sku-1
    videos:
      - url: http://www.jaspersmarket-example1.com/video-file.avi
    video_fetch_status: NO_STATUS
  expected:
    retailer_id: sku-1
    has_video: true
    top_product: false
    fetch_status: NO_STATUS
```

#### Name: Top Products without Video

**Description:** For each upload, batch or feed, count the products Meta has flagged as top products
without a video (`TOP_PRODUCT_WITHOUT_VIDEOS`). These are the most valuable products to add a video
to.

```solution-spec
name: Top Products without Video
kind: metric
value_type: INTEGER
endpoint: <CATALOG_ID>/products?error_type=TOP_PRODUCT_WITHOUT_VIDEOS&fields=retailer_id&filter=<products in the upload>
fields:
  - data[].retailer_id
formula: Count the upload's products returned with the TOP_PRODUCT_WITHOUT_VIDEOS issue.
unit: Products.
granularity: One value per batch or feed upload.
time_window: The products in the upload, after it's processed.
group_by:
  - upload_type
  - upload_id
filters:
  - catalogue_id
  - upload_type
missing_data: Show unavailable until the upload is processed or when the call fails; 0 means none of the upload's products is flagged.
threshold: null
example:
  input: {upload_id: batch-1, data: [{retailer_id: sku-2}]}
  expected: 1
```

#### Name: Batch Products with Issues

**Description:** Show the percentage of products in a batch that came back with at least one
validation error or warning when the batch was submitted.

```solution-spec
name: Batch Products with Issues
kind: metric
value_type: FLOAT
endpoint: <CATALOG_ID>/items_batch (the request the tool sent, and the response)
fields:
  - requests[] (sent by the tool)
  - validation_status[].retailer_id
  - validation_status[].errors[]
  - validation_status[].warnings[]
formula: Count the submitted products whose validation_status has at least one error or warning, counting each retailer_id once, divide by the number of products submitted in the batch, then multiply by 100.
unit: Percentage.
granularity: One value per catalogue batch.
time_window: The submitted batch.
group_by:
  - catalogue_id
  - handle
filters:
  - catalogue_id
  - handle
missing_data: Show unavailable when the submission response wasn't kept, and don't assume a product passed because it isn't listed with a problem.
threshold: null
example:
  input:
    submitted_products: 2
    validation_status:
      - retailer_id: sku-2
        errors:
          - message: Products need to have availability listed
        warnings: []
  expected: 50
```

#### Name: Product Video Coverage

**Description:** For each upload, batch or feed, show the percentage of its products that have at
least one video.

```solution-spec
name: Product Video Coverage
kind: metric
value_type: FLOAT
endpoint: <CATALOG_ID>/products?fields=retailer_id,videos&filter=<products in the upload>
fields:
  - data[].retailer_id
  - data[].videos[]
formula: Divide the upload's products with a non-empty videos list by all products in the upload, then multiply by 100. Do not use video_fetch_status as the presence test.
unit: Percentage.
granularity: One value per batch or feed upload.
time_window: The products in the upload, after it's processed.
group_by:
  - upload_type
  - upload_id
filters:
  - catalogue_id
  - upload_type
missing_data: Show unavailable until the upload is processed, and partial when some of its products couldn't be read back.
threshold: null
example:
  input:
    upload_id: batch-1
    products:
      - videos:
          - url: http://www.jaspersmarket-example1.com/video-file.avi
      - videos: []
  expected: 50
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Batch Status

List each submitted batch by its Batch ID, newest first, with its outcome (processing, finished with
no issues, finished with warnings, or finished with errors), its Product Video Coverage and its Top
Products without Video. Opening
a batch shows the products with errors or warnings and the message for each, and each product's
Product Video Status.

```solution-spec
name: Batch Status
kind: widget
type: status_list
fields:
  - Batch Status
metrics:
  - Product Video Coverage
  - Top Products without Video
group_by:
  - catalogue_id
  - handle
accessible_name: Submitted batches by Batch ID with their processing outcome and product video coverage
```

#### Batch Products with Issues

Show, for each catalogue batch, the percentage of submitted products that came back with at least
one validation error or warning. Each product is counted once, however many issues it has. Each bar
is labelled with its Batch ID. A taller bar means a batch needs more fixing before its products can
be used in ads.

```solution-spec
name: Batch Products with Issues
kind: widget
type: bar
metrics:
  - Batch Products with Issues
group_by:
  - handle
accessible_name: Percentage of submitted items with validation issues by batch
```

#### Feed Uploads

List each feed upload session with its current status, Product Video Coverage and Top Products
without Video, and
underneath it a sample of the errors and warnings the upload returned. Opening an upload shows its
full error report and each product's Product Video Status.

```solution-spec
name: Feed Uploads
kind: widget
type: status_list
fields:
  - Feed Upload Status
metrics:
  - Product Video Coverage
  - Top Products without Video
group_by:
  - feed_id
  - upload_session_id
accessible_name: Feed upload status with product video coverage and sampled errors and warnings
```

#### Product Video Status

For the batch or feed upload the user opened, list each product with whether it has a video and the
video's processing status. Top products without a video are listed first, then other products
without a video, so the most valuable fixes are at the top. Use it also to find videos that failed
to process or are still processing.

```solution-spec
name: Product Video Status
kind: widget
type: table
fields:
  - Product Video Status
group_by:
  - upload_id
  - retailer_id
accessible_name: Products in the chosen upload with whether each has a video and its processing status
```

### User interface

This section specifies how the mock-up user interface combines the batch and feed sections, filters
and states.

#### Mock-up requirements

Build one screen: catalogue operations, filtered by business and catalogue. Products reach the
catalogue through batches or feeds, so the screen has a section for each, and every upload in both
shows its Product Video Coverage and Top Products without Video.

**Batch operations.** The Batch Status list shows each submitted batch by Batch ID with its outcome
and video coverage, and Batch Products with Issues shows the share of each batch's products with
errors or warnings. Opening a batch shows the affected products and messages, and the Product Video
Status of each product. A **Submit batch** button opens a review
panel on the same screen with the target catalogue, the operation (create, update or delete), the
number of products and the payload size against the limits, before the user confirms.

**Feed statuses.** The Feed Uploads list shows each feed upload session with its status, video
coverage and a sample of its errors and warnings. Opening an upload shows its full error report and
the Product Video Status of each product. A replace upload warns that products left out of the file
will be deleted.

Status views keep pending, warning, failed and unavailable outcomes distinct. An `80014` or `80009`
response preserves the submission and offers a delayed retry. An unknown write result is reconciled
before another submission and is never repeated automatically.

```solution-spec
name: Catalogue Batch and Feed Optimiser
kind: interface
solution: catalogue-batch-feed-optimiser
journey:
  - screen: Catalogue operations
    sections:
      - section: Batch operations
        includes:
          - Batch Status
          - Batch Products with Issues
          - Product Video Status
          - Batch review panel
        actions:
          - Submit batch
          - Confirm batch
          - Cancel
          - Open batch
      - section: Feed statuses
        includes:
          - Feed Uploads
          - Product Video Status
        actions:
          - Open feed upload
widgets:
  - Batch Status
  - Batch Products with Issues
  - Feed Uploads
  - Product Video Status
filters:
  - Catalogue
  - Feed
  - Batch ID
states:
  - state: Loading or processing
    response: Preserve the operation and filters while polling
  - state: Partial data
    response: Identify missing product statuses or sampled error detail
  - state: Batch awaiting confirmation
    response: Show the operation, product count and payload size, and make no write until the user confirms
  - state: Missing app permission
    response: Identify the permission required to manage the catalogue
  - state: Missing asset access
    response: Distinguish inaccessible business catalogue feed and product assets
  - state: Rate limited
    response: Back off before submitting or polling again
  - state: Non-retriable or uncertain write
    response: Explain the result without repeating the operation
```
