import test from "node:test";
import assert from "node:assert/strict";

test("Next.js development origins use only the explicit environment allowlist", async () => {
  const previous = process.env.NEXT_ALLOWED_DEV_ORIGINS;
  try {
    process.env.NEXT_ALLOWED_DEV_ORIGINS = "devbox.local, lan-host.local,devbox.local";
    const { default: config } = await import("../next.config.js?dev-origin-test");
    assert.deepEqual(config.allowedDevOrigins, ["devbox.local", "lan-host.local"]);
    assert.ok(config.allowedDevOrigins.every((origin) => !origin.startsWith("http://") && !origin.startsWith("https://")));
    assert.equal(typeof config.rewrites, "function");
  } finally {
    if (previous === undefined) delete process.env.NEXT_ALLOWED_DEV_ORIGINS;
    else process.env.NEXT_ALLOWED_DEV_ORIGINS = previous;
  }
});

test("Next.js development origin allowlist defaults to empty", async () => {
  const previous = process.env.NEXT_ALLOWED_DEV_ORIGINS;
  try {
    delete process.env.NEXT_ALLOWED_DEV_ORIGINS;
    const { default: config } = await import("../next.config.js?dev-origin-empty-test");
    assert.deepEqual(config.allowedDevOrigins, []);
  } finally {
    if (previous === undefined) delete process.env.NEXT_ALLOWED_DEV_ORIGINS;
    else process.env.NEXT_ALLOWED_DEV_ORIGINS = previous;
  }
});

test("Next.js proxy buffering limit is aligned for product image requests", async () => {
  const { default: config } = await import("../next.config.js?dev-origin-body-limit-test");
  assert.equal(config.experimental?.proxyClientMaxBodySize, "18mb");
});
