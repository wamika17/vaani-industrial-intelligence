import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {responseLanguage} from './language.js';

const here=path.dirname(fileURLToPath(import.meta.url));
const messages=JSON.parse(await readFile(path.join(here,'..','shared','assistant-messages.json'),'utf8'));
export function assistantMessage(language,key,values={}){
  const lang=messages[key]?.[language] ? language : 'English';
  return messages[key][lang].replace(/\{([a-z_]+)\}/g,(_,name)=>String(values[name]??''));
}
export function messageLanguage(language){return ['English','Hindi'].includes(language)?language:'English'}
export function resolveMessageLanguage(text,mode,fallback){return responseLanguage(text,mode,fallback)}
