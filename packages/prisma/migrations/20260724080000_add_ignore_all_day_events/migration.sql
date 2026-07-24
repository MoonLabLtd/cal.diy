-- CreateEnum
CREATE TYPE "IgnoreAllDayEventsOption" AS ENUM ('USE_GLOBAL_DEFAULT', 'ALWAYS_IGNORE', 'ALWAYS_INCLUDE');

-- AlterTable
ALTER TABLE "EventType" ADD COLUMN "ignoreAllDayEvents" "IgnoreAllDayEventsOption" NOT NULL DEFAULT 'USE_GLOBAL_DEFAULT';

-- AlterTable
ALTER TABLE "User" ADD COLUMN "ignoreAllDayEvents" BOOLEAN NOT NULL DEFAULT false;
