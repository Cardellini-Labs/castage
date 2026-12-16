import { describe, it, expect, jest } from '@jest/globals';
import { Equal, Expect } from '@type-challenges/utils';
import { ok } from 'resultage';
import { int, string } from './primitives';
import { oneOf } from './oneOf';
import { ERR_INVALID_VALUE_TYPE, OkType } from './types';
import { struct } from './struct';
import { values } from './values';
import { castErr } from './casting-error';
import { ref } from './ref';
import { text } from './text';
import { never } from './never';
import type { Caster, NeverCaster } from './types';

describe('oneOf', () => {
  describe('with never', () => {
    const Combined = oneOf(never, int, never, text.int, string, never);
    const Empty = oneOf();
    const OnlyNever = oneOf(never);
    const RepeatedNever = oneOf(never, never);

    it('removes never from the inferred union and preserves the caster API', () => {
      type Checks = [
        Expect<Equal<OkType<typeof Combined>, number | string>>,
        Expect<Equal<typeof Combined, Caster<number | string>>>,
        Expect<Equal<typeof Empty, NeverCaster>>,
        Expect<Equal<typeof OnlyNever, NeverCaster>>,
        Expect<Equal<typeof RepeatedNever, NeverCaster>>,
      ];
      const checks: Checks = [true, true, true, true, true];

      expect(checks).toEqual([true, true, true, true, true]);
      expect(Combined.optional(undefined)).toEqual(ok(undefined));
      expect(Combined.name).toBe('(int | text::int | string)');
    });

    it.each([
      { input: 42, output: 42 },
      { input: '42', output: 42 },
      { input: 'fallback', output: 'fallback' },
    ])(
      'preserves branch order and transformations for $input',
      ({ input, output }) => {
        expect(Combined(input)).toEqual(ok(output));
        expect(Combined.parse(input)).toEqual(ok(output));
      },
    );

    it('omits never from error names and causes and preserves the caller path', () => {
      const input = false;
      const path = ['body'];
      const error = castErr(ERR_INVALID_VALUE_TYPE, path, {
        expected: '(int | text::int | string)',
        received: input,
        causes: [
          int(input, path).unwrapErr(),
          text.int(input, path).unwrapErr(),
          string(input, path).unwrapErr(),
        ],
      });

      expect(Combined(input, path)).toEqual(error);
      expect(Combined.parse(input, path).unwrapErr()).toEqual([
        error.unwrapErr(),
      ]);
    });

    it.each([Empty, OnlyNever, RepeatedNever])(
      'returns the canonical never when no inhabited branches remain (%#)',
      (caster) => {
        expect(caster).toBe(never);
        expect(caster(undefined, ['body'])).toEqual(never(undefined, ['body']));
        expect(caster.parse(null, ['body'])).toEqual(
          never.parse(null, ['body']),
        );

        const Container = struct({ forbidden: caster, count: int });
        expect(Container({ count: 1 })).toEqual(ok({ count: 1 }));
        expect(Container.parse({ count: 1 })).toEqual(ok({ count: 1 }));
        expect(Container({ forbidden: undefined, count: 1 }).isErr).toBe(true);
        expect(Container.parse({ forbidden: undefined, count: 1 }).isErr).toBe(
          true,
        );
      },
    );

    it('keeps remaining references lazy', () => {
      const resolve = jest.fn(() => string);
      const Caster = oneOf(never, ref(resolve), never);

      expect(resolve).not.toHaveBeenCalled();
      expect(Caster('value')).toEqual(ok('value'));
      expect(resolve).toHaveBeenCalledTimes(1);
      expect(Caster.name).toBe('(string)');
    });
  });

  describe('union of structs with forbidden fields', () => {
    const Success = struct({
      kind: values('success'),
      data: text.int,
      error: never,
    });
    const Failure = struct({
      kind: values('failure'),
      data: never,
      error: string,
    });
    const Result = oneOf(Success, never, Failure);

    it('preserves the discriminated union type', () => {
      type Check = Expect<
        Equal<
          OkType<typeof Result>,
          | { kind: 'success'; data: number; error?: never }
          | { kind: 'failure'; data?: never; error: string }
        >
      >;
      const check: Check = true;

      expect(check).toBe(true);
    });

    it.each([
      {
        input: { kind: 'success', data: '42' },
        output: { kind: 'success', data: 42 },
      },
      {
        input: { kind: 'failure', error: 'failed' },
        output: { kind: 'failure', error: 'failed' },
      },
    ])('casts and parses the $input.kind variant', ({ input, output }) => {
      expect(Result(input)).toEqual(ok(output));
      expect(Result.parse(input)).toEqual(ok(output));
    });

    it.each([
      { kind: 'success', data: '42', error: undefined },
      { kind: 'failure', error: 'failed', data: undefined },
    ])('rejects a forbidden field even when undefined: %p', (input) => {
      const path = ['body'];
      const error = castErr(ERR_INVALID_VALUE_TYPE, path, {
        expected: Result.name,
        received: input,
        causes: [
          Success(input, path).unwrapErr(),
          Failure(input, path).unwrapErr(),
        ],
      });

      expect(Result(input, path)).toEqual(error);
      expect(Result.parse(input, path).unwrapErr()).toEqual([
        error.unwrapErr(),
      ]);
    });
  });

  describe('oneOf(ref(() => Target), ref(() => string))', () => {
    const Target = struct({ value: text.int }, 'Target');
    const Combined = oneOf(
      ref(() => Target),
      ref(() => string),
    );

    it('does not resolve references before their targets are declared', () => {
      const resolve = jest.fn(() => Target);
      const Combined = oneOf(ref(resolve), string);
      const Target = struct({ value: text.int }, 'Target');

      expect(resolve).not.toHaveBeenCalled();
      expect(Combined({ value: '42' })).toEqual(ok({ value: 42 }));
      expect(resolve).toHaveBeenCalledTimes(1);
    });

    it('produces the union of the referenced types', () => {
      type Check = Expect<
        Equal<OkType<typeof Combined>, { value: number } | string>
      >;
      const result: Check = true;

      expect(result).toBe(true);
    });

    it('inherits the referenced caster names', () => {
      expect(Combined.name).toBe('(Target | string)');
    });

    it.each([
      { input: { value: '42' }, output: { value: 42 } },
      { input: 'fallback', output: 'fallback' },
    ])('casts and parses $input to $output', ({ input, output }) => {
      expect(Combined(input)).toEqual(ok(output));
      expect(Combined.parse(input)).toEqual(ok(output));
    });

    it('preserves referenced error causes and the caller path', () => {
      const input = { value: 'invalid' };
      const path = ['body'];
      const error = castErr(ERR_INVALID_VALUE_TYPE, path, {
        expected: '(Target | string)',
        received: input,
        causes: [
          Target(input, path).unwrapErr(),
          string(input, path).unwrapErr(),
        ],
      });

      expect(Combined(input, path)).toEqual(error);
      expect(Combined.parse(input, path).unwrapErr()).toEqual([
        error.unwrapErr(),
      ]);
    });
  });

  describe('oneOf(int, string)', () => {
    const intOrString = oneOf(int, string);

    type IntOrString = OkType<typeof intOrString>;

    it('produces correct type', () => {
      type Check = Expect<Equal<IntOrString, number | string>>;

      const result: Check = true;

      expect(result).toEqual(true);
    });

    it.each([0, 1, '0', '1', '', 'bla-bla'])('returns ok(%p)', (value) => {
      expect(intOrString(value)).toEqual(ok(value));
    });

    it.each([false, true, {}, [], 1.5, 123n, null, undefined])(
      'returns err(ERR_INVALID_VALUE_TYPE) for %p',
      (value) => {
        expect(intOrString(value)).toEqual(
          castErr('ERR_INVALID_VALUE_TYPE', [], {
            expected: '(int | string)',
            received: value,
            causes: [int(value).unwrapErr(), string(value).unwrapErr()],
          }),
        );
      },
    );
  });

  describe('oneOf(User, Failure)', () => {
    const User = struct(
      {
        name: string,
        age: int,
      },
      'User',
    );

    const Failure = struct(
      {
        code: values('ERR_1', 'ERR_2'),
        message: string,
      },
      'Failure',
    );

    const SomeResult = oneOf(User, Failure);

    type TSomeResult = OkType<typeof SomeResult>;

    it('produces correct type', () => {
      type Check = Expect<
        Equal<
          TSomeResult,
          | {
              name: string;
              age: number;
            }
          | {
              code: 'ERR_1' | 'ERR_2';
              message: string;
            }
        >
      >;

      const result: Check = true;

      expect(result).toEqual(true);
    });

    it.each([
      {
        name: 'John',
        age: 30,
      },
      {
        code: 'ERR_1',
        message: 'Some error',
      },
      {
        code: 'ERR_2',
        message: 'Some error',
      },
    ])('returns ok(%p)', (value) => {
      expect(SomeResult(value)).toEqual(ok(value));
    });

    it.each([
      {
        name: 'John',
        age: 30,
        extra: 'extra',
      },
      {
        code: 'ERR_1',
        message: 'Some error',
        extra: 'extra',
      },
      {
        code: 'ERR_2',
        message: 'Some error',
        extra: 'extra',
      },
    ])('returns ok(%p)', (value) => {
      const expected: any = value;
      delete expected.extra;
      expect(SomeResult(value)).toEqual(ok(expected));
    });

    it.each([
      false,
      true,
      {},
      [],
      1.5,
      123n,
      null,
      undefined,
      {
        age: 30,
        extra: 'extra',
      },
      {
        code: 'ERR_1',
        extra: 'extra',
      },
      {
        message: 'Some error',
        extra: 'extra',
      },
    ])('returns err(ERR_INVALID_VALUE_TYPE) for %p', (value) => {
      expect(SomeResult(value)).toEqual(
        castErr(ERR_INVALID_VALUE_TYPE, [], {
          expected: '(User | Failure)',
          received: value,
          causes: [User(value).unwrapErr(), Failure(value).unwrapErr()],
        }),
      );
    });
  });
});
