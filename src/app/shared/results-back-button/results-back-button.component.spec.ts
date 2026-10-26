import { provideZoneChangeDetection } from '@angular/core';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';

import { ResultsBackButtonComponent } from './results-back-button.component';

describe('ResultsBackButtonComponent', () => {

  let component: ResultsBackButtonComponent;
  let fixture: ComponentFixture<ResultsBackButtonComponent>;

  const translate = {
    get: jasmine.createSpy('get').and.returnValue(of('item button')),
  };

  describe('back to results', () => {
    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [RouterModule.forRoot([]), ResultsBackButtonComponent],
        providers: [
          { provide: TranslateService, useValue: translate },
          provideZoneChangeDetection(),
        ],
      }).compileComponents();
    });

    describe('from a metadata browse list', () => {
      beforeEach(() => {
        translate.get.calls.reset();
        fixture = TestBed.createComponent(ResultsBackButtonComponent);
        component = fixture.componentInstance;
        component.buttonLabel = of('browse button');
        component.ngOnInit();
        fixture.detectChanges();
      });

      it('should have back from browse label', () => {
        expect(translate.get).not.toHaveBeenCalled();
        const el = fixture.debugElement.nativeElement;
        expect(el.innerHTML).toContain('browse button');
      });

    });

    describe('from an item', () => {
      beforeEach(() => {
        translate.get.calls.reset();
        fixture = TestBed.createComponent(ResultsBackButtonComponent);
        component = fixture.componentInstance;
        component.ngOnInit();
        fixture.detectChanges();
      });

      it('should set item label by default', () => {
        expect(translate.get).toHaveBeenCalledWith('search.browse.item-back');
        const el = fixture.debugElement.nativeElement;
        expect(el.innerHTML).toContain('item button');
      });

    });

  });

});

