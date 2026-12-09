export type ResultState =
  | "exact_dimensional_match"
  | "verified_alternative"
  | "candidate_for_review"
  | "no_confirmed_match";

export type MissingField = "id_mm" | "od_mm" | "width_mm";

export type ExtractedQuery = {
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  raw_text: string;
};

export type MessageKey = {
  key: string;
  params?: Record<string, string | number>;
};

export type Difference = {
  field: "id_mm" | "od_mm" | "width_mm";
  product_mm: number;
  query_mm: number;
};

export type AllowedAction =
  | "technical_review"
  | "request_quote"
  | "sourcing_request"
  | "callback"
  | "verify_checklist";

export type MatchResult = {
  product_id: string;
  title: string;
  id_mm: number | null;
  od_mm: number | null;
  width_mm: number | null;
  differences: Difference[];
  evidence: {
    source_document: string;
    cross_reference_id?: string | null;
    datasheet_id?: string | null;
  };
  verification_checklist: string[];
  missing_fields: string[];
  allowed_actions: AllowedAction[];
  label_key?: string;
  data_origin?: string;
  image_id?: string | null;
  image_label?: string;
};

export type DetectedLanguageField = "en" | "hi" | "mr" | "unknown";

export type AskResponse = {
  type: "ask";
  missing_fields: MissingField[];
  messages: MessageKey[];
  query: ExtractedQuery;
  detected_language?: DetectedLanguageField;
  language_reason?: string;
};

export type ResultsResponse = {
  type: "results";
  state: ResultState;
  results: MatchResult[];
  messages: MessageKey[];
  query: ExtractedQuery;
  rule_fired: string;
  detected_language?: DetectedLanguageField;
  language_reason?: string;
};

export type MatchResponse = AskResponse | ResultsResponse;
