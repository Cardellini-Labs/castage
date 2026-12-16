import { describe, expect, it, jest } from '@jest/globals';
import type { Equal, Expect } from '@type-challenges/utils';
import { err, ok } from 'resultage';
import {
  castingErr,
  number,
  partial,
  ref,
  string,
  struct,
  text,
  type CastedBy,
  type Caster,
} from './index';

const User = struct({ name: string, age: number, nickname: string.optional });
const UserPatch = partial(User);
const Coordinates = struct.asRecord(['x', 'y'], number);
const CoordinatePatch = partial(Coordinates);
const SchemaObject = { schema: { count: text.int } };
const CountPatch = partial(SchemaObject);
const token = Symbol('token');
const SymbolPatch = partial({ schema: { 1: number, [token]: string } });
const RepeatedPatch = partial(UserPatch);

export type PartialTypeChecks = [
  Expect<Equal<CastedBy<typeof UserPatch>, Partial<CastedBy<typeof User>>>>,
  Expect<Equal<CastedBy<typeof CoordinatePatch>, { x?: number; y?: number }>>,
  Expect<Equal<CastedBy<typeof CountPatch>, { count?: number }>>,
  Expect<Equal<CastedBy<typeof SymbolPatch>, { 1?: number; [token]?: string }>>,
  Expect<Equal<CastedBy<typeof RepeatedPatch>, CastedBy<typeof UserPatch>>>,
  Expect<
    Equal<
      typeof UserPatch.schema,
      {
        name: Caster<string | undefined>;
        age: Caster<number | undefined>;
        nickname: Caster<string | undefined>;
      }
    >
  >,
];

describe('partial', () => {
  it.each([
    [{}, { name: undefined, age: undefined, nickname: undefined }],
    [{ name: 'Ada' }, { name: 'Ada', age: undefined, nickname: undefined }],
    [{ age: 42 }, { name: undefined, age: 42, nickname: undefined }],
    [
      { name: 'Ada', age: 42, nickname: 'A' },
      { name: 'Ada', age: 42, nickname: 'A' },
    ],
  ])('accepts %p', (input, expected) => {
    expect(UserPatch(input)).toEqual(ok(expected));
    expect(UserPatch.parse(input)).toEqual(ok(expected));
  });

  it('accepts an object with a schema without requiring a callable caster', () => {
    expect(CountPatch({ count: '42' })).toEqual(ok({ count: 42 }));
    expect(CountPatch.parse({ count: '42' })).toEqual(ok({ count: 42 }));
    expect(CountPatch({})).toEqual(ok({ count: undefined }));
  });

  it('accepts struct.asRecord schemas', () => {
    expect(CoordinatePatch({ x: 1 })).toEqual(ok({ x: 1, y: undefined }));
    expect(CoordinatePatch.parse({ y: 2 })).toEqual(ok({ x: undefined, y: 2 }));
  });

  it('accepts explicitly undefined values', () => {
    expect(UserPatch({ name: undefined, age: undefined })).toEqual(
      ok({ name: undefined, age: undefined, nickname: undefined }),
    );
  });

  it('validates supplied fields and preserves error paths', () => {
    const nameError = castingErr('ERR_INVALID_VALUE_TYPE', ['body', 'name'], {
      expected: 'string | undefined',
      received: 1,
    });
    const ageError = castingErr('ERR_INVALID_VALUE_TYPE', ['body', 'age'], {
      expected: 'number | undefined',
      received: 'bad',
    });

    expect(UserPatch({ name: 1, age: 'bad' }, ['body'])).toEqual(
      err(nameError),
    );
    expect(UserPatch.parse({ name: 1, age: 'bad' }, ['body'])).toEqual(
      err([nameError, ageError]),
    );
  });

  it.each([null, undefined, false, 1, 'text', []])(
    'rejects non-object input %p',
    (input) => {
      const error = castingErr('ERR_INVALID_VALUE_TYPE', ['body'], {
        expected: UserPatch.name,
        received: input,
      });

      expect(UserPatch(input, ['body'])).toEqual(err(error));
      expect(UserPatch.parse(input, ['body'])).toEqual(err([error]));
    },
  );

  it('makes only the top-level fields optional', () => {
    const Patch = partial(struct({ address: struct({ city: string }) }));
    const error = castingErr('ERR_MISSING_VALUE', ['address', 'city'], {
      expected: 'string',
    });

    expect(Patch({})).toEqual(ok({ address: undefined }));
    expect(Patch({ address: {} })).toEqual(err(error));
    expect(Patch.parse({ address: {} })).toEqual(err([error]));
  });

  it('skips default values when a field is absent', () => {
    const Patch = partial(struct({ count: number.default(10) }));

    expect(Patch({})).toEqual(ok({ count: undefined }));
    expect(Patch.parse({ count: 2 })).toEqual(ok({ count: 2 }));
  });

  it('preserves numeric and symbol keys', () => {
    expect(SymbolPatch({ [token]: 'secret' })).toEqual(
      ok({ 1: undefined, [token]: 'secret' }),
    );
    expect(SymbolPatch.parse({ 1: 2 })).toEqual(
      ok({ 1: 2, [token]: undefined }),
    );
    expect(Reflect.ownKeys(SymbolPatch.schema)).toEqual(['1', token]);
  });

  it('copies own non-enumerable schema fields', () => {
    const schema = Object.defineProperty({}, 'count', {
      value: number,
      enumerable: false,
    }) as { count: Caster<number> };
    const Patch = partial({ schema });

    expect(Patch({})).toEqual(ok({ count: undefined }));
    expect(Patch.parse({ count: 1 })).toEqual(ok({ count: 1 }));
  });

  it('creates a separate schema and keeps the original fields required', () => {
    expect(UserPatch.schema).not.toBe(User.schema);
    expect(User.schema.name).toBe(string);
    expect(User.schema.age).toBe(number);
    expect(User({}).unwrapErr().code).toBe('ERR_MISSING_VALUE');
    expect(UserPatch.schema.name(undefined)).toEqual(ok(undefined));
    expect(UserPatch.schema.age(undefined)).toEqual(ok(undefined));
  });

  it('strips extra fields and returns a new object', () => {
    const input = { count: '42', extra: true };
    const output = CountPatch(input).unwrap();
    const parsed = CountPatch.parse(input).unwrap();

    expect(output).toEqual({ count: 42 });
    expect(parsed).toEqual({ count: 42 });
    expect(output).not.toBe(input);
    expect(parsed).not.toBe(input);
    expect(input).toEqual({ count: '42', extra: true });
  });

  it('supports an empty schema and repeated partial calls', () => {
    expect(partial({ schema: {} })({ ignored: true })).toEqual(ok({}));
    expect(RepeatedPatch({ age: 42 })).toEqual(
      ok({ name: undefined, age: 42, nickname: undefined }),
    );
  });

  it.each(['UserPatch', ''])('preserves an explicit name %p', (name) => {
    const Patch = partial(User, name);

    expect(Patch.name).toBe(name);
    expect(Patch(null).unwrapErr().extra.expected).toBe(name);
  });

  it('keeps references lazy during construction', () => {
    const resolve = jest.fn(() => string);
    const Patch = partial({ schema: { name: ref(resolve) } });

    expect(resolve).not.toHaveBeenCalled();
    expect(Patch({})).toEqual(ok({ name: undefined }));
    expect(resolve).not.toHaveBeenCalled();
    expect(Patch.name).toBe('{ name: string | undefined }');
    expect(resolve).toHaveBeenCalledTimes(1);
  });
});
