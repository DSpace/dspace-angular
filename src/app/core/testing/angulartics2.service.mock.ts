import { Injectable } from '@angular/core';

@Injectable()
export class Angulartics2Mock {
  public eventTrack = {
    next: (param: any): void => {},
  };
}
