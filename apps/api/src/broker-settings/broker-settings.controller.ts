import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { MediaStorageService } from '../property-media/media-storage.service';
import { BrokerSettingsService } from './broker-settings.service';
import { UpdateBrokerSettingsDto } from './dto/update-broker-settings.dto';

@Controller()
export class BrokerSettingsController {
  constructor(
    private readonly settingsService: BrokerSettingsService,
    private readonly mediaStorageService: MediaStorageService,
  ) {}

  @Get('broker-settings')
  getPublic() {
    return this.settingsService.getPublic();
  }

  @Patch('admin/broker-settings')
  @UseGuards(JwtAuthGuard)
  update(@Body() dto: UpdateBrokerSettingsDto) {
    return this.settingsService.update(dto);
  }

  @Post('admin/broker-settings/logo')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadLogo(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }
    const url = await this.mediaStorageService.saveBrokerAsset('logo', file);
    return this.settingsService.setAssetUrl('logo', url);
  }

  @Post('admin/broker-settings/photo')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadPhoto(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No se recibió ningún archivo');
    }
    const url = await this.mediaStorageService.saveBrokerAsset('photo', file);
    return this.settingsService.setAssetUrl('photo', url);
  }
}
