// `npm run types:gen` — regenerates src/integrations/supabase/types.ts from
// the production schema.
//
// This used to be a one-line shell redirect:
//
//   supabase gen types typescript --remote=... > src/integrations/supabase/types.ts
//
// The shell empties the file on the right of `>` before the command on the
// left has started. So every run that failed — CLI not installed, not logged
// in, no network — left the generated types blank, and the app with them,
// until someone ran `git restore`.
//
// This captures the output first and only replaces the file once the CLI has
// exited cleanly with something that is recognisably the types. On any
// failure the file is left exactly as it was.
import { spawnSync } from "child_process";
import { writeFileSync } from "fs";
import { resolve } from "path";

const PROJECT_REF = "jtabjndnietpewvknjrm";
const OUTPUT = resolve(process.cwd(), "src/integrations/supabase/types.ts");

function fail(reason: string, cliOutput = ""): never {
  // The CLI reports some errors on stdout, which is captured rather than
  // shown — so print it, or the reason for the failure is lost.
  if (cliOutput.trim()) console.error(cliOutput.trim());
  console.error(`\ntypes:gen failed: ${reason}`);
  console.error(`${OUTPUT} was left untouched.`);
  process.exit(1);
}

// `shell: true` because on Windows `npx` is npx.cmd, which cannot be spawned
// directly. The command is a fixed string, so nothing is being interpolated
// into a shell. stderr goes straight to the terminal, so a login prompt or an
// error from the CLI is seen as it happens.
const result = spawnSync(`npx supabase gen types typescript --remote=${PROJECT_REF}`, {
  shell: true,
  encoding: "utf8",
  stdio: ["inherit", "pipe", "inherit"],
  maxBuffer: 64 * 1024 * 1024,
});

if (result.error) fail(result.error.message);
if (result.status !== 0) {
  fail(
    `the Supabase CLI exited with code ${result.status}. If it asked for an access token, run \`npx supabase login\` first.`,
    result.stdout,
  );
}

const types = result.stdout;

// A zero exit code is not proof of types: guard against an empty or partial
// answer being written over a good file.
if (!types.includes("export type Database")) {
  fail("the Supabase CLI succeeded but did not print a `Database` type.", types);
}

writeFileSync(OUTPUT, types);
console.log(`Wrote ${OUTPUT} (${types.split("\n").length} lines).`);
