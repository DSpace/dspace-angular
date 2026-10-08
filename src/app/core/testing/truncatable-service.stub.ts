import {
  Observable,
  of,
} from 'rxjs';

export class TruncatableServiceStub {

  isCollapsed(_id: string): Observable<boolean> {
    return of(false);
  }

  public toggle(_id: string): void {
  }

  public collapse(_id: string): void {
  }

  public expand(_id: string): void {
  }

}
