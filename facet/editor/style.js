// Dark, one monospace face, capitals for names, normal case for anything written by a person.
// White is "active", colours have fixed meanings: blue selection and motion, purple component, blue spacing on the page, red takes away.
const DOTS = "radial-gradient(circle at 1px 1px,#5a5a5a 0.6px,transparent 0.65px) 0 0/3px 3px";
// Light, wide, with a plain zero. Without a connection the system face takes over.
export const FONT = { id: "facet-font", href: "https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@300;400;500&display=swap" };
const CARET = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='7' height='4'%3E%3Cpath d='M0 0h7L3.5 4z' fill='%23c8cccc'/%3E%3C/svg%3E") no-repeat right 8px center`;
export const CSS_TEXT = `
:host{all:initial}
*{box-sizing:border-box}
[hidden]{display:none!important}
.launch,.shell{font:400 10.5px/1.4 "Azeret Mono",ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em;text-transform:uppercase;-webkit-font-smoothing:antialiased;color:#c3cccc;--back:#0e0e0e;--card:#0e0e0e;--row:#151515;--soft:#1c1c1c;--hover:#252525;--line:#1c1c1c;--bright:#eef4f4;--mute:#8d9191;--faint:#5d5c5c;--accent:#1b8de5;--comp:#c084fc;--space:#1b8de5;--red:#ff6b5e;color-scheme:dark}
button,input,select,textarea{font:inherit;color:inherit;letter-spacing:inherit}
button,select{text-transform:inherit}
button{cursor:pointer;border:0;background:none;padding:0}
:focus-visible{outline:1px solid var(--accent);outline-offset:1px}
::selection{background:#2f5fb3;color:#fff}
*{scrollbar-width:thin;scrollbar-color:#333 transparent}
.num,.zeros,.mini span,.ruler,.bar,.tname b,.empty,.toast,.card p,.peek p,.id p,.layers em,.change p,.search,textarea,.picker span,.fonts button,.dropzone,.compitem span,.pickname{text-transform:none;letter-spacing:0}
.launch{position:fixed;right:20px;bottom:20px;z-index:2147483000;background:#0c0c0c;color:#f1f4f4;padding:10px 16px;border-radius:5px;box-shadow:0 0 0 1px #333,0 6px 20px #0004}
.launch:hover{background:#f1f4f4;color:#000}
.shell{position:fixed;inset:0;z-index:2147483000;display:grid;grid-template:40px minmax(0,1fr) auto/var(--left,256px) minmax(0,1fr) var(--right,300px);background:var(--back);transition:grid-template-columns .2s cubic-bezier(.3,0,.1,1)}.shell.rail{grid-template-columns:36px minmax(0,1fr) var(--right,300px)}.shell.pulling,.pulling .bottom{transition:none}
.pull{position:relative;z-index:5;grid-row:2;touch-action:none;cursor:col-resize}.pull.left{grid-column:1;justify-self:end;width:8px;margin-right:-6px;overflow:visible}.pull.right{grid-column:3;justify-self:start;width:8px;margin-left:-1px;overflow:visible}.pull.up{grid-row:3;grid-column:1/-1;align-self:start;height:9px;margin-top:-4px;cursor:row-resize}
.pull::after{content:"";position:absolute;inset:0;margin:auto;width:2px;height:28px;border-radius:1px;background:var(--bright);box-shadow:0 0 0 1px #0008;opacity:0;transition:opacity .12s}.pull.up::after{width:28px;height:2px}.pull:hover::after,.pull:active::after{opacity:1}
.top{grid-column:1/-1;display:flex;align-items:center;gap:6px;padding:0 8px;min-width:0}
.top .grow{flex:1}
.left,.right{overflow:auto;grid-row:2;min-height:0}
.right{border:0;grid-column:3}
.left{grid-column:1}
.stage{position:relative;overflow:hidden;background:var(--back) radial-gradient(circle at 1px 1px,#262626 1px,transparent 1.2px) 0 0/24px 24px;grid-column:2;grid-row:2}
.stage iframe{position:absolute;border:0;background:#fff;transform-origin:0 0}
.layer{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.ghost,.primary,.picker,.square{height:24px;padding:0 9px;border-radius:3px;background:var(--soft);white-space:nowrap}
.square{width:24px;padding:0;display:grid;place-items:center;flex:none}.railbtn{background:none;color:var(--mute)}.railbtn:hover{background:none;color:var(--bright)}
.ghost:hover,.picker:hover,.square:hover{background:var(--hover);color:var(--bright)}.ghost:disabled,.square:disabled,.play:disabled{opacity:.35;cursor:default}
.ghost[aria-pressed=true],.square[aria-pressed=true]{background:var(--bright);color:#000}
.primary{background:var(--accent);color:#04122e;font-weight:600}.primary:hover{background:#55abef}.primary:disabled{background:var(--soft);color:var(--mute);cursor:default}
.wide{width:100%}
.sec{border:1px solid #232323;border-radius:5px;background:var(--card);margin:8px;padding:10px;display:grid;gap:6px}
.sec.fold{padding:0;gap:0}h3{margin:0;font:inherit}
.sechead{display:flex;align-items:center;gap:8px;width:100%;height:36px;padding:0 8px 0 10px;color:var(--bright)}.sechead svg{margin-left:auto;color:var(--mute);transition:transform .18s}.shut>h3 svg{transform:rotate(-90deg)}
.sechead small{font-size:9.5px;background:var(--hover);border-radius:3px;padding:0 4px;color:var(--bright)}
.foldbox{display:grid;grid-template-rows:1fr;transition:grid-template-rows .18s cubic-bezier(.3,0,.2,1)}.foldbox>*{min-height:0;overflow:hidden}.shut>.foldbox{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .18s cubic-bezier(.3,0,.2,1),visibility .18s}
.secbody{display:grid;gap:6px;padding:0 8px}.secbody::after{content:"";height:6px}.secbody>.part:first-child{margin-top:0}
.fresh .sec{animation:in .16s ease-out both}.fresh .sec:nth-of-type(2){animation-delay:.03s}.fresh .sec:nth-of-type(3){animation-delay:.06s}.fresh .sec:nth-of-type(4){animation-delay:.09s}.fresh .sec:nth-of-type(5){animation-delay:.12s}.fresh .sec:nth-of-type(n+6){animation-delay:.15s}@keyframes in{from{opacity:0;transform:translateY(4px)}}
.row{display:grid;grid-template-columns:1fr 1fr;gap:6px;min-width:0}
.field{position:relative;display:flex;align-items:center;gap:6px;height:24px;background:var(--row);border-radius:3px;padding-left:8px;min-width:0;overflow:hidden;cursor:ew-resize;touch-action:none}
.field:hover{background:var(--soft)}.field.on{background:var(--hover)}.field:focus-within{box-shadow:inset 0 0 0 1px var(--accent)}
.field>span{user-select:none;position:relative}.field .name{color:#8f9393;flex:none}.field:hover .name,.field.on .name{color:var(--bright)}
.scale{position:absolute;top:0;bottom:0;width:0;color:#7a7a7a;pointer-events:none}.scale::before,.scale::after{content:"";position:absolute;left:-3px;border:3px solid transparent}.scale::before{top:0;border-top:4px solid;border-bottom:0}.scale::after{bottom:0;border-bottom:4px solid;border-top:0}.field:hover .scale,.on .scale{color:var(--bright)}
.value{flex:1;min-width:0;height:100%;display:block}
.num{width:100%;min-width:0;height:100%;border:0;background:none;text-align:right;padding:0 8px 0 4px;outline:0;font-variant-numeric:tabular-nums;color:var(--bright);cursor:inherit}.num:focus{cursor:text}
.zeros{position:absolute;right:8px;top:0;bottom:0;display:flex;align-items:center;pointer-events:none;white-space:pre}.zeros b{font-weight:inherit;color:var(--faint)}.zeros span{visibility:hidden}.field:focus-within .zeros{display:none}
.dot{position:absolute;left:0;top:0;width:12px;height:12px;z-index:1}.dot::after{content:"";position:absolute;left:3px;top:3px;width:4px;height:4px;border-radius:50%;background:var(--bright)}.dot:hover::after{background:var(--red);transform:scale(1.5)}
.name+.dot{position:relative;left:auto;top:auto;flex:none;margin-left:-4px}.name+.dot::after{left:3px;top:3px;width:5px;height:5px}
.seg{display:flex;background:var(--row);border-radius:3px;padding:2px;min-width:0}
.seg button{flex:1;height:20px;border-radius:2px;display:grid;place-items:center;color:var(--mute);padding:0 6px;white-space:nowrap}.seg [aria-pressed=true],.ghost[aria-pressed=true],.primary{font-weight:400}.seg button:hover{color:var(--bright)}
.seg button[aria-pressed=true]{background:var(--bright);color:#000}
.names{background:none;padding:0;align-items:center;overflow:hidden}.names>button{flex:none;height:24px;padding:0 4px;color:var(--faint)}.names>button>span{display:flex;align-items:center;gap:7px}.names>button b{font-weight:inherit}.names>button[aria-pressed=true]{background:none;color:var(--bright)}.names>button:last-child{position:relative;margin-left:14px}.names>button:last-child::before{content:"/";position:absolute;left:-9px;color:var(--faint);pointer-events:none}
/* Pointing at Layers slides out what to list, and Components makes room for it. */
.names .view{flex:none;padding:0;max-width:0;opacity:0;overflow:hidden;transform:translateX(-8px);transition:max-width .22s cubic-bezier(.3,0,.1,1) .12s,opacity .14s .12s,transform .22s cubic-bezier(.3,0,.1,1) .12s}.view button{flex:none;padding:0 5px}.view button[aria-pressed=true]{background:var(--hover);color:var(--bright)}
.sliding>button:last-child b{max-width:80px;overflow:hidden;transition:max-width .22s cubic-bezier(.3,0,.1,1) .12s,opacity .14s .12s}
.sliding:is(:has(>button:first-child:hover),:has(.view:hover),:has(:focus-visible)) .view{max-width:110px;opacity:1;transform:none;margin-left:4px;transition-delay:0s}.sliding:is(:has(>button:first-child:hover),:has(.view:hover),:has(:focus-visible))>button:last-child b{max-width:0;opacity:0;transition-delay:0s}
.names.only:not(:has(>button:first-child:hover),:has(.view:hover),:has(:focus-visible))>button:first-child b::after{content:"";display:inline-block;width:4px;height:4px;margin:0 0 2px 6px;background:var(--bright)}
.layers.only .wrap+.wrap{margin-top:-5px}
.top .seg button{padding:0 10px}
select{appearance:none;height:24px;border:0;border-radius:3px;background:var(--row) ${CARET};padding:0 20px 0 8px;min-width:0;width:100%;text-overflow:ellipsis}select:hover{background-color:var(--soft)}
.picker{display:flex;align-items:center;justify-content:space-between;width:100%;height:30px;padding-right:4px;font-size:13px;text-align:left;color:var(--bright);background:var(--row)}
.pop{position:fixed;width:272px;height:420px;background:var(--card);border-radius:6px;box-shadow:0 12px 40px #000a,0 0 0 1px #333;display:flex;flex-direction:column;padding:8px;z-index:5}
.search,textarea{width:100%;border:0;background:var(--row);border-radius:4px;padding:7px 9px;resize:none}
.search{height:32px;flex:none}
::placeholder{color:#7d7d7d;opacity:1}
.fonts{overflow:auto;margin-top:6px;flex:1}.fonts button{display:block;width:100%;text-align:left;padding:7px 9px;font-size:14px;border-radius:4px}
.fonts button:hover,.fonts [aria-selected=true]{background:var(--hover);color:var(--bright)}
.fonts .group{color:var(--mute);border:0;padding:10px 9px 4px;font-size:9.5px}
.box{position:relative;border-radius:5px;display:grid;place-items:center;border:1px solid var(--line);background:${DOTS.replace("#5a5a5a", "#262626")}}
.box>i{position:absolute;left:7px;top:4px;font-style:normal;font-size:9px;color:var(--mute);pointer-events:none}
.box.margin{height:152px}.box.padding{width:calc(100% - 88px);height:84px;background:#0f1a24;border-color:#1d4463}
.box .cell{position:absolute;background:none;width:44px;height:24px;padding:0;overflow:visible}.box .cell .num{text-align:center;padding:0}.box .cell .zeros{display:none}
.box .cell:hover{background:#ffffff14}.box .c-top,.box .c-bottom{cursor:ew-resize}
.c-top{top:1px;left:calc(50% - 22px)}.c-bottom{bottom:1px;left:calc(50% - 22px)}.c-left{left:0;top:calc(50% - 12px)}.c-right{right:0;top:calc(50% - 12px)}
.box.place{height:156px;background:var(--row);border-color:transparent}.place .at-top-left{left:0;top:0}.place .at-top-right{right:0;top:0}.place .at-bottom-left{left:0;bottom:0}.place .at-bottom-right{right:0;bottom:0}.place .cell .num:not(:focus){color:var(--mute)}.place .cell:hover .num{color:var(--bright)}
.shape{position:absolute;inset:25px 44px;border:1px solid var(--faint)}.shape .grip{position:absolute;margin:3px;width:14px;height:14px;display:grid;place-items:center;cursor:ew-resize;touch-action:none;z-index:1}.grip::after{content:"";width:5px;height:5px;background:var(--bright);transform:rotate(45deg);transition:background .12s}.grip:hover::after{background:var(--accent)}
.spots{position:absolute;inset:18px 26px;display:grid;grid-template-columns:repeat(3,1fr)}.spots button{display:grid;place-items:center}.spots button::after{content:"";width:2px;height:2px;background:var(--bright)}.spots button:hover:not(:disabled)::after{width:6px;height:6px}.spots button:disabled{cursor:default;opacity:.35}
.spots [aria-pressed=true]::after,.spots [aria-pressed=true]:hover:not(:disabled)::after{width:15px;height:15px;background:linear-gradient(var(--bright),var(--bright)) center/1px 100% no-repeat,linear-gradient(var(--bright),var(--bright)) center/100% 1px no-repeat}
.core{width:calc(100% - 92px);height:26px;background:var(--back);border-radius:3px;border:1px solid #1d4463}
.align{display:grid;grid-template-columns:72px 1fr;gap:6px}.stack{display:grid;gap:6px}
.matrix{display:grid;grid-template-columns:repeat(3,1fr);background:var(--row);border-radius:4px;padding:4px;height:62px}
.matrix button{display:grid;place-items:center;border-radius:3px}.matrix button::after{content:"";width:3px;height:3px;background:#6a6a6a}
.matrix button:hover::after{background:var(--bright)}.matrix [aria-pressed=true]::after{width:10px;height:10px;background:var(--bright)}
.part{display:flex;align-items:center;gap:7px;height:22px;margin-top:16px;color:var(--bright)}.part::before{content:"";width:3px;height:3px;background:var(--bright)}.part::after{content:"";order:1;flex:1;height:1px;background:#262626}.plus{order:2;width:22px;height:22px;display:grid;place-items:center;border-radius:3px;color:var(--bright)}.plus:hover{background:var(--hover)}
.tint{display:grid;grid-template-columns:minmax(0,1fr) 92px 22px;background:var(--row);border-radius:3px;transition:background .12s}.tint.fixed{grid-template-columns:minmax(0,1fr) 92px}.tint:hover{background:var(--hover)}.tint .field{background:none}.tint .field+.field{background:var(--back);margin:2px;height:20px}.tint .eye{position:static;width:22px}.tint.off .field{opacity:.4}
.field.plain{cursor:default;padding-left:6px;gap:7px}.plain .num{text-align:left;padding-left:0;text-transform:uppercase;cursor:text}.hash{font-weight:inherit;color:var(--faint);margin-right:-6px}.field .name svg{display:block;fill:var(--mute);stroke:none;width:12px;height:12px}
.swatch{--c:transparent;flex:none;width:14px;height:14px;border-radius:2px;box-shadow:inset 0 0 0 1px #ffffff26;background:linear-gradient(var(--c),var(--c)),repeating-conic-gradient(#666 0 25%,#2a2a2a 0 50%) 0 0/7px 7px}button.swatch:hover{box-shadow:0 0 0 1px var(--bright)}.swatch.none{background:linear-gradient(to top left,transparent 46%,var(--red) 46% 54%,transparent 54%);box-shadow:inset 0 0 0 1px var(--faint)}
.linked{flex:1;min-width:0;height:100%;text-align:left;color:var(--bright);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:6px}.linked:hover{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--mute)}
.tintpop{height:auto;max-height:calc(100vh - 24px);width:280px;gap:6px}.tintpop>:not(.styles){flex:none}
.stylehead{display:flex;justify-content:space-between;gap:12px;padding:2px 6px 4px;color:var(--bright)}.now{color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.styles{min-height:80px;max-height:216px;overflow-y:auto;margin:0 -2px 6px;padding:0 2px 8px;border-bottom:1px solid #262626}
.sline{position:relative;margin-bottom:2px}.srow{display:flex;align-items:center;gap:8px;width:100%;height:24px;padding-right:8px;border-radius:3px;background:var(--row);text-align:left;white-space:nowrap}.srow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.srow em{font-style:normal;color:#757878}.srow:hover{background:var(--soft);color:var(--bright)}.srow[aria-pressed=true]{background:var(--hover);color:var(--bright)}.srow.head{background:none;color:var(--bright)}
.has .srow{padding-right:30px}.twist{position:absolute;right:2px;top:0;width:24px;height:24px;display:grid;place-items:center;color:var(--mute)}.twist:hover{color:var(--bright)}.twist svg{transition:transform .18s}.shut>.sline .twist svg{transform:rotate(-90deg)}.tinthead{display:grid;grid-template-columns:minmax(0,1fr) 104px auto;gap:4px}
.shade{position:relative;height:184px;border-radius:3px;cursor:crosshair;touch-action:none;background:linear-gradient(transparent,#000),linear-gradient(90deg,#fff,transparent),var(--hue,red)}.shade i{position:absolute;width:16px;height:16px;margin:-8px;border-radius:50%;border:1.5px solid #fff;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #0006;pointer-events:none}
.hue{position:relative;height:12px;margin:3px 0;border-radius:2px;cursor:ew-resize;touch-action:none;background:linear-gradient(90deg,red,#ff0 16.7%,#0f0 33.3%,#0ff 50%,#00f 66.7%,#f0f 83.3%,red)}.hue i{position:absolute;top:-3px;width:10px;height:18px;margin-left:-5px;border-radius:2px;background:var(--bright);box-shadow:0 0 0 1px #0006;pointer-events:none}
.id b{font-size:12px;font-weight:400;color:var(--bright)}.id p{margin:0;color:var(--mute);overflow-wrap:anywhere}.id b.c{color:var(--comp)}
.crumbs{display:flex;min-width:0;overflow-x:auto;scrollbar-width:none;margin-bottom:2px;--l:0px;--r:0px;mask-image:linear-gradient(90deg,transparent,#000 var(--l),#000 calc(100% - var(--r)),transparent)}.crumbs.more{--l:28px}.crumbs.rest{--r:28px}
.crumbs button{position:relative;flex:none;display:flex;align-items:center;gap:5px;height:22px;padding:0 7px 0 5px;border-radius:3px;background:var(--soft);color:#a9aeae}.crumbs svg,.crumbs .letters{color:#6f7474}.crumbs .c,.crumbs .c svg{color:var(--comp)}.crumbs button:hover{background:var(--hover);color:var(--bright)}.crumbs button:last-child{color:var(--bright)}.crumbs button.c:last-child{color:var(--comp)}
.crumbs button+button{margin-left:15px}.crumbs button+button::before{content:"";position:absolute;left:-17px;top:0;bottom:0;width:19px;pointer-events:none;background:linear-gradient(#6a6a6a,#6a6a6a) left center/3px 3px no-repeat,linear-gradient(#6a6a6a,#6a6a6a) right center/3px 3px no-repeat,linear-gradient(#3a3a3a,#3a3a3a) center/100% 1px no-repeat}
.empty{padding:16px;margin:0;color:var(--mute);max-width:50ch}
.tabs{padding:8px;position:sticky;top:0;background:var(--back);z-index:2;display:flex;gap:6px}.tabs .seg{flex:1}
.layers{padding:6px;display:grid;gap:5px}.node{position:relative;display:grid}
.lrow{scroll-margin:48px 0 8px;display:flex;align-items:center;gap:8px;width:100%;height:24px;margin-bottom:2px;padding-right:28px;text-align:left;border-radius:3px;white-space:nowrap;overflow:hidden;background:var(--row);transition:background .12s,color .12s}
.group{border:1px solid var(--line);border-radius:5px;padding:1px;min-width:0}.group>.lrow{color:var(--bright)}.group:not(.titled)>.lrow,.foldbox [role=group]>.node:last-child>.lrow:last-of-type{margin-bottom:0}.titled>.lrow{height:28px;margin:0;background:none}.titled>.eye{height:28px}
.wrap{border-color:transparent}.wrap>.lrow{background:none;color:var(--mute)}
.lrow:hover,.node:has(>.eye:hover)>.lrow{background:var(--soft);color:var(--bright)}.chosen .lrow,.lit .lrow{background:var(--soft)}.lit>.lrow,.chosen .lit>.lrow,.lit .chosen>.lrow,.chosen>.lrow,.chosen>.lrow:hover,.chosen .lrow:hover{background:var(--hover);color:var(--bright)}
.kind{position:relative;flex:none;width:14px;height:14px;display:grid;place-items:center}.kind svg{display:block;color:var(--bright)}.comp .kind svg,.comp .lname{color:var(--comp)}
.tw{position:absolute;inset:-3px;display:grid;place-items:center;border-radius:3px;background:#2d2d2d;opacity:0;transform:scale(.7);transition:opacity .12s,transform .16s cubic-bezier(.3,0,.1,1)}.tw svg{transition:transform .18s}.shut>.lrow .tw svg{transform:rotate(-90deg)}
.lrow:hover .tw,.lrow:focus-visible .tw,.shut>.lrow .tw,.titled>.lrow .tw{opacity:1;transform:none}.titled>.lrow:not(:hover) .tw{background:var(--back)}.chosen>.lrow:not(:hover) .tw,.lit>.lrow:not(:hover) .tw{background:var(--hover)}.lrow:not(:hover) .tw svg{color:var(--faint)}
.layers .foldbox{transition:none}.moving .lrow{overflow:visible;pointer-events:none}.folding>.lrow .tw svg{transform:rotate(-90deg)}
.eye{position:absolute;right:1px;top:0;width:24px;height:24px;display:grid;place-items:center;border-radius:3px}.eye i{width:3px;height:3px;background:#4a4a4a;transition:transform .14s,background .12s}.eye:hover i{background:var(--bright);transform:scale(2)}.off>.eye i{background:var(--red);transform:scale(2)}
.off .kind>:not(.tw),.off .lname,.off em,.off .mark{opacity:.4}.off>.foldbox .eye{opacity:.35}.off .off .kind>*,.off .off .lname{opacity:.4}
.letters{flex:none;width:14px;text-align:center;font:400 10px/1 "Azeret Mono",ui-monospace,monospace;letter-spacing:-.06em;text-transform:none;color:var(--bright)}
.lname{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}.layers em{flex:1 9 0;min-width:0;font-style:normal;color:#757878;overflow:hidden;text-overflow:ellipsis}
.edited{display:none;flex:none;box-sizing:border-box;width:6px;height:6px;border-radius:50%}.edited.own{display:block;background:var(--bright)}.shut>.lrow .edited.within{display:block;border:1px solid var(--bright)}.rail .edited{position:absolute;right:3px;top:3px}
.mark{display:none;flex:none}.mark.motion{display:block}.mark.motion{width:6px;height:6px;margin:0;background:var(--accent);transform:rotate(45deg)}
.peek{position:fixed;z-index:6;pointer-events:none;visibility:hidden}.peek.on{visibility:visible}
.peekbox{position:relative;overflow:hidden}.peekbox.none{position:absolute;visibility:hidden}.peekbox iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}.peek.live{box-shadow:0 8px 28px #0006}
.peek b{display:none;width:max-content;font-weight:400;padding:4px 8px;margin-bottom:4px;border-radius:3px;background:var(--back);color:var(--bright)}.peek b.c{color:var(--comp)}.rail .peek:not(.live) b{display:block}
.rail .left{scrollbar-width:none}.rail .left .tabs{padding:8px 5px}.rail .layers{padding:6px 3px}.rail .lrow{padding:0!important;justify-content:center;gap:0}.rail .tw,.rail .lname,.rail .lrow em,.rail .mark,.rail .eye{display:none}
.peek p{margin:0;padding:6px 9px;border-radius:3px;background:var(--hover);white-space:nowrap}
.complist{padding:8px;display:grid;gap:3px}.compitem{display:flex;gap:8px;align-items:center;background:var(--row);border-radius:4px;padding:6px 6px 6px 10px}.compitem:hover{background:var(--hover)}.compitem>button:first-child{flex:1;min-width:0;text-align:left;display:grid}.compitem b{color:var(--comp);font-weight:400;overflow:hidden;text-overflow:ellipsis}.compitem span{color:var(--mute)}
.who{display:flex;justify-content:space-between;text-align:left;width:100%;color:var(--bright)}.who b{font-weight:500}.who span{color:var(--mute)}
.change{display:flex;justify-content:space-between;gap:10px;align-items:start}.change span{color:var(--mute)}.change p{margin:0;overflow-wrap:anywhere}.change button{color:var(--mute);flex:none}.change .goto{flex:1;min-width:0;text-align:left;color:inherit;margin:-4px -6px;padding:4px 6px;border-radius:4px}.change .goto:hover{background:var(--hover)}.change button:not(.goto):hover{color:var(--red)}
.ov{position:absolute;pointer-events:none}
.layer.bare{visibility:hidden}
.ov.hover{box-shadow:inset 0 0 0 1px #6f7474,inset 0 0 0 2px #ffffffb0}
.ov.peer{box-shadow:inset 0 0 0 1.5px #7c3aed;background:#7c3aed14}.ov.peer.off{background:none;opacity:.35}
.ov.main{z-index:2;box-shadow:0 0 0 1px #5f6464,inset 0 0 0 1px #fff}.ov.main>span,.ov.main>small{position:absolute;left:-1px;background:var(--bright);color:#000;font-size:9.5px;line-height:14px;padding:0 5px;border-radius:2px;white-space:nowrap}.ov.main>span{bottom:calc(100% + 6px)}.ov.main>small{top:calc(100% + 6px);text-transform:none;font-variant-numeric:tabular-nums}.ov.main>span.c{color:#7c3aed}
.ov.main.top>span{bottom:auto;top:7px;left:7px}.ov.main.low>small{top:auto;bottom:7px;left:7px}
.grab{position:absolute;pointer-events:auto;touch-action:none;width:15px;height:15px;display:grid;place-items:center}.grab::after{content:"";width:7px;height:7px;background:#fff;border:1px solid #4a4e4e;border-radius:1px}.grab:hover::after{background:var(--accent)}
.g-n,.g-s{left:calc(50% - 10px);width:20px;height:11px;cursor:ns-resize}.g-n::after,.g-s::after{width:14px;height:6px}.g-e,.g-w{top:calc(50% - 10px);height:20px;width:11px;cursor:ew-resize}.g-e::after,.g-w::after{width:6px;height:14px}.g-n{top:-6px}.g-s{bottom:-6px}.g-e{right:-6px}.g-w{left:-6px}
.g-nw,.g-ne{top:-8px}.g-sw,.g-se{bottom:-8px}.g-nw,.g-sw{left:-8px}.g-ne,.g-se{right:-8px}.g-nw,.g-se{cursor:nwse-resize}.g-ne,.g-sw{cursor:nesw-resize}.tiny .grab:not(.g-se){display:none}
.ov.space{pointer-events:auto;touch-action:none;display:grid;place-items:center}.ov.ns{cursor:ns-resize}.ov.ew{cursor:ew-resize}
.ov.space:hover,.ov.space.on,.ov.inset:hover,.ov.inset.on{--in:1}
/* Spacing: a pale area between two edges, and a measuring line with the value on it. */
.ov.space,.ov.inset{--in:0;--edge:color-mix(in srgb,var(--space) calc(35% + var(--in)*65%),transparent)}.ov.space:not(:hover,.on){--edge:transparent}
.ov.inset,.ov.space:hover,.ov.space.on{background:color-mix(in srgb,var(--space) calc(7% + var(--in)*13%),transparent)}.ov.ns{box-shadow:inset 0 1px var(--edge),inset 0 -1px var(--edge)}.ov.ew{box-shadow:inset 1px 0 var(--edge),inset -1px 0 var(--edge)}
.ov.space::before,.ov.inset::before{content:"";position:absolute;background:var(--space);opacity:var(--in)}.ov.ns::before{top:0;bottom:0;left:50%;width:1px}.ov.ew::before{left:0;right:0;top:50%;height:1px}
.ov.space b,.ov.inset b{position:relative;z-index:1;background:var(--space);color:#fff;font-size:9.5px;line-height:14px;font-weight:500;padding:0 5px;border-radius:2px;font-variant-numeric:tabular-nums}.ov.space b{display:none}.ov.space:hover b,.ov.space.on b{display:block}
.ov.inset:not(:hover,.on) b{background:#fff;color:#0f6db5;box-shadow:0 0 0 1px #1b8de566}
.map{position:absolute;right:12px;bottom:12px;padding:5px;background:#0c0c0ce6;border-radius:4px;box-shadow:0 0 0 1px #333;opacity:.6;transition:opacity .2s;cursor:grab;touch-action:none;z-index:3;overflow:hidden}.map:hover,.map.awake,.map.on{opacity:1}.map.on{cursor:grabbing}
.map canvas{display:block}.map i{position:absolute;left:3px;right:3px;margin-top:5px;border:1px solid var(--bright);background:#ffffff14;border-radius:1px;pointer-events:none}
.zoomed .map{right:58px}.ruling{position:absolute;right:0;top:0;width:46px;background:#0e0e0ee6;z-index:3;cursor:crosshair}.zoom,.ruling,.rulerline{display:none}.zoomed .zoom{display:grid}.zoomed .ruling{display:block}.zoomed .rulerline{display:block;position:absolute;left:0;right:0;height:1px;background:#eb7a3c;pointer-events:none;z-index:4}
.rulerline b{position:absolute;right:0;top:-8px;font-weight:400;font-size:9.5px;line-height:16px;padding:0 5px;border-radius:2px 0 0 2px;background:#eb7a3c;color:#000;text-transform:none;font-variant-numeric:tabular-nums}
.zoom{position:absolute;right:54px;top:calc(50% - 144px);width:44px;gap:6px;justify-items:center;z-index:3;padding:4px 0;border-radius:4px;background:#0e0e0ee6}.zoom button{width:24px;height:22px;display:grid;place-items:center;border-radius:3px;color:var(--bright)}.zoom button:hover{background:var(--hover)}
.zoom .usual{width:38px;font-size:9.5px;color:var(--mute);background:var(--soft)}.zoom .usual:hover{color:var(--bright)}
.zoomtrack{position:relative;width:100%;height:136px;margin:8px 0;cursor:ns-resize;touch-action:none;background:radial-gradient(circle,#5d5c5c .8px,transparent 1px) center/100% 6px}.zoomtrack b{position:absolute;left:3px;right:3px;margin-top:-9px;font-weight:400;font-size:9.5px;line-height:18px;text-align:center;border-radius:3px;background:var(--hover);color:var(--bright);font-variant-numeric:tabular-nums}
.bottom{grid-column:1/-1;grid-row:3;height:40px;display:grid;grid-template-rows:40px minmax(0,1fr);overflow:hidden;transition:height .24s cubic-bezier(.3,0,.1,1)}
.tlbar{display:flex;align-items:center;gap:6px;padding:0 8px;min-width:0}
.play{width:24px;height:24px;border-radius:3px;background:var(--bright);color:#000;display:grid;place-items:center;flex:none}.play svg{fill:currentColor;stroke:none}
output{font-size:12px;font-variant-numeric:tabular-nums;color:var(--bright);background:var(--row);border-radius:4px;padding:0 10px;line-height:24px;white-space:pre;flex:none}output b{font-weight:inherit;color:var(--faint)}output small{font-size:10.5px;color:var(--mute)}
.mini{position:relative;flex:1;height:30px;margin:0 10px;min-width:0;touch-action:none;color:var(--mute)}.mini.live{cursor:ew-resize}
.mini::before{content:"";position:absolute;left:0;right:0;bottom:6px;height:2px;background:#2c2c2c}.mini.live::after{content:"";position:absolute;left:0;bottom:6px;height:2px;width:calc(var(--at,0)*100%);background:var(--bright)}
.mini span{position:absolute;top:2px;font-size:9px;padding-left:4px;border-left:1px solid #3a3a3a;pointer-events:none}.mini .hint{position:static;display:block;border:0;padding:0;font-size:9.5px;line-height:20px}
.mini i{position:absolute;bottom:2px;height:2px;background:var(--accent);opacity:.8}.mini i.gsap{background:#5fd38d}
.mini u{position:absolute;bottom:4px;left:calc(var(--at,0)*100%);width:0;height:14px;border-left:1px solid var(--bright)}.mini u::before{content:"";position:absolute;left:-5px;top:-2px;border:4.5px solid transparent;border-top:6px solid var(--bright)}
.tlbody{display:grid;grid-template-columns:minmax(0,1fr) 280px;min-height:0;border-top:1px solid var(--line)}
.lanes{position:relative;overflow:auto;--name:248px}
.ruler{position:sticky;top:0;height:24px;margin-left:var(--name);background:var(--back);border-bottom:1px solid var(--line);cursor:ew-resize;touch-action:none;z-index:2;overflow:hidden}.ruler span{position:absolute;bottom:3px;font-size:9px;color:var(--mute);border-left:1px solid #3a3a3a;padding-left:4px;pointer-events:none}
.trow{display:grid;grid-template-columns:var(--name) 1fr;height:38px;margin-bottom:1px;background:var(--row)}.trow[aria-current=true]{background:var(--hover)}
.tname{text-align:left;padding:2px 12px;overflow:hidden;display:grid;align-content:center;line-height:1.3}.tname b{font-weight:400;color:var(--bright)}.tname b,.tname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tname span{font-size:9.5px;color:var(--mute);text-transform:none}
.lane{position:relative;overflow:hidden;background:#141414}.bar{position:absolute;top:7px;height:24px;border-radius:3px;background:#1c2f52;box-shadow:inset 2px 0 0 var(--accent);cursor:grab;touch-action:none;display:flex;align-items:center;padding-left:9px;font-size:9.5px;color:#b9d2ff;user-select:none;white-space:nowrap}.bar.gsap{background:#173626;box-shadow:inset 2px 0 0 #5fd38d;color:#a9ebc6}.bar span{overflow:hidden;pointer-events:none}
.bar i{position:absolute;right:0;top:0;bottom:0;width:10px;cursor:ew-resize;touch-action:none}.bar i::after{content:"";position:absolute;right:3px;top:6px;bottom:6px;width:2px;background:currentColor;opacity:.6}
.headwrap{position:absolute;left:var(--name);top:0;right:0;bottom:0;pointer-events:none;overflow:hidden;z-index:3}.head{position:absolute;top:0;bottom:0;width:1px;background:var(--bright)}
.ease{border-left:1px solid var(--line);padding:8px;display:grid;gap:6px;align-content:start;overflow:auto}
.ease .seg button{padding:0 2px;font-size:9.5px;letter-spacing:0;flex:1 0 auto}
.curve{width:100%;background:var(--row);border-radius:4px;touch-action:none}.curve line{stroke:var(--accent);opacity:.7}.curve .ax{stroke:#3a3a3a;opacity:1}.curve .c{stroke:var(--bright);stroke-width:2;fill:none}.curve circle{fill:var(--back);stroke:var(--accent);stroke-width:2;cursor:grab}
.card{position:absolute;right:12px;top:12px;width:288px;background:var(--card);border-radius:6px;box-shadow:0 10px 32px #0006,0 0 0 1px #333;padding:12px;display:grid;gap:8px;z-index:4}.card b{font-weight:500;color:var(--bright)}.card p{margin:0;color:#b5b5b5}
.inside{display:grid;margin-top:8px;border:1px solid #232323;border-radius:4px}.inside .quiet{justify-self:start;margin:4px 0 0}
.inhead{display:flex;align-items:center;gap:8px;height:28px;padding:0 6px 0 9px;color:var(--mute);text-align:left}.inhead:hover{color:var(--bright)}.inhead small{font-size:9.5px;background:var(--soft);border-radius:3px;padding:0 4px}.inhead svg{margin-left:auto;transition:transform .18s}.shut>.inhead svg{transform:rotate(-90deg)}
.inbody{display:grid;gap:4px;padding:0 6px}.inbody>:last-child{margin-bottom:8px}
.inrow{display:flex;align-items:center;gap:7px;min-width:0;height:24px;padding:0 4px;border-radius:3px;text-align:left}.inrow:hover{background:var(--hover);color:var(--bright)}.inrow svg{flex:none;color:var(--mute)}.inrow .letters{color:var(--mute)}.inrow.comp b{color:var(--comp)}
.inrow b{font-weight:400;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.inrow small{font-size:9.5px;color:var(--mute);flex:none}
.incolor{display:grid;grid-template-columns:minmax(0,1fr) 92px;gap:6px;align-items:center}
.inspace{display:grid;gap:4px;padding:8px 0}.inspace+.inspace{border-top:1px solid #232323}.inspace:first-child{padding-top:0}
.infields{display:grid;grid-template-columns:62px minmax(0,1fr);align-items:start;padding-left:4px}.infields>span{line-height:24px;color:var(--mute)}.infields>div{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.ov.inset{pointer-events:auto;touch-action:none;display:grid;place-items:center}
.flash{animation:flash 1.2s ease-out}@keyframes flash{0%,40%{box-shadow:0 0 0 2px var(--accent)}100%{box-shadow:0 0 0 2px #1b8de500}}
.ov.picked{box-shadow:inset 0 0 0 2px #e8590c}.ov.picked i{position:absolute;right:0;top:0;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-weight:600;padding:0 5px;border-radius:0 0 0 4px}
.ov.main>span[draggable]{pointer-events:auto;cursor:grab}
.tray{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:min(520px,calc(100% - 32px));background:var(--card);border-radius:6px;box-shadow:0 10px 32px #0006,0 0 0 1px #333;padding:12px;display:grid;gap:8px;z-index:4}
.trayhead{display:flex;justify-content:space-between;align-items:center}.trayhead b{font-weight:500;cursor:grab}.trayfoot{display:flex;justify-content:flex-end;gap:8px}
.quiet{color:var(--mute);padding:4px 6px;border-radius:4px}.quiet:hover{color:var(--bright);background:var(--hover)}
.picks{display:grid;gap:6px;max-height:176px;overflow:auto}.pick{display:grid;grid-template-columns:150px minmax(0,1fr) auto;gap:8px;align-items:center}
.pickname{display:flex;align-items:center;gap:6px;min-width:0;text-align:left;cursor:grab}.pickname span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pickname i{flex:none;min-width:20px;height:20px;display:grid;place-items:center;background:#c2410c;color:#fff;font-style:normal;font-weight:600;padding:0 5px;border-radius:4px}
.dropzone{margin:0;padding:18px;text-align:center;color:var(--mute);border:1px dashed #4a4a4a;border-radius:4px}
.tray:not([hidden])~.toast{bottom:auto;top:16px}
.toast{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:#f1f4f4;color:#000;padding:8px 12px;border-radius:4px;z-index:6;max-width:80%}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}.flash{box-shadow:0 0 0 2px var(--accent)}}
`;
