---
'@safe-global/protocol-kit': patch
---

Fix `createMemoizedFunction` creating its circular-reference serializer once per memoized function instead of once per call. The shared serializer tracked each `SafeProvider` it had seen and dropped it from the cache key on every later call, so repeated calls re-ran the callback and two different providers could resolve to the same cache key.
