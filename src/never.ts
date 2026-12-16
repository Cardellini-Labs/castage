import { castErr } from './casting-error.js';
import { ERR_INVALID_VALUE_TYPE, type NeverCaster } from './types.js';

const castNever = (value: unknown, path: string[] = []) =>
  castErr(ERR_INVALID_VALUE_TYPE, path, {
    expected: 'never',
    received: value,
  });

export const never: NeverCaster = Object.defineProperty(
  Object.assign(castNever, {
    parse: (value: unknown, path: string[] = []) =>
      castNever(value, path).mapErr((error) => [error]),
  }),
  'name',
  { value: 'never' },
);
