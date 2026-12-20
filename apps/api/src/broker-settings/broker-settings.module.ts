import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { PropertyMediaModule } from '../property-media/property-media.module';
import { BrokerSettings } from './entities/broker-settings.entity';
import { BrokerSettingsController } from './broker-settings.controller';
import { BrokerSettingsService } from './broker-settings.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BrokerSettings]),
    AuthModule,
    forwardRef(() => PropertyMediaModule),
  ],
  controllers: [BrokerSettingsController],
  providers: [BrokerSettingsService],
  exports: [BrokerSettingsService],
})
export class BrokerSettingsModule {}
