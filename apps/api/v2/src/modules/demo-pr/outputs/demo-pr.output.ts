import { ApiProperty } from "@nestjs/swagger";
import { Expose, Type } from "class-transformer";
import { IsBoolean, IsInt, IsEnum, IsString, ValidateNested } from "class-validator";

import { SUCCESS_STATUS, ERROR_STATUS } from "@calcom/platform-constants";

export class DemoPrOutputDto {
  @Expose()
  @ApiProperty({ description: "The GitHub pull request number" })
  @IsInt()
  prNumber!: number;

  @Expose()
  @ApiProperty({ description: "The canonical GitHub pull request URL" })
  @IsString()
  prUrl!: string;

  @Expose()
  @ApiProperty({ description: "The head branch of the pull request" })
  @IsString()
  headBranch!: string;

  @Expose()
  @ApiProperty({ description: "The base branch of the pull request" })
  @IsString()
  baseBranch!: string;

  @Expose()
  @ApiProperty({ description: "Whether the pull request is a draft" })
  @IsBoolean()
  draft!: boolean;

  @Expose()
  @ApiProperty({ description: "The commit identifier for the generated change" })
  @IsString()
  commitId!: string;
}

export class DemoPrOutputResponseDto {
  @Expose()
  @ApiProperty({ example: SUCCESS_STATUS, enum: [SUCCESS_STATUS, ERROR_STATUS] })
  @IsEnum([SUCCESS_STATUS, ERROR_STATUS])
  status!: typeof SUCCESS_STATUS | typeof ERROR_STATUS;

  @Expose()
  @ValidateNested()
  @Type(() => DemoPrOutputDto)
  data!: DemoPrOutputDto;
}