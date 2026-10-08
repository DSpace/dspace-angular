import { of } from 'rxjs';

export const mockTruncatableService: any = {
  isCollapsed: (id: string) => {
    if (id === '1') {
      return of(true);
    } else {
      return of(false);
    }
  },
  expand: (id: string) => {
  },
  collapse: (id: string) => {
  },
  toggle: (id: string) => {
  },
};
