import { PartialType } from '@nestjs/swagger'
import { CreateHospitalizacionDto } from './create-hospitalizacion.dto'

export class UpdateHospitalizacionDto extends PartialType(CreateHospitalizacionDto) {}
