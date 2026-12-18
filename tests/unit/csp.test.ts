import { describe, expect, it } from "vitest";
import { buildCsp, VENDOR_CSP } from "@/lib/security/csp";

const NONCE = "dGVzdC1ub25jZQ==";

function directives(csp: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of csp.split("; ")) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) map.set(name, values);
  }
  return map;
}

describe("buildCsp", () => {
  const prod = buildCsp(NONCE, false);
  const dev = buildCsp(NONCE, true);

  it("is a single line joined by '; '", () => {
    expect(prod).not.toMatch(/\n/);
    expect(prod.split("; ").length).toBeGreaterThan(5);
  });

  it("contains every required directive with the expected sources", () => {
    const d = directives(prod);
    expect(d.get("default-src")).toEqual(["'self'"]);
    expect(d.get("script-src")).toEqual([
      "'self'",
      `'nonce-${NONCE}'`,
      "'strict-dynamic'",
      "'wasm-unsafe-eval'",
    ]);
    expect(d.get("style-src")).toEqual(["'self'", `'nonce-${NONCE}'`]);
    expect(d.get("worker-src")).toEqual(["'self'", "blob:"]);
    expect(d.get("connect-src")).toEqual(["'self'"]);
    expect(d.get("img-src")).toEqual(["'self'", "blob:", "data:"]);
    expect(d.get("font-src")).toEqual(["'self'"]);
    expect(d.get("frame-ancestors")).toEqual(["'none'"]);
    expect(d.get("object-src")).toEqual(["'none'"]);
    expect(d.get("base-uri")).toEqual(["'self'"]);
    expect(d.get("form-action")).toEqual(["'self'"]);
  });

  it("uses the nonce exactly twice (script and style)", () => {
    expect(prod.split(`'nonce-${NONCE}'`).length - 1).toBe(2);
  });

  it("never allows unsafe-eval or unsafe-inline in production", () => {
    expect(prod).toContain("'wasm-unsafe-eval'");
    expect(prod).not.toContain("'unsafe-eval'");
    expect(prod).not.toContain("'unsafe-inline'");
  });

  it("in development, adds 'unsafe-eval' to script-src and lets Next's dev overlay inject styles", () => {
    const d = directives(dev);
    expect(d.get("script-src")).toEqual([...directives(prod).get("script-src")!, "'unsafe-eval'"]);
    // The dev overlay (next-devtools) injects <style> tags without a nonce. With a nonce present,
    // browsers ignore 'unsafe-inline', so the dev style-src drops the nonce.
    expect(d.get("style-src")).toEqual(["'self'", "'unsafe-inline'"]);
    expect(d.get("script-src")).not.toContain("'unsafe-inline'");
    for (const [name, values] of directives(prod)) {
      if (name !== "script-src" && name !== "style-src") expect(d.get(name), name).toEqual(values);
    }
  });
});

describe("VENDOR_CSP (policy delivered with the self-hosted worker scripts)", () => {
  const d = directives(VENDOR_CSP);

  it("lets workers load same-origin scripts and compile wasm, and nothing else", () => {
    expect(d.get("default-src")).toEqual(["'none'"]);
    expect(d.get("script-src")).toEqual(["'self'", "'wasm-unsafe-eval'"]);
    expect(d.get("connect-src")).toEqual(["'self'"]);
    expect(d.get("worker-src")).toEqual(["'self'", "blob:"]);
  });

  it("never allows eval or inline script", () => {
    expect(VENDOR_CSP).not.toContain("'unsafe-eval'");
    expect(VENDOR_CSP).not.toContain("'unsafe-inline'");
    expect(VENDOR_CSP).not.toMatch(/nonce-/);
  });
});
