import { Module } from "@nestjs/common";
import { DemoPrController } from "./controllers/demo-pr.controller";
import { DemoPrService } from "./services/demo-pr.service";

@Module({
  controllers: [DemoPrController],
  providers: [DemoPrService],
  exports: [DemoPrService],
})
export class DemoPrModule {}