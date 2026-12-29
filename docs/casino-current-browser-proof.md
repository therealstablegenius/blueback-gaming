# December 29 casino QA · reserve only

Run the unchanged five gates sequentially against 671f3ad936f26e951d2f271687ea4f8ba22481da. Keep failures visible. Separately build this same runtime and reuse only the two pinned test scripts from #505 and the fold-aware diagnostic from #528. Verify their Git blob IDs before execution. No candidate gameplay, receipt, payment, account or odds changes. All room interactions use disposable local demo state. Block off-origin browser requests. Check both touch emulation and desktop. Browser signals cannot establish speaker playback.

Reason for this pass: #505 retried a subset after a fixture correction. The full matrix, including retry after a lost committed response and reconnect, needs the same build and test version. #543 separately holds the reproduced committed-spin leave fix. No deployment, merging or duplicate fixes.
