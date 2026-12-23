'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
module.exports=function boot(options={}){
  const handlers={},documents={},canvasHandlers={},texts=[],draws=[],calls=[];
  let now=0,raf;
  const storage=options.storage||new Map();
  const ctx=new Proxy({
    fillText:(text,x,y,maxWidth)=>texts.push({text,x,y,maxWidth}),
    drawImage:(im,...args)=>{
      const file=fileNames.get(im.src)||im.src.replace(/^assets\//,'');
      const [x,y,w,h]=args.slice(-4);
      const region=args.length===8?regions.get(args.slice(0,4).join(',')):undefined;
      draws.push(region?{file,x,y,w,h,region}:{file,x,y,w,h});
    },
    measureText:t=>({width:String(t).length*12}),
    createLinearGradient:()=>({addColorStop(){}}),
  },{get:(t,k)=>k in t?t[k]:(...args)=>calls.push({name:k,args})});
  const canvas={style:{},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:1600,height:1200}),
    addEventListener:(key,fn)=>{canvasHandlers[key]=fn;}};
  const sandbox={console,performance:{now:()=>now},URLSearchParams,Math,JSON,location:{search:options.search||''},
    navigator:{userAgent:'test-browser'},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
    document:{hidden:false,visibilityState:'visible',hasFocus:()=>true,getElementById:()=>canvas,
      addEventListener:(key,fn)=>(documents[key]||=[]).push(fn)},
    Image:class{set src(v){this.url=v;this.complete=true;this.onload?.();}get src(){return this.url;}},
    requestAnimationFrame:cb=>{raf=cb;},addEventListener:(key,fn)=>(handlers[key]||=[]).push(fn),
    dispatchEvent:e=>(handlers[e.type||'keydown']||[]).forEach(fn=>fn(e)),
    KeyboardEvent:class{constructor(type,opts){Object.assign(this,opts,{type});}preventDefault(){}},
    ...options.globals,
  };
  sandbox.window=sandbox;vm.createContext(sandbox);
  if(options.html){
    for(const match of fs.readFileSync(options.html,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(match[1],sandbox);
  }else for(const file of ['assets/data.js','assets/tank-arena-hd.js','js/input.js','js/logic.js','js/debuglog.js','js/audio.js','js/neon.js','js/main.js'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
  const fileNames=new Map(Object.entries(sandbox.BE_ASSETS||{}).map(([file,src])=>[src,file]));
  const regions=new Map(Object.entries(sandbox.BE_HD?.regions||{}).map(([key,rect])=>[rect.join(','),key]));
  const down=(code,opts={})=>(handlers.keydown||[]).forEach(fn=>fn({code,repeat:false,timeStamp:now,preventDefault(){},...opts}));
  const up=code=>(handlers.keyup||[]).forEach(fn=>fn({code,timeStamp:now,preventDefault(){}}));
  const tap=code=>{down(code);up(code);};
  const frames=(n=1,ms=16)=>{for(let i=0;i<n;i++){now+=ms;texts.length=draws.length=calls.length=0;raf(now);}};
  const evaluate=code=>vm.runInContext(code,sandbox);
  const startSingle=()=>{tap('Enter');tap('Enter');tap('Enter');};
  const startMulti=()=>{tap('ArrowDown');tap('Enter');tap('Enter');tap('Enter');tap('Space');tap('Enter');frames(2);};
  return {flow:sandbox.BE_FLOW,logic:sandbox.BE_LOGIC,data:sandbox.BE_DATA,storage,down,up,tap,frames,evaluate,texts,draws,calls,
    entries:sandbox.__beLog,startSingle,startMulti,
    click:(x,y)=>{
      const event={clientX:x,clientY:y};
      for(const fn of handlers.click||[])fn(event);
      canvasHandlers.click(event);
    },
    blur:()=>handlers.blur.forEach(fn=>fn({})),focus:()=>handlers.focus.forEach(fn=>fn({})),
    visibility:hidden=>{sandbox.document.hidden=hidden;(documents.visibilitychange||[]).forEach(fn=>fn({}));},
  };
};
