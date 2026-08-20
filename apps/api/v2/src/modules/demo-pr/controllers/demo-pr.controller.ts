import { API_VERSIONS_VALUES } from "@/lib/api-versions";
import { ApiAuthGuard } from "@/modules/auth/guards/api-auth/api-auth.guard";
import { DemoPrInput } from "@/modules/demo-pr/inputs/demo-pr.input";
import { DemoPrOutputDto, DemoPrOutputResponseDto } from "@/modules/demo-pr/outputs/demo-pr.output";
import { DemoPrService } from "@/modules/demo-pr/services/demo-pr.service";
import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags as DocsTags } from "@nestjs/swagger";
import { plainToClass } from "class-transformer";

import { SUCCESS_STATUS } from "@calcom/platform-constants";

@Controller({
  path: "/v2/demo-pr",
  version: API_VERSIONS_VALUES,
})
@UseGuards(ApiAuthGuard)
@DocsTags("Demo PR")
export class DemoPrController {
  constructor(private readonly demoPrService: DemoPrService) {}

  @Post("/")
  @ApiOperation({ summary: "Generate code from template and create a draft PR" })
  async generateDemoPr(@Body() body: DemoPrInput): Promise<DemoPrOutputResponseDto> {
    const result = await this.demoPrService.handleDemoPr({
      commitMessage: body.commitMessage,
    });
    return {
      status: SUCCESS_STATUS,
      data: plainToClass(DemoPrOutputDto, result, { strategy: "excludeAll" }),
    };
  }
}