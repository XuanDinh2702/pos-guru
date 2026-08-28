import { Controller, Get, Post, Body, Param, Query, ParseIntPipe } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { CheckoutDto } from './dto/checkout.dto';

@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('checkout')
  checkout(@Body() dto: CheckoutDto) {
    return this.ordersService.checkout(dto);
  }

  @Post('orders/checkout')
  ordersCheckout(@Body() dto: CheckoutDto) {
    return this.ordersService.checkout(dto);
  }

  @Get('orders')
  findAll(@Query('search') search?: string) {
    return this.ordersService.findAll(search);
  }

  @Get('orders/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOne(id);
  }
}
