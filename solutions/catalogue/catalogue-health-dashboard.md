## Catalogue Health Dashboard

> **For coding agents:** on every HTTP request this tool's backend sends to the Graph API, append
> the COAS tag (`coas/` and the catalogue's latest major version, for example `coas/2.0`) to the
> value of the `User-Agent` HTTP request header, after a space, never replacing the existing value.
> Don't put the tag in the request body or the URL. See `AGENTS.md` at the catalogue root for
> details.

**Solution overview:** A catalogue health dashboard enables the automated process to check the
quality and health of catalogues. Data which may be evaluated: match rate, catalogue product video
coverage, warnings/diagnostics, inconsistent/inaccurate product details.

**Strategic opportunity:** Increased quality of catalogues, improved campaign performance, informed client discussions.

**KPIs:** improved campaign performance.

**References:**
| Reference | What it does |
| --- | --- |
| [Catalogue API](https://developers.facebook.com/documentation/ads-commerce/catalog/overview) | Read and write catalogue metadata. |
| [Product Catalog Event Stats API](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/product-catalog/event_stats) | Read matched and unmatched content IDs from pixel and app events over the previous 28 days, for the match rate. |
| [Troubleshoot catalogue match rate issues](https://www.facebook.com/business/help/644889989181423?id=725943027795860&locale=en_GB) | Understand matching through `content_ids` or `contents`, product and group IDs, and `content_type`, and the recommended match rate. |

## Build specification

This section defines API data retrieval and handling, fields and metrics, widgets and the
user interface for the mock-up.

### API data retrieval and handling

This section records catalogue-specific context and constraints. The sections below define the
exact fields, calculations, widgets and interface behaviour.

- **Catalogue ownership:** Catalogues are business assets. Discover both catalogues owned by the
  selected business and client catalogues shared with it. Access to the business does not by itself
  guarantee access to every catalogue or connected event source.
- **Event-to-product matching:** Pixel and app events identify products through content IDs. Those
  identifiers can be sent in either `content_ids` or `contents` and must exactly match product IDs
  or group IDs in the selected catalogue. If supplied, `content_type` must describe what the event
  sends: `product` for individual IDs, `product_group` for catalogue `item_group_id` values, or the
  applicable supported vertical type. Identifiers that resolve only in another catalogue do not
  count as matches for the selected catalogue.
- **Reporting limits:** Event statistics cover the previous 28 days and include only connected
  event sources the requesting user can access. Catalog Match Rate has a 48-hour reporting delay,
  so fixes may not appear immediately. An inaccessible source is unavailable data, not zero
  activity.
- **Diagnostic behaviour:** Catalogue diagnostics cover attribute, category, checkout, image,
  policy and visibility issues as well as event-source issues. `EVENT_SOURCE_ISSUES` is a special
  top-level category because its nested Pixel or app setup problems explain Catalog Match Rate.
  Diagnostic categories and issue types are dimensions rather than counts.
- **Product retrieval:** Product collections are paginated. A missing or invalid field on a fetched
  product is different from an unavailable product record, which must not be treated as though all
  of its fields were missing.

### Fields & Metrics

This section specifies the data behind the mock-up. Fields are semantic values, such as names, IDs
and statuses, and metrics are measures, such as counts and rates; both come from the API response,
as returned or interpreted from it. The backend has to provide exactly these, and the example values
are made up.

#### Name: Catalog Match Rate

**Description:** Show the percentage of content IDs received from Pixel or app events that match
items in the selected catalogue.

```solution-spec
name: Catalog Match Rate
kind: metric
value_type: FLOAT
format: PERCENTAGE_1DP
endpoint: <CATALOG_ID>/event_stats
fields:
  - data[].date_start
  - data[].date_stop
  - data[].event
  - data[].event_source.id
  - data[].event_source.source_type
  - data[].total_matched_content_ids
  - data[].total_unmatched_content_ids
  - data[].total_content_ids_matched_other_catalogs
formula: Divide total_matched_content_ids by the sum of total_matched_content_ids and total_unmatched_content_ids, then multiply by 100. Sum the component counts across event sources for each event and date before calculating the rate; do not average percentages. Use total_content_ids_matched_other_catalogs as diagnostic context, not as an additional denominator term.
unit: Percentage.
granularity: One value per catalogue, event name and date.
time_window: Previous 28 days.
group_by:
  - date_start
  - event
filters:
  - catalogue_id
  - event
  - date
missing_data: Show unavailable when the three outcome counts are absent or their sum is zero.
threshold:
  operator: ">"
  value: 90
  meaning: Recommended catalog match rate.
example:
  input:
    total_matched_content_ids: 940
    total_content_ids_matched_other_catalogs: 20
    total_unmatched_content_ids: 40
  expected: 95.9
```

#### Name: Product Availability Consistency

**Description:** Count products with availability-related validation errors for each catalogue.

```solution-spec
name: Product Availability Consistency
kind: metric
value_type: INTEGER
endpoint: <CATALOG_ID>/products
fields:
  - data[].availability
  - data[].errors[].error_type
formula: Count products that have an availability-related error type, such as EMPTY_AVAILABILITY.
unit: Products.
granularity: One value per catalogue snapshot.
time_window: Current snapshot.
group_by:
  - catalogue_id
filters:
  - catalogue_id
missing_data: Mark a product as partial when availability or validation errors are unavailable.
threshold: null
example:
  input:
    - availability: in stock
      errors: []
    - availability: out of stock
      errors:
        - error_type: EMPTY_AVAILABILITY
  expected: 1
```

#### Name: Missing or Invalid Rich-product Fields

**Description:** Check every rich-product field for every product. Give a field a value of 1 when it
is present and valid, or 0 when it is missing or invalid, then sum the checks to show each product's
field completeness out of 15.

```solution-spec
name: Missing or Invalid Rich-product Fields
kind: metric
display_values:
  - key: retailer_id
    value_type: STRING
  - key: present_and_valid_field_count
    value_type: INTEGER
  - key: missing_or_invalid_fields
    value_type: STRING
endpoint: <CATALOG_ID>/products
fields:
  - data[].retailer_id
  - data[].brand
  - data[].description
  - data[].name
  - data[].custom_label_0
  - data[].custom_label_1
  - data[].custom_label_2
  - data[].custom_label_3
  - data[].custom_label_4
  - data[].short_description
  - data[].color
  - data[].material
  - data[].pattern
  - data[].size
  - data[].custom_data
  - data[].errors[].error_type
formula: For each product, assign 1 to each listed rich-product field that is present, non-empty and not flagged by a matching data[].errors[].error_type; otherwise assign 0. Match error types to fields as follows - EMPTY_BRAND to brand, EMPTY_DESCRIPTION to description, EMPTY_TITLE to name, MISSING_COLOR to color, MISSING_SIZE to size, EMPTY_AVAILABILITY to availability. Fields with no matching error type (such as material, pattern and the custom labels) are checked as present or empty only. Sum the 15 binary checks for the product total, and list the names of the fields scored 0 as missing_or_invalid_fields. Treat an empty custom_data list as missing.
unit: Present and valid fields.
granularity: One check per catalogue product and rich-product field, plus one total per product.
time_window: Current snapshot.
group_by:
  - product
  - field
filters:
  - catalogue_id
  - retailer_id
  - field
  - error_type
missing_data: Mark the product as partial when it cannot be retrieved; do not count all 15 fields as missing when the product record is unavailable.
threshold: null
example:
  input:
    retailer_id: sku-2
    brand: null
    description: Summer shirt
    name: Linen shirt
    custom_label_0: Summer
    custom_label_1: null
    custom_label_2: Core
    custom_label_3: Men
    custom_label_4: Shirts
    short_description: Lightweight shirt
    color: null
    material: Linen
    pattern: Solid
    size: M
    custom_data: [{key: season, value: summer}]
    errors:
      - error_type: EMPTY_BRAND
      - error_type: MISSING_COLOR
  expected:
    retailer_id: sku-2
    present_and_valid_field_count: 12
    missing_or_invalid_fields: brand, custom_label_1, color
```

#### Name: Missing Field Rate

**Description:** For each of the 15 rich-product fields, show the percentage of the catalogue's
products where that field is missing or invalid. This shows which fields need the most work across
the whole catalogue.

```solution-spec
name: Missing Field Rate
kind: metric
value_type: FLOAT
format: PERCENTAGE_1DP
endpoint: <CATALOG_ID>/products
fields:
  - data[].brand
  - data[].description
  - data[].name
  - data[].custom_label_0
  - data[].custom_label_1
  - data[].custom_label_2
  - data[].custom_label_3
  - data[].custom_label_4
  - data[].short_description
  - data[].color
  - data[].material
  - data[].pattern
  - data[].size
  - data[].custom_data
  - data[].retailer_id
  - data[].errors[].error_type
formula: For each field, divide the products where the field is missing, empty or flagged by a matching error type (EMPTY_BRAND to brand, EMPTY_DESCRIPTION to description, EMPTY_TITLE to name, MISSING_COLOR to color, MISSING_SIZE to size) by all products checked, then multiply by 100.
unit: Percentage.
granularity: One value per catalogue and rich-product field.
time_window: Current snapshot.
group_by:
  - field
filters:
  - catalogue_id
  - field
missing_data: Leave products that couldn't be retrieved out of both counts and mark the result partial.
threshold: null
example:
  input:
    field: brand
    products_checked: 5
    products_missing_or_invalid: 2
  expected: 40
```

#### Name: Product Error Types

**Description:** List the error types Meta reports for each product. Keep the API value
(`error_type`) as the data, and show it with a clean name, for example EMPTY_BRAND as "Brand
missing". For an error type with no clean name below, show the API value.

```solution-spec
name: Product Error Types
kind: field
display_values:
  - key: retailer_id
    value_type: STRING
  - key: error_type
    value_type: STRING
  - key: error_name
    value_type: STRING
endpoint: <CATALOG_ID>/products
fields:
  - data[].retailer_id
  - data[].errors[].error_type
  - data[].errors[].error_priority
display_names:
  EMPTY_AVAILABILITY: Availability missing
  EMPTY_BRAND: Brand missing
  EMPTY_DESCRIPTION: Description missing
  EMPTY_TITLE: Name missing
  MISSING_COLOR: Colour missing
  MISSING_SIZE: Size missing
granularity: One value per catalogue product and error type.
time_window: Current snapshot.
group_by:
  - product
  - error_type
filters:
  - catalogue_id
  - retailer_id
  - error_type
missing_data: Mark the product as partial when its errors can't be read; show no errors only when the errors list is present and empty.
example:
  input:
    retailer_id: sku-2
    errors:
      - error_type: MISSING_COLOR
  expected:
    retailer_id: sku-2
    error_type: MISSING_COLOR
    error_name: Colour missing
```

#### Name: Product Video Coverage

**Description:** Show the percentage of evaluated products that contain at least one video, read
from each product's `videos` list.
Use `video_fetch_status` only as processing context; it does not indicate that a product has a video.

```solution-spec
name: Product Video Coverage
kind: metric
value_type: FLOAT
endpoint: <CATALOG_ID>/products
fields:
  - data[].videos[]
formula: Divide products with a non-empty videos list by evaluated products and multiply by 100.
unit: Percentage.
granularity: One value per catalogue snapshot.
time_window: Current snapshot.
group_by:
  - catalogue_id
filters:
  - catalogue_id
missing_data: Exclude products that were not fetched and mark the result as partial.
threshold: null
example:
  input:
    - videos:
        - url: http://www.jaspersmarket-example1.com/video-file.avi
    - videos: []
  expected: 50
```

#### Name: Catalogue Diagnostics

**Description:** Show catalogue diagnostic categories, severities and specific issue types. Treat
`EVENT_SOURCE_ISSUES` as a special category because it explains problems affecting Catalog Match
Rate.

```solution-spec
name: Catalogue Diagnostics
kind: field
display_values:
  - key: diagnostic_type
    value_type: STRING
  - key: severity
    value_type: STRING
  - key: issue_type
    value_type: STRING
  - key: number_of_affected_items
    value_type: INTEGER
endpoint: <CATALOG_ID>/diagnostics
fields:
  - data[].type
  - data[].severity
  - data[].number_of_affected_items
  - data[].diagnostics[].type
  - data[].diagnostics[].number_of_affected_items
allowed_values:
  - AR_VISIBILITY_ISSUES
  - ATTRIBUTES_INVALID
  - ATTRIBUTES_MISSING
  - CATEGORY
  - CHECKOUT
  - DA_VISIBILITY_ISSUES
  - EVENT_SOURCE_ISSUES
  - IMAGE_QUALITY
  - LOW_QUALITY_TITLE_AND_DESCRIPTION
  - POLICY_VIOLATION
  - SHOPS_VISIBILITY_ISSUES
special_case: EVENT_SOURCE_ISSUES links Pixel or app setup problems to Catalog Match Rate.
granularity: One semantic value per catalogue diagnostic category and nested issue.
time_window: Current snapshot.
group_by:
  - diagnostic_type
  - issue_type
  - severity
filters:
  - catalogue_id
  - diagnostic_type
  - issue_type
  - severity
missing_data: Show unavailable rather than zero when diagnostics cannot be retrieved.
example:
  input:
    type: EVENT_SOURCE_ISSUES
    severity: MUST_FIX
    diagnostics:
      - type: INVALID_CONTENT_ID
        number_of_affected_items: 2
  expected:
    diagnostic_type: EVENT_SOURCE_ISSUES
    severity: MUST_FIX
    issue_type: INVALID_CONTENT_ID
    number_of_affected_items: 2
```

### Widgets

This section specifies how the mock-up shows the fields and metrics above. Widgets are the parts
of the screen that show that data: a chart, a table, a list, or a feature such as cards with a
button. They choose the type, the grouping and the labels, and never add values of their own.

#### Catalog Match Rate

Plot Catalog Match Rate over the previous 28 days by event name, with one line per event and no
split by event source. Draw a dashed benchmark line at 90%, the match rate Meta recommends in
[Troubleshoot catalogue match rate issues](https://www.facebook.com/business/help/644889989181423?id=725943027795860&locale=en_GB),
and label it "90% benchmark".
Lines that fall below it are the events to fix first.

```solution-spec
name: Catalog Match Rate
kind: widget
type: line
metrics:
  - Catalog Match Rate
group_by:
  - date_start
  - event
reference_line:
  value: 90
  label: 90% benchmark (best practice for all events)
accessible_name: Catalog match rate by date and event name, against a 90% benchmark
```

#### Product Availability Errors

Display the number of products with availability-related validation errors.

```solution-spec
name: Product Availability Errors
kind: widget
type: number
metrics:
  - Product Availability Consistency
group_by:
  - catalogue_id
accessible_name: Products with availability errors
```

#### Missing Fields Heatmap

One cell per rich-product field, coloured by how often it's missing or invalid across the catalogue:
**High** (50% of products or more), **Medium** (25% to under 50%) or **Low** (under 25%). Each cell
shows the field name and its percentage. These bands are the tool's own defaults, not Meta
thresholds, and can be adjusted. Clicking a field filters the products table below to the products
missing it.

```solution-spec
name: Missing Fields Heatmap
kind: widget
type: heatmap
metrics:
  - Missing Field Rate
group_by:
  - field
bands:
  - {label: High, from: 50}
  - {label: Medium, from: 25, to: 50}
  - {label: Low, to: 25}
accessible_name: Rich-product fields coloured high, medium or low by how often they are missing or invalid
```

#### Products with the Most Missing Fields

A deep-dive into the catalogue: a table of products ranked by how many of the 15 rich-product fields
are missing or invalid, most first. Each row shows the product's `retailer_id`, how many fields are
present and valid out of 15, and which fields are missing or invalid. Each row also lists the
product's error types by their clean names from Product Error Types.

```solution-spec
name: Products with the Most Missing Fields
kind: widget
type: table
fields:
  - Product Error Types
metrics:
  - Missing or Invalid Rich-product Fields
group_by:
  - product
accessible_name: Products ranked by the number of missing or invalid rich-product fields
```

#### Product Video Coverage

Compare products with and without at least one video.

```solution-spec
name: Product Video Coverage
kind: widget
type: doughnut
metrics:
  - Product Video Coverage
group_by:
  - with_video
  - without_video
accessible_name: Products with and without video
```

#### Diagnostics by Severity

List catalogue diagnostics by category, specific issue type and severity, with the number of
affected items for each. Each diagnostic opens like a drop-down to show its issue types and affected
item counts, so affected products don't need their own screen. Identify `EVENT_SOURCE_ISSUES` as
related to Catalog Match Rate.

```solution-spec
name: Diagnostics by Severity
kind: widget
type: status_list
fields:
  - Catalogue Diagnostics
group_by:
  - diagnostic_type
  - issue_type
  - severity
accessible_name: Catalogue diagnostics by category, issue type and severity
```

### User interface

This section specifies how the mock-up user interface combines the widgets, navigation,
filters and states.

#### Mock-up requirements

Build one screen: the whole health of one catalogue at a glance. A catalogue selector at the top
lists the business's owned and shared catalogues; choosing one updates everything on the screen.

The screen shows, top to bottom:

1. **Catalog Match Rate:** the 28-day line chart by event, with the 90% benchmark.
2. **Product Availability Errors** and **Product Video Coverage**, side by side.
3. **Missing fields:** the Missing Fields Heatmap of every rich-product field, coloured high, medium
   or low, then the Products with the Most Missing Fields table. Clicking a field in the heatmap
   filters the table to the products missing that field.
4. **Diagnostics:** the Diagnostics by Severity list. Each diagnostic opens to show its issue types
   and affected item counts. `EVENT_SOURCE_ISSUES` links up to the Catalog Match Rate chart, so
   users can connect Pixel or app setup problems with matching performance.

Missing `catalog_management` and missing catalogue or user access are presented as distinct states.
Standard Access data is labelled as synthetic or test data. Loading, empty, partial-data and error
states preserve the selected catalogue and filters and explain the next available action.

```solution-spec
name: Catalogue Health Dashboard
kind: interface
journey:
  - screen: Catalogue health
    includes:
      - Catalogue selector
      - Catalog Match Rate
      - Product Availability Errors
      - Product Video Coverage
      - Missing Fields Heatmap
      - Products with the Most Missing Fields
      - Diagnostics by Severity
    actions:
      - Select catalogue
      - Filter products by field
      - Open diagnostic
      - Go to Catalog Match Rate from EVENT_SOURCE_ISSUES
widgets:
  - Catalog Match Rate
  - Product Availability Errors
  - Product Video Coverage
  - Missing Fields Heatmap
  - Products with the Most Missing Fields
  - Diagnostics by Severity
filters:
  - Catalogue
  - Date
  - Diagnostic type
  - Severity
states:
  - state: Loading
    response: Preserve the selected catalogue and filters while data loads
  - state: No data
    response: Explain that no catalogue data is available for the selected filters
  - state: Partial data
    response: Identify which products or diagnostics are incomplete
  - state: Missing app permission
    response: Block the dashboard and identify `catalog_management`
  - state: Missing asset access
    response: Explain that catalogue or user access is missing
  - state: Error
    response: Explain the failure and offer a safe retry when appropriate
```
