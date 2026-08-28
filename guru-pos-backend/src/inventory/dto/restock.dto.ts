import { IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class RestockDto {
  @IsNumber()
  @IsNotEmpty()
  productId: number;

  @IsNumber()
  @IsNotEmpty()
  @Min(1)
  changeQty: number;

  @IsString()
  @IsOptional()
  note?: string;
}
