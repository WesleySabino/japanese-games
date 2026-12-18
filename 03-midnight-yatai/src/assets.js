export const asset = file => globalThis.YATAI_ASSETS?.[file] ?? 'assets/' + file;
export const art = name => asset('art/' + name + '.webp');
