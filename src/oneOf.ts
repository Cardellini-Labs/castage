import { fromGuardAndTransform } from './engine.js';
import { castErr } from './casting-error.js';
import { never } from './never.js';
import {
  Caster,
  CasterFn,
  CastingError,
  ERR_INVALID_VALUE_TYPE,
  NeverCaster,
} from './types.js';

type OneOfCaster<T> = [T] extends [never] ? NeverCaster : Caster<T>;

export const oneOf = <T extends unknown[]>(
  ...casters: {
    [K in keyof T]: CasterFn<T[K]>;
  }
): OneOfCaster<T[number]> => {
  const variants = casters.filter((caster) => caster !== never);
  const name = () => `(${variants.map((c) => c.name).join(' | ')})`;

  return (
    variants.length === 0
      ? never
      : fromGuardAndTransform(
          (value): value is unknown => true,
          (value, path) => {
            const errors: CastingError[] = [];
            for (let i = 0; i < variants.length; i += 1) {
              const caster = variants[i] as CasterFn<T[number]>;
              const result = caster(value, path);
              if (result.isOk) return result;
              errors.push(result.unwrapErr());
            }

            return castErr(ERR_INVALID_VALUE_TYPE, path, {
              expected: name(),
              received: value,
              causes: errors,
            });
          },
          name,
        )
  ) as OneOfCaster<T[number]>;
};
