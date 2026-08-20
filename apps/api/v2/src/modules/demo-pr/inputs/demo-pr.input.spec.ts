import { plainToClass } from "class-transformer";
import { validate } from "class-validator";
import { DemoPrInput } from "@/modules/demo-pr/inputs/demo-pr.input";

describe("DemoPrInput", () => {
  it("should pass validation when no properties are provided", async () => {
    const input = plainToClass(DemoPrInput, {});
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
  });

  it("should accept an optional commitMessage string", async () => {
    const input = plainToClass(DemoPrInput, { commitMessage: "Generated code from template" });
    const errors = await validate(input);
    expect(errors).toHaveLength(0);
    expect(input.commitMessage).toBe("Generated code from template");
  });

  it("should reject a non-string commitMessage", async () => {
    const input = plainToClass(DemoPrInput, { commitMessage: 123 } as unknown as DemoPrInput);
    const errors = await validate(input);
    expect(errors.length).toBeGreaterThan(0);
  });
});