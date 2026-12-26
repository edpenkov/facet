// Dark, one monospace face, capitals for names, normal case for anything written by a person.
// White is "active", colours have fixed meanings: blue selection and motion, purple component, blue spacing on the page, red takes away.
// Crosses that stay in place on the empty canvas while the pages move over it
const CROSS = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='288' height='288'%3E%3Cpath d='M138 144.5h13M144.5 138v13' stroke='%23303030'/%3E%3C/svg%3E")`;
const DOTS = "radial-gradient(circle at 1px 1px,#5a5a5a 0.6px,transparent 0.65px) 0 0/3px 3px";
// Light, wide, with a plain zero. Without a connection the system face takes over.
export const FONT = { id: "facet-font", href: "https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@300;400;500&display=swap" };
const CARET = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='7' height='4'%3E%3Cpath d='M0 0h7L3.5 4z' fill='%23c8cccc'/%3E%3C/svg%3E") no-repeat right 8px center`;
/* The values everything is made of. Change one here and it changes everywhere. */
export const TOKENS = `
--face:"Azeret Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
--size:10.5px;
--size-small:9.5px;
--size-tiny:9px;
--size-value:12px;
--size-list:14px;
--leading:1.4;
--tracking:.02em;
--text:#c3cccc;
--bright:#eef4f4;
--mute:#8d9191;
--dim:#757878;
--faint:#5d5c5c;
--back:#0e0e0e;
--card:#0e0e0e;
--row:#151515;
--soft:#1c1c1c;
--hover:#252525;
--line:#1c1c1c;
--border:#232323;
--accent:#1b8de5;
--space:#1b8de5;
--comp:#c084fc;
--warm:#eb7a3c;
--red:#ff6b5e;
--control:24px;
--gap:6px;
--gap-wide:8px;
--pad:8px;
--round-tag:2px;
--round:3px;
--round-box:4px;
--round-card:5px;
--round-float:6px;
`;
/* One rule on a line: the page in ui/ finds the line of a rule by its selector. */
export const CSS_TEXT = `
/* Base */
:host{all:initial}
*{box-sizing:border-box}
[hidden]{display:none!important}
.look{${TOKENS}font:400 var(--size)/var(--leading) var(--face);letter-spacing:var(--tracking);text-transform:uppercase;-webkit-font-smoothing:antialiased;color:var(--text);color-scheme:dark}
button,input,select,textarea{font:inherit;color:inherit;letter-spacing:inherit}
button,select{text-transform:inherit}
button{cursor:pointer;border:0;background:none;padding:0}
:focus-visible{outline:1px solid var(--accent);outline-offset:1px}
::selection{background:#2f5fb3;color:#fff}
*{scrollbar-width:thin;scrollbar-color:#333 transparent}
.num,.zeros,.mini span,.ruler,.tname em,.empty,.toast,.card p,.peek p,.about span,.layers em,.change p,.search,textarea,.picker span,.fonts button,.dropzone,.compitem span,.pickname{text-transform:none;letter-spacing:0}

/* The editor as a whole */
.shell{position:fixed;inset:0;z-index:2147483000;display:grid;grid-template:40px minmax(0,1fr) auto/var(--left,256px) minmax(0,1fr) var(--right,300px);background:var(--back);user-select:none;-webkit-user-select:none}
.shell :is(input,textarea){user-select:text;-webkit-user-select:text}
.pulling .bottom{transition:none}
.pull{position:relative;z-index:5;grid-row:2;touch-action:none;cursor:col-resize}
.pull.left{grid-column:1;justify-self:end;width:8px;margin-right:-6px;overflow:visible}
.pull.right{grid-column:3;justify-self:start;width:8px;margin-left:-1px;overflow:visible}
.pull.up{grid-row:3;grid-column:1/-1;align-self:start;height:9px;margin-top:-4px;cursor:row-resize}
.pull::after{content:"";position:absolute;inset:0;margin:auto;width:2px;height:28px;border-radius:1px;background:var(--bright);box-shadow:0 0 0 1px #0008;opacity:0;transition:opacity .12s}
.pull.up::after{width:28px;height:2px}
.pull:hover::after,.pull:active::after{opacity:1}

/* Top bar */
.top{grid-column:1/-1;display:flex;align-items:center;gap:var(--gap);padding:0 var(--pad);min-width:0}
.top .grow{flex:1}
.square.to{width:auto;min-width:42px;padding:0 6px;font-variant-numeric:tabular-nums}
.set{display:flex;gap:3px}
.set.joined{gap:1px;border-radius:var(--round);overflow:hidden}
.joined .square{border-radius:0}
.joined .square:focus-visible{outline-offset:-2px}
.set+.set,.set+.square{margin-left:8px}

/* Side panels and the canvas */
.hand{position:absolute;inset:0;z-index:5;cursor:grab;touch-action:none}
.hand.on{cursor:grabbing}
.left,.right{overflow:auto;grid-row:2;min-height:0}
.right{position:relative;right:0;grid-column:3;transition:right .2s cubic-bezier(.3,0,.1,1),translate .18s cubic-bezier(.3,0,.1,1)}
.listing :is(.right,.pull.right){right:var(--right,300px)}
.changes{overflow:auto;grid-row:2;grid-column:3;min-height:0;z-index:5}
.right,.pull.right{z-index:4}
.stage{isolation:isolate;--over:0px}
.left{position:relative;left:0;grid-column:1;transition:left .2s cubic-bezier(.3,0,.1,1),translate .18s cubic-bezier(.3,0,.1,1)}
.left,.pull.left{z-index:4}
.kits :is(.left,.pull.left){left:var(--left,256px)}
.kit{overflow:auto;grid-row:2;grid-column:1;width:var(--left,256px);min-height:0;z-index:5}
.stage{position:relative;overflow:hidden;background:var(--back) ${CROSS} 50% 50%/288px 288px;grid-column:1/-1;grid-row:2}
.stage iframe{position:absolute;border:0;background:#fff;transform-origin:0 0}

/* Names and sizes above the pages */
.size{position:absolute;display:flex;align-items:center;gap:5px;height:22px;color:var(--mute);white-space:nowrap;font-variant-numeric:tabular-nums}
.size.on,.size button:hover{color:var(--bright)}
.size>button{height:20px;padding:0 5px;border-radius:var(--round)}
.size>button:hover{background:var(--hover)}
.size .wide-as{background:var(--soft)}
.size:has(.widths){z-index:6}
.ways{display:flex;gap:2px;margin-left:4px}
.ways button{display:grid;place-items:center;width:22px;height:20px;border-radius:var(--round);color:var(--mute)}
.ways button:hover{background:var(--hover);color:var(--bright)}
.ways [aria-pressed=true]{background:var(--bright);color:#0e0e0e}

/* The browser around a page, drawn like Chrome */
.chrome{position:absolute;transform-origin:0 0;background:#fff;color:#474747;font:400 13px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;letter-spacing:0;text-transform:none;user-select:none;cursor:default}
.chrome[hidden]{display:none}
.chrome *{box-sizing:border-box}
.chrome span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.chrome svg{flex:none}
.chrome.desktop{border-radius:10px 10px 0 0;overflow:hidden}
.chrome .strip{height:41px;background:#dfe3e8;display:flex;align-items:center;gap:10px;padding:0 14px}
.chrome .lights{width:52px;height:12px;background:radial-gradient(circle at 6px 6px,#ff5f57 5.5px,transparent 6px),radial-gradient(circle at 26px 6px,#febc2e 5.5px,transparent 6px),radial-gradient(circle at 46px 6px,#28c840 5.5px,transparent 6px)}
.chrome .tab{align-self:flex-end;display:flex;align-items:center;gap:8px;width:240px;height:34px;padding:0 10px;background:#fff;border-radius:10px 10px 0 0;font-size:12px;color:#1f1f1f}
.chrome .tab span{flex:1;line-height:18px}
.chrome em{display:grid;width:16px;height:16px}
.chrome .tools{display:flex;align-items:center;gap:16px;padding:0 14px}
.chrome.desktop .tools{height:46px;border-bottom:1px solid #e3e5e8}
.chrome .address{flex:1;display:flex;align-items:center;gap:10px;height:34px;padding:0 12px;border-radius:17px;background:#eef1f5;color:#1f1f1f;font-size:14px}
.chrome .address span{flex:1;line-height:20px}
.chrome .me{width:24px;height:24px;border-radius:50%;background:#b9c3cf}
.chrome .status{height:calc(100% - 52px);display:flex;align-items:flex-end;justify-content:space-between;padding:0 28px 8px 36px;color:#111}
.chrome .status b{font-size:16px;font-weight:600;line-height:16px}
.chrome.mobile .tools{height:52px;border-bottom:1px solid #e3e5e8}
.chrome.mobile .address{height:38px;border-radius:19px;text-align:center;font-size:16px}
.chrome.below{border-top:1px solid #e3e5e8}
.chrome .keys{height:44px;display:flex;align-items:center;justify-content:space-around;color:#333}
.chrome .keys svg{scale:1.35}
.chrome .add{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#eef1f5}
.chrome .add svg{scale:1.2}
.chrome .count-of{display:grid;place-items:center;width:21px;height:21px;border:1.5px solid #333;border-radius:5px;font-style:normal;font-size:11px;font-weight:600}
.chrome .home{position:absolute;left:50%;bottom:8px;width:134px;height:5px;margin-left:-67px;border-radius:3px;background:#111}

/* Width of a page */
.widthfield{width:48px;height:20px;border:0;border-radius:var(--round);padding:0 5px;background:var(--row);color:var(--bright);outline:0;box-shadow:inset 0 0 0 1px var(--accent)}
.widths{position:absolute;top:26px;left:0;min-width:230px;padding:4px;border-radius:var(--round-card);background:var(--card);box-shadow:0 12px 40px #000a,0 0 0 1px #333}
.widths button{display:flex;justify-content:space-between;gap:16px;width:100%;height:26px;align-items:center;padding:0 var(--pad);border-radius:var(--round);color:var(--mute);text-transform:none}
.widths b{font-weight:400;color:var(--bright)}
.widths button:hover,.widths [aria-pressed=true]{background:var(--hover);color:var(--bright)}
.fold-line{position:absolute;height:1px;background:#1b8de599;pointer-events:none}
.fold-line b{position:absolute;right:0;bottom:0;font-weight:400;font-size:var(--size-small);line-height:14px;padding:0 5px;border-radius:2px 0 0;background:var(--accent);color:#fff;font-variant-numeric:tabular-nums}
.away .fold-line,.stage:has(.layer.bare) .fold-line{display:none}
.layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}

/* Buttons */
.ghost,.primary,.picker,.square{height:var(--control);padding:0 9px;border-radius:var(--round);background:var(--soft);white-space:nowrap}
.square{width:var(--control);padding:0;display:grid;place-items:center;flex:none}
.ghost:hover,.picker:hover,.square:hover{background:var(--hover);color:var(--bright)}
.ghost:disabled,.square:disabled,.play:disabled{opacity:.35;cursor:default}
.ghost[aria-pressed=true],.square[aria-pressed=true]{background:var(--bright);color:#000}
.primary{background:var(--accent);color:#04122e;font-weight:600}
.primary:hover{background:#55abef}
.primary:disabled{background:var(--soft);color:var(--mute);cursor:default}
.count{height:var(--control);padding:0 9px;border-radius:var(--round);background:var(--soft);color:var(--mute);white-space:nowrap}
.count:hover{background:var(--hover);color:var(--bright)}
.count.some{background:var(--accent);color:#fff}
.count.some:hover{background:#3b9fee}
.count.alert{display:flex;align-items:center;gap:5px;padding-left:6px;background:var(--warm);color:#000}
.count.alert:hover{background:#f39a66}
.editlist{display:contents}
.send{flex-direction:column}
.pair{display:flex;gap:var(--gap)}
.pair button{flex:1}
.wide{width:100%}

/* Cards and their heads */
.sec{border:1px solid var(--border);border-radius:var(--round-card);background:var(--card);margin:var(--pad);padding:10px;display:grid;gap:var(--gap)}
.sec.fold{padding:0;gap:0}
h3{margin:0;font:inherit}
.sechead{display:flex;align-items:center;gap:var(--gap-wide);width:100%;height:36px;padding:0 8px 0 10px;color:var(--bright)}
.sechead svg{margin-left:auto;color:var(--mute);transition:transform .18s,opacity .12s}
.shut>h3 svg{transform:rotate(-90deg)}
/* The arrows of a card and of the lists nested in it show together while the pointer is anywhere on the card. A folded one keeps it, to say that there is more. */
:is(.sechead,.inhead) svg{opacity:0}
:is(.sec:hover>h3,.sec:hover .inhead,.shut>h3,.shut>.inhead) svg,:is(.sechead,.inhead):focus-visible svg{opacity:1}
.sechead small{font-size:var(--size-small);background:var(--hover);border-radius:var(--round);padding:0 4px;color:var(--bright)}
.foldbox{display:grid;grid-template-rows:1fr;transition:grid-template-rows .18s cubic-bezier(.3,0,.2,1)}
.foldbox>*{min-height:0;overflow:hidden}
.shut>.foldbox{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .18s cubic-bezier(.3,0,.2,1),visibility .18s}
.secbody{display:grid;gap:var(--gap);padding:0 var(--pad)}
.secbody::after{content:"";height:6px}
.secbody>.part:first-child{margin-top:0}
.fresh .sec{animation:in .16s ease-out both}
.fresh .sec:nth-of-type(2){animation-delay:.03s}
.fresh .sec:nth-of-type(3){animation-delay:.06s}
.fresh .sec:nth-of-type(4){animation-delay:.09s}
.fresh .sec:nth-of-type(5){animation-delay:.12s}
.fresh .sec:nth-of-type(n+6){animation-delay:.15s}
@keyframes in{from{opacity:0;transform:translateY(4px)}}

/* Number field */
.row{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);min-width:0}
.field{position:relative;display:flex;align-items:center;gap:var(--gap);height:var(--control);background:var(--row);border-radius:var(--round);padding-left:8px;min-width:0;overflow:hidden;cursor:ew-resize;touch-action:none}
.field:hover{background:var(--soft)}
.field.on{background:var(--hover)}
.field:focus-within{box-shadow:inset 0 0 0 1px var(--accent)}
.field>span{user-select:none;position:relative}
.field .name{color:#8f9393;flex:none}
.field:hover .name,.field.on .name{color:var(--bright)}
.scale{position:absolute;top:0;bottom:0;width:0;color:#7a7a7a;pointer-events:none}
.scale::after{content:"";position:absolute;left:-3px;bottom:0;border:3px solid transparent;border-bottom:4px solid;border-top:0}
.field:hover .scale,.on .scale{color:var(--bright)}
.ramp{position:absolute;inset:0 4px;background:#ffffff0d;clip-path:polygon(0 100%,var(--at,0%) calc(100% - var(--at,0%)),var(--at,0%) 100%);pointer-events:none}
.field:hover .ramp,.on .ramp{background:#ffffff14}
.value{flex:1;min-width:0;height:100%;display:block}
.num{width:100%;min-width:0;height:100%;border:0;background:none;text-align:right;padding:0 8px 0 4px;outline:0;font-variant-numeric:tabular-nums;color:var(--bright);cursor:inherit}
.num:focus{cursor:text}
.zeros{position:absolute;right:8px;top:0;bottom:0;display:flex;align-items:center;pointer-events:none;white-space:pre}
.zeros b{font-weight:inherit;color:var(--faint)}
.zeros span{visibility:hidden}
.field:focus-within .zeros{display:none}
.dot{position:absolute;left:0;top:0;width:12px;height:12px;z-index:1}
.dot::after{content:"";position:absolute;left:3px;top:3px;width:4px;height:4px;border-radius:50%;background:var(--bright)}
.dot:hover::after{background:var(--red);transform:scale(1.5)}
.name+.dot{position:relative;left:auto;top:auto;flex:none;margin-left:-4px}
.name+.dot::after{left:3px;top:3px;width:5px;height:5px}

/* Segments and lists to choose from */
.seg{display:flex;background:var(--row);border-radius:var(--round);padding:2px;min-width:0}
.seg button{flex:1;height:20px;border-radius:var(--round-tag);display:grid;place-items:center;color:var(--mute);padding:0 6px;white-space:nowrap}
.seg [aria-pressed=true],.ghost[aria-pressed=true],.primary{font-weight:400}
.seg button:hover{color:var(--bright)}
.seg button[aria-pressed=true]{background:var(--bright);color:#000}
.layers.only .wrap+.wrap{margin-top:-5px}
.top .seg button{padding:0 10px}
select{appearance:none;height:var(--control);border:0;border-radius:var(--round);background:var(--row) ${CARET};padding:0 20px 0 8px;min-width:0;width:100%;text-overflow:ellipsis}
select:hover{background-color:var(--soft)}
.picker{display:flex;align-items:center;justify-content:space-between;width:100%;height:30px;padding-right:4px;font-size:13px;text-align:left;color:var(--bright);background:var(--row)}
.pop{position:fixed;width:272px;height:420px;background:var(--card);border-radius:var(--round-float);box-shadow:0 12px 40px #000a,0 0 0 1px #333;display:flex;flex-direction:column;padding:var(--pad);z-index:5}
.picker.weight{height:var(--control);font-size:var(--size-value)}
.picker.weight span{text-transform:none;letter-spacing:0;overflow:hidden;text-overflow:ellipsis}
.pop.weights{height:auto;padding:4px}
.weights button{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-wide);height:30px;flex:none;padding:0 var(--pad);border-radius:var(--round);font-size:var(--size-list);text-align:left;text-transform:none;letter-spacing:0;outline:0}
.weights button:focus{background:var(--hover);color:var(--bright)}
.weights [aria-selected=true]{color:var(--bright);background:var(--soft)}
.weights small{font:400 var(--size-small) var(--face);color:var(--mute)}
.search,textarea{width:100%;border:0;background:var(--row);border-radius:var(--round-box);padding:7px 9px;resize:none}
.search{height:32px;flex:none}
::placeholder{color:#7d7d7d;opacity:1}
.fonts{overflow:auto;margin-top:6px;flex:1}
.fonts button{display:block;width:100%;text-align:left;padding:7px 9px;font-size:var(--size-list);border-radius:var(--round-box)}
.fonts button:hover,.fonts [aria-selected=true]{background:var(--hover);color:var(--bright)}
.fonts .group{color:var(--mute);border:0;padding:10px 9px 4px;font-size:var(--size-small)}

/* Spacing and position boxes */
.box{position:relative;border-radius:var(--round-card);display:grid;place-items:center;border:1px solid var(--line);background:${DOTS.replace("#5a5a5a", "#262626")}}
.box>i{position:absolute;left:7px;top:4px;font-style:normal;font-size:var(--size-tiny);color:var(--mute);pointer-events:none}
.box.margin{height:152px}
.box.padding{width:calc(100% - 88px);height:84px;background:#0f1a24;border-color:#1d4463}
.box .cell{position:absolute;background:none;width:44px;height:var(--control);padding:0;overflow:visible}
.box .cell .num{text-align:center;padding:0}
.box .cell .zeros{display:none}
.box .cell:hover{background:#ffffff14}
.field.lit,.box .cell.lit{background:color-mix(in srgb,var(--space) 38%,var(--back));color:#fff}
.field.lit .name{color:#fff}
.box .c-top,.box .c-bottom{cursor:ew-resize}
.c-top{top:1px;left:calc(50% - 22px)}
.c-bottom{bottom:1px;left:calc(50% - 22px)}
.c-left{left:0;top:calc(50% - 12px)}
.c-right{right:0;top:calc(50% - 12px)}
.box.place{height:156px;background:var(--row);border-color:transparent}
.place .at-top-left{left:0;top:0}
.place .at-top-right{right:0;top:0}
.place .at-bottom-left{left:0;bottom:0}
.place .at-bottom-right{right:0;bottom:0}
.place .cell .num:not(:focus){color:var(--mute)}
.place .cell:hover .num{color:var(--bright)}
.shape{position:absolute;inset:25px 44px;border:1px solid var(--faint)}
.shape .grip{position:absolute;margin:3px;width:14px;height:14px;display:grid;place-items:center;cursor:ew-resize;touch-action:none;z-index:1}
.grip::after{content:"";width:5px;height:5px;background:var(--bright);transform:rotate(45deg);transition:background .12s}
.grip:hover::after{background:var(--accent)}
.spots{position:absolute;inset:18px 26px;display:grid;grid-template-columns:repeat(3,1fr)}
.spots button{display:grid;place-items:center}
.spots button::after{content:"";width:2px;height:2px;background:var(--bright)}
.spots button:hover:not(:disabled)::after{width:6px;height:6px}
.spots button:disabled{cursor:default;opacity:.35}
.spots [aria-pressed=true]::after,.spots [aria-pressed=true]:hover:not(:disabled)::after{width:15px;height:15px;background:linear-gradient(var(--bright),var(--bright)) center/1px 100% no-repeat,linear-gradient(var(--bright),var(--bright)) center/100% 1px no-repeat}
.core{width:calc(100% - 92px);height:26px;background:var(--back);border-radius:var(--round);border:1px solid #1d4463}
.align{display:grid;grid-template-columns:72px 1fr;gap:var(--gap)}
.stack{display:grid;gap:var(--gap)}
.matrix{display:grid;grid-template-columns:repeat(3,1fr);background:var(--row);border-radius:var(--round-box);padding:4px;height:62px}
.matrix button{display:grid;place-items:center;border-radius:var(--round)}
.matrix button::after{content:"";width:3px;height:3px;background:#6a6a6a}
.matrix button:hover::after{background:var(--bright)}
.matrix [aria-pressed=true]::after{width:10px;height:10px;background:var(--bright)}

/* Parts of a card, colours */
.part{display:flex;align-items:center;gap:7px;height:22px;margin-top:16px;color:var(--bright)}
.part::before{content:"";width:3px;height:3px;background:var(--bright)}
.part::after{content:"";order:1;flex:1;height:1px;background:#262626}
.plus{order:2;width:22px;height:22px;display:grid;place-items:center;border-radius:var(--round);color:var(--bright)}
.plus:hover{background:var(--hover)}
.tint{display:grid;grid-template-columns:minmax(0,1fr) 92px 22px;background:var(--row);border-radius:var(--round);transition:background .12s}
.tint.fixed{grid-template-columns:minmax(0,1fr) 92px}
.tint:hover{background:var(--hover)}
.tint .field{background:none}
.tint .field+.field{background:var(--back);margin:2px;height:20px}
.tint .eye{position:static;width:22px}
.tint.off .field{opacity:.4}
.field.plain{cursor:default;padding-left:6px;gap:7px}
.plain .num{text-align:left;padding-left:0;text-transform:uppercase;cursor:text}
.hash{font-weight:inherit;color:var(--faint);margin-right:-6px}
.field .name svg{display:block;fill:var(--mute);stroke:none;width:12px;height:12px}
.swatch{--c:transparent;flex:none;width:14px;height:14px;border-radius:var(--round-tag);box-shadow:inset 0 0 0 1px #ffffff26;background:linear-gradient(var(--c),var(--c)),repeating-conic-gradient(#666 0 25%,#2a2a2a 0 50%) 0 0/7px 7px}
button.swatch:hover{box-shadow:0 0 0 1px var(--bright)}
.swatch.none{background:linear-gradient(to top left,transparent 46%,var(--red) 46% 54%,transparent 54%);box-shadow:inset 0 0 0 1px var(--faint)}
.linked{flex:1;min-width:0;height:100%;text-align:left;color:var(--bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:6px}
.linked:hover{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--mute)}

/* Colour picker */
.tintpop{height:auto;max-height:calc(100vh - 24px);width:280px;gap:var(--gap)}
.tintpop>:not(.styles){flex:none}
.stylehead{display:flex;justify-content:space-between;gap:12px;padding:2px 6px 4px;color:var(--bright)}
.now{color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.styles{min-height:80px;max-height:216px;overflow-y:auto;margin:0 -2px 6px;padding:0 2px 8px;border-bottom:1px solid #262626}
.sline{position:relative;margin-bottom:2px}
.srow{display:flex;align-items:center;gap:var(--gap-wide);width:100%;height:var(--control);padding-right:8px;border-radius:var(--round);background:var(--row);text-align:left;white-space:nowrap}
.srow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.srow em{font-style:normal;color:var(--dim)}
.srow:hover{background:var(--soft);color:var(--bright)}
.srow[aria-pressed=true]{background:var(--hover);color:var(--bright)}
.srow.head{background:none;color:var(--bright)}
.has .srow{padding-right:30px}
.twist{position:absolute;right:2px;top:0;width:var(--control);height:var(--control);display:grid;place-items:center;color:var(--mute)}
.twist:hover{color:var(--bright)}
.twist svg{transition:transform .18s}
.shut>.sline .twist svg{transform:rotate(-90deg)}
.tinthead{display:grid;grid-template-columns:minmax(0,1fr) 104px auto;gap:4px}
.shade{position:relative;height:184px;border-radius:var(--round);cursor:crosshair;touch-action:none;background:linear-gradient(transparent,#000),linear-gradient(90deg,#fff,transparent),var(--hue,red)}
.shade i{position:absolute;width:16px;height:16px;margin:-8px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #0006;pointer-events:none}
.hue{position:relative;height:12px;margin:3px 0;border-radius:var(--round-tag);cursor:ew-resize;touch-action:none;background:linear-gradient(90deg,red,#ff0 16.7%,#0f0 33.3%,#0ff 50%,#00f 66.7%,#f0f 83.3%,red)}
.hue i{position:absolute;top:-3px;width:10px;height:18px;margin-left:-5px;border-radius:var(--round-tag);background:var(--bright);box-shadow:0 0 0 1px #0006;pointer-events:none}

/* Messages */
.empty{padding:16px;margin:0;color:var(--mute);max-width:50ch}

/* Layers */
.tabs{padding:var(--pad);position:sticky;top:0;background:var(--back);z-index:2;display:flex;gap:var(--gap)}
.tabs .seg{flex:1}
.layers{padding:6px;display:grid;gap:5px}
.node{position:relative;display:grid}
.lrow{scroll-margin:48px 0 8px;display:flex;align-items:center;gap:var(--gap-wide);width:100%;height:var(--control);margin-bottom:2px;padding-right:28px;text-align:left;border-radius:var(--round);white-space:nowrap;overflow:hidden;background:var(--row);transition:background .12s,color .12s}
.group{border:1px solid var(--line);border-radius:var(--round-float);padding:4px;min-width:0}
.group>.lrow{color:var(--bright)}
.group:not(.titled)>.lrow{margin-bottom:0}
.titled{padding-bottom:2px}
.titled>.lrow{height:28px;margin:0 0 2px;background:none}
.group>.eye{top:4px;right:5px}
.titled>.eye{height:28px}
.group.wrap{padding:0 4px}
.group.wrap>.eye{top:0}
.wrap{border-color:transparent}
.wrap>.lrow{background:none;color:var(--mute)}
.lrow:hover,.node:has(>.eye:hover)>.lrow{background:var(--soft);color:var(--bright)}
.chosen .lrow,.lit .lrow{background:var(--soft)}
.lit>.lrow,.chosen .lit>.lrow,.lit .chosen>.lrow,.chosen>.lrow,.chosen>.lrow:hover,.chosen .lrow:hover{background:var(--hover);color:var(--bright)}
.kind{position:relative;flex:none;width:14px;height:14px;display:grid;place-items:center}
.kind svg{display:block;color:var(--bright)}
.comp .kind svg,.comp .lname{color:var(--comp)}
.tw{position:absolute;inset:-3px;display:grid;place-items:center;border-radius:var(--round);background:#2d2d2d;opacity:0;transform:scale(.7);transition:opacity .12s,transform .16s cubic-bezier(.3,0,.1,1)}
.tw svg{transition:transform .18s}
.shut>.lrow .tw svg{transform:rotate(-90deg)}
.lrow:hover .tw,.lrow:focus-visible .tw,.shut>.lrow .tw,.titled>.lrow .tw{opacity:1;transform:none}
.titled>.lrow:not(:hover) .tw{background:var(--back)}
.chosen>.lrow:not(:hover) .tw,.lit>.lrow:not(:hover) .tw{background:var(--hover)}
.lrow:not(:hover) .tw svg{color:var(--faint)}
:is(.layers,.complist) .foldbox{transition:none}
.moving .lrow{overflow:visible;pointer-events:none}
.folding>.lrow .tw svg{transform:rotate(-90deg)}
.eye{position:absolute;right:1px;top:0;width:var(--control);height:var(--control);display:grid;place-items:center;border-radius:var(--round)}
.eye i{width:3px;height:3px;background:#4a4a4a;transition:transform .14s,background .12s}
.eye:hover i{background:var(--bright);transform:scale(2)}
.off>.eye i{background:var(--red);transform:scale(2)}
.off .kind>:not(.tw),.off .lname,.off em,.off .mark{opacity:.4}
.off>.foldbox .eye{opacity:.35}
.off .off .kind>*,.off .off .lname{opacity:.4}
.letters{flex:none;width:14px;text-align:center;font:400 10px/1 var(--face);letter-spacing:-.06em;text-transform:none;color:var(--bright)}
.lname{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.layers em{flex:1 9 0;min-width:0;font-style:normal;color:var(--dim);overflow:hidden;text-overflow:ellipsis}
.edited{display:none;flex:none;box-sizing:border-box;width:6px;height:6px;border-radius:50%}
.edited.own{display:block;background:var(--bright)}
.shut>.lrow .edited.within{display:block;border:1px solid var(--bright)}
.mark{display:none;flex:none}
.mark.motion{display:block}
.mark.motion{width:6px;height:6px;margin:0;background:var(--accent);transform:rotate(45deg)}

/* A folder with many layers shows ten and a half of them, and an arrow for the rest. */
.long>.foldbox>*{max-height:273px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.more{display:grid;place-items:center;width:100%;height:20px;border-radius:var(--round);color:var(--mute)}
.more:hover{background:var(--hover);color:var(--bright)}

/* Preview next to a name */
.peek{position:fixed;z-index:6;pointer-events:none;visibility:hidden}
.peek.on{visibility:visible}
.peekbox{position:relative;overflow:hidden}
.peekbox.none{position:absolute;visibility:hidden}
.peekbox iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}
.peek.live{box-shadow:0 8px 28px #0006}
.about{display:grid;width:max-content;max-width:340px;margin-bottom:4px;padding:7px 10px;border:1px solid var(--border);border-radius:var(--round-card);background:var(--card);color:var(--mute);overflow-wrap:anywhere}
.about b{font-weight:400;color:var(--bright)}
.about b.c{color:var(--comp)}
.live .about{display:none}
.peek p{margin:0;padding:6px 9px;border-radius:var(--round);background:var(--hover);white-space:nowrap}

/* Components */
.complist{padding:var(--pad);display:grid;gap:3px}
.compitem{display:flex;gap:var(--gap-wide);align-items:center;background:var(--row);border-radius:var(--round-box);padding:6px 6px 6px 10px}
.compitem:hover{background:var(--hover)}
.complist .group>.lrow{padding-left:7px}
.complist em{font-style:normal;color:var(--mute)}
.complist .group.shut>.lrow{margin-bottom:0}
.complist .group .group{margin-bottom:3px}
.foldbox .compitem{margin-bottom:3px}
.compitem>button:first-child{flex:1;min-width:0;text-align:left;display:grid}
.compitem b{color:var(--comp);font-weight:400;overflow:hidden;text-overflow:ellipsis}
.compitem span{color:var(--mute)}

/* History */
.send[hidden]{display:none}
.steplist{padding:4px 0;gap:0}
.stepline{position:relative;display:grid;padding-left:var(--rail)}
.stephead{display:grid;gap:2px;width:100%;padding:8px 10px 8px 4px;text-align:left;text-transform:none;letter-spacing:0;border-radius:var(--round)}
.stephead:hover{background:var(--hover)}
.stephead b{font-weight:400;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.stephead span{color:var(--dim);font-size:var(--size-small)}
.stepline.here .stephead b{color:var(--bright)}
.stepline.other .stephead b{color:var(--mute)}
.rail{position:absolute;inset:0 auto 0 0;width:var(--rail);pointer-events:none}
.rail i{position:absolute;background:var(--faint)}
.rail .up{top:0;height:17px;width:1px}
.rail .down{top:17px;bottom:0;width:1px}
.rail .fork{top:17px;height:1px}
.rail .knot{top:14px;width:7px;height:7px;margin-left:-3px;border-radius:50%;background:var(--card);box-shadow:inset 0 0 0 1px var(--mute)}
.rail .knot.here{background:var(--accent);box-shadow:none}
.stepmore{display:grid;gap:10px;padding:4px 10px 12px 4px}
.asked{display:grid;grid-template-columns:auto 1fr;gap:2px 8px}
.asked b{font-weight:400;color:var(--bright)}
.asked span{color:var(--dim);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-transform:none}
.asked p,.files,.choose>p{grid-column:1/-1;margin:0;color:var(--mute);text-transform:none;letter-spacing:0;overflow-wrap:anywhere}
.files{font-size:var(--size-small);color:var(--dim)}
.choose>b{font-weight:400;color:var(--warm)}
.ask{display:grid;gap:4px;padding-top:6px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap)}
.two button{display:grid;align-content:start;gap:4px;min-width:0;padding:8px;text-align:left;border-radius:var(--round-box);background:var(--row)}
.two button:hover{background:var(--hover)}
.two [aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--accent)}
.two span{color:var(--dim)}
.two code{font:inherit;text-transform:none;letter-spacing:0;color:var(--bright);white-space:pre-wrap;overflow-wrap:anywhere;max-height:120px;overflow:auto}

/* List of changes */
.sec.edits{padding:0;gap:0}
.edits>div{display:grid;gap:14px;padding:12px 10px 14px}
.edits .change p{margin-top:2px}
.bin{width:var(--control);height:var(--control);margin:-5px -5px 0 0;display:grid;place-items:center;border-radius:var(--round)}
.bin:hover{background:var(--hover)}
.edits>div+div{border-top:1px solid var(--border)}
.who{display:flex;justify-content:space-between;text-align:left;width:100%;color:var(--bright)}
.who b{font-weight:500}
.who span{color:var(--mute)}
.change{display:flex;justify-content:space-between;gap:10px;align-items:start}
.change span{color:var(--mute)}
.change p{margin:0;overflow-wrap:anywhere}
.change button{color:var(--mute);flex:none}
.change .goto{flex:1;min-width:0;text-align:left;color:inherit;margin:-4px -6px;padding:4px 6px;border-radius:var(--round-box)}
.change .goto:hover{background:var(--hover)}
.change button:not(.goto):hover{color:var(--red)}

/* Frames and spacing on the page */
.ov{position:absolute;pointer-events:none}
.part-of{position:absolute;inset:0}
.ov.faint{box-shadow:0 0 0 1px #5f646480,inset 0 0 0 1px #ffffff80}
.layer.bare{visibility:hidden}
.ov.hover{box-shadow:inset 0 0 0 1px #6f7474,inset 0 0 0 2px #ffffffb0}
.ov.peer{box-shadow:inset 0 0 0 1.5px #7c3aed;background:#7c3aed14}
.ov.peer.off{background:none;opacity:.35}
.ov.main{z-index:2;box-shadow:0 0 0 1px #5f6464,inset 0 0 0 1px #fff}
.ov.main>span,.ov.main>small{position:absolute;left:-1px;background:var(--bright);color:#000;font-size:var(--size-small);line-height:14px;padding:0 5px;border-radius:var(--round-tag);white-space:nowrap}
.ov.main>span{bottom:calc(100% + 6px)}
.ov.main>small{top:calc(100% + 6px);text-transform:none;font-variant-numeric:tabular-nums}
.ov.main>span.c{color:#7c3aed}
.ov.main.top>span{bottom:auto;top:7px;left:7px}
.ov.main.low>small{top:auto;bottom:7px;left:7px}
.grab{position:absolute;pointer-events:auto;touch-action:none;width:15px;height:15px;display:grid;place-items:center}
.grab::after{content:"";width:7px;height:7px;background:#fff;border:1px solid #4a4e4e;border-radius:1px}
.grab:hover::after{background:var(--accent)}
.g-n,.g-s{left:calc(50% - 10px);width:20px;height:11px;cursor:ns-resize}
.g-n::after,.g-s::after{width:14px;height:6px}
.g-e,.g-w{top:calc(50% - 10px);height:20px;width:11px;cursor:ew-resize}
.g-e::after,.g-w::after{width:6px;height:14px}
.g-n{top:-6px}
.g-s{bottom:-6px}
.g-e{right:-6px}
.g-w{left:-6px}
.g-nw,.g-ne{top:-8px}
.g-sw,.g-se{bottom:-8px}
.g-nw,.g-sw{left:-8px}
.g-ne,.g-se{right:-8px}
.g-nw,.g-se{cursor:nwse-resize}
.g-ne,.g-sw{cursor:nesw-resize}
.tiny .grab:not(.g-se){display:none}
.ov.space{pointer-events:auto;touch-action:none;display:grid;place-items:center}
.ov.ns{cursor:ns-resize}
.ov.ew{cursor:ew-resize}
.ov.space:hover,.ov.space.on,.ov.inset:hover,.ov.inset.on,.ov.space.glow{--in:1}
.ov.space.glow{pointer-events:none;z-index:1}
/* Spacing: a pale area between two edges, and a measuring line with the value on it. */
.ov.space,.ov.inset{--in:0;--edge:color-mix(in srgb,var(--space) calc(35% + var(--in)*65%),transparent)}
.ov.space:not(:hover,.on,.glow){--edge:transparent}
.ov.inset,.ov.space:hover,.ov.space.on,.ov.space.glow{background:color-mix(in srgb,var(--space) calc(7% + var(--in)*13%),transparent)}
.ov.ns{box-shadow:inset 0 1px var(--edge),inset 0 -1px var(--edge)}
.ov.ew{box-shadow:inset 1px 0 var(--edge),inset -1px 0 var(--edge)}
.ov.space::before,.ov.inset::before{content:"";position:absolute;background:var(--space);opacity:var(--in)}
.ov.ns::before{top:0;bottom:0;left:50%;width:1px}
.ov.ew::before{left:0;right:0;top:50%;height:1px}
.ov.space b,.ov.inset b{position:relative;z-index:1;background:var(--space);color:#fff;font-size:var(--size-small);line-height:14px;font-weight:500;padding:0 5px;border-radius:var(--round-tag);font-variant-numeric:tabular-nums}
.ov.space b{display:none}
.ov.space:hover b,.ov.space.on b,.ov.space.glow b{display:block}
.ov.inset:not(:hover,.on) b{background:#fff;color:#0f6db5;box-shadow:0 0 0 1px #1b8de566}

/* Map, rulers, zoom */
.map{position:absolute;right:calc(var(--over) + 12px);bottom:12px;padding:5px;background:#0c0c0ce6;border-radius:var(--round-box);box-shadow:0 0 0 1px #333;opacity:.6;transition:opacity .2s;cursor:grab;touch-action:none;z-index:3;overflow:hidden}
.map:hover,.map.awake,.map.on{opacity:1}
.map.on{cursor:grabbing}
.map canvas{display:block}
.map i{position:absolute;left:3px;right:3px;margin-top:5px;border:1px solid var(--bright);background:#ffffff14;border-radius:1px;pointer-events:none}
.ruling{position:absolute;inset:0;width:100%;height:100%;mix-blend-mode:difference;pointer-events:none;z-index:2}
.zoom,.ruling{display:none}
.zoomed .zoom{display:grid}
.ruled .ruling{display:block}
.zoom{position:absolute;right:calc(var(--over) + 16px);top:calc(50% - 168px);width:40px;justify-items:center;z-index:3;mix-blend-mode:difference}
.zoom button{width:var(--control);height:22px;display:grid;place-items:center;border-radius:var(--round);color:#cfd4d4}
.zoom button:hover{color:#fff}
.zoom .usual{width:40px;margin-bottom:4px;font-size:var(--size);border:1px solid #303030;border-radius:var(--round-box);background:var(--back)}
.zoom .usual:hover{border-color:#5a5a5a}
.zoomtrack{position:relative;width:100%;height:152px;margin:12px 0;cursor:ns-resize;touch-action:none;background:radial-gradient(circle,#7d7d7d .6px,transparent .9px) center/100% 6px}
.zoomtrack b{position:absolute;left:0;right:0;margin-top:-11px;font-weight:400;font-size:var(--size);line-height:20px;text-align:center;border:1px solid #303030;border-radius:var(--round-box);background:var(--back);color:#cfd4d4;font-variant-numeric:tabular-nums}
.zoomtrack i{font-style:normal;color:#5d5d5d}
.zoomtrack:hover b,.zoomtrack:active b{border-color:#5a5a5a;color:#fff}

/* Timeline */
.bottom{grid-column:1/-1;grid-row:3;height:40px;display:grid;grid-template-rows:40px minmax(0,1fr);overflow:hidden;position:relative;z-index:5;background:var(--back);transition:height .24s cubic-bezier(.3,0,.1,1),translate .18s cubic-bezier(.3,0,.1,1)}
.tlbar{display:flex;align-items:center;gap:var(--gap);padding:0 var(--pad);min-width:0}
.play{width:var(--control);height:var(--control);border-radius:var(--round);background:var(--bright);color:#000;display:grid;place-items:center;flex:none}
.play svg{fill:currentColor;stroke:none}
output{font-size:var(--size-value);font-variant-numeric:tabular-nums;color:var(--bright);background:var(--row);border-radius:var(--round-box);padding:0 10px;line-height:24px;white-space:pre;flex:none}
output b{font-weight:inherit;color:var(--faint)}
output small{font-size:var(--size);color:var(--mute)}
.mini{position:relative;flex:1;height:30px;margin:0 10px;min-width:0;touch-action:none;color:var(--mute)}
.mini.live{cursor:ew-resize}
.mini::before{content:"";position:absolute;left:0;right:0;bottom:6px;height:2px;background:#2c2c2c}
.mini.live::after{content:"";position:absolute;left:0;bottom:6px;height:2px;width:calc(var(--at,0)*100%);background:var(--bright)}
.mini span{position:absolute;top:2px;font-size:var(--size-tiny);padding-left:4px;border-left:1px solid #3a3a3a;pointer-events:none}
.mini .hint{position:static;display:block;border:0;padding:0;font-size:var(--size-small);line-height:20px}
.mini i{position:absolute;bottom:2px;height:2px;background:var(--accent);opacity:.8}
.mini i.gsap{background:#5fd38d}
.mini u{position:absolute;bottom:4px;left:calc(var(--at,0)*100%);width:0;height:14px;border-left:1px solid var(--bright)}
.mini u::before{content:"";position:absolute;left:-5px;top:-2px;border:4.5px solid transparent;border-top:6px solid var(--bright)}
.tlbody{min-height:0;display:grid;user-select:none;-webkit-user-select:none}
.lanes{overflow:auto;min-height:0;overscroll-behavior:contain;--name:max(268px,var(--left,256px))}
.tlin{position:relative;min-height:100%;padding-bottom:6px}
.tltop{position:sticky;top:0;z-index:4;display:grid;grid-template-columns:var(--name) minmax(0,1fr);height:var(--control);margin-bottom:1px;background:var(--back)}
.corner{display:flex;align-items:center;gap:var(--gap-wide);padding:0 10px;color:var(--mute)}
.corner small{font-size:inherit;color:var(--faint)}
.fit{margin-left:auto;padding:0 6px;height:18px;border-radius:var(--round);background:var(--soft);color:var(--bright)}
.fit:hover{background:var(--hover)}
.ruler{position:relative;cursor:ew-resize;touch-action:none;overflow:hidden}
.ruler span{position:absolute;bottom:3px;font-size:var(--size-tiny);color:var(--mute);border-left:1px solid #3a3a3a;padding-left:4px;pointer-events:none;text-transform:none}
.trow{display:grid;grid-template-columns:var(--name) minmax(0,1fr);height:26px;margin-bottom:1px;background:var(--row);transition:height .2s cubic-bezier(.3,0,.1,1);overflow:hidden}
.trow.css{--k:var(--accent)}
.trow.gsap{--k:#5fd38d}
.trow.open{height:157px;background:var(--soft)}
.trow[aria-current=true]:not(.open) .tname{background:var(--soft)}
.tside{min-width:0;border-right:1px solid var(--back)}
.tname{position:relative;display:flex;align-items:center;gap:var(--gap-wide);width:100%;height:26px;padding-right:8px;text-align:left;white-space:nowrap;overflow:hidden}
.tname:hover{background:var(--soft)}
.tname b{flex:none;max-width:70%;font-weight:400;overflow:hidden;text-overflow:ellipsis}
.first .tname b,.trow.open .tname b{color:var(--bright)}
.tname.comp b,.tname.comp .kind svg{color:var(--comp)}
.tname em{flex:1;min-width:0;font-style:normal;color:var(--dim);overflow:hidden;text-overflow:ellipsis}
.tfold{flex:none;display:grid;color:var(--faint);transition:transform .18s}
.tfold.shut{transform:rotate(-90deg)}
.tname:hover .tfold{color:var(--bright)}
.dia{flex:none;width:6px;height:6px;margin:0 4px;background:var(--k);transform:rotate(45deg)}
.rail-line{position:absolute;top:0;height:200px;width:9px;border-left:1px dashed #3a3a3a;pointer-events:none}
.rail-line.stop{height:13px}
.rail-line.turn::after{content:"";position:absolute;left:0;top:13px;width:8px;border-top:1px dashed #3a3a3a}
.rail-line.stop.turn::after{top:12px}
.tside{position:relative;overflow:hidden}
.tside>.rail-line{z-index:1}
.tside>.tfields{position:relative;z-index:2}
.tside>.tfields{padding:4px 8px 8px 24px}
.tfields{display:grid;gap:var(--gap)}
.tfields .seg button{padding:0 2px;font-size:var(--size-small);letter-spacing:0;flex:1 0 auto}
.thead{height:26px;margin-bottom:1px;padding:0 10px;line-height:26px;color:var(--faint)}
.lane{position:relative;overflow:hidden;background:#141414;touch-action:none}
.trow.open .lane{background:#121212}
.ln{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ln *{fill:none;vector-effect:non-scaling-stroke}
.ln .hit{stroke:transparent;stroke-width:14;pointer-events:stroke;cursor:grab}
.ln .hit:active{cursor:grabbing}
.ln .span{stroke:#8d9191}
.lane:hover .span{stroke:var(--bright)}
.ln .c{stroke:var(--k);stroke-width:1.5}
.trow.open .ln .c{stroke:var(--bright);stroke-width:2}
.ln .tail{stroke:var(--k);opacity:.45;stroke-dasharray:3 3}
.ln .ax{stroke:#2c2c2c}
.ln .arm{stroke:var(--k);opacity:.8}
.ln .key{fill:var(--k);stroke:transparent;stroke-width:8;pointer-events:all;cursor:ew-resize}
.ln .key:hover{fill:var(--bright)}
.ln .hollow{fill:#141414;stroke:var(--accent);stroke-width:1;pointer-events:none}
.ln circle{fill:#121212;stroke:var(--k);stroke-width:2;cursor:grab;pointer-events:all}
.tag{position:absolute;left:0;top:0;font-size:var(--size-small);line-height:16px;color:var(--mute);white-space:nowrap;pointer-events:none;text-transform:none;font-variant-numeric:tabular-nums}
.headwrap{position:absolute;left:var(--name);top:0;right:0;bottom:0;pointer-events:none;overflow:hidden;z-index:5}
.head{position:absolute;top:0;bottom:0;width:1px;background:var(--bright)}
.grid i{position:absolute;top:25px;bottom:0;width:1px;background:#ffffff0d}

/* Waiting for Claude Code */
.card{padding:6px 4px 4px;display:grid;gap:var(--gap-wide)}
.card b{display:flex;align-items:center;gap:var(--gap);font-weight:500;color:var(--bright)}
.card.alert b{color:var(--warm)}
.card p{margin:0;color:#b5b5b5}

/* Values of nested elements */
.inside{display:grid;margin-top:8px;border:1px solid var(--border);border-radius:var(--round-box)}
.inside .quiet{justify-self:start;margin:4px 0 0}
.inhead{display:flex;align-items:center;gap:var(--gap-wide);height:28px;padding:0 6px 0 9px;color:var(--mute);text-align:left}
.inhead:hover{color:var(--bright)}
.inhead small{font-size:var(--size-small);background:var(--soft);border-radius:var(--round);padding:0 4px}
.inhead svg{margin-left:auto;transition:transform .18s,opacity .12s}
.shut>.inhead svg{transform:rotate(-90deg)}
.inbody{display:grid;gap:4px;padding:0 6px}
.inbody>:last-child{margin-bottom:8px}
.inrow{display:flex;align-items:center;gap:7px;min-width:0;height:var(--control);padding:0 4px;border-radius:var(--round);text-align:left}
.inrow:hover{background:var(--hover);color:var(--bright)}
.inrow svg{flex:none;color:var(--mute)}
.inrow .letters{color:var(--mute)}
.inrow.comp b{color:var(--comp)}
.inrow b{font-weight:400;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.inrow small{font-size:var(--size-small);color:var(--mute);flex:none}
.incolor{display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:var(--gap);align-items:center}
.inspace{display:grid;gap:4px;padding:8px 0}
.inspace+.inspace{border-top:1px solid var(--border)}
.inspace:first-child{padding-top:0}
.infields{display:grid;grid-template-columns:62px minmax(0,1fr);align-items:start;padding-left:4px}
.infields>span{line-height:24px;color:var(--mute)}
.infields>div{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ov.inset{pointer-events:auto;touch-action:none;display:grid;place-items:center}

/* Marks */
.flash{animation:flash 1.2s ease-out}
@keyframes flash{0%,40%{box-shadow:0 0 0 2px var(--accent)}100%{box-shadow:0 0 0 2px #1b8de500}}
.ov.picked{box-shadow:inset 0 0 0 2px #e8590c}
.ov.picked i{position:absolute;right:0;top:0;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-weight:600;padding:0 5px;border-radius:0 0 0 4px}
.ov.main>span[draggable]{pointer-events:auto;cursor:grab}

/* Picked elements */
.tray{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:min(520px,calc(100% - 32px));background:var(--card);border-radius:var(--round-float);box-shadow:0 10px 32px #0006,0 0 0 1px #333;padding:12px;display:grid;gap:var(--gap-wide);z-index:4}
.trayhead{display:flex;justify-content:space-between;align-items:center}
.trayhead b{font-weight:500;cursor:grab}
.trayfoot{display:flex;justify-content:flex-end;gap:var(--gap-wide)}
.quiet{color:var(--mute);padding:4px 6px;border-radius:var(--round-box)}
.quiet:hover{color:var(--bright);background:var(--hover)}
.picks{display:grid;gap:var(--gap);max-height:176px;overflow:auto}
.pick{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:var(--gap-wide);align-items:center}
.pickname{display:flex;align-items:center;gap:var(--gap);min-width:0;text-align:left;cursor:grab}
.pickname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pickname i{flex:none;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-weight:600;padding:0 5px;border-radius:var(--round-box)}
.dropzone{margin:0;padding:18px;text-align:center;color:var(--mute);border:1px dashed #4a4a4a;border-radius:var(--round-box)}
.tray:not([hidden])~.toast{bottom:auto;top:16px}

/* Short messages */
.toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#f1f4f4;color:#000;padding:8px 12px;border-radius:var(--round-box);z-index:6;max-width:80%}
/* The site is being used: the panels slide out to their sides. */
.kit,.changes{transition:translate .18s cubic-bezier(.3,0,.1,1)}
.away .bottom{translate:0 100%}
.stage{transition:margin-bottom 0s .18s}
.away .stage{margin-bottom:calc(var(--below)*-1);transition-delay:0s}
.away :is(.kit,.left){translate:calc(-100% - 12px)}
.away.kits .left{translate:calc(-100% - var(--left,256px) - 12px)}
.away :is(.right,.changes){translate:calc(100% + 60px)}
.away.listing .right{translate:calc(200% + 60px)}
.writing .layer :is(.space,.inset,.grab,.hover){visibility:hidden}
/* On the canvas spacing is always in view, and a press goes through it to the element. */
.canvas .layer :is(.space,.inset){pointer-events:none;cursor:default}
.canvas .ov.space:not(.glow){--edge:color-mix(in srgb,var(--space) 45%,transparent);background:color-mix(in srgb,var(--space) 7%,transparent)}
.canvas .ov.space:not(.glow) b{display:block;background:#fff;color:#0f6db5;box-shadow:0 0 0 1px #1b8de566}
.canvas .ov.space.zero:not(.glow){visibility:hidden}
.layer.moving :is(.space,.inset),.layer.moving .main>small{visibility:hidden}
.ov.tape:not([hidden]){z-index:3;display:grid;place-items:center;background:var(--warm);box-shadow:none;cursor:default}
.ov.tape::before{content:none}
.ov.tape b{padding:0 4px;border-radius:var(--round-tag);background:var(--warm);color:#000;font-size:var(--size-small);font-weight:500;line-height:14px;font-variant-numeric:tabular-nums}
.ov.aim{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--space) 35%,transparent)}
.ov.guide{z-index:3;background:var(--accent)}
/* Where things were put on the canvas (dashed) and where they are now. */
.ov.put{box-sizing:border-box;border:1px dashed var(--warm);color:var(--warm);font-size:var(--size-small)}
.ov.real{z-index:1;box-shadow:inset 0 0 0 1.5px var(--space)}
.ov.real.off{box-shadow:inset 0 0 0 1.5px var(--warm)}
.ov.real b{position:absolute;left:0;bottom:calc(100% + 2px);padding:0 5px;border-radius:var(--round-tag);background:var(--space);color:#fff;font-size:var(--size-small);font-weight:500;line-height:14px;white-space:nowrap;font-variant-numeric:tabular-nums}
.ov.real.off b{background:var(--warm);color:#000}
.ov.way{height:1px;background:var(--warm);transform-origin:0 0}
.ov.real:not(.mine){opacity:.45}
.ov:is(.put,.way):not(.mine){display:none}
.layer.bare :is(.put,.real,.way){visibility:visible}
.check[hidden]{display:none}
.away>.pull,.away .layer,.away>.pop{visibility:hidden}
.map,.card{transition:right .18s cubic-bezier(.3,0,.1,1),opacity .2s}
.zoom{visibility:hidden;opacity:0;translate:24px;transition:translate .18s cubic-bezier(.3,0,.1,1),opacity .18s,visibility 0s .18s}
.metered .zoom,.zoom:hover,.zoom:active{visibility:visible;opacity:1;translate:0;transition-delay:.07s,.07s,.07s}
/* The panels are cards that hang over the page while something is selected. */
.shell:is(.picked,.listing) .stage{--over:var(--right,300px)}
.shell.picked.listing .stage{--over:calc(var(--right,300px)*2)}
.shell.away .stage.stage.stage{--over:0px}
.shell:not(.picked)>:is(.right,.pull.right),.shell:not(.every)>:is(.left,.pull.left){display:none}
.shell :is(.kit,.left,.right,.changes){z-index:4;pointer-events:none;scrollbar-width:none;overscroll-behavior:contain;animation:in .16s ease-out both}
.shell :is(.kit,.left,.right,.changes)>*{pointer-events:auto}
.look :is(.layers,.complist,.right .empty,.changes .empty){margin:var(--pad);border:1px solid var(--border);border-radius:var(--round-card);background:var(--card)}
.look .layers.one{margin:0;padding:0;border:0;background:none}
.one .group{border:0;padding:0}
.one .group>.lrow{background:var(--hover);color:var(--bright)}
.one .group>.eye{right:1px}
.now h4{margin:8px 0 0 2px;font:inherit;font-size:var(--size-small);color:var(--mute)}
.nowlayer{min-width:0}
.path{position:fixed;width:256px;overflow:auto;z-index:5;scrollbar-width:none;overscroll-behavior:contain;border-radius:var(--round-card);box-shadow:0 12px 40px #000a}
.look .path .layers{margin:0}
.look .send{margin:var(--pad);padding:var(--pad);border:1px solid var(--border);border-radius:var(--round-card);background:var(--card)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}.flash{box-shadow:0 0 0 2px var(--accent)}}
`;
