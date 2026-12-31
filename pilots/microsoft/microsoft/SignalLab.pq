// Signal Lab aggregate import. Edit only the local file path in a blank Power Query.
let
    LocalCSV = "C:\Blueback\blueback-signal-cohort.csv",
    Expected = {"lab", "device_sessions", "completed_sessions", "missing_sessions",
                "unstarted_sessions", "attempted_incomplete_sessions", "total_attempts", "completion_pct"},
    IsLocalPath = (Text.Middle(LocalCSV, 1, 2) = ":\") or
        (Text.StartsWith(LocalCSV, "/") and not Text.StartsWith(LocalCSV, "//")),
    Source = if IsLocalPath then File.Contents(LocalCSV)
        else error "Choose an absolute local file path.",
    Rows = Csv.Document(Source, [Delimiter=",", Encoding=65001, QuoteStyle=QuoteStyle.Csv]),
    Headers = Table.PromoteHeaders(Rows, [PromoteAllScalars=true]),
    Checked = if Table.ColumnCount(Headers) = List.Count(Expected) and
        Table.HasColumns(Headers, Expected) then Table.SelectColumns(Headers, Expected)
        else error "Expected the eight Signal Lab aggregate columns only. Exclude individual student records.",
    CountValue = (s as nullable text) as number =>
        let n = Number.FromText(s, "en-US")
        in if n = null or n < 0 or n <> Number.RoundDown(n)
           then error "Counts must be nonnegative whole numbers." else Int64.From(n),
    Completion = (s as nullable text) as nullable number =>
        let t = if s = null then "" else Text.Trim(s),
            n = if t = "" then null else Number.FromText(Text.TrimEnd(t, {"%"}), "en-US")
        in if n = null then null else if n >= 0 and n <= 100 then n / 100
           else error "Expected percentage points from 0 through 100.",
    Counts = List.Transform(List.Range(Expected, 1, 6), each {_, CountValue, Int64.Type}),
    Typed = Table.TransformColumns(Checked, Counts &
        {{"lab", Text.Trim, type text}, {"completion_pct", Completion, Percentage.Type}})
in
    Typed
