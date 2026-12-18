// The one-week flight network (src/engine/network/week.json, 2026-12-18) is thousands of real airports. Tests
// written for the hand-written sample (30 airports, made-up flights) keep running on that sample: the network
// loads empty here, so AIRPORTS is the hand-written table and search uses the sample schedule. Tests of the
// network itself call `jest.unmock('../network/week.json')` (path from their own folder) to load the real file.
jest.mock('../src/engine/network/week.json', () => ({
  week: ['2027-03-08', '2027-03-14'],
  pairCap: 4,
  airlines: [],
  aircraft: [],
  airports: [],
  routes: {},
}));
