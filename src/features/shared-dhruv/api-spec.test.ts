import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import { DHRUV_OPENAPI_SPEC } from "@/app/api/openapi-dhruv/route";

describe("Dhruv OpenAPI 3.1 contract integrity", () => {
  it("documents all 5 live API routes and every path maps to a real route.ts file", () => {
    const paths = Object.keys(DHRUV_OPENAPI_SPEC.paths);
    assert.equal(paths.length, 5);
    assert.equal(DHRUV_OPENAPI_SPEC.openapi, "3.1.0");
    for (const apiPath of paths) {
      const routeFile = `src/app${apiPath}/route.ts`;
      assert.equal(existsSync(routeFile), true, `Missing route file for ${apiPath}`);
    }
  });
});
