import {defineConfig} from "@playwright/test";
export default defineConfig({
  testDir:"tests/erbulut",testMatch:"**/*.spec.ts",workers:1,retries:0,timeout:100000,
  outputDir:"test-results/erbulut",
  use:{baseURL:process.env.ERBULUT_TEST_URL||"http://127.0.0.1:3212",channel:"chrome",viewport:{width:1280,height:850},reducedMotion:"reduce",screenshot:"only-on-failure",trace:"retain-on-failure"}
});