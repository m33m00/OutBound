import { airlineChoices } from '../FiltersForm';
import { airlineLogoUrl, airlineName } from '../AirlinePill';

describe('flight network airlines (2026-12-18)', () => {
  it('names the network airlines and finds their logos by web domain, like the US ones', () => {
    expect(airlineName('BA')).toBe('British Airways');
    expect(airlineName('6E')).toBe('IndiGo');
    expect(airlineLogoUrl('BA', 16, 'pk_test')).toContain('https://img.logo.dev/britishairways.com?');
    expect(airlineLogoUrl('WN', 16, 'pk_test')).toContain('https://img.logo.dev/southwest.com?');
  });

  it('still shows the code for an airline it does not know', () => {
    expect(airlineName('ZZ')).toBe('ZZ');
    expect(airlineLogoUrl('ZZ', 16, 'pk_test')).toBeNull();
  });

  it('keeps the Filters airline list as it was', () => {
    expect(airlineChoices('all')).not.toContain('BA');
    expect(airlineChoices('all')).toContain('AC');
  });
});
