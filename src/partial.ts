import { struct } from './struct.js';
import { propertyKeys } from './tools.js';
import type {
  CastedBy,
  Caster,
  NeverCaster,
  UndefinedAsOptional,
} from './types.js';
import { never } from './never.js';

type PartialValue<C> = [CastedBy<C>] extends [never]
  ? never
  : CastedBy<C> | undefined;

type PartialField<C> = [PartialValue<C>] extends [never]
  ? NeverCaster
  : Caster<PartialValue<C>>;

export type PartialStructCaster<
  Schema extends Record<PropertyKey, Caster<any> | NeverCaster>,
> = Caster<
  UndefinedAsOptional<{
    [Key in keyof Schema]: PartialValue<Schema[Key]>;
  }>
> & {
  readonly schema: {
    [Key in keyof Schema]: PartialField<Schema[Key]>;
  };
};

export const partial = <
  Schema extends Record<PropertyKey, Caster<any> | NeverCaster>,
>(
  source: { readonly schema: Schema },
  name?: string,
): PartialStructCaster<Schema> => {
  const original = source.schema;
  const schema = Object.create(null) as {
    [Key in keyof Schema]: PartialField<Schema[Key]>;
  };

  for (const key of propertyKeys(original)) {
    Object.defineProperty(schema, key, {
      value:
        original[key] === never
          ? never
          : (original[key] as Caster<any>).optional,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  return struct<{
    [Key in keyof Schema]: PartialValue<Schema[Key]>;
  }>(schema, name);
};
