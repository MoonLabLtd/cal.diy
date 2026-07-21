import type { CalVideoSettings } from "@prisma/client";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class CalVideoSettingsResponseDto implements Partial<CalVideoSettings> {
  @ApiProperty({ description: "Unique identifier for the video settings" })
  id: number;

  @ApiPropertyOptional({
    nullable: true,
    description: "API key ID associated with these settings",
  })
  apiKeyId?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "API key for video conferencing integration",
  })
  apiKey?: string | null;
}
