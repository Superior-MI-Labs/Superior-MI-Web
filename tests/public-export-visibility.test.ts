import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve, extname } from "node:path";
import { describe, expect, it } from "vitest";
import { siteRegistry } from "../src/registry";

const out = resolve("out");

function textFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return textFiles(path);
    return entry.isFile() && [".html", ".txt", ".js", ".json", ".css", ".map", ".mjs", ".svg"].includes(extname(path))
      ? [path] : [];
  });
}

function escapePattern(value: string) {
  return value.replace(/[.*+?^{}$()|[\]\\]/g, "\\$&");
}

// Run after the actual static build, not against mock data or a stale local out.
describe.skipIf(process.env.SMI_VERIFY_PUBLIC_EXPORT !== "true")("built public export boundary", () => {
  it("exports every public route and no nonpublic route directory", () => {
    expect(existsSync(out)).toBe(true);
    for (const node of siteRegistry.nodes) {
      const directory = join(out, ...siteRegistry.getRoute(node.id).split("/").filter(Boolean));
      if (node.visibility === "public") {
        expect(existsSync(join(directory, "index.html"))).toBe(true);
      } else {
        expect(existsSync(directory)).toBe(false);
      }
    }
  });

  it("does not serialize nonpublic node identifiers or paths into exported text", () => {
    const forbidden = siteRegistry.nodes.filter(node => node.visibility !== "public").flatMap(node => [
      new RegExp("(?<![\\w.-])" + escapePattern(node.id) + "(?![\\w.-])"),
      new RegExp(escapePattern(siteRegistry.getRoute(node.id)) + "(?![\\w.-])"),
    ]);
    const files = textFiles(out);
    expect(files.length).toBeGreaterThan(0);
    expect(files.some(file => extname(file) === ".html")).toBe(true);
    expect(files.some(file => extname(file) === ".js")).toBe(true);
    expect(files.some(file => extname(file) === ".txt")).toBe(true);
    let violations = 0;
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      if (forbidden.some(pattern => pattern.test(content))) violations += 1;
    }
    expect(violations, "Nonpublic canonical metadata appears in exported text").toBe(0);
  });
});
