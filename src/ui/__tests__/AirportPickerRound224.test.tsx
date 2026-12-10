/**
 * Rounds 224 to 226: browse From and To by country and city, US states back in 226 (US only), and pick a whole
 * place. Round 226 also took Recent out.
 */
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { AirportPicker } from '../AirportPicker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const text = (n: { props: { children?: unknown } }) => [n.props.children].flat().join('');

describe('AirportPicker places (rounds 224 to 226)', () => {
  let r: ReactTestRenderer | undefined;
  afterEach(() => act(() => r?.unmount()));

  const byTest = (id: string) => r!.root.findAll((n) => n.props?.testID === id && n.props.onPress);
  const labels = (id: string) => byTest(id).map((n) => n.props.accessibilityLabel as string);
  const headers = () =>
    r!.root.findAll((n) => n.props.accessibilityRole === 'header' && (n.type as unknown) === 'Text').map(text);
  const press = (id: string, starts: string) =>
    act(() =>
      byTest(id)
        .find((n) => (n.props.accessibilityLabel as string).startsWith(starts))!
        .props.onPress(),
    );

  const mount = (props: Partial<React.ComponentProps<typeof AirportPicker>> = {}) => {
    const onPick = jest.fn();
    const onPickGroup = jest.fn();
    act(() => {
      r = create(<AirportPicker visible title="To" onPick={onPick} onPickGroup={onPickGroup} onClose={jest.fn()} {...props} />);
    });
    return { onPick, onPickGroup };
  };

  it('lists countries under All airports, the United States first', () => {
    mount();
    expect(headers()).toEqual(['To', 'ALL AIRPORTS']);
    expect(labels('place-row').map((l) => l.split(',')[0])).toEqual([
      'United States',
      'Canada',
      'Japan',
      'Mexico',
      'Spain',
      'United Kingdom',
    ]);
    expect(labels('place-row')[4]).toBe('Spain, 2 airports');
    // Each country shows its flag (round 225).
    expect(r!.root.findAll((n) => n.props?.testID === 'place-flag' && (n.type as unknown) === 'Text')).toHaveLength(6);
  });

  it('opens the United States onto Anywhere and its states, a state onto its cities (round 226)', () => {
    const { onPick, onPickGroup } = mount();
    press('place-row', 'United States');
    expect(headers()).toEqual(['To', 'UNITED STATES']);
    expect(labels('place-back')).toEqual(['Back to All airports']);
    expect(labels('place-all')).toHaveLength(1);
    // The whole country is its own name and flag (round 226, John: "Don't put "Anywhere in 'Country'"").
    expect(labels('place-all')[0]).toMatch(/^United States, \d+ airports$/);
    expect(r!.root.findAll((n) => n.props?.testID === 'place-all-flag' && (n.type as unknown) === 'Text').map(text)).toEqual([
      '\u{1F1FA}\u{1F1F8}',
    ]);
    // Only states on the country's page: no cities or airports, and no flags.
    expect(labels('airport-row')).toHaveLength(0);
    const states = labels('place-row').map((l) => l.split(',')[0]);
    expect(states).toContain('Texas');
    expect(states).toEqual([...states].sort((a, b) => a.localeCompare(b)));
    expect(r!.root.findAll((n) => n.props?.testID === 'place-flag' && (n.type as unknown) === 'Text')).toHaveLength(0);
    // Texas opens onto Texas (the whole state), then its cities, Dallas with its airports right under it.
    press('place-row', 'Texas');
    expect(headers()).toEqual(['To', 'TEXAS']);
    expect(labels('place-back')).toEqual(['Back to United States']);
    const groups = labels('place-all');
    expect(groups[0]).toMatch(/^Texas, /);
    expect(groups).toContain('All Dallas airports, DAL, DFW');
    const codes = labels('airport-row').map((l) => l.slice(0, 3));
    expect(codes.indexOf('DFW')).toBe(codes.indexOf('DAL') + 1);
    expect(codes).toContain('AUS');
    expect(codes).not.toContain('PHX');
    press('place-all', 'All Dallas airports');
    expect(onPickGroup).toHaveBeenCalledWith({ key: 'city:US-Dallas', name: 'Dallas', airports: ['DAL', 'DFW'] });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('picks a whole state, and the way back climbs one level at a time', () => {
    const { onPickGroup } = mount();
    press('place-row', 'United States');
    press('place-row', 'Texas');
    press('place-all', 'Texas');
    expect(onPickGroup).toHaveBeenCalledWith(expect.objectContaining({ key: 'state:US-TX', name: 'Texas' }));
    expect(onPickGroup.mock.calls[0][0].airports).toEqual(expect.arrayContaining(['AUS', 'DAL', 'DFW']));
    press('place-row', 'United States');
    press('place-row', 'Texas');
    press('place-back', 'Back to United States');
    expect(headers()).toEqual(['To', 'UNITED STATES']);
    press('place-back', 'Back to All airports');
    expect(headers()).toEqual(['To', 'ALL AIRPORTS']);
  });

  it('an airport on a state page picks it, and a one-airport state picks its airport straight away', () => {
    const { onPick } = mount();
    press('place-row', 'United States');
    expect(labels('place-row')).toContain('Arizona, PHX');
    press('place-row', 'Arizona');
    expect(onPick).toHaveBeenLastCalledWith('PHX');
    press('place-row', 'United States');
    press('place-row', 'Texas');
    press('airport-row', 'AUS');
    expect(onPick).toHaveBeenLastCalledWith('AUS');
  });

  it('other countries still open straight onto their cities', () => {
    mount();
    press('place-row', 'Japan');
    expect(headers()).toEqual(['To', 'JAPAN']);
    expect(labels('place-row')).toHaveLength(0);
    // One city in Japan, so its airports sit right on the country's page.
    expect(labels('place-all')).toEqual(['Japan, HND, NRT']);
    expect(labels('airport-row').map((l) => l.slice(0, 3))).toEqual(['HND', 'NRT']);
  });

  it('finds places as you type, then the airports in them', () => {
    const { onPickGroup } = mount();
    const input = r!.root.find((n) => n.props.accessibilityLabel === 'Search airports' && n.props.onChangeText);
    expect(input.props.placeholder).toBe('Airport, city or country');
    act(() => input.props.onChangeText('Texas'));
    expect(labels('place-row')[0]).toMatch(/^Texas, \d+ airports$/);
    act(() => input.props.onChangeText('Spain'));
    expect(labels('place-row')).toEqual(['Spain, 2 airports']);
    expect(labels('airport-row').map((l) => l.slice(0, 3))).toEqual(['BCN', 'MAD']);
    // Return still picks an airport, never a whole place.
    expect(input.props.returnKeyType).toBe('go');
    press('place-row', 'Spain');
    expect(headers()).toEqual(['To', 'SPAIN']);
    press('place-all', 'Spain');
    expect(onPickGroup).toHaveBeenCalledWith(expect.objectContaining({ key: 'country:ES', name: 'Spain' }));
  });

  it("opens where the picked place sits, with its check, and leaves out the other end's airports", () => {
    mount({ currentGroup: 'country:ES', exclude: ['MAD'] });
    expect(headers()).toEqual(['To', 'ALL AIRPORTS']);
    act(() =>
      r!.update(<AirportPicker visible={false} title="To" onPick={jest.fn()} onPickGroup={jest.fn()} onClose={jest.fn()} />),
    );
    act(() =>
      r!.update(
        <AirportPicker
          visible
          title="To"
          currentGroup="city:US-Dallas"
          onPick={jest.fn()}
          onPickGroup={jest.fn()}
          onClose={jest.fn()}
        />,
      ),
    );
    expect(headers()).toEqual(['To', 'TEXAS']);
    const dallas = byTest('place-all').find((n) => n.props.accessibilityLabel.startsWith('All Dallas'))!;
    expect(dallas.props.accessibilityState).toEqual({ selected: true });
    expect(byTest('place-all')[0].props.accessibilityState).toEqual({ selected: false });
  });

  it('without places, the picker is airports only, as before', () => {
    act(() => {
      r = create(<AirportPicker visible title="To" onPick={jest.fn()} onClose={jest.fn()} />);
    });
    expect(byTest('place-row')).toHaveLength(0);
    expect(byTest('airport-row').length).toBeGreaterThan(0);
  });
});
