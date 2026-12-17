import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateExchangeProposalDto, UpdateExchangeProposalStatusDto } from './dto/exchanges.dto';
import { ExchangesService } from './exchanges.service';

@ApiTags('Exchanges')
@ApiBearerAuth('access-token')
@UseGuards(JwtAuthGuard)
@Controller()
export class ExchangesController {
  constructor(private readonly exchangesService: ExchangesService) {}

  @Post('listings/:id/exchange-proposals')
  @ApiOperation({ summary: 'Propose a book exchange for an EXCHANGE listing' })
  createProposal(
    @Param('id', ParseUUIDPipe) listingId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateExchangeProposalDto,
  ) {
    return this.exchangesService.createProposal(listingId, userId, dto);
  }

  @Get('me/exchange-proposals')
  @ApiOperation({ summary: 'List sent and received exchange proposals' })
  listMine(@CurrentUser('id') userId: string) {
    return this.exchangesService.listForUser(userId);
  }

  @Patch('exchange-proposals/:id/status')
  @ApiOperation({ summary: 'Accept, decline, cancel, or confirm completion of an exchange' })
  updateStatus(
    @Param('id', ParseUUIDPipe) proposalId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateExchangeProposalStatusDto,
  ) {
    return this.exchangesService.updateStatus(proposalId, userId, dto);
  }
}
