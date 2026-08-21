import * as fs from "node:fs";
import * as path from "node:path";
export type Severity = "high" | "medium" | "low";
export type Finding = {
  ruleId: string;
  severity: Severity;
  title: string;
  detail: string;
  file: string;
  line?: number;
};

export function parseDiffHunks(diff: string): Array<{ file: string; line: number; text: string }> {
  const out: Array<{ file: string; line: number; text: string }> = [];
  let file = "unknown";
  let newLine = 0;
  for (const raw of diff.split(/\r?\n/)) {
    if (raw.startsWith("+++ b/")) {
      file = raw.slice(6).trim() || "unknown";
      continue;
    }
    if (raw.startsWith("@@")) {
      const m = raw.match(/\+(\d+)/);
      newLine = m ? Number(m[1]) : 0;
      continue;
    }
    if (raw.startsWith("+") && !raw.startsWith("+++")) {
      out.push({ file, line: newLine, text: raw.slice(1) });
      newLine += 1;
      continue;
    }
    if (raw.startsWith("-") && !raw.startsWith("---")) continue;
    if (!raw.startsWith("\\") && !raw.startsWith("diff ") && !raw.startsWith("index ")) newLine += 1;
  }
  return out;
}

export function changedFiles(diff: string): string[] {
  const files = new Set<string>();
  for (const line of diff.split(/\r?\n/)) {
    if (!line.startsWith("+++ b/")) continue;
    const file = line.slice(6).trim();
    if (file && file !== "/dev/null") files.add(file);
  }
  return [...files];
}


const ASSET = /\.(png|jpe?g|gif|webp|svg|ico|css|woff2?)$/i;

function walk(dir: string, out: string[] = [], depth = 0): string[] {
  if (depth > 6 || !fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    if (name === "node_modules" || name === ".git" || name === "dist" || name === "build") continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out, depth + 1);
    else if (/\.(md|mdx|html?|jsx?|tsx?|css|vue|svelte)$/i.test(name)) out.push(p);
  }
  return out;
}

export function scan(diff: string): Finding[] {
  const assets = changedFiles(diff).filter((f) => ASSET.test(f));
  if (!assets.length) return [];
  const refs = walk(".")
    .map((f) => fs.readFileSync(f, "utf8"))
    .join("\n");
  const findings: Finding[] = [];
  for (const asset of assets) {
    const base = path.basename(asset);
    const noExt = base.replace(/\.[^.]+$/, "");
    if (refs.includes(base) || refs.includes(asset) || refs.includes(noExt)) continue;
    findings.push({
      ruleId: "orphan-asset",
      severity: "low",
      title: "Asset may be unreferenced: " + asset,
      detail: "No obvious reference found in code/docs",
      file: asset,
    });
  }
  return findings;
}
