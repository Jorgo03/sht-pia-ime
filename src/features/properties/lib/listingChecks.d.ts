export type TitleWarning = { kind: 'deal'; says: 'rent' | 'sale' } | { kind: 'city'; says: string };
export declare function cityInTitle(title: string | null | undefined): string | null;
export declare function titleWarnings(form: { title: string | null | undefined; listingType: string | null | undefined; city: string | null | undefined }): TitleWarning[];
