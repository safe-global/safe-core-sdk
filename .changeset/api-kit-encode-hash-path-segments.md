---
'@safe-global/api-kit': patch
---

Encode the hash path parameters of the service clients as single URL path segments. `safeTxHash`, `messageHash` and `safeOperationHash` were interpolated into the request path verbatim, so a value containing `/`, `?`, `#` or a `.`/`..` segment could alter the path, query or fragment of the request. Each value is now percent-encoded, and a `.` or `..` segment is rejected.
