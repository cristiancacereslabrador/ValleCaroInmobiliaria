import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RateLimit } from '../common/rate-limit.guard';
import { CreateLeadDto } from './dto/create-lead.dto';
import { UpdateLeadDto } from './dto/update-lead.dto';
import { PropertyLeadsService } from './property-leads.service';

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

@Controller()
export class PropertyLeadsController {
  constructor(private readonly service: PropertyLeadsService) {}

  @Post('properties/:id/leads')
  @RateLimit({ key: 'lead-submit', limit: 20, windowMs: FIFTEEN_MINUTES_MS })
  createForProperty(
    @Param('id', ParseUUIDPipe) propertyId: string,
    @Body() dto: CreateLeadDto,
  ) {
    return this.service.create(dto, propertyId);
  }

  @Post('leads')
  @RateLimit({ key: 'lead-submit', limit: 20, windowMs: FIFTEEN_MINUTES_MS })
  create(@Body() dto: CreateLeadDto) {
    return this.service.create(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Get('admin/leads')
  list() {
    return this.service.findAll();
  }

  @UseGuards(JwtAuthGuard)
  @Patch('admin/leads/:id')
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return this.service.updateStatus(id, dto.status);
  }
}
