import { AsyncPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { NotifyInfoService } from '@dspace/core/coar-notify/notify-info/notify-info.service';
import { TranslatePipe } from '@ngx-translate/core';
import {
  map,
  Observable,
} from 'rxjs';

@Component({
  selector: 'ds-notify-info',
  templateUrl: './notify-info.component.html',
  styleUrls: ['./notify-info.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    RouterLink,
    TranslatePipe,
  ],
})
/**
 * Component for displaying COAR notification information.
 */
export class NotifyInfoComponent implements OnInit {
  /**
   * Observable containing the COAR REST INBOX API URLs.
   */
  coarRestApiUrls$: Observable<string>;

  constructor(
    protected notifyInfoService: NotifyInfoService,
  ) {
  }

  ngOnInit() {
    this.coarRestApiUrls$ = this.notifyInfoService.getCoarLdnLocalInboxUrls().pipe(
      map((urls: string[]) => urls.map((url: string) => `<a href="${url}" target="_blank">${url}</a>`).join(', ')),
    );
  }

}
