// Pengganti @codemirror/lang-html: catatan tidak butuh pewarnaan HTML, bundelnya jadi jauh lebih kecil.
export const html = () => ({ language: { parser: null }, support: [] });
export const htmlCompletionSource = () => null;
