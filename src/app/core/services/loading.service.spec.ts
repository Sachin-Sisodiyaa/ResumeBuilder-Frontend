import { fakeAsync, tick } from '@angular/core/testing';
import { LoadingService } from './loading.service';

describe('LoadingService', () => {
  let service: LoadingService;
  let states: boolean[];

  beforeEach(() => {
    service = new LoadingService();
    states = [];
    service.loading$.subscribe((value) => states.push(value));
  });

  it('delays the visible loading state to avoid flicker', fakeAsync(() => {
    service.show();
    tick(179);
    expect(states.at(-1)).toBeFalse();

    tick(1);
    expect(states.at(-1)).toBeTrue();
  }));

  it('keeps loading visible until all active requests finish', fakeAsync(() => {
    service.show();
    service.show();
    tick(180);

    service.hide();
    expect(states.at(-1)).toBeTrue();

    service.hide();
    expect(states.at(-1)).toBeFalse();
  }));
});
