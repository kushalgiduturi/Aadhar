import { z } from "zod";

// zod 4 otherwise probes for eval support with `Function("")` the first time it parses an object.
// The strict CSP (no 'unsafe-eval') blocks and reports that probe, so schemas run in interpreted
// (jitless) mode. Every schema module imports z from here so the setting is applied first.
z.config({ jitless: true });

export { z };
