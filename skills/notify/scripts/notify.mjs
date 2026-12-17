#!/usr/bin/env node
import { main } from "./src/cli.mjs";

main().catch((error) => {
  process.stderr.write(`notify: ❌ ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
