import { unwrap, ok } from 'resultage';
import { fromGuardAndTransform } from './engine.js';
import type { Caster, CasterFn, NeverCaster } from './types';
import { never } from './never.js';
import { isObject } from './predicates.js';

type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (
  k: infer I,
) => void
  ? I
  : never;

type AllOfCaster<T> = [T] extends [never] ? NeverCaster : Caster<T>;

/**
 * Combines multiple casters into a single caster that applies all of them.
 * The resulting caster will validate and transform a value using each of the provided casters,
 * and merge the results into a single object.
 *
 * @template T - A tuple of object types that the casters will handle.
 * @param {...{ [K in keyof T]: CasterFn<T[K]> }} casters - An array of casters to be combined.
 * @returns {AllOfCaster<UnionToIntersection<T[number]>>} A caster that applies all provided casters and merges their results.
 */
export const allOf: {
  <T>(caster: CasterFn<T>): AllOfCaster<T>;
  <T1, T2>(caster1: CasterFn<T1>, caster2: CasterFn<T2>): AllOfCaster<T1 & T2>;
  <T1, T2, T3>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
  ): AllOfCaster<T1 & T2 & T3>;
  <T1, T2, T3, T4>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
  ): AllOfCaster<T1 & T2 & T3 & T4>;
  <T1, T2, T3, T4, T5>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5>;
  <T1, T2, T3, T4, T5, T6>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6>;
  <T1, T2, T3, T4, T5, T6, T7>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7>;
  <T1, T2, T3, T4, T5, T6, T7, T8>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8>;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9>;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & T10>;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & T10 & T11>;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
  ): AllOfCaster<T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & T10 & T11 & T12>;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
  ): AllOfCaster<
    T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & T10 & T11 & T12 & T13
  >;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
  ): AllOfCaster<
    T1 & T2 & T3 & T4 & T5 & T6 & T7 & T8 & T9 & T10 & T11 & T12 & T13 & T14
  >;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15
  >;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16
  >;
  <T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12, T13, T14, T15, T16, T17>(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
    T21,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
    caster21: CasterFn<T21>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20 &
      T21
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
    T21,
    T22,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
    caster21: CasterFn<T21>,
    caster22: CasterFn<T22>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20 &
      T21 &
      T22
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
    T21,
    T22,
    T23,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
    caster21: CasterFn<T21>,
    caster22: CasterFn<T22>,
    caster23: CasterFn<T23>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20 &
      T21 &
      T22 &
      T23
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
    T21,
    T22,
    T23,
    T24,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
    caster21: CasterFn<T21>,
    caster22: CasterFn<T22>,
    caster23: CasterFn<T23>,
    caster24: CasterFn<T24>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20 &
      T21 &
      T22 &
      T23 &
      T24
  >;
  <
    T1,
    T2,
    T3,
    T4,
    T5,
    T6,
    T7,
    T8,
    T9,
    T10,
    T11,
    T12,
    T13,
    T14,
    T15,
    T16,
    T17,
    T18,
    T19,
    T20,
    T21,
    T22,
    T23,
    T24,
    T25,
  >(
    caster1: CasterFn<T1>,
    caster2: CasterFn<T2>,
    caster3: CasterFn<T3>,
    caster4: CasterFn<T4>,
    caster5: CasterFn<T5>,
    caster6: CasterFn<T6>,
    caster7: CasterFn<T7>,
    caster8: CasterFn<T8>,
    caster9: CasterFn<T9>,
    caster10: CasterFn<T10>,
    caster11: CasterFn<T11>,
    caster12: CasterFn<T12>,
    caster13: CasterFn<T13>,
    caster14: CasterFn<T14>,
    caster15: CasterFn<T15>,
    caster16: CasterFn<T16>,
    caster17: CasterFn<T17>,
    caster18: CasterFn<T18>,
    caster19: CasterFn<T19>,
    caster20: CasterFn<T20>,
    caster21: CasterFn<T21>,
    caster22: CasterFn<T22>,
    caster23: CasterFn<T23>,
    caster24: CasterFn<T24>,
    caster25: CasterFn<T25>,
  ): AllOfCaster<
    T1 &
      T2 &
      T3 &
      T4 &
      T5 &
      T6 &
      T7 &
      T8 &
      T9 &
      T10 &
      T11 &
      T12 &
      T13 &
      T14 &
      T15 &
      T16 &
      T17 &
      T18 &
      T19 &
      T20 &
      T21 &
      T22 &
      T23 &
      T24 &
      T25
  >;
} = <T extends object[]>(
  ...casters: {
    [K in keyof T]: CasterFn<T[K]>;
  }
): AllOfCaster<UnionToIntersection<T[number]>> => {
  const name = () => `(${casters.map((c) => c.name).join(' & ')})`;

  return (
    casters.some((caster) => caster === never)
      ? never
      : fromGuardAndTransform(
          isObject,
          (value, path) => {
            const resultedValue = {} as UnionToIntersection<T[number]>;

            for (let i = 0; i < casters.length; i += 1) {
              const caster = casters[i] as CasterFn<T[number]>;
              const result = caster(value, path);
              if (result.isErr) return result;

              const v = unwrap(result);
              Object.assign(resultedValue as object, v);
            }

            return ok(resultedValue);
          },
          name,
        )
  ) as AllOfCaster<UnionToIntersection<T[number]>>;
};
