import type { BookingReference } from "@prisma/client";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class BookingReferenceResponseDto implements Partial<BookingReference> {
  @ApiProperty({ description: "Unique identifier for the booking reference" })
  id: number;

  @ApiProperty({ description: "Type of booking reference (e.g., 'zoom', 'google_meet')" })
  type: string;

  @ApiProperty({ description: "Unique identifier for the meeting" })
  uid: string;

  @ApiPropertyOptional({
    nullable: true,
    description: "External meeting ID from the conferencing provider",
  })
  meetingId?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "Password required to join the meeting",
  })
  meetingPassword?: string | null;

  @ApiPropertyOptional({
    nullable: true,
    description: "URL to join the meeting",
  })
  meetingUrl?: string | null;

  @ApiProperty({ description: "ID of the booking this reference belongs to" })
  bookingId: number;
}
