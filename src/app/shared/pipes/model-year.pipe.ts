import { Pipe, PipeTransform } from '@angular/core';

const ZERO_KM_YEAR = '32000';

@Pipe({ name: 'modelYear', standalone: true })
export class ModelYearPipe implements PipeTransform {
  transform(yearId: string | null | undefined): string {
    const year = (yearId ?? '').split('-')[0];
    return year === ZERO_KM_YEAR ? 'Zero km' : year;
  }
}
