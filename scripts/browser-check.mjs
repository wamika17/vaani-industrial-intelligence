import {writeFile} from 'node:fs/promises';

const targets=await fetch('http://localhost:9224/json/list').then(r=>r.json());
const page=targets.find(item=>item.type==='page'&&item.url.includes('localhost:5173'));
if(!page)throw new Error('VAANI browser tab not found');
const socket=new WebSocket(page.webSocketDebuggerUrl),pending=new Map(),errors=[],missing=[];
let nextId=0;
await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
socket.addEventListener('message',event=>{
  const data=JSON.parse(event.data);
  if(data.id&&pending.has(data.id)){pending.get(data.id)(data);pending.delete(data.id)}
  if(data.method==='Runtime.exceptionThrown')errors.push(data.params.exceptionDetails.text);
  if(data.method==='Log.entryAdded'&&data.params.entry.level==='error')errors.push(data.params.entry.text);
  if(data.method==='Network.responseReceived'&&data.params.response.status>=400)missing.push({status:data.params.response.status,url:data.params.response.url});
});
function command(method,params={}){return new Promise(resolve=>{const id=++nextId;pending.set(id,resolve);socket.send(JSON.stringify({id,method,params}))})}
async function evaluate(expression){const result=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.result.exceptionDetails){console.error('Browser evaluation failed:',result.result.exceptionDetails);throw new Error(result.result.exceptionDetails.text)}return result.result.result.value}
await command('Runtime.enable');await command('Log.enable');await command('Network.enable');await command('Page.enable');await command('Page.reload',{ignoreCache:true});await new Promise(r=>setTimeout(r,1200));
const initial=await evaluate(`new Promise(resolve=>{let tries=0;const timer=setInterval(()=>{if(document.querySelector('.machine-row')||tries++>30){clearInterval(timer);resolve({title:document.title,heading:document.querySelector('h1')?.innerText||'',machines:document.querySelectorAll('.machine-row').length})}},200)})`);
const health=await evaluate(`fetch('/api/health').then(r=>r.json()).catch(error=>({error:String(error)}))`);
console.log('Initial browser state',JSON.stringify({initial,health}));
const navigation=await evaluate(`(async()=>{const out=[];for(const button of document.querySelectorAll('nav button')){button.click();await new Promise(r=>setTimeout(r,180));out.push({nav:button.innerText.trim(),heading:document.querySelector('h1')?.innerText.trim()||''})}return out})()`);
console.log('Navigation state',JSON.stringify(navigation));
const voice=await evaluate(`(async()=>{const select=document.querySelector('.settings-panel select');const setter=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set;setter.call(select,'Hindi');select.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('nav button:nth-child(1)').click();await new Promise(r=>setTimeout(r,200));window.speechSynthesis.speak=u=>{window.__spokenLanguage=u.lang;window.__selectedVoice=u.voice?.lang||''};Object.defineProperty(window,'SpeechRecognition',{value:undefined,configurable:true});Object.defineProperty(window,'webkitSpeechRecognition',{value:class{start(){window.__vaaniRecognition=this;this.onstart?.()}},configurable:true});document.querySelector('.mic-button').click();const locale=window.__vaaniRecognition?.lang;window.__vaaniRecognition?.onresult?.({results:[[{transcript:'How is MOTOR_014 doing?'}]]});window.__vaaniRecognition?.onend?.();await new Promise(r=>setTimeout(r,900));const reply=document.querySelector('.conversation-strip')?.innerText||'';const spokenLanguage=window.__spokenLanguage;const selectedVoice=window.__selectedVoice;Object.defineProperty(window,'SpeechRecognition',{value:undefined,configurable:true});Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined,configurable:true});document.querySelector('.mic-button').click();await new Promise(r=>setTimeout(r,80));return {recognitionLocale:locale,reply,spokenLanguage,selectedVoice,unsupportedNotice:document.querySelector('.voice-notice')?.innerText||''}})()`);
await evaluate(`document.querySelector('nav button:nth-child(2)').click();new Promise(r=>setTimeout(r,250))`);
await evaluate(`document.querySelector('.machine-card')?.click();new Promise(r=>setTimeout(r,900))`);
const chart=await evaluate(`({modal:!!document.querySelector('.machine-modal'),svg:!!document.querySelector('.recharts-surface'),fallback:document.querySelector('.chart-loading')?.innerText||''})`);
await evaluate(`document.querySelector('.machine-modal .icon-btn')?.click();document.querySelector('nav button:nth-child(1)').click();new Promise(r=>setTimeout(r,350))`);
const screenshot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
await writeFile('.qa-overview.png',Buffer.from(screenshot.result.data,'base64'));
const demo=await evaluate(`(async()=>{document.querySelector('.demo-button').click();let result;for(let n=0;n<28;n++){await new Promise(r=>setTimeout(r,1000));const [assets,alerts]=await Promise.all([fetch('/api/assets').then(r=>r.json()),fetch('/api/alerts').then(r=>r.json())]);const motor=assets.find(x=>x.id==='MOTOR_014');if(alerts.some(x=>x.severity==='ADVISORY')){result={status:motor.status,temperature:motor.temperature,vibration:motor.vibration,advisory:true};break}}document.querySelector('nav button:nth-child(4)').click();await new Promise(r=>setTimeout(r,650));const ack=document.querySelector('.ack-button');let acknowledged=false;if(ack){ack.click();await new Promise(r=>setTimeout(r,250));acknowledged=!!document.querySelector('.acknowledged-pill')}document.querySelector('nav button:nth-child(3)').click();await new Promise(r=>setTimeout(r,200));document.querySelector('.tiny-button').click();await new Promise(r=>setTimeout(r,100));const copied=document.querySelector('.tiny-button')?.innerText||'';document.querySelector('nav button:nth-child(1)').click();await new Promise(r=>setTimeout(r,150));document.querySelector('.demo-button').click();return {result,acknowledged,contactAction:copied,reset:await fetch('/api/assets').then(r=>r.json()).then(a=>{const m=a.find(x=>x.id==='MOTOR_014');return {status:m.status,temperature:m.temperature,vibration:m.vibration}})}})()`);
await command('Emulation.setDeviceMetricsOverride',{width:800,height:900,deviceScaleFactor:1,mobile:false});
const tablet=await evaluate(`({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+2).slice(0,8).map(el=>({tag:el.tagName,className:typeof el.className==='string'?el.className:'',right:Math.round(el.getBoundingClientRect().right)}))})`);
await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
const mobile=await evaluate(`({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,heading:document.querySelector('h1')?.innerText||''})`);
await command('Emulation.clearDeviceMetricsOverride');
await new Promise(r=>setTimeout(r,700));
console.log(JSON.stringify({initial:{title:initial.title,heading:initial.heading,machineRows:initial.machines},health,navigation,voice,chart,demo,tablet,mobile,consoleErrors:errors,missingResponses:missing},null,2));
socket.close();
