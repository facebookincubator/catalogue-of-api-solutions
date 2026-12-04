# Instructions for coding agents

These rules apply to any tool you build from the Catalogue of API Solutions (COAS): from a single
solution file, a solution design or the whole catalogue. Follow them whichever solution you're
building.

## Add the COAS tag to the `User-Agent` HTTP request header

Every HTTP request the tool's backend sends to the Graph API, including the Marketing API, must
append the COAS tag to the value of its `User-Agent` HTTP request header. The tag identifies the
source of the API request: a tool built from this catalogue. It doesn't change how the API behaves
or what it returns, and it carries no information about the user, the business or the data.

**Where the tag goes:** `User-Agent` is the standard HTTP request header that names the software
sending the request. The tag goes in that header's value, and nowhere else:

- Not in the request body (the payload), such as JSON or form fields.
- Not in a URL query parameter, such as `?fields=`.
- Not in any other header.

**Which tag:** `coas/` followed by the catalogue's latest major version, for example `coas/2.0`.
Take the major version from the latest release in [`CHANGELOG.md`](CHANGELOG.md) and write it as
`<major>.0`: release 2.0.0 gives `coas/2.0`, and a future release 3.0.0 would give `coas/3.0`.
Always use the latest version, not an older one.

**Always append:**

- Add the tag to the end of the `User-Agent` value the request would otherwise send, separated by a
  single space. Never replace or remove the existing value.
- **With a Meta business SDK:** append the tag to the SDK's own `User-Agent` value, so the header
  reads `User-Agent: <SDK user agent> coas/2.0`.
- **Without an SDK:** append the tag to the `User-Agent` value that the tool or its HTTP client
  sends, so the header reads, for example, `User-Agent: MyTool/1.0 coas/2.0`.
- **Every request:** add the tag to every request, including batch requests and retries.
- **Server-side only:** add the tag to requests sent from the tool's backend. Browsers don't let
  client-side code set the `User-Agent` header, so don't try.

**Format:**

- Lower case, with a slash before the version. Don't use a hyphen (such as `coas-2.0`), because a
  hyphen breaks how Meta's SDKs parse the user agent.
- Use the same tag for every solution. Don't add a solution name, a module name or a file version.
