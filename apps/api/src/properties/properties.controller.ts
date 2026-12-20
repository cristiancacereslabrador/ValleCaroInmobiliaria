import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { PropertiesService } from './properties.service';
import {
  StoryCardService,
  type StoryCardBadge,
  type StoryCardFormat,
  type StoryCardTheme,
} from './story-card.service';
import { BrokerSettingsService } from '../broker-settings/broker-settings.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { QueryPropertiesDto } from './dto/query-properties.dto';
import { ListingStatus } from './entities/listing-status.enum';
import { IsEnum } from 'class-validator';
import { JwtAuthGuard, OptionalJwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { BrokerJwtPayload } from '../auth/jwt-auth.guard';
import { RateLimit } from '../common/rate-limit.guard';

const TEN_MINUTES_MS = 10 * 60 * 1000;

class UpdateListingStatusDto {
  @IsEnum(ListingStatus)
  listingStatus: ListingStatus;
}

@Controller('properties')
export class PropertiesController {
  constructor(private readonly propertiesService: PropertiesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreatePropertyDto) {
    return this.propertiesService.create(dto);
  }

  @Get()
  findAll(@Query() query: QueryPropertiesDto) {
    return this.propertiesService.findAll(query);
  }

  @Get('by-short-id/:shortId')
  @UseGuards(OptionalJwtAuthGuard)
  findByShortId(
    @Param('shortId') shortId: string,
    @CurrentUser() user?: BrokerJwtPayload,
  ) {
    return this.propertiesService.findByShortId(shortId, { includeUnpublished: Boolean(user) });
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: BrokerJwtPayload,
  ) {
    return this.propertiesService.findOne(id, { includeUnpublished: Boolean(user) });
  }

  @Post(':id/view')
  @RateLimit({ key: 'property-view', limit: 60, windowMs: TEN_MINUTES_MS })
  @HttpCode(HttpStatus.NO_CONTENT)
  async recordView(@Param('id', ParseUUIDPipe) id: string) {
    await this.propertiesService.recordView(id);
  }

  @Get(':id/price-history')
  getPriceHistory(@Param('id', ParseUUIDPipe) id: string) {
    return this.propertiesService.getPriceHistory(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePropertyDto) {
    return this.propertiesService.update(id, dto);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateListingStatusDto,
  ) {
    return this.propertiesService.update(id, { listingStatus: dto.listingStatus });
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.propertiesService.remove(id);
  }
}

@Controller('admin/properties')
@UseGuards(JwtAuthGuard)
export class AdminPropertiesController {
  constructor(
    private readonly propertiesService: PropertiesService,
    private readonly storyCardService: StoryCardService,
    private readonly brokerSettingsService: BrokerSettingsService,
  ) {}

  @Get()
  findAll(@Query() query: QueryPropertiesDto) {
    return this.propertiesService.findAll(query, { includeUnpublished: true });
  }

  @Get(':id/story-card')
  async storyCard(
    @Param('id', ParseUUIDPipe) id: string,
    @Query('format') rawFormat: string | undefined,
    @Query('theme') rawTheme: string | undefined,
    @Query('mediaIds') rawMediaIds: string | undefined,
    @Query('badge') rawBadge: string | undefined,
    @Query('hidePrice') rawHidePrice: string | undefined,
    @Query('cta') rawCta: string | undefined,
    @Query('qr') rawQr: string | undefined,
    @Query('download') download: string | undefined,
    @Res() res: Response,
  ) {
    const format: StoryCardFormat = rawFormat === 'post' ? 'post' : 'story';
    const theme: StoryCardTheme = rawTheme === 'light' ? 'light' : 'dark';
    const allowedBadges: StoryCardBadge[] = [
      '',
      'nuevo',
      'precio',
      'exclusiva',
      'financiamiento',
      'oportunidad',
      'vendida',
    ];
    const badge: StoryCardBadge = allowedBadges.includes((rawBadge ?? '') as StoryCardBadge)
      ? ((rawBadge ?? '') as StoryCardBadge)
      : '';
    const mediaIds = rawMediaIds
      ? rawMediaIds
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
          .slice(0, 4)
      : undefined;

    const [property, settings] = await Promise.all([
      this.propertiesService.findOne(id, { includeUnpublished: true }),
      this.brokerSettingsService.getPublic().catch(() => null),
    ]);
    const { buffer, filename } = await this.storyCardService.generate(property, settings, {
      format,
      theme,
      mediaIds,
      badge,
      hidePrice: rawHidePrice === '1' || rawHidePrice === 'true',
      cta: rawCta?.trim() || undefined,
      includeQr: rawQr === '1' || rawQr === 'true',
    });

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'no-store');
    if (download === '1' || download === 'true') {
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    } else {
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    }
    res.send(buffer);
  }
}
