# Result contract

JSON shape returned by the matching API. Messages are **translation keys** with parameters — never finished sentences. The UI translates keys.

## Top-level response

```ts
type MatchResponse =
  | { type: "ask"; missing_fields: MissingField[]; messages: MessageKey[]; query: ExtractedQuery }
  | { type: "results"; state: ResultState; results: MatchResult[]; messages: MessageKey[]; query: ExtractedQuery; rule_fired: string };
```

- `type: "ask"` — more information needed; **no** result state yet.
- `type: "results"` — one of exactly four states; `results` may be empty only for `no_confirmed_match`.

## Result state

```ts
type ResultState =
  | "exact_dimensional_match"
  | "verified_alternative"
  | "candidate_for_review"
  | "no_confirmed_match";
```

## Extracted query

```ts
type ExtractedQuery = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  raw_text: string;
};
```

## Missing fields

```ts
type MissingField = "id_mm" | "od_mm" | "width_mm";
```

## Message keys

```ts
type MessageKey = {
  key: string; // e.g. "ask.missing_dimension"
  params?: Record<string, string | number>;
};
```

## Match result item

```ts
type MatchResult = {
  product_id: string;
  title: string;
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  differences: Difference[];
  evidence: { source_document: string; cross_reference_id?: string | null; datasheet_id?: string | null };
  verification_checklist: string[]; // message keys
  missing_fields: string[]; // product fields that are null
  allowed_actions: AllowedAction[];
  label_key?: string; // e.g. "result.not_confirmed_fit" for candidates
};

type Difference = {
  field: "id_mm" | "od_mm" | "width_mm";
  product_mm: number;
  query_mm: number;
};

type AllowedAction =
  | "technical_review"
  | "request_quote"
  | "sourcing_request"
  | "callback"
  | "verify_checklist";
```

## Rules for producers

- Product ids only from the catalogue source in use (sample file in Phase 2; database from Phase 4).
- Language model never produces product ids, links, or states.
- Null fields remain null; UI shows "Not specified".
