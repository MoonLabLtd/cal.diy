import type { DestinationCalendar } from "@prisma/client";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class DestinationCalendarResponseDto implements Partial<DestinationCalendar> {
  @ApiProperty({ description: "Unique identifier for the destination calendar" })
  id: number;

  @ApiProperty({ description: "Integration type (e.g., 'google_calendar', 'outlook')" })
  integration: string;

  @ApiProperty({ description: "External calendar identifier from the integration provider" })
  externalId: string;

  @ApiPropertyOptional({
    nullable: true,
    description: "User ID this calendar belongs to, if associated with a user",
  })
  userId?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "Event type ID this calendar is linked to, if associated with an event type",
  })
  eventTypeId?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "Credential ID used to access this calendar",
  })
  credentialId?: number | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "Primary email address associated with this calendar",
  })
  primaryEmail?: string | null;
}
