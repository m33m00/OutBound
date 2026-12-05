/** Rounds 224 and 225: browse From and To by country and city (no states since 225), and pick a whole place. */
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { resetRecentAirportsForTests, useRecentAirports } from '@/search/recentAirports';

import { AirportPicker } from '../AirportPicker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const text = (n: { props: { children?: unknown } }) => [n.props.children].flat().join('');

describe('AirportPicker places (rounds 224 and 225)', () => {
  let r: ReactTestRenderer | undefined;
  beforeEach(() => resetRecentAirportsForTests());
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

  it('opens a country onto its cities and airports on one page, with Anywhere at the top and a way back (round 225)', () => {
    const { onPick, onPickGroup } = mount();
    press('place-row', 'United States');
    expect(headers()).toEqual(['To', 'UNITED STATES']);
    expect(labels('place-back')).toEqual(['Back to All airports']);
    const groups = labels('place-all');
    expect(groups[0]).toMatch(/^Anywhere in the United States, \d+ airports$/);
    // No states: Dallas sits right on the country's page, its airports under it.
    expect(groups).toContain('All Dallas airports, DAL, DFW');
    expect(groups.some((g) => g.startsWith('All of Texas') || g.startsWith('Texas'))).toBe(false);
    const codes = labels('airport-row').map((l) => l.slice(0, 3));
    expect(codes.indexOf('DFW')).toBe(codes.indexOf('DAL') + 1);
    expect(codes).toContain('AUS');
    press('place-all', 'All Dallas airports');
    expect(onPickGroup).toHaveBeenCalledWith({ key: 'city:US-Dallas', name: 'Dallas', airports: ['DAL', 'DFW'] });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('an airport on a country page picks it, and is remembered like any airport', async () => {
    let recent: readonly string[] = [];
    function Peek() {
      recent = useRecentAirports();
      return null;
    }
    const onPick = jest.fn();
    act(() => {
      r = create(
        <>
          <AirportPicker visible title="To" onPick={onPick} onPickGroup={jest.fn()} onClose={jest.fn()} />
          <Peek />
        </>,
      );
    });
    press('place-row', 'United States');
    await act(async () => {
      byTest('airport-row')
        .find((n) => (n.props.accessibilityLabel as string).startsWith('PHX'))!
        .props.onPress();
    });
    expect(onPick).toHaveBeenCalledWith('PHX');
    expect(recent[0]).toBe('PHX');
  });

  it('finds places as you type, then the airports in them', () => {
    const { onPickGroup } = mount();
    const input = r!.root.find((n) => n.props.accessibilityLabel === 'Search airports' && n.props.onChangeText);
    expect(input.props.placeholder).toBe('Airport, city or country');
    act(() => input.props.onChangeText('Spain'));
    expect(labels('place-row')).toEqual(['Spain, 2 airports']);
    expect(labels('airport-row').map((l) => l.slice(0, 3))).toEqual(['BCN', 'MAD']);
    // Return still picks an airport, never a whole place.
    expect(input.props.returnKeyType).toBe('go');
    press('place-row', 'Spain');
    expect(headers()).toEqual(['To', 'SPAIN']);
    press('place-all', 'Anywhere in Spain');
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
    expect(headers()).toEqual(['To', 'UNITED STATES']);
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
