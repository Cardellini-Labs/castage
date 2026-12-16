import { err, ok } from 'resultage';
import { fromGuardAndTransform } from './engine.js';
import { castingErr } from './casting-error.js';
import {
  type Caster,
  type CasterFn,
  type CastingError,
  type NeverCaster,
  ERR_INVALID_VALUE_TYPE,
  ERR_MISSING_VALUE,
  type UndefinedAsOptional,
} from './types.js';
import { isObject } from './predicates.js';
import { hasOwn, propertyKeys } from './tools.js';
import { never } from './never.js';

type Schema<T> = { readonly schema: T };

type FieldCaster<T> = Caster<T> | NeverCaster;

type StructSchema<T> = {
  [K in keyof T]: [T[K]] extends [never] ? NeverCaster : Caster<T[K]>;
};

const errMissingValue = (error: CastingError, caster: CasterFn<unknown>) =>
  castingErr(ERR_MISSING_VALUE, error.path, { expected: caster.name });

const defaultStructName = (casters: Record<PropertyKey, any>) =>
  `{ ${(Object.entries(casters) as [PropertyKey, CasterFn<any>][])
    .map(([k, v]) => `${String(k)}: ${v.name}`)
    .join(', ')} }`;

const transform =
  <T extends Record<PropertyKey, any>>(casters: {
    [K in keyof T]: FieldCaster<T[K]>;
  }) =>
  (value: Record<PropertyKey, unknown>, path: string[]) => {
    const result = {} as T;
    const keys = propertyKeys(casters);

    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      const caster = casters[k] as FieldCaster<T[typeof k]>;
      if (caster === never && !(k in value)) continue;
      const v = value[k];

      const kResult = caster(v, [...path, String(k)]).mapErr((error) =>
        caster !== never && !hasOwn(value, k)
          ? errMissingValue(error, caster)
          : error,
      );

      if (kResult.isErr) return kResult;
      result[k] = kResult.unwrap();
    }

    return ok(result);
  };

const parse =
  <T extends Record<PropertyKey, any>>(casters: {
    [K in keyof T]: FieldCaster<T[K]>;
  }) =>
  (value: Record<PropertyKey, unknown>, path: string[]) => {
    const result = {} as T;
    const keys = propertyKeys(casters);
    const errors: CastingError[] = [];

    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      const caster = casters[k] as FieldCaster<T[typeof k]>;
      if (caster === never && !(k in value)) continue;
      const v = value[k];

      const kResult = caster
        .parse(v, [...path, String(k)])
        .mapErr((errors) =>
          errors.map((error) =>
            caster !== never && !hasOwn(value, k)
              ? errMissingValue(error, caster)
              : error,
          ),
        );

      if (kResult.isErr) {
        errors.push(...kResult.error);
        continue;
      }

      result[k] = kResult.unwrap();
    }

    return errors.length === 0 ? ok(result) : err(errors);
  };

const createStruct = <T extends Record<PropertyKey, any>>(
  casters: { [K in keyof T]: FieldCaster<T[K]> },
  name?: string,
): Caster<UndefinedAsOptional<T>> & Schema<StructSchema<T>> =>
  Object.defineProperties(
    fromGuardAndTransform(
      isObject,
      transform(casters),
      name ?? (() => defaultStructName(casters)),
      ERR_INVALID_VALUE_TYPE,
      parse(casters),
    ) as Caster<T> & Schema<StructSchema<T>>,
    {
      schema: {
        enumerable: true,
        get: () => casters,
      },
    },
  );

type FiniteKeys<Keys extends readonly PropertyKey[]> =
  number extends Keys['length']
    ? never
    : string extends Keys[number]
      ? never
      : number extends Keys[number]
        ? never
        : symbol extends Keys[number]
          ? never
          : Keys;

// A named export lets consumers emit declarations containing unique symbol keys.
export type RecordStructCaster<Key extends PropertyKey, T> = Caster<
  UndefinedAsOptional<Record<Key, T>>
> &
  Schema<StructSchema<Record<Key, T>>>;

const asRecord = <const Keys extends readonly PropertyKey[], T>(
  keys: Keys & FiniteKeys<Keys>,
  valueCaster: FieldCaster<T>,
  name?: string,
): RecordStructCaster<Keys[number], T> => {
  const schema = Object.create(null) as Record<Keys[number], FieldCaster<T>>;

  for (const key of keys) {
    if (
      key === '__proto__' ||
      (typeof key !== 'string' &&
        typeof key !== 'number' &&
        typeof key !== 'symbol')
    ) {
      throw new TypeError('Invalid struct.asRecord key');
    }

    Object.defineProperty(schema, key, {
      value: valueCaster,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  return createStruct<Record<Keys[number], T>>(schema, name);
};

export const struct = Object.assign(createStruct, { asRecord });
