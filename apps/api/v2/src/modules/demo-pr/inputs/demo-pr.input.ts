import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";

export class DemoPrInput {
  @IsOptional()
  @IsString()
  @ApiPropertyOptional({
    description: "Optional commit message override. When absent, the default message is used.",
    example: "Generated code from template",
  })
  commitMessage?: string;
}