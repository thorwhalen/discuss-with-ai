// SPDX-License-Identifier: MIT
/** Shadow-DOM styles. Theme through `--dwa-*` custom properties and `::part()`; see DESIGN.md. */

export const CSS = `
:host{display:inline-block;position:relative;font:var(--dwa-font,inherit);color-scheme:light dark;
--_acc:var(--dwa-accent,light-dark(#4f46e5,#a5b4fc));--_r:var(--dwa-radius,8px);--_cr:var(--dwa-control-radius,8px);--_g:var(--dwa-gap,8px);
--_bg:var(--dwa-bg,Canvas);--_fg:var(--dwa-fg,CanvasText);
--_bd:var(--dwa-border,color-mix(in srgb,currentColor 28%,transparent));--_soft:color-mix(in srgb,var(--_fg) 8%,transparent)}
:host([data-dwa-s=light]){color-scheme:light}:host([data-dwa-s=dark]){color-scheme:dark}
:host([data-dwa-v=row]){display:block}
:host([hidden]){display:none}
*{box-sizing:border-box}[hidden]{display:none!important}
button,a.b,input,select,textarea{font:inherit;color:inherit}
.t,.b,.x,.p{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 14px;
border:1px solid var(--_bd);border-radius:var(--_cr);background:transparent;color:inherit;cursor:pointer;text-decoration:none;line-height:1.2}
@media (hover:hover){.t:hover,.b:hover,.x:hover{background:color-mix(in srgb,currentColor 8%,transparent)}}
.t:active,.b:active{background:color-mix(in srgb,currentColor 14%,transparent)}
.t svg{width:18px;height:18px;flex:none}
.t.i{width:40px;padding:0}
:focus-visible{outline:2px solid var(--_acc);outline-offset:2px}
.row{display:flex;flex-wrap:wrap;gap:var(--_g)}
.pop{position:fixed;inset:auto;margin:0;padding:0;border:1px solid var(--_bd);border-radius:calc(var(--_r) + 4px);
background:var(--_bg);color:var(--_fg);width:min(22rem,calc(100vw - 16px));max-height:min(36rem,calc(100dvh - 16px));
overflow:auto;box-shadow:0 8px 28px rgb(0 0 0/.18);font-size:15px;line-height:1.35}
.pop.fb:not(.open){display:none}.hc{display:contents}.ic{display:contents}
.pop.open{position:absolute;top:calc(100% + 6px);left:0;z-index:2147483000}
.hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 6px 6px 16px;border-bottom:1px solid var(--_soft);position:sticky;top:0;z-index:1;background:var(--_bg)}
h2{font-size:15px;font-weight:600;margin:0;outline:0}
.x{border:0;min-width:44px;min-height:44px;padding:0}.x svg{width:20px;height:20px}
.bd{padding:6px 0 10px}
.li{display:flex;align-items:stretch;border-bottom:1px solid var(--_soft)}
.li .b{flex:1;justify-content:flex-start;border:0;border-radius:0;min-height:48px;padding:0 16px;text-align:left}
.li .ad{flex:none;border:0;border-radius:0;min-height:48px;padding:0 16px;background:none;cursor:pointer;color:color-mix(in srgb,var(--_fg) 70%,transparent);font-size:14px}
@media (hover:hover){.li .ad:hover{color:var(--_fg);background:var(--_soft)}}
.nw{display:block;width:100%;border:0;background:none;text-align:left;min-height:48px;padding:0 16px;color:var(--_acc);cursor:pointer;font-weight:400}
.nt{margin:6px 16px;padding:8px 10px;border-radius:var(--_cr);background:var(--_soft);font-size:13px}
.nt.w{color:light-dark(#8a5a00,#f0c36d)}.nt.e{color:light-dark(#b42318,#fda29b)}
.nt button{border:0;background:none;color:var(--_acc);text-decoration:underline;cursor:pointer;padding:0 0 0 8px}
ul.nt{list-style:none}
form,.fm{display:grid;gap:12px;padding:12px 16px}
label{display:grid;gap:4px;font-size:13px;font-weight:500}
label>span:first-child{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
label.sw{display:flex;align-items:center;gap:8px;font-weight:400;min-height:44px}
input,select,textarea{width:100%;min-height:44px;padding:8px 10px;font-size:14px;font-weight:400;border:1px solid var(--_bd);border-radius:var(--_cr);background:transparent}
input[type=checkbox]{width:20px;min-height:20px;margin-left:0;accent-color:var(--_acc)}
textarea{min-height:88px;resize:vertical}
textarea[readonly]{font-size:13px;min-height:72px;border:0;resize:none;background:var(--_soft);color:color-mix(in srgb,var(--_fg) 85%,transparent)}
.tag{font-weight:400;font-size:12px;color:color-mix(in srgb,var(--_fg) 70%,transparent)}.tag.s{color:var(--_acc)}
.ct{font-weight:400;font-size:12px;color:color-mix(in srgb,var(--_fg) 65%,transparent)}
.ln{font-size:13px;margin:0;color:color-mix(in srgb,var(--_fg) 80%,transparent)}
.fm .nt{margin:0}
.lead{display:inline-flex;align-items:center;gap:6px;margin-right:2px}.lead svg{width:18px;height:18px}
.ac{display:flex;flex-wrap:wrap;gap:8px;position:sticky;bottom:0;z-index:1;background:var(--_bg);padding:8px 0;border-top:1px solid var(--_soft)}
.p{background:var(--_acc);border-color:var(--_acc);color:light-dark(#fff,#1b1b3a);font-weight:600}
@media (hover:hover){.p:hover{background:var(--_acc);filter:brightness(1.08)}}
.dl{color:light-dark(#b42318,#fda29b)}
.rs{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 0;font-size:14px}
.pop .rs{padding:12px 16px;border-bottom:1px solid var(--_soft)}
@media (pointer:coarse){input,select,textarea{font-size:16px}.t,.b,.x,.p{min-height:44px}.t.i{width:44px}}
@media (max-width:639px){
.pop,.pop.open{position:fixed;inset:auto 0 0 0;width:auto;max-height:85dvh;border-radius:16px 16px 0 0;border-width:1px 0 0}
.pop::backdrop{background:rgb(0 0 0/.4)}
.bd{padding-bottom:calc(10px + env(safe-area-inset-bottom))}.ac{padding-bottom:calc(8px + env(safe-area-inset-bottom))}
.ac>*{flex:1 1 100%}}
`;
