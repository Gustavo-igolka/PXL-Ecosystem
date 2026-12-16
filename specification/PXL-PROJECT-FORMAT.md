# PXL Project File Format — Version 1

Status: initial format contract for PCS Alpha.

A `.pxl` file is a UTF-8 JSON document. It stores editable PXL source verbatim plus project metadata. The container version is independent of the PXL language version.

## Envelope

```json
{
  "format": "PXL-PROJECT",
  "formatVersion": 1,
  "metadata": {
    "name": "Untitled",
    "createdAt": "2026-12-16T00:00:00.000Z",
    "updatedAt": "2026-12-16T00:00:00.000Z"
  },
  "source": "VERSION 3.0\nCANVAS 32, 32\nCOLOR #FFCC66\nPIXEL 1, 1"
}
```

## Fields

- `format`: required identifier, exactly `PXL-PROJECT`.
- `formatVersion`: required container schema version, currently integer `1`.
- `metadata.name`: required non-empty project name, at most 80 characters.
- `metadata.createdAt`: required canonical ISO 8601 timestamp produced by `Date.prototype.toISOString()`.
- `metadata.updatedAt`: required canonical ISO 8601 timestamp produced by `Date.prototype.toISOString()`.
- `source`: required PXL source string, preserved without normalization.

The envelope and metadata reject unknown keys in version 1. This keeps the initial schema deterministic; new metadata fields require a format-version revision.

## Compatibility and validation

- The container format version is not the PXL language version.
- `source` may contain PXL 2.0 or PXL 3.0. The normal PXL version selector chooses the language parser.
- The source is intentionally not required to compile when saving. PCS must be able to save an unfinished editor draft.
- Opening a file validates the JSON envelope, metadata, source type and size. PCS then passes the source through the shared PXL parser/runtime and displays any source diagnostics normally.
- The source limit is 100,000 JavaScript string code units. The complete JSON container limit is 120,000 code units.
- The format does not embed raster previews, external assets, executable JavaScript, or runtime state.

## Compatibility policy

Unknown container versions must be rejected explicitly rather than guessed. Older files remain readable when their declared container version is supported. A future version may add animation, frame, layer or palette metadata without changing the meaning of PXL source text.
