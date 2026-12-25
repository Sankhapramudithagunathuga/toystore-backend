import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The test files share one database in CI, so run them one by one.
    fileParallelism: false,
    coverage: {
      include: ["src/**/*.js"],
      reporter: ["text", "lcov"], // lcov is for SonarQube
    },
  },
});
