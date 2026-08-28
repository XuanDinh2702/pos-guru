import { Controller, Get, Post, Body, Query, ParseIntPipe } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { RestockDto } from './dto/restock.dto';

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  getInventoryLevels() {
    return this.inventoryService.getInventoryLevels();
  }

  @Post('restock')
  restock(@Body() dto: RestockDto) {
    return this.inventoryService.restock(dto);
  }

  @Get('logs')
  getLogs(@Query('productId', new ParseIntPipe({ optional: true })) productId?: number) {
    return this.inventoryService.getLogs(productId);
  }
}
