import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Expose, Type } from "class-transformer";
import { IsInt, IsOptional, IsString, ValidateNested, IsEnum } from "class-validator";

import { ERROR_STATUS, SUCCESS_STATUS } from "@calcom/platform-constants";

export class DestinationCalendarsOutputDto {
  @IsInt()
  @IsOptional()
  @Expose()
  @ApiPropertyOptional({ description: "The user ID associated with this destination calendar" })
  readonly userId?: number | null;

  @IsString()
  @Expose()
  @ApiProperty({ description: "The calendar integration type" })
  readonly integration!: string;

  @IsString()
  @Expose()
  @ApiProperty({ description: "The external calendar ID" })
  readonly externalId!: string;

  @IsInt()
  @IsOptional()
  @Expose()
  @ApiPropertyOptional({ description: "The credential ID for this calendar" })
  readonly credentialId?: number | null;

  @IsInt()
  @IsOptional()
  @Expose()
  @ApiPropertyOptional({ description: "The event type ID associated with this destination calendar" })
  readonly eventTypeId?: number | null;

  @IsString()
  @IsOptional()
  @Expose()
  @ApiPropertyOptional({ description: "The primary email for this destination calendar" })
  readonly primaryEmail?: string | null;
}

export class DestinationCalendarsOutputResponseDto {
  @ApiProperty({ example: SUCCESS_STATUS, enum: [SUCCESS_STATUS, ERROR_STATUS] })
  @IsEnum([SUCCESS_STATUS, ERROR_STATUS])
  status!: typeof SUCCESS_STATUS | typeof ERROR_STATUS;

  @Expose()
  @ValidateNested()
  @Type(() => DestinationCalendarsOutputDto)
  data!: DestinationCalendarsOutputDto;
}
