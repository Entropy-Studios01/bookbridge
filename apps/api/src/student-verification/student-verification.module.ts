import { Module } from '@nestjs/common';
import { StudentVerificationController } from './student-verification.controller';
import { StudentVerificationService } from './student-verification.service';

@Module({
  controllers: [StudentVerificationController],
  providers: [StudentVerificationService],
  exports: [StudentVerificationService],
})
export class StudentVerificationModule {}
