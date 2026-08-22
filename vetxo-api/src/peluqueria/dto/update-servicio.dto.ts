import { PartialType } from '@nestjs/swagger'
import { CreateServicioPeluqueriaDto } from './create-servicio.dto'

export class UpdateServicioPeluqueriaDto extends PartialType(CreateServicioPeluqueriaDto) {}
