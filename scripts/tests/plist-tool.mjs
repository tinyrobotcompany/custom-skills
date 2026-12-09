// Strict reader for the XML property lists the LaunchAgent installers write, so their
// tests run on any OS. It stands in for `plutil -lint FILE` and `plutil -extract KEY raw FILE`,
// and `has KEY FILE` tells whether a key exists, whatever its type.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const ENTITIES={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};

function decode(text){
 if(text.includes('<'))throw Error('unescaped < in text');
 return text.replace(/&([^;\s&]*);?/g,(whole,name)=>{
  if(!whole.endsWith(';'))throw Error(`unescaped & in text near "${whole}"`);
  if(name in ENTITIES)return ENTITIES[name];
  const code=/^#x([0-9a-f]+)$/i.exec(name)?.[1]??/^#([0-9]+)$/.exec(name)?.[1];
  if(code===undefined)throw Error(`unknown entity &${name};`);
  return String.fromCodePoint(parseInt(code,name[1]?.toLowerCase()==='x'?16:10));
 });
}

class Reader{
 constructor(text){this.text=text;this.at=0;}
 skipSpace(){while(/\s/.test(this.text[this.at]??''))this.at++;}
 tag(){ // next tag, after optional whitespace: {name, closing, empty}
  this.skipSpace();
  const match=/^<(\/?)([A-Za-z]+)(\s[^<>]*)?(\/?)>/.exec(this.text.slice(this.at));
  if(!match)throw Error(`expected a tag at offset ${this.at}`);
  this.at+=match[0].length;
  return {name:match[2],closing:match[1]==='/',empty:match[4]==='/'};
 }
 peekClosing(name){this.skipSpace();return this.text.startsWith(`</${name}>`,this.at);}
 textUntil(name){
  const end=this.text.indexOf(`</${name}>`,this.at);
  if(end<0)throw Error(`unterminated <${name}>`);
  const raw=this.text.slice(this.at,end);this.at=end+name.length+3;
  return decode(raw);
 }
 value(){
  const open=this.tag();
  if(open.closing)throw Error(`unexpected </${open.name}>`);
  switch(open.name){
   case 'true':case 'false':
    if(!open.empty)this.close(open.name);
    return open.name==='true';
   case 'string':case 'date':case 'data':return open.empty?'':this.textUntil(open.name);
   case 'integer':{const text=open.empty?'':this.textUntil('integer').trim();if(!/^[-+]?[0-9]+$/.test(text))throw Error(`invalid integer "${text}"`);return Number(text);}
   case 'real':{const text=open.empty?'':this.textUntil('real').trim();if(text===''||Number.isNaN(Number(text)))throw Error(`invalid real "${text}"`);return Number(text);}
   case 'array':{const items=[];if(open.empty)return items;while(!this.peekClosing('array'))items.push(this.value());this.close('array');return items;}
   case 'dict':{
    const dict=Object.create(null);if(open.empty)return dict;
    while(!this.peekClosing('dict')){
     const key=this.tag();
     if(key.name!=='key'||key.closing||key.empty)throw Error(`expected <key> in <dict>, found <${key.closing?'/':''}${key.name}>`);
     const name=this.textUntil('key');
     if(Object.hasOwn(dict,name))throw Error(`duplicate key "${name}"`);
     if(this.peekClosing('dict'))throw Error(`key "${name}" has no value`);
     dict[name]=this.value();
    }
    this.close('dict');return dict;
   }
   default:throw Error(`unknown element <${open.name}>`);
  }
 }
 close(name){const tag=this.tag();if(!tag.closing||tag.name!==name)throw Error(`expected </${name}>, found <${tag.closing?'/':''}${tag.name}>`);}
}

export function parsePlist(text){
 const body=text.replace(/^\s*<\?xml[^>]*\?>/,'').replace(/^\s*<!DOCTYPE[^>]*>/,'');
 const reader=new Reader(body);
 const root=reader.tag();
 if(root.name!=='plist'||root.closing||root.empty)throw Error('missing <plist> root element');
 const value=reader.value();
 reader.close('plist');
 reader.skipSpace();
 if(reader.at!==body.length)throw Error('content after </plist>');
 return value;
}

// The node at a dotted key path (array items by index), or undefined if there is none.
function lookup(value,path){
 let node=value;
 for(const part of path.split('.')){
  if(node===null||typeof node!=='object'||!Object.hasOwn(node,part))return undefined;
  node=node[part];
 }
 return node;
}

// The raw value at a dotted key path (array items by index), or undefined if there is none
// or it is a dictionary or array: what `plutil -extract KEY raw` prints.
export function extract(value,path){
 const node=lookup(value,path);
 return node===undefined||typeof node==='object'?undefined:String(node);
}

export function main(args,io={stdout:s=>process.stdout.write(s),stderr:s=>process.stderr.write(s)}){
 const [command,...rest]=args;
 const arity={lint:1,extract:2,has:2}[command];
 const file=rest[arity-1];
 if(arity===undefined||rest.length!==arity){io.stderr('usage: plist-tool.mjs lint FILE | extract KEY.PATH FILE | has KEY.PATH FILE\n');return 2;}
 let value;
 try{value=parsePlist(readFileSync(file,'utf8'));}
 catch(error){io.stderr(`${file}: ${error.message}\n`);return 1;}
 if(command==='lint')return 0;
 if(command==='has')return lookup(value,rest[0])===undefined?1:0;
 const raw=extract(value,rest[0]);
 if(raw===undefined){io.stderr(`${file}: no raw value at ${rest[0]}\n`);return 1;}
 io.stdout(`${raw}\n`);return 0;
}

if(import.meta.url===pathToFileURL(process.argv[1]??'').href)process.exitCode=main(process.argv.slice(2));
