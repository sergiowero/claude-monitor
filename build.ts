#!/usr/bin/env bun
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const platformMap: Record<string, string> = { darwin: "darwin", linux: "linux", win32: "windows" };
const target = (process.argv[2] ?? `bun-${platformMap[process.platform] ?? process.platform}-${process.arch}`) as
  | "bun-darwin-arm64"
  | "bun-darwin-x64"
  | "bun-linux-x64"
  | "bun-linux-arm64"
  | "bun-windows-x64"
  | "bun-windows-arm64";

const isWindows = target.includes("windows");
const ext = isWindows ? ".exe" : "";

console.log(`Building for target: ${target}`);
mkdirSync("dist", { recursive: true });

// Create a stub for react-devtools-core (ink imports it optionally when DEV=true)
const stubDir = join("node_modules", "react-devtools-core");
mkdirSync(stubDir, { recursive: true });
writeFileSync(join(stubDir, "index.js"), "export default { connectToDevTools() {} };");
writeFileSync(join(stubDir, "package.json"), JSON.stringify({ name: "react-devtools-core", version: "0.0.0", main: "index.js" }));

async function build(entry: string, outfile: string) {
  const result = await Bun.build({
    entrypoints: [entry],
    target: "bun",
    minify: true,
  });

  if (!result.success) {
    console.error(`Build failed for ${entry}:`);
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }

  const bundledCode = await result.outputs[0].text();
  const tmpFile = `dist/_${outfile}.tmp.ts`;
  writeFileSync(tmpFile, bundledCode);

  const proc = Bun.spawn(["bun", "build", "--compile", `--target=${target}`, tmpFile, "--outfile", `dist/${outfile}${ext}`], {
    stdout: "inherit",
    stderr: "inherit",
  });
  const exitCode = await proc.exited;

  // Clean up temp file
  try { require("fs").unlinkSync(tmpFile); } catch {}

  if (exitCode !== 0) {
    console.error(`Compile failed for ${entry}`);
    process.exit(1);
  }
}

await build("src/cli.ts", "agent-monitor");
await build("src/mcp-server.ts", "agent-monitor-mcp");

console.log("Build complete! Executables in dist/");
