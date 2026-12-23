// Editor Markdown "live preview": tanda markdown hilang kecuali di tempat kursor berada.
// Bangun ulang: lihat README, bagian Editor.
import { EditorState, StateField, RangeSetBuilder, EditorSelection } from "@codemirror/state";
import { EditorView, ViewPlugin, Decoration, WidgetType, keymap, drawSelection, placeholder, dropCursor } from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo } from "@codemirror/commands";
import { syntaxTree, ensureSyntaxTree, HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { markdown, markdownLanguage, markdownKeymap } from "@codemirror/lang-markdown";
import { search, searchKeymap } from "@codemirror/search";
import { tags as t } from "@lezer/highlight";

const svg = (n) => `<svg class="i"><use href="/aset/ikon.svg#${n}"/></svg>`;
class W extends WidgetType {
  constructor(kunci, buat, blok) { super(); this.kunci = kunci; this.buat = buat; this.blok = blok; }
  eq(o) { return o.kunci === this.kunci; }
  toDOM(v) { return this.buat(v); }
  ignoreEvent() { return true; }
}
const el = (tag, kelas, html) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (html != null) e.innerHTML = html; return e; };
const peluru = new W("peluru", () => el("span", "cm-peluru", "•"));
const garis = new W("garis", () => el("span", "cm-garis"));
const centang = (on, pos) => new W("c" + on + pos, (v) => {
  const b = el("span", "cm-centang" + (on ? " on" : ""), svg("check"));
  b.setAttribute("role", "checkbox"); b.setAttribute("aria-checked", on);
  b.onmousedown = (e) => { e.preventDefault(); v.dispatch({ changes: { from: pos + 1, to: pos + 2, insert: on ? " " : "x" } }); };
  return b;
});
const ikonTaut = (url) => new W("i" + url, () => {
  const a = el("a", "cm-ikontaut", svg(url.startsWith("/") ? "arrow-up-right" : "link")); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a;
});
const amanUrl = (u) => (/^(https?:\/\/|mailto:|\/(?!\/))/i.test(u) ? u : /^www\./i.test(u) ? "https://" + u : "");
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const sebaris = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/==(.+?)==/g, "<mark>$1</mark>")
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => (amanUrl(u) ? `<a href="${u}" target="_blank" rel="noopener">${a}</a>` : a));

const hilang = Decoration.replace({});
const kena = (s, a, b) => s.selection.ranges.some((r) => r.from <= b && r.to >= a);
const TANDA = { StrongEmphasis: "cm-tebal", Emphasis: "cm-miring", Strikethrough: "cm-coret", InlineCode: "cm-kode" };

function hias(view) {
  const { state } = view, d = [], aktif = view.hasFocus, baris = new Set();
  if (aktif) for (const r of state.selection.ranges) for (let l = state.doc.lineAt(r.from).number; l <= state.doc.lineAt(r.to).number; l++) baris.add(l);
  const diBaris = (p) => baris.has(state.doc.lineAt(p).number);
  const isi = (a, b) => state.doc.sliceString(a, b);
  const baru = (dari, sampai, k) => { for (let p = dari; p <= sampai;) { const l = state.doc.lineAt(p); d.push([l.from, l.from, Decoration.line({ class: k + (l.from <= dari ? " awal" : "") + (l.to >= sampai ? " akhir" : "") })]); p = l.to + 1; } };
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(state).iterate({ from, to, enter(n) {
      const N = n.name;
      if (/^ATXHeading\d/.test(N)) { baru(n.from, n.from, "cm-h cm-h" + N.slice(-1)); }
      else if (N === "HeaderMark" && !diBaris(n.from) && n.node.parent?.name.startsWith("ATX")) d.push([n.from, Math.min(n.to + 1, state.doc.lineAt(n.from).to), hilang]);
      else if (TANDA[N]) {
        d.push([n.from, n.to, Decoration.mark({ class: TANDA[N] })]);
        if (!(aktif && kena(state, n.from, n.to))) for (let c = n.node.firstChild; c; c = c.nextSibling) if (/Mark$/.test(c.name) && c.to > c.from) d.push([c.from, c.to, hilang]);
      } else if (N === "Link") {
        const u = n.node.getChild("URL"), m = n.node.getChildren("LinkMark"); if (!u || m.length < 2) return;
        const url = amanUrl(isi(u.from, u.to)); if (!url) return false;
        d.push([m[0].to, m[1].from, Decoration.mark({ class: "cm-taut", attributes: { "data-url": url } })]);
        if (!(aktif && kena(state, n.from, n.to))) { d.push([m[0].from, m[0].to, Decoration.replace({ widget: ikonTaut(url) })]); d.push([m[1].from, n.to, hilang]); }
        return false;
      } else if (N === "URL" && !/Link|Image/.test(n.node.parent?.name || "")) {
        const url = amanUrl(isi(n.from, n.to)); if (!url) return;
        d.push([n.from, n.from, Decoration.widget({ widget: ikonTaut(url), side: -1 })]); d.push([n.from, n.to, Decoration.mark({ class: "cm-taut", attributes: { "data-url": url } })]);
      } else if (N === "ListMark") {
        const bl = n.node.parent?.parent?.name === "BulletList", tugas = n.node.nextSibling?.name === "Task" ? n.node.nextSibling : null;
        const dalam = Math.floor((n.from - state.doc.lineAt(n.from).from) / 2);
        d.push([state.doc.lineAt(n.from).from, state.doc.lineAt(n.from).from, Decoration.line({ class: "cm-li", attributes: { style: `--d:${dalam}` } })]);
        if (tugas) {
          const k = tugas.getChild("TaskMarker"), on = /x/i.test(isi(k.from, k.to));
          if (!(aktif && kena(state, n.from, k.to - 1))) d.push([n.from, k.to, Decoration.replace({ widget: centang(on, k.from) })]);
          if (on) d.push([k.to, tugas.to, Decoration.mark({ class: "cm-beres" })]);
        } else if (bl && !(aktif && kena(state, n.from, n.to))) d.push([n.from, n.to, Decoration.replace({ widget: peluru })]);
        else if (!bl) d.push([n.from, n.to, Decoration.mark({ class: "cm-nomor" })]);
      } else if (N === "Blockquote") baru(n.from, n.to, "cm-kutip");
      else if (N === "QuoteMark" && !diBaris(n.from)) d.push([n.from, Math.min(n.to + (isi(n.to, n.to + 1) === " " ? 1 : 0), state.doc.length), hilang]);
      else if (N === "HorizontalRule" && !diBaris(n.from)) d.push([n.from, n.to, Decoration.replace({ widget: garis })]);
      else if (N === "FencedCode") { baru(n.from, n.to, "cm-blok"); }
      else if (N === "CodeMark" && n.node.parent?.name === "FencedCode") d.push([n.from, n.to, Decoration.mark({ class: "cm-redup" })]);
    } });
    const s = isi(from, to), re = /==([^=\n]+)==/g; let m;
    while ((m = re.exec(s))) {
      const a = from + m.index, b = a + m[0].length; d.push([a, b, Decoration.mark({ class: "cm-sorot" })]);
      if (!(aktif && kena(state, a, b))) d.push([a, a + 2, hilang], [b - 2, b, hilang]);
    }
  }
  return Decoration.set(d.map(([a, b, x]) => x.range(a, b)), true);
}
const langsung = ViewPlugin.fromClass(class {
  constructor(v) { this.decorations = hias(v); }
  update(u) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.focusChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) this.decorations = hias(u.view); }
}, { decorations: (v) => v.decorations });

// Tabel dan gambar mengubah tinggi baris, jadi harus dari StateField.
function blok(state) {
  const b = new RangeSetBuilder(), tree = ensureSyntaxTree(state, state.doc.length, 60) || syntaxTree(state);
  tree.iterate({ enter(n) {
    if (n.name === "Table") {
      if (kena(state, n.from, n.to) && state.field(fokus, false)) return false;
      const s = state.doc.sliceString(n.from, n.to), br = s.split("\n").map((x) => x.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((y) => y.trim()));
      const h = `<div class="cm-tabel"><table><thead><tr>${br[0].map((x) => `<th>${sebaris(x)}</th>`).join("")}</tr></thead><tbody>${br.slice(2).map((r) => `<tr>${br[0].map((_, i) => `<td>${sebaris(r[i] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      b.add(n.from, n.to, Decoration.replace({ block: true, widget: new W("t" + n.from + s, (v) => { const e = el("div", "", h); e.onclick = (ev) => { if (ev.target.closest("a")) return; v.focus(); v.dispatch({ selection: { anchor: n.from + 2 } }); }; return e; }) }));
      return false;
    }
    if (n.name === "Image") {
      const l = state.doc.lineAt(n.from), m = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/.exec(l.text); if (!m || !amanUrl(m[2])) return false;
      if (kena(state, l.from, l.to) && state.field(fokus, false)) return false;
      b.add(l.from, l.to, Decoration.replace({ block: true, widget: new W("g" + l.from + l.text, (v) => { const e = el("div", "cm-gambar"); const i = el("img"); i.src = m[2]; i.alt = m[1]; i.loading = "lazy"; i.onload = () => v.requestMeasure(); i.onclick = () => v.dom.dispatchEvent(new CustomEvent("gambar", { bubbles: true, detail: m[2] })); e.append(i); return e; }) }));
      return false;
    }
  } });
  return b.finish();
}
import { StateEffect } from "@codemirror/state";
const setFokus = StateEffect.define();
const fokus = StateField.define({ create: () => false, update: (v, tr) => { for (const e of tr.effects) if (e.is(setFokus)) return e.value; return v; } });
const blokField = StateField.define({ create: blok, update: (v, tr) => (tr.docChanged || tr.selection || tr.effects.some((e) => e.is(setFokus)) ? blok(tr.state) : v), provide: (f) => EditorView.decorations.from(f) });

const bungkus = (a, b = a) => (v) => {
  v.dispatch(v.state.changeByRange((r) => {
    const s = v.state.doc, luar = s.sliceString(r.from - a.length, r.from) === a && s.sliceString(r.to, r.to + b.length) === b;
    return luar ? { changes: [{ from: r.from - a.length, to: r.from }, { from: r.to, to: r.to + b.length }], range: EditorSelection.range(r.from - a.length, r.to - a.length) }
      : { changes: [{ from: r.from, insert: a }, { from: r.to, insert: b }], range: EditorSelection.range(r.from + a.length, r.to + a.length) };
  }), { userEvent: "input" }); v.focus(); return true;
};
const awalan = (p) => (v) => {
  const { state } = v, r = state.selection.main, c = []; const a = state.doc.lineAt(r.from).number, z = state.doc.lineAt(r.to).number;
  const pola = /^(\s*)(#{1,6} |- \[[ xX]\] |[-*+] |\d+\. |> )?/; let semua = true; for (let i = a; i <= z; i++) if (!state.doc.line(i).text.trimStart().startsWith(p)) semua = false;
  for (let i = a; i <= z; i++) { const l = state.doc.line(i), m = pola.exec(l.text); c.push({ from: l.from + m[1].length, to: l.from + m[0].length, insert: semua ? "" : p === "1. " ? `${i - a + 1}. ` : p }); }
  const ubahan = state.changes(c); v.dispatch({ changes: ubahan, selection: r.empty ? { anchor: ubahan.mapPos(r.head, 1) } : { anchor: ubahan.mapPos(r.from, 1), head: ubahan.mapPos(r.to, 1) }, userEvent: "input" }); v.focus(); return true;
};
export const perintah = { tebal: bungkus("**"), miring: bungkus("*"), coret: bungkus("~~"), sorot: bungkus("=="), kode: bungkus("`"), h1: awalan("# "), h2: awalan("## "), h3: awalan("### "), daftar: awalan("- "), nomor: awalan("1. "), tugas: awalan("- [ ] "), kutip: awalan("> "), urung: undo, ulang: redo };

const warna = HighlightStyle.define([{ tag: t.keyword, color: "var(--aksen)" }, { tag: [t.string, t.special(t.string)], color: "var(--ok)" }, { tag: t.comment, color: "var(--pudar)" }, { tag: [t.processingInstruction, t.contentSeparator], color: "var(--pudar)" }]);

export function buatEditor(induk, o) {
  let diam = false;
  const lapor = (v) => {
    const s = v.state.selection.main;
    if (o.pilih) o.pilih(!s.empty && v.hasFocus ? { teks: v.state.sliceDoc(s.from, s.to), dari: s.from, sampai: s.to, a: v.coordsAtPos(s.from), b: v.coordsAtPos(s.to) } : null);
    if (o.garis) { const l = v.state.doc.lineAt(s.head), m = s.empty && v.hasFocus && /^\s*\/([\p{L}\d ]{0,16})$/u.exec(v.state.sliceDoc(l.from, s.head)); o.garis(m ? { cari: m[1].toLowerCase(), dari: s.head - m[1].length - 1, sampai: s.head, kotak: v.coordsAtPos(s.head) } : null); }
  };
  const tekan = (k) => () => !!o.tombol?.(k);
  const view = new EditorView({ parent: induk, state: EditorState.create({ doc: o.isi || "", extensions: [
    keymap.of([{ key: "ArrowDown", run: tekan("bawah") }, { key: "ArrowUp", run: tekan("atas") }, { key: "Enter", run: tekan("pilih") }, { key: "Escape", run: tekan("tutup") }]),
    history(), drawSelection(), dropCursor(), EditorView.lineWrapping, search({ top: true }), fokus, blokField, langsung,
    markdown({ base: markdownLanguage, addKeymap: false, completeHTMLTags: false }), syntaxHighlighting(warna), placeholder(o.petunjuk || "Tulis sesuatu, atau ketik / untuk blok"),
    EditorView.contentAttributes.of({ spellcheck: "false", autocapitalize: "sentences", "aria-label": "Isi catatan" }),
    keymap.of([{ key: "Mod-b", run: perintah.tebal }, { key: "Mod-i", run: perintah.miring }, { key: "Mod-Shift-h", run: perintah.sorot }, { key: "Mod-e", run: perintah.kode }, { key: "Mod-Enter", run: perintah.tugas }, ...markdownKeymap, indentWithTab, ...historyKeymap, ...searchKeymap, ...defaultKeymap]),
    EditorView.updateListener.of((u) => {
      if (u.focusChanged) setTimeout(() => view.dispatch({ effects: setFokus.of(view.hasFocus) }));
      if (u.docChanged && !diam) o.ubah?.(u.state.doc.toString());
      if (u.docChanged || u.selectionSet || u.focusChanged) requestAnimationFrame(() => lapor(u.view));
    }),
    EditorView.domEventHandlers({
      mousedown(e, v) { const a = e.target.closest?.(".cm-taut"); if (a && e.button === 0 && (e.ctrlKey || e.metaKey || !v.hasFocus)) { e.preventDefault(); window.open(a.dataset.url, "_blank", "noopener"); return true; } },
      paste(e) { const f = [...(e.clipboardData?.files || [])].filter((x) => x.type.startsWith("image/")); if (f.length) { e.preventDefault(); o.gambar?.(f); return true; } },
      drop(e, v) { const f = [...(e.dataTransfer?.files || [])].filter((x) => x.type.startsWith("image/")); if (f.length) { e.preventDefault(); const p = v.posAtCoords({ x: e.clientX, y: e.clientY }); if (p != null) v.dispatch({ selection: { anchor: p } }); o.gambar?.(f); return true; } },
    }),
  ] }) });
  return {
    view, isi: () => view.state.doc.toString(),
    /** Ganti isi dari luar dengan perubahan sekecil mungkin supaya kursor tetap di tempatnya. */
    ganti(s) { const a = view.state.doc.toString(); if (a === s) return; let i = 0, j = 0; while (i < a.length && i < s.length && a[i] === s[i]) i++; while (j < a.length - i && j < s.length - i && a[a.length - 1 - j] === s[s.length - 1 - j]) j++; diam = true; view.dispatch({ changes: { from: i, to: a.length - j, insert: s.slice(i, s.length - j) } }); diam = false; },
    sisip(s, dari, sampai) { const r = view.state.selection.main; dari ??= r.from; sampai ??= r.to; view.dispatch({ changes: { from: dari, to: sampai, insert: s }, selection: { anchor: dari + s.length }, scrollIntoView: true, userEvent: "input" }); view.focus(); },
    jalankan: (n) => perintah[n]?.(view), fokus: () => view.focus(), buang: () => view.destroy(),
  };
}
