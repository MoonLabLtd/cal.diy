import { BadRequestException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DemoPrController } from "@/modules/demo-pr/controllers/demo-pr.controller";
import { DemoPrInput } from "@/modules/demo-pr/inputs/demo-pr.input";
import { DemoPrService } from "@/modules/demo-pr/services/demo-pr.service";
import { SUCCESS_STATUS } from "@calcom/platform-constants";
import { plainToClass } from "class-transformer";

describe("DemoPrController", () => {
  let controller: DemoPrController;
  const handleDemoPrMock = jest.fn();

  beforeEach(async () => {
    jest.clearAllMocks();
    const module = await Test.createTestingModule({
      controllers: [DemoPrController],
      providers: [{ provide: DemoPrService, useValue: { handleDemoPr: handleDemoPrMock } }],
    }).compile();

    controller = module.get<DemoPrController>(DemoPrController);
  });

  it("should return SUCCESS_STATUS with the PR URL on success", async () => {
    handleDemoPrMock.mockResolvedValue({
      prNumber: 42,
      prUrl: "https://github.com/MoonLabLtd/cal.diy/pull/42",
      headBranch: "demo-pr",
      baseBranch: "main",
      draft: true,
      commitId: "abc123",
    });

    const result = await controller.generateDemoPr(plainToClass(DemoPrInput, {}));

    expect(result.status).toBe(SUCCESS_STATUS);
    expect(result.data.prUrl).toBe("https://github.com/MoonLabLtd/cal.diy/pull/42");
    expect(result.data.prNumber).toBe(42);
    expect(handleDemoPrMock).toHaveBeenCalledWith({ commitMessage: undefined });
  });

  it("should propagate service errors", async () => {
    handleDemoPrMock.mockRejectedValue(new BadRequestException("Git operation failed"));

    await expect(controller.generateDemoPr(plainToClass(DemoPrInput, {}))).rejects.toThrow(
      BadRequestException
    );
  });
});