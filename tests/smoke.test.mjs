import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";

describe("repository smoke checks", () => {
  it("has a valid package manifest for FarmConnect SA", async () => {
    const manifest = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8")
    );

    assert.equal(manifest.name, "farmconnect-sa-backend");
    assert.equal(manifest.private, true);
    assert.equal(manifest.type, "module");
    assert.equal(manifest.scripts.test, "node --test");
  });
});
