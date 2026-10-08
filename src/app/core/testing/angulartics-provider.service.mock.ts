import { Injectable } from '@angular/core';

@Injectable()
export class AngularticsProviderMock {
  public eventTrack(action, properties) { }
  public startTracking(): void {}
}
