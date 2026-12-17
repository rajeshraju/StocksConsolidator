const TINTS = 6;

/** CSS class giving a bucket or account its background colour, cycling through the palette. */
export const tintClass = (index: number) => `tint-${index % TINTS}`;
