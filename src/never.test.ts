import { describe, expect, it } from '@jest/globals';
import type { Equal, Expect } from '@type-challenges/utils';
import { err, ok } from 'resultage';
import {
  castingErr,
  int,
  never,
  partial,
  struct,
  type CastedBy,
  type NeverCaster,
  type OkType,
} from './index';

const Restricted = struct({ forbidden: never, count: int });
const RestrictedPatch = partial(Restricted);
const RestrictedRecord = struct.asRecord(['x', 'y'], never);

export type NeverTypeChecks = [
  Expect<Equal<OkType<typeof never>, never>>,
  Expect<Equal<CastedBy<typeof never>, never>>,
  Expect<Equal<keyof typeof never, 'parse'>>,
  Expect<
    Equal<CastedBy<typeof Restricted>, { forbidden?: never; count: number }>
  >,
  Expect<
    Equal<
      CastedBy<typeof RestrictedPatch>,
      { forbidden?: never; count?: number }
    >
  >,
  Expect<Equal<typeof RestrictedPatch.schema.forbidden, NeverCaster>>,
  Expect<Equal<CastedBy<typeof RestrictedRecord>, { x?: never; y?: never }>>,
];

describe('never', () => {
  it('has the name never', () => {
    expect(never.name).toBe('never');
  });

  it.each([
    { value: undefined },
    { value: null },
    { value: false },
    { value: true },
    { value: 0 },
    { value: 1.5 },
    { value: NaN },
    { value: 123n },
    { value: '' },
    { value: 'text' },
    { value: Symbol('value') },
    { value: {} },
    { value: [] },
    { value: () => undefined },
  ])('rejects $value when casting and parsing', ({ value }) => {
    const error = castingErr('ERR_INVALID_VALUE_TYPE', [], {
      expected: 'never',
      received: value,
    });

    expect(never(value)).toEqual(err(error));
    expect(never.parse(value)).toEqual(err([error]));
  });

  it('preserves the caller path', () => {
    const path = ['body', 'forbidden'];
    const error = castingErr('ERR_INVALID_VALUE_TYPE', path, {
      expected: 'never',
      received: undefined,
    });

    expect(never(undefined, path)).toEqual(err(error));
    expect(never.parse(undefined, path)).toEqual(err([error]));
    expect(path).toEqual(['body', 'forbidden']);
  });

  it.each([
    'optional',
    'nullable',
    'default',
    'unpack',
    'validate',
    'match',
    'unpackOr',
    'map',
    'chain',
    'assert',
  ])('does not expose the %s modifier', (key) => {
    expect(never).not.toHaveProperty(key);
  });

  describe('forbidden struct fields', () => {
    it('accepts absent fields and omits them from the result', () => {
      expect(Restricted({ count: 1 })).toEqual(ok({ count: 1 }));
      expect(Restricted.parse({ count: 1 })).toEqual(ok({ count: 1 }));
    });

    it.each([undefined, null, 0, 'value'])(
      'rejects a present field containing %p',
      (value) => {
        const input = { forbidden: value, count: 1 };
        const error = castingErr(
          'ERR_INVALID_VALUE_TYPE',
          ['body', 'forbidden'],
          { expected: 'never', received: value },
        );

        expect(Restricted(input, ['body'])).toEqual(err(error));
        expect(Restricted.parse(input, ['body'])).toEqual(err([error]));
      },
    );

    it.each([undefined, null, 1])(
      'rejects an inherited forbidden field containing %p',
      (value) => {
        const input = Object.assign(Object.create({ forbidden: value }), {
          count: 1,
        });
        const error = castingErr('ERR_INVALID_VALUE_TYPE', ['forbidden'], {
          expected: 'never',
          received: value,
        });

        expect(Restricted(input)).toEqual(err(error));
        expect(Restricted.parse(input)).toEqual(err([error]));
      },
    );

    it('collects forbidden and invalid field errors while parsing', () => {
      const forbidden = castingErr('ERR_INVALID_VALUE_TYPE', ['forbidden'], {
        expected: 'never',
        received: undefined,
      });
      const count = castingErr('ERR_INVALID_VALUE_TYPE', ['count'], {
        expected: 'int',
        received: 'invalid',
      });
      const input = { forbidden: undefined, count: 'invalid' };

      expect(Restricted(input)).toEqual(err(forbidden));
      expect(Restricted.parse(input)).toEqual(err([forbidden, count]));
    });

    it('keeps fields forbidden after partial', () => {
      const error = castingErr('ERR_INVALID_VALUE_TYPE', ['forbidden'], {
        expected: 'never',
        received: undefined,
      });

      expect(RestrictedPatch.schema.forbidden).toBe(never);
      expect(RestrictedPatch({})).toEqual(ok({ count: undefined }));
      expect(RestrictedPatch.parse({})).toEqual(ok({ count: undefined }));
      expect(RestrictedPatch({ forbidden: undefined })).toEqual(err(error));
      expect(RestrictedPatch.parse({ forbidden: undefined })).toEqual(
        err([error]),
      );
    });

    it('forbids each declared struct.asRecord key', () => {
      expect(RestrictedRecord({})).toEqual(ok({}));
      expect(RestrictedRecord.parse({})).toEqual(ok({}));

      for (const key of ['x', 'y']) {
        const error = castingErr('ERR_INVALID_VALUE_TYPE', [key], {
          expected: 'never',
          received: undefined,
        });

        expect(RestrictedRecord({ [key]: undefined })).toEqual(err(error));
        expect(RestrictedRecord.parse({ [key]: undefined })).toEqual(
          err([error]),
        );
      }
    });
  });
});
