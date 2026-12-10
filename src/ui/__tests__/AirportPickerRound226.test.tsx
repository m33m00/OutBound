/** Round 226: a map to pick a whole country in From and To, as well as the list. */
jest.mock('@/map', () => {
  const { View } = jest.requireActual('react-native');
  return {
    CountryPickerMap: (props: Record<string, unknown>) => <View testID="country-map" {...props} />,
  };
});

import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { AirportPicker } from '../AirportPicker';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const text = (n: { props: { children?: unknown } }) => [n.props.children].flat().join('');

describe('AirportPicker map (round 226)', () => {
  let r: ReactTestRenderer | undefined;
  afterEach(() => act(() => r?.unmount()));

  const one = (id: string) => r!.root.findAll((n) => n.props?.testID === id && typeof n.type !== 'string')[0];
  const map = () => r!.root.findAll((n) => n.props?.testID === 'country-map' && n.props.onTap)[0];
  const button = (label: string) =>
    r!.root.findAll((n) => n.props.accessibilityRole === 'button' && n.props.onPress && n.props.accessibilityLabel === label)[0];
  const headers = () =>
    r!.root.findAll((n) => n.props.accessibilityRole === 'header' && (n.type as unknown) === 'Text').map(text);

  const mount = (props: Partial<React.ComponentProps<typeof AirportPicker>> = {}) => {
    const onPick = jest.fn();
    const onPickGroup = jest.fn();
    act(() => {
      r = create(<AirportPicker visible title="From" onPick={onPick} onPickGroup={onPickGroup} onClose={jest.fn()} {...props} />);
    });
    return { onPick, onPickGroup };
  };

  it('switches between the list and the map with one pill', () => {
    mount();
    expect(map()).toBeUndefined();
    act(() => one('picker-mode').props.onPress());
    expect(map()).toBeDefined();
    expect(map().props.countries.map((c: { code: string }) => c.code)).toEqual(['US', 'CA', 'JP', 'MX', 'ES', 'GB']);
    expect(map().props.dots.length).toBeGreaterThan(20);
    expect(one('picker-mode').props.label).toBe('List');
    act(() => one('picker-mode').props.onPress());
    expect(map()).toBeUndefined();
  });

  it('tapping a country shows it with Choose and See Cities', () => {
    const { onPickGroup } = mount();
    act(() => one('picker-mode').props.onPress());
    expect(r!.root.findAll((n) => n.props?.testID === 'map-picked')).toHaveLength(0);
    act(() => map().props.onTap('ES'));
    expect(map().props.picked).toBe('ES');
    expect(headers()).toContain('Spain');
    act(() => button('Choose anywhere in Spain').props.onPress());
    expect(onPickGroup).toHaveBeenCalledWith({ key: 'country:ES', name: 'Spain', airports: ['BCN', 'MAD'] });
  });

  it('See States opens the United States in the list', () => {
    mount();
    act(() => one('picker-mode').props.onPress());
    act(() => map().props.onTap('US'));
    act(() => button('See States').props.onPress());
    expect(map()).toBeUndefined();
    expect(headers()).toEqual(['From', 'UNITED STATES']);
  });

  it("a one-airport country chooses that airport, and the other end's country can't be tapped", () => {
    const { onPick } = mount({ exclude: ['MAD', 'YYZ', 'YVR'] });
    act(() => one('picker-mode').props.onPress());
    expect(map().props.countries.map((c: { code: string }) => c.code)).not.toContain('CA');
    act(() => map().props.onTap('ES'));
    expect(button('See Cities')).toBeUndefined();
    act(() => button('Choose BCN, Spain').props.onPress());
    expect(onPick).toHaveBeenCalledWith('BCN');
  });

  it('typing goes back to the list', () => {
    mount();
    act(() => one('picker-mode').props.onPress());
    const input = r!.root.find((n) => n.props.accessibilityLabel === 'Search airports' && n.props.onChangeText);
    act(() => input.props.onChangeText('Spain'));
    expect(map()).toBeUndefined();
  });

  it('has no map without whole places', () => {
    act(() => {
      r = create(<AirportPicker visible title="To" onPick={jest.fn()} onClose={jest.fn()} />);
    });
    expect(one('picker-mode')).toBeUndefined();
  });
});
