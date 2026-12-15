import { createRequire } from "node:module";
import { readDeploymentConfig } from "../src/lib/deployment-config.mjs";

// Use the same dotenv loader as the installed Next.js CLI.
const requireFromNext = createRequire(import.meta.resolve("next/package.json"));
const { loadEnvConfig } = requireFromNext("@next/env");
loadEnvConfig(process.cwd(), process.argv[2] === "dev");
readDeploymentConfig(process.env);

// Run the CLI in this process so signals and command-line options work as usual.
await import("next/dist/bin/next");
