# Pull Request: Fix: safe logger calls, add null-guards and remove unused imports

This pull request contains the following changes:

- Use safe logger access to avoid TypeScript errors when indexing `Logger`.
- Add null-guards and try/catch blocks for accessory `onGet` handlers to avoid runtime exceptions when devices are offline.
- Remove unused `axios` imports from accessory files where HTTP calls are delegated to ShellyUtils.

Why:
- Prevent TypeScript compile-time errors and runtime exceptions in Homebridge.

If you want additional changes (concurrency in discovery, interval cleanup, or stricter typing), I can add them in follow-ups.
