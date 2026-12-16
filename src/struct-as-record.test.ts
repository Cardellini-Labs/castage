import { describe, expect, it, jest } from '@jest/globals';
import type { Equal, Expect } from '@type-challenges/utils';
import { err, ok } from 'resultage';
import {
  castingErr,
  number,
  ref,
  string,
  struct,
  text,
  type CastedBy,
  type Caster,
} from './index';

const Coordinates = struct.asRecord(['x', 'y'], number);
const OptionalCoordinates = struct.asRecord(['x', 'y'], number.optional);
const DefaultCoordinates = struct.asRecord(['x', 'y'], number.default(0));
const ParsedCoordinates = struct.asRecord(['x', 'y'], text.int);
const readonlyKeys = ['x', 'y'] as const;
const ReadonlyCoordinates = struct.asRecord(readonlyKeys, number);
const StatusLabels = struct.asRecord([200, 404], string);
const token = Symbol('token');
const Tokens = struct.asRecord([token], string);
const Empty = struct.asRecord([], number);

export type AsRecordTypeChecks = [
  Expect<Equal<CastedBy<typeof Coordinates>, { x: number; y: number }>>,
  Expect<
    Equal<CastedBy<typeof OptionalCoordinates>, { x?: number; y?: number }>
  >,
  Expect<Equal<CastedBy<typeof DefaultCoordinates>, { x: number; y: number }>>,
  Expect<Equal<CastedBy<typeof ParsedCoordinates>, { x: number; y: number }>>,
  Expect<Equal<CastedBy<typeof ReadonlyCoordinates>, { x: number; y: number }>>,
  Expect<Equal<CastedBy<typeof StatusLabels>, { 200: string; 404: string }>>,
  Expect<Equal<CastedBy<typeof Tokens>, { [token]: string }>>,
  Expect<Equal<CastedBy<typeof Empty>, {}>>,
  Expect<
    Equal<typeof Coordinates.schema, { x: Caster<number>; y: Caster<number> }>
  >,
];

// Compiled by ts-jest and tsc; intentionally never executed.
export const unsupportedKeyTypeChecks = (
  strings: string[],
  numbers: number[],
  symbols: symbol[],
  broadString: string,
  broadNumber: number,
  broadSymbol: symbol,
) => {
  // @ts-expect-error Dynamic arrays do not describe a complete set of fields.
  struct.asRecord(strings, number);
  // @ts-expect-error Dynamic numeric arrays do not describe a complete set of fields.
  struct.asRecord(numbers, number);
  // @ts-expect-error Dynamic symbol arrays do not describe a complete set of fields.
  struct.asRecord(symbols, number);
  // @ts-expect-error Tuple keys must retain their literal types.
  struct.asRecord([broadString], number);
  // @ts-expect-error Tuple keys must retain their numeric literal types.
  struct.asRecord([broadNumber], number);
  // @ts-expect-error Tuple keys must retain their unique symbol types.
  struct.asRecord([broadSymbol], number);
  // @ts-expect-error Boolean values are not property keys.
  struct.asRecord([true], number);
};

describe('struct.asRecord', () => {
  it('creates a new object with the declared fields and strips extra fields', () => {
    const input = { x: 1, y: 2, extra: 'ignored' };
    const output = Coordinates(input).unwrap();
    const parsed = Coordinates.parse(input).unwrap();

    expect(output).toEqual({ x: 1, y: 2 });
    expect(output).not.toBe(input);
    expect(parsed).toEqual({ x: 1, y: 2 });
    expect(parsed).not.toBe(input);
    expect(input).toEqual({ x: 1, y: 2, extra: 'ignored' });
  });

  it.each([
    { x: 1, y: 'bad' },
    { x: 1, y: undefined },
  ])('rejects an invalid field value in %p', (input) => {
    const error = castingErr('ERR_INVALID_VALUE_TYPE', ['body', 'y'], {
      expected: 'number',
      received: input.y,
    });

    expect(Coordinates(input, ['body'])).toEqual(err(error));
    expect(Coordinates.parse(input, ['body'])).toEqual(err([error]));
  });

  it.each([null, undefined, false, 1, 'text', [], [1, 2]])(
    'rejects non-object input %p',
    (input) => {
      const error = castingErr('ERR_INVALID_VALUE_TYPE', ['body'], {
        expected: Coordinates.name,
        received: input,
      });

      expect(Coordinates(input, ['body'])).toEqual(err(error));
      expect(Coordinates.parse(input, ['body'])).toEqual(err([error]));
    },
  );

  it('accepts missing optional fields', () => {
    expect(OptionalCoordinates({})).toEqual(ok({ x: undefined, y: undefined }));
    expect(OptionalCoordinates.parse({})).toEqual(
      ok({ x: undefined, y: undefined }),
    );
  });

  it('fills missing fields with defaults', () => {
    expect(DefaultCoordinates({ x: 2 })).toEqual(ok({ x: 2, y: 0 }));
    expect(DefaultCoordinates.parse({ x: 2 })).toEqual(ok({ x: 2, y: 0 }));
  });

  it('transforms each field with the value caster', () => {
    expect(ParsedCoordinates({ x: '1', y: '2' })).toEqual(ok({ x: 1, y: 2 }));
    expect(ParsedCoordinates.parse({ x: '1', y: '2' })).toEqual(
      ok({ x: 1, y: 2 }),
    );
  });

  it('accepts numeric keys stored as strings', () => {
    expect(StatusLabels({ '200': 'OK', '404': 'Not Found' })).toEqual(
      ok({ 200: 'OK', 404: 'Not Found' }),
    );
    expect(StatusLabels.parse({ '200': 'OK', '404': 'Not Found' })).toEqual(
      ok({ 200: 'OK', 404: 'Not Found' }),
    );
  });

  it('preserves symbol keys and their error paths', () => {
    expect(Tokens({ [token]: 'secret' })).toEqual(ok({ [token]: 'secret' }));
    expect(Tokens.parse({ [token]: 'secret' })).toEqual(
      ok({ [token]: 'secret' }),
    );
    const error = castingErr('ERR_MISSING_VALUE', ['body', String(token)], {
      expected: 'string',
    });
    expect(Tokens({}, ['body'])).toEqual(err(error));
    expect(Tokens.parse({}, ['body'])).toEqual(err([error]));
  });

  it('casts duplicate keys and numeric/string aliases only once', () => {
    const transform = jest.fn((value: number) => value + 1);
    const caster = struct.asRecord([1, '1', 'x', 'x'], number.map(transform));

    expect(caster({ 1: 1, x: 2 })).toEqual(ok({ 1: 2, x: 3 }));
    expect(transform).toHaveBeenCalledTimes(2);

    transform.mockClear();

    expect(caster.parse({ 1: 1, x: 2 })).toEqual(ok({ 1: 2, x: 3 }));
    expect(transform).toHaveBeenCalledTimes(2);
  });

  it('preserves mixed keys including names inherited from Object.prototype', () => {
    const keys = ['constructor', 'toString', 'prototype', 1, token] as const;
    const caster = struct.asRecord(keys, string);
    const input = {
      constructor: 'ctor',
      toString: 'text',
      prototype: 'proto',
      1: 'one',
      [token]: 'symbol',
    };
    const output = caster(input).unwrap();
    const parsed = caster.parse(input).unwrap();

    expect(output).toEqual(input);
    expect(parsed).toEqual(input);
    expect(Object.getPrototypeOf(output)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
    expect(Reflect.ownKeys(output)).toEqual([
      '1',
      'constructor',
      'toString',
      'prototype',
      token,
    ]);
    expect(Reflect.ownKeys(parsed)).toEqual([
      '1',
      'constructor',
      'toString',
      'prototype',
      token,
    ]);
    for (const key of keys) expect(caster.schema[key]).toBe(string);
  });

  it('treats an empty key list like an empty struct', () => {
    expect(Empty({ ignored: 1 })).toEqual(ok({}));
    expect(Empty.parse({ ignored: 1 })).toEqual(ok({}));
    expect(Empty.schema).toEqual({});
  });

  it('preserves struct behavior for inherited values and null-prototype input', () => {
    const inherited = Object.create({ x: 1, y: 2 });
    const nullPrototype = Object.assign(Object.create(null), { x: 1, y: 2 });

    expect(Coordinates(inherited)).toEqual(ok({ x: 1, y: 2 }));
    expect(Coordinates.parse(inherited)).toEqual(ok({ x: 1, y: 2 }));
    expect(Coordinates(nullPrototype)).toEqual(ok({ x: 1, y: 2 }));
    expect(Coordinates.parse(nullPrototype)).toEqual(ok({ x: 1, y: 2 }));
  });

  it('ignores an extra __proto__ field in the input', () => {
    const input = JSON.parse('{"x":1,"y":2,"__proto__":{"admin":true}}');
    const output = Coordinates(input).unwrap();
    const parsed = Coordinates.parse(input).unwrap();

    expect(output).toEqual({ x: 1, y: 2 });
    expect(parsed).toEqual({ x: 1, y: 2 });
    expect(Object.getPrototypeOf(output)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(parsed)).toBe(Object.prototype);
    expect(output).not.toHaveProperty('admin');
    expect(parsed).not.toHaveProperty('admin');
  });

  it('exposes the same value caster for every field in schema', () => {
    expect(Coordinates.schema.x).toBe(number);
    expect(Coordinates.schema.y).toBe(number);
    expect(Reflect.ownKeys(Coordinates.schema)).toEqual(['x', 'y']);
  });

  it('returns the first missing-field error when casting and all errors when parsing', () => {
    const errors = ['x', 'y'].map((key) =>
      castingErr('ERR_MISSING_VALUE', ['body', key], { expected: 'number' }),
    );

    expect(Coordinates({}, ['body'])).toEqual(err(errors[0]));
    expect(Coordinates.parse({}, ['body'])).toEqual(err(errors));
  });

  it('distinguishes missing fields from own fields with invalid values', () => {
    expect(Coordinates({ x: 1 }, ['body']).unwrapErr().code).toBe(
      'ERR_MISSING_VALUE',
    );
    expect(Coordinates({ x: 1, y: undefined }, ['body']).unwrapErr().code).toBe(
      'ERR_INVALID_VALUE_TYPE',
    );
  });

  it('collects nested errors from every field in property order', () => {
    const caster = struct.asRecord(
      ['y', 2, 1, 'x', token],
      struct({ a: number, b: string }),
    );
    const keys = ['1', '2', 'y', 'x', token];
    const input = Object.fromEntries(
      keys.map((key) => [key, { a: 'bad', b: 0 }]),
    );
    const errors = keys.flatMap((key) => [
      castingErr('ERR_INVALID_VALUE_TYPE', ['body', String(key), 'a'], {
        expected: 'number',
        received: 'bad',
      }),
      castingErr('ERR_INVALID_VALUE_TYPE', ['body', String(key), 'b'], {
        expected: 'string',
        received: 0,
      }),
    ]);

    expect(caster(input, ['body'])).toEqual(err(errors[0]));
    expect(caster.parse(input, ['body'])).toEqual(err(errors));
  });

  it('captures the key list when the caster is created', () => {
    const keys: ['x', 'y'] = ['x', 'y'];
    const caster = struct.asRecord(keys, number);
    keys.reverse();
    keys.pop();

    expect(Reflect.ownKeys(caster.schema)).toEqual(['x', 'y']);
    expect(
      caster
        .parse({})
        .unwrapErr()
        .map((error) => error.path),
    ).toEqual([['x'], ['y']]);
  });

  it.each(['Coordinates', ''])('preserves an explicit name %p', (name) => {
    const caster = struct.asRecord(['x', 'y'], number, name);

    expect(caster.name).toBe(name);
    expect(caster(null).unwrapErr().extra.expected).toBe(name);
  });

  it('inherits the lazy struct name without resolving references during creation', () => {
    const resolve = jest.fn(() => number);
    const caster = struct.asRecord(['x', 'y'], ref(resolve));

    expect(resolve).not.toHaveBeenCalled();
    expect(caster.name).toBe('{ x: number, y: number }');
    expect(resolve).toHaveBeenCalledTimes(1);
  });

  it('supports recursive field references', () => {
    interface Node {
      left: Node | null;
      right: Node | null;
    }
    const Node: Caster<Node> = struct.asRecord(
      ['left', 'right'],
      ref(() => Node).nullable,
      'Node',
    );
    const input = { left: { left: null, right: null }, right: null };

    expect(Node(input)).toEqual(ok(input));
    expect(Node.parse(input)).toEqual(ok(input));
  });

  it.each(['__proto__', true, false, null, undefined, {}, [], 1n, () => 'x'])(
    'rejects an invalid key %p when the schema is created',
    (key) => {
      const create = struct.asRecord as (
        keys: readonly unknown[],
        caster: Caster<number>,
      ) => unknown;

      expect(() => create([key], number)).toThrow(
        new TypeError('Invalid struct.asRecord key'),
      );
    },
  );
});
