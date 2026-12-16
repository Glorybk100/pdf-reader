jest.mock('expo-sqlite', () => ({}));
import { candidates } from '../lookup';

it('finds base forms', () => {
  expect(candidates('Wolves')).toContain('wolf');
  expect(candidates('running')).toContain('run');
  expect(candidates('studied')).toContain('study');
  expect(candidates('happily')).toContain('happy');
});
