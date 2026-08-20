import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { ApiAuthGuard } from "@/modules/auth/guards/api-auth/api-auth.guard";
import { DemoPrModule } from "@/modules/demo-pr/demo-pr.module";

const E2E_TOKEN_ENV = "E2E_DEMO_PR_GITHUB_TOKEN";
const E2E_REPO_PATH_ENV = "E2E_DEMO_PR_REPO_PATH";

const describeE2E = process.env[E2E_TOKEN_ENV] && process.env[E2E_REPO_PATH_ENV] ? describe : describe.skip;

describeE2E("DemoPrController (e2e)", () => {
  let app: INestApplication;
  const originalEnv: Record<string, string | undefined> = {};

  beforeAll(async () => {
    for (const key of ["GITHUB_TOKEN", "DEMO_REPO_PATH", "DEMO_TARGET_REPO", "DEMO_BASE_BRANCH", "DEMO_HEAD_BRANCH"]) {
      originalEnv[key] = process.env[key];
    }
    process.env.GITHUB_TOKEN = process.env[E2E_TOKEN_ENV];
    process.env.DEMO_REPO_PATH = process.env[E2E_REPO_PATH_ENV];
    process.env.DEMO_TARGET_REPO = process.env.DEMO_TARGET_REPO ?? "MoonLabLtd/cal.diy";
    process.env.DEMO_BASE_BRANCH = process.env.DEMO_BASE_BRANCH ?? "main";
    process.env.DEMO_HEAD_BRANCH = process.env.DEMO_HEAD_BRANCH ?? "demo-pr";

    const moduleRef = await Test.createTestingModule({
      imports: [DemoPrModule],
    })
      .overrideGuard(ApiAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    for (const key of ["GITHUB_TOKEN", "DEMO_REPO_PATH", "DEMO_TARGET_REPO", "DEMO_BASE_BRANCH", "DEMO_HEAD_BRANCH"]) {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    }
    await app?.close();
  });

  it("POST /v2/demo-pr → success with PR URL", async () => {
    const response = await request(app.getHttpServer()).post("/v2/demo-pr").send({}).expect(201);

    expect(response.body.status).toBe("success");
    expect(response.body.data.pr_url).toMatch(/^https:\/\/github\.com\//);
    expect(response.body.data.pr_number).toBeGreaterThan(0);
    expect(response.body.data.draft).toBe(true);
  });
});