export const CSS_TEXT = `
:host{all:initial}
*{box-sizing:border-box}
[hidden]{display:none!important}
.launch,.shell{font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1d1f;--line:#e3e3e1;--soft:#f1f1ef;--mute:#6a6c70;--accent:#2463eb;--comp:#7c3aed;--space:#d6336c;color-scheme:light}
button,input,select,textarea{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none;padding:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.launch{position:fixed;right:20px;bottom:20px;z-index:2147483000;background:#1c1d1f;color:#fff;padding:10px 16px;border-radius:10px;box-shadow:0 6px 20px #0003}
.shell{position:fixed;inset:0;z-index:2147483000;display:grid;grid-template:48px minmax(0,1fr) auto/232px minmax(0,1fr) 288px;background:#fff}
.top{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding:0 12px;border-bottom:1px solid var(--line)}
.top .grow{flex:1}
.left,.right{overflow:auto;border-right:1px solid var(--line);scrollbar-width:thin}
.right{border:0;border-left:1px solid var(--line);grid-row:2/4;grid-column:3}
.left{grid-row:2/4;grid-column:1}
.stage{position:relative;overflow:hidden;background:#dcdcda;grid-column:2;grid-row:2}
.stage iframe{position:absolute;border:0;background:#fff;transform-origin:0 0}
.layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.bottom{grid-column:2;grid-row:3;height:252px;border-top:1px solid var(--line);display:grid;grid-template-columns:minmax(0,1fr) 256px;overflow:hidden}
.ghost,.primary,.picker{height:32px;padding:0 12px;border-radius:7px;background:var(--soft);white-space:nowrap}
.ghost:hover,.picker:hover{background:#e7e7e4}.ghost:disabled{opacity:.4;cursor:default}
.ghost[aria-pressed=true]{background:#1c1d1f;color:#fff}
.primary{background:var(--accent);color:#fff;font-weight:600}.primary:hover{background:#1d54cc}.primary:disabled{background:#b9c7e6;cursor:default}
.wide{width:100%}
.sec{padding:14px 14px 16px;border-bottom:1px solid var(--line);display:grid;gap:8px}
h3{font-size:13px;font-weight:600;margin:0 0 2px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}
.field{display:flex;align-items:center;height:32px;background:var(--soft);border-radius:7px;padding-left:9px;min-width:0}
.field>span{color:var(--mute);flex:none;user-select:none}.scrub{cursor:ew-resize;touch-action:none}
.num{flex:1;min-width:0;width:100%;height:100%;border:0;background:none;text-align:right;padding:0 9px 0 6px;outline-offset:-2px;border-radius:7px;font-variant-numeric:tabular-nums}
.seg{display:flex;background:var(--soft);border-radius:7px;padding:2px;min-width:0}
.seg button{flex:1;height:28px;border-radius:5px;display:grid;place-items:center;color:var(--mute);padding:0 6px;white-space:nowrap}
.seg button[aria-pressed=true]{background:#fff;color:#1c1d1f;box-shadow:0 1px 2px #0002}
.top .seg button{padding:0 12px}
select{height:32px;border:0;border-radius:7px;background:var(--soft);padding:0 8px;min-width:0;width:100%}
.picker{display:flex;align-items:center;justify-content:space-between;width:100%;height:40px;font-size:16px;text-align:left}
.pop{position:fixed;width:272px;height:420px;background:#fff;border-radius:12px;box-shadow:0 12px 40px #0003,0 0 0 1px #0001;display:flex;flex-direction:column;padding:8px;z-index:5}
.search,textarea{width:100%;border:0;background:var(--soft);border-radius:7px;padding:8px 10px;resize:none}
.search{height:34px;flex:none}
::placeholder{color:#6f7175;opacity:1}
.fonts{overflow:auto;margin-top:6px;flex:1}.fonts button{display:block;width:100%;text-align:left;padding:7px 10px;font-size:16px;border-radius:7px}
.fonts button:hover,.fonts [aria-selected=true]{background:var(--soft)}
.group{color:var(--mute);padding:10px 10px 4px;font-size:12px}
.box{position:relative;border-radius:9px;display:grid;place-items:center;border:1px solid var(--line)}
.box i{position:absolute;left:8px;top:5px;font-style:normal;font-size:11px;color:var(--mute);pointer-events:none}
.box.margin{height:168px}.box.padding{width:calc(100% - 92px);height:92px;background:#fdf0f4;border-color:#f3c9d7}
.box .cell{position:absolute;background:none;width:44px;height:26px;padding:0}.box .cell .num{text-align:center;padding:0}.box .cell .scrub{display:none}
.box .cell:hover{background:#0000000d}
.c-top{top:1px;left:calc(50% - 22px)}.c-bottom{bottom:1px;left:calc(50% - 22px)}.c-left{left:1px;top:calc(50% - 13px)}.c-right{right:1px;top:calc(50% - 13px)}
.core{width:calc(100% - 96px);height:32px;background:#fff;border-radius:5px;border:1px solid #f3c9d7}
.align{display:grid;grid-template-columns:78px 1fr;gap:8px}.stack{display:grid;gap:8px}
.matrix{display:grid;grid-template-columns:repeat(3,1fr);background:var(--soft);border-radius:7px;padding:4px;height:72px}
.matrix button{display:grid;place-items:center;border-radius:4px}.matrix button::after{content:"";width:4px;height:4px;border-radius:50%;background:#a5a6a8}
.matrix button:hover::after{background:#1c1d1f}.matrix [aria-pressed=true]::after{width:12px;height:12px;border-radius:3px;background:var(--accent)}
.note{display:grid;gap:6px}
.color{display:grid;gap:6px}.color input[type=color]{width:22px;height:22px;border:0;padding:0;background:none;margin-left:auto;cursor:pointer}.color .num{flex:0 0 82px}
.chips{display:flex;flex-wrap:wrap;gap:5px}.chips button{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 1px #0002}
.id b{font-size:15px;font-weight:600}.id p{margin:0;color:var(--mute);overflow-wrap:anywhere}.id .c{color:var(--comp)}
.crumbs{display:flex;flex-wrap:wrap;gap:4px}.crumbs button{color:var(--mute);padding:2px 6px;border-radius:5px;background:var(--soft)}.crumbs button:hover{color:#1c1d1f}
.empty{padding:20px 16px;margin:0;color:var(--mute);max-width:46ch}
.tabs{padding:8px 10px;border-bottom:1px solid var(--line);position:sticky;top:0;background:#fff;z-index:2}
.layers{padding:6px}.layers button{display:flex;gap:2px;width:100%;height:28px;align-items:center;text-align:left;border-radius:6px;white-space:nowrap;overflow:hidden}
.layers button:hover{background:var(--soft)}.layers [aria-selected=true]{background:#e3ecfe!important}.layers .comp{color:var(--comp);font-weight:500}.tw{width:14px;flex:none;color:var(--mute);text-align:center}
.complist{padding:10px;display:grid;gap:8px}.compitem{display:flex;gap:8px;align-items:center}.compitem>button:first-child{flex:1;text-align:left;display:grid}.compitem b{color:var(--comp);font-weight:500}.compitem span{color:var(--mute)}
.who{display:flex;justify-content:space-between;text-align:left;width:100%}.who span{color:var(--mute)}
.change{display:flex;justify-content:space-between;gap:10px;align-items:start}.change span{color:var(--mute)}.change p{margin:0;overflow-wrap:anywhere}.change button{color:var(--mute);flex:none}.change .goto{flex:1;min-width:0;text-align:left;color:inherit;margin:-5px -6px;padding:5px 6px;border-radius:6px}.change .goto:hover{background:var(--soft)}.change button:not(.goto):hover{color:#b42318}
.ov{position:absolute;pointer-events:none}
.ov{transition:opacity .15s}.layer.busy .ov:not(.on){opacity:0;transition:none}
.ov.hover{box-shadow:inset 0 0 0 1px var(--accent)}
.ov.peer{box-shadow:inset 0 0 0 1.5px var(--comp);background:#7c3aed14}.ov.peer.off{background:none;opacity:.35}
.ov.main{box-shadow:inset 0 0 0 2px var(--accent)}.ov.main>span{position:absolute;left:0;bottom:100%;background:var(--accent);color:#fff;font-size:12px;padding:1px 6px;border-radius:4px 4px 0 0;white-space:nowrap}
.ov.space{pointer-events:auto;touch-action:none;display:grid;place-items:center}.ov.ns{cursor:ns-resize}.ov.ew{cursor:ew-resize}
.ov.space:hover,.ov.space.on{background:repeating-linear-gradient(45deg,#d6336c40 0 3px,#d6336c14 3px 7px)}
.ov.space b{display:none;background:var(--space);color:#fff;font-size:12px;font-weight:600;padding:0 6px;border-radius:4px;z-index:1}.ov.space:hover b,.ov.space.on b{display:block}
.tl{display:flex;flex-direction:column;min-width:0;min-height:0}.tlbar{display:flex;align-items:center;gap:8px;padding:8px 12px}
.play{width:32px;height:32px;border-radius:7px;background:#1c1d1f;color:#fff;display:grid;place-items:center}output{font-variant-numeric:tabular-nums;color:var(--mute)}
.lanes{position:relative;flex:1;overflow:auto;--name:196px}
.ruler{position:sticky;top:0;height:24px;margin-left:var(--name);background:#fff;border-bottom:1px solid var(--line);cursor:ew-resize;touch-action:none;z-index:2;overflow:hidden}.ruler span{position:absolute;bottom:3px;font-size:11px;color:var(--mute);border-left:1px solid var(--line);padding-left:4px;pointer-events:none}
.trow{display:grid;grid-template-columns:var(--name) 1fr;height:44px;border-bottom:1px solid var(--soft)}.trow[aria-current=true]{background:#f6f8fe}
.tname{text-align:left;padding:4px 12px;overflow:hidden;display:grid;align-content:center}.tname b{font-weight:500}.tname b,.tname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tname span{font-size:12px;color:var(--mute)}
.lane{position:relative;overflow:hidden}.bar{position:absolute;top:8px;height:28px;border-radius:7px;background:#cfdefd;cursor:grab;touch-action:none;display:flex;align-items:center;padding-left:9px;font-size:12px;color:#173a86;user-select:none;white-space:nowrap}.bar.gsap{background:#cdeedb;color:#0f5132}.bar span{overflow:hidden;pointer-events:none}
.bar i{position:absolute;right:0;top:0;bottom:0;width:10px;cursor:ew-resize;touch-action:none}.bar i::after{content:"";position:absolute;right:4px;top:8px;bottom:8px;width:2px;background:currentColor;opacity:.5}
.headwrap{position:absolute;left:var(--name);top:0;right:0;bottom:0;pointer-events:none;overflow:hidden;z-index:3}.head{position:absolute;top:0;bottom:0;width:2px;background:#e5484d}
.ease{border-left:1px solid var(--line);padding:10px 12px;display:grid;gap:8px;align-content:start;overflow:auto}.ease .row:nth-child(2){grid-template-columns:1.5fr 1fr}
.ease .seg button{padding:0 3px;font-size:12px}
.curve{width:100%;background:var(--soft);border-radius:8px;touch-action:none}.curve line{stroke:var(--accent);opacity:.6}.curve .ax{stroke:#c9cac8;opacity:1}.curve .c{stroke:#1c1d1f;stroke-width:2;fill:none}.curve circle{fill:#fff;stroke:var(--accent);stroke-width:2;cursor:grab}
.card{position:absolute;right:16px;top:16px;width:288px;background:#fff;border-radius:12px;box-shadow:0 10px 32px #0003;padding:14px;display:grid;gap:8px;z-index:4}.card p{margin:0;color:#45474a}
.layers em{font-style:normal;font-weight:400;color:var(--mute);margin-left:6px;overflow:hidden;text-overflow:ellipsis}.layers button>span{flex:none}
.inside{display:grid;gap:2px}h4{font-size:12px;font-weight:400;color:var(--mute);margin:4px 0 2px}.inside .quiet{justify-self:start}
.inrow{display:flex;align-items:center;gap:7px;min-height:28px;padding:4px 6px;border-radius:6px;text-align:left}.inrow:hover{background:var(--soft)}
.inrow b{font-weight:500;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.inrow small{font-size:11px;color:var(--mute);flex:none}
.incolor{display:grid;grid-template-columns:minmax(0,1fr) 116px;gap:4px;align-items:center}.incolor .field{padding-left:7px}.incolor input[type=color]{flex:none;width:22px;height:22px;border:0;padding:0;background:none;cursor:pointer}
.field input.none::-webkit-color-swatch{background:repeating-conic-gradient(#d5d5d3 0 25%,#fff 0 50%) 0 0/8px 8px!important}
.inspace{display:grid;padding-bottom:4px}.infields{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ov.inset{pointer-events:auto;touch-action:none;background:repeating-linear-gradient(45deg,#d6336c33 0 3px,#d6336c0d 3px 7px);display:grid;place-items:center}.ov.inset:hover,.ov.inset.on{background:repeating-linear-gradient(45deg,#d6336c66 0 3px,#d6336c1f 3px 7px)}.ov.inset b{background:var(--space);color:#fff;font-size:11px;line-height:14px;font-weight:600;padding:0 5px;border-radius:4px}
.flash{animation:flash 1.2s ease-out}@keyframes flash{0%,40%{box-shadow:0 0 0 3px #2463eb73}100%{box-shadow:0 0 0 3px #2463eb00}}
@media (prefers-reduced-motion:reduce){.flash{animation:none;box-shadow:0 0 0 3px #2463eb73}}
.ov.picked{box-shadow:inset 0 0 0 2px #e8590c}.ov.picked i{position:absolute;right:0;top:0;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-size:12px;font-weight:600;padding:0 5px;border-radius:0 0 0 5px}
.ov.main>span[draggable]{pointer-events:auto;cursor:grab}
.tray{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:min(520px,calc(100% - 32px));background:#fff;border-radius:12px;box-shadow:0 10px 32px #0003;padding:12px;display:grid;gap:8px;z-index:4}
.trayhead{display:flex;justify-content:space-between;align-items:center}.trayhead b{font-weight:600;cursor:grab}.trayfoot{display:flex;justify-content:flex-end;gap:8px}
.quiet{color:var(--mute);padding:4px 6px;border-radius:5px}.quiet:hover{color:#1c1d1f;background:var(--soft)}
.picks{display:grid;gap:6px;max-height:176px;overflow:auto}.pick{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:8px;align-items:center}
.pickname{display:flex;align-items:center;gap:6px;min-width:0;text-align:left;cursor:grab}.pickname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pickname i{flex:none;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-size:12px;font-weight:600;padding:0 5px;border-radius:5px}
.dropzone{margin:0;padding:18px;text-align:center;color:var(--mute);border:1.5px dashed #b9bab8;border-radius:8px}
.tray:not([hidden])~.toast{bottom:auto;top:16px}
.toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#1c1d1f;color:#fff;padding:9px 14px;border-radius:9px;z-index:6;max-width:80%}
`;
