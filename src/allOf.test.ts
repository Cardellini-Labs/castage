import { describe, it, expect, jest } from '@jest/globals';
import type { Equal, Expect } from '@type-challenges/utils';
import { ok } from 'resultage';
import { allOf } from './allOf';
import { number, string } from './primitives';
import { struct } from './struct';
import { castErr, castingErr } from './casting-error';
import { ref } from './ref';
import { text } from './text';
import type { NeverCaster, OkType } from './types';
import { never } from './never';
import { oneOf } from './oneOf';

describe('allOf', () => {
  describe('with never', () => {
    const Shape = struct({ value: number });
    const OnlyNever = allOf(never);
    const NeverFirst = allOf(never, Shape);
    const NeverMiddle = allOf(Shape, never, Shape);
    const NeverLast = allOf(Shape, never);

    it('infers never regardless of the argument position', () => {
      type Checks = [
        Expect<Equal<typeof OnlyNever, NeverCaster>>,
        Expect<Equal<typeof NeverFirst, NeverCaster>>,
        Expect<Equal<typeof NeverMiddle, NeverCaster>>,
        Expect<Equal<typeof NeverLast, NeverCaster>>,
        Expect<Equal<OkType<typeof NeverMiddle>, never>>,
      ];
      const checks: Checks = [true, true, true, true, true];

      expect(checks).toEqual([true, true, true, true, true]);
    });

    it.each([
      OnlyNever,
      NeverFirst,
      NeverMiddle,
      NeverLast,
      allOf(never, never),
    ])('returns the canonical never for intersection %#', (caster) => {
      expect(caster).toBe(never);

      for (const input of [{ value: 1 }, {}, null, undefined, 'value']) {
        expect(caster(input, ['body'])).toEqual(never(input, ['body']));
        expect(caster.parse(input, ['body'])).toEqual(
          never.parse(input, ['body']),
        );
      }
    });

    it('does not invoke other casters or resolve references', () => {
      const cast = jest.fn(Shape);
      const resolve = jest.fn(() => Shape);
      const First = allOf(never, cast, ref(resolve));
      const Last = allOf(cast, ref(resolve), never);

      expect(cast).not.toHaveBeenCalled();
      expect(resolve).not.toHaveBeenCalled();

      for (const caster of [First, Last]) {
        expect(caster.name).toBe('never');
        expect(caster({ value: 1 }).isErr).toBe(true);
        expect(caster.parse({ value: 1 }).isErr).toBe(true);
      }

      expect(cast).not.toHaveBeenCalled();
      expect(resolve).not.toHaveBeenCalled();
    });

    it('keeps a collapsed intersection forbidden in struct fields', () => {
      const Container = struct({ forbidden: NeverLast, value: number });
      const input = { forbidden: undefined, value: 1 };
      const error = castErr('ERR_INVALID_VALUE_TYPE', ['body', 'forbidden'], {
        expected: 'never',
        received: undefined,
      });

      expect(Container({ value: 1 })).toEqual(ok({ value: 1 }));
      expect(Container.parse({ value: 1 })).toEqual(ok({ value: 1 }));
      expect(Container(input, ['body'])).toEqual(error);
      expect(Container.parse(input, ['body']).unwrapErr()).toEqual([
        error.unwrapErr(),
      ]);
    });

    it('propagates never through nested sums and products', () => {
      const Impossible = allOf(Shape, oneOf(never, never));
      const Nested = allOf(Shape, Impossible);
      const Union = oneOf(Impossible, string, Nested);

      type Checks = [
        Expect<Equal<typeof Impossible, NeverCaster>>,
        Expect<Equal<typeof Nested, NeverCaster>>,
        Expect<Equal<OkType<typeof Union>, string>>,
      ];
      const checks: Checks = [true, true, true];

      expect(checks).toEqual([true, true, true]);
      expect(Impossible).toBe(never);
      expect(Nested).toBe(never);
      expect(Union('value')).toEqual(ok('value'));
      expect(Union.parse('value')).toEqual(ok('value'));
      expect(Union.name).toBe('(string)');
    });
  });

  describe('intersection of structs with forbidden fields', () => {
    const Restricted = struct({ forbidden: never });
    const Payload = struct({ count: text.int });
    const Combined = allOf(Restricted, Payload);

    it('preserves the product type and transforms allowed fields', () => {
      type Check = Expect<
        Equal<
          OkType<typeof Combined>,
          { forbidden?: never } & { count: number }
        >
      >;
      const check: Check = true;

      expect(check).toBe(true);
      expect(Combined({ count: '42' })).toEqual(ok({ count: 42 }));
      expect(Combined.parse({ count: '42' })).toEqual(ok({ count: 42 }));
    });

    it.each([undefined, null, 1])(
      'rejects a forbidden field containing %p',
      (value) => {
        const input = { forbidden: value, count: '42' };
        const error = castErr('ERR_INVALID_VALUE_TYPE', ['body', 'forbidden'], {
          expected: 'never',
          received: value,
        });

        expect(Combined(input, ['body'])).toEqual(error);
        expect(Combined.parse(input, ['body']).unwrapErr()).toEqual([
          error.unwrapErr(),
        ]);
      },
    );
  });

  describe('allOf(ref(() => Target), ref(() => Label))', () => {
    const Target = struct({ value: text.int }, 'Target');
    const Label = struct({ label: string }, 'Label');
    const Combined = allOf(
      ref(() => Target),
      ref(() => Label),
    );

    it('does not resolve references before their targets are declared', () => {
      const resolve = jest.fn(() => Target);
      const Combined = allOf(ref(resolve), Label);
      const Target = struct({ value: text.int }, 'Target');

      expect(resolve).not.toHaveBeenCalled();
      expect(Combined({ value: '42', label: 'test' })).toEqual(
        ok({ value: 42, label: 'test' }),
      );
      expect(resolve).toHaveBeenCalledTimes(1);
    });

    it('produces the intersection of the referenced types', () => {
      type Check = Expect<
        Equal<OkType<typeof Combined>, { value: number } & { label: string }>
      >;
      const result: Check = true;

      expect(result).toBe(true);
    });

    it('inherits the referenced caster names', () => {
      expect(Combined.name).toBe('(Target & Label)');
    });

    it('casts and parses the merged, transformed values', () => {
      const input = { value: '42', label: 'test', extra: true };
      const output = { value: 42, label: 'test' };

      expect(Combined(input)).toEqual(ok(output));
      expect(Combined.parse(input)).toEqual(ok(output));
    });

    it.each([
      { input: { value: 'invalid', label: 'test' }, target: Target },
      { input: { value: '42', label: 42 }, target: Label },
    ])('preserves the referenced error for $input', ({ input, target }) => {
      const path = ['body'];
      const error = target(input, path).unwrapErr();

      expect(Combined(input, path).unwrapErr()).toEqual(error);
      expect(Combined.parse(input, path).unwrapErr()).toEqual([error]);
    });

    it('uses referenced names when rejecting a non-object', () => {
      const path = ['body'];
      const error = castErr('ERR_INVALID_VALUE_TYPE', path, {
        expected: '(Target & Label)',
        received: null,
      });

      expect(Combined(null, path)).toEqual(error);
      expect(Combined.parse(null, path).unwrapErr()).toEqual([
        error.unwrapErr(),
      ]);
    });
  });

  const caster1 = struct({ a: number });

  const caster2 = struct({ b: string });

  it('should combine multiple casters and merge their results', () => {
    expect.assertions(2);
    const combinedCaster = allOf(caster1, caster2);
    const result = combinedCaster({ a: 1, b: 'test' });

    expect(result.isOk).toBe(true);
    if (result.isOk) {
      expect(result.value).toEqual({ a: 1, b: 'test' });
    }
  });

  it('should return an error if any caster fails', () => {
    expect.assertions(2);

    const combinedCaster = allOf(caster1, caster2);
    const result = combinedCaster({ a: 1, b: 2 });

    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error).toEqual(
        castingErr('ERR_INVALID_VALUE_TYPE', ['b'], {
          expected: 'string',
          received: 2,
        }),
      );
    }
  });

  it('should return an error if input is not an object', () => {
    expect.assertions(2);
    const combinedCaster = allOf(caster1, caster2);
    const result = combinedCaster(null);

    expect(result.isErr).toBe(true);
    if (result.isErr) {
      expect(result.error).toEqual(
        castingErr('ERR_INVALID_VALUE_TYPE', [], {
          expected: '({ a: number } & { b: string })',
          received: null,
        }),
      );
    }
  });
});
