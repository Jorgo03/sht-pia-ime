import type * as Sq from './sq';
type Legal = typeof Sq;
export declare const LEGAL: Record<'sq' | 'en' | 'de' | 'it' | 'es' | 'pl' | 'ru' | 'fr', Legal>;
export declare function legalFor(lang: string | null | undefined): Legal;
