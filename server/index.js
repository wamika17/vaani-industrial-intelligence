import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {mkdir,readFile,rename,realpath,stat,writeFile} from 'node:fs/promises';
import {assistantMessage,resolveMessageLanguage} from './localization.js';
import {confirmationResponseLanguage,followupIntent,isContextualFollowup} from './language.js';
import {azureTtsConfigured,synthesizeAzure} from './tts.js';
import {acknowledgeAlert,advanceIncident,alertContextSummary,calculateSeverity} from '../shared/alerting.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const frontendDirectory=path.resolve(root,'../dist');
const dataDirectory=path.resolve(process.env.DATA_DIR||root);
const dataFile=path.join(dataDirectory,'demo-data.json');
await mkdir(dataDirectory,{recursive:true});
const ids=['MOTOR_014','CONVEYOR_002','PUMP_006','COMPRESSOR_003'];
const contacts=[{name:'Anil Mehta',role:'Maintenance technician'},{name:'Suresh Kumar',role:'Workshop supervisor'}];
const pending=new Map();

function createDefaults(){
  const specs=[
    ['Motor 014','Electric motor',64,2.1,12.4,228],
    ['Conveyor 002','Belt conveyor',51,1.4,9.2,231],
    ['Pump 006','Water pump',57,1.8,10.6,226],
    ['Compressor 003','Air compressor',68,2.6,15.1,234],
  ];
  const assets=ids.map((id,i)=>{
    const [name,category,temperature,vibration,current,voltage]=specs[i];
    const history=Array.from({length:18},(_,j)=>({
      time:new Date(Date.now()-(17-j)*60000).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),
      temperature:+(temperature+(Math.random()-.5)*2).toFixed(1),
      vibration:+(vibration+(Math.random()-.5)*.25).toFixed(2),
      current:+(current+(Math.random()-.5)*.5).toFixed(1),
      voltage:voltage+Math.round((Math.random()-.5)*3),
    }));
    return {id,name,category,status:'NORMAL',temperature,vibration,current,voltage,health:94-i*3,history,
      recommendation:'Continue routine checks during your normal shift.',detail:'No unusual changes detected.'};
  });
  return {demo:false,step:0,assets,alerts:[],incidents:{},tickets:[],audit:[],next:1};
}

let state=createDefaults();
if(existsSync(dataFile)){
  try{
    const saved=JSON.parse(await readFile(dataFile,'utf8'));
    state={...state,...saved,alerts:(saved.alerts||[]).slice(0,50),incidents:saved.incidents||{},audit:(saved.audit||[]).slice(0,100)};
  }catch(error){console.error('Could not read saved demo state:',error.message)}
}
async function persist(){
  await mkdir(dataDirectory,{recursive:true});
  state.alerts=state.alerts.slice(0,50);state.audit=state.audit.slice(0,100);
  const temp=`${dataFile}.tmp`;
  await writeFile(temp,JSON.stringify(state,null,2));
  await rename(temp,dataFile);
}
function resetMotor(){
  const fresh=createDefaults().assets[0],motor=state.assets.find(a=>a.id==='MOTOR_014');
  Object.assign(motor,{status:'NORMAL',temperature:fresh.temperature,vibration:fresh.vibration,current:fresh.current,
    voltage:fresh.voltage,health:fresh.health,recommendation:fresh.recommendation,detail:fresh.detail});
  if(state.incidents?.MOTOR_014)state.incidents.MOTOR_014={...state.incidents.MOTOR_014,active:false,resolved_at:new Date().toISOString()};
}
function simulatorStep(){
  state.assets.forEach((asset,index)=>{
    if(index===0&&state.demo){
      const step=state.step;
      asset.temperature=+(64+Math.min(step*1.55,34)).toFixed(1);
      asset.vibration=+(2.1+Math.min(step*.19,5.5)).toFixed(2);
      asset.current=+(12.4+Math.sin(step/2)*1.2+step*.14).toFixed(1);
      asset.health=Math.max(23,94-step*3);
    }else{
      asset.temperature=+(asset.temperature+(Math.random()-.5)*.35).toFixed(1);
      asset.vibration=+(asset.vibration+(Math.random()-.5)*.08).toFixed(2);
    }
    asset.history.push({time:new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),
      temperature:asset.temperature,vibration:asset.vibration,current:asset.current,voltage:asset.voltage});
    if(asset.history.length>30)asset.history.shift();
    asset.status=calculateSeverity(asset);
    asset.detail=asset.status==='NORMAL'?'No unusual changes detected.':
      `Telemetry shows ${asset.temperature.toFixed(1)} °C, ${asset.vibration.toFixed(2)} mm/s vibration and ${asset.current.toFixed(1)} A current draw.`;
    asset.recommendation=asset.status==='NORMAL'?'Continue routine checks during your normal shift.':
      asset.status==='ADVISORY'?'Plan an inspection of the machine mount and cooling airflow during the next break.':
      asset.status==='WARNING'?'Arrange an inspection soon and review the temperature, vibration and current readings.':
      'Stop the machine when safe and ask a technician to inspect it before restarting.';
    const time=new Date().toISOString();
    const transition=advanceIncident(state.incidents||{},asset,asset.status,time);
    state.incidents=transition.incidents;
    if(transition.event){
      const explanation=`Temperature is ${asset.temperature.toFixed(1)} °C, vibration is ${asset.vibration.toFixed(2)} mm/s and current draw is ${asset.current.toFixed(1)} A.`;
      state.alerts.unshift({id:state.next++,incident_id:transition.event.incident_id,transition:transition.event.type,
        previous_severity:transition.event.previous_severity,asset_id:asset.id,asset_name:asset.name,severity:asset.status,time,
        title:transition.event.type==='escalation'?`${asset.name} escalated to ${asset.status.toLowerCase()}`:`${asset.name} needs attention`,
        explanation,action:asset.recommendation,acknowledged:false,
        measurements:{'Temperature (°C)':asset.temperature,'Vibration (mm/s)':asset.vibration,'Current (A)':asset.current}});
      state.alerts=state.alerts.slice(0,50);
    }
  });
  if(state.demo)state.step+=1;
}const timer=setInterval(()=>{simulatorStep();persist().catch(error=>console.error('Unable to persist simulation:',error.message))},2500);
timer.unref();

function response(body,status=200,headers={}){return {body,status,headers}}
const staticMimeTypes={
  '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml',
  '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon',
  '.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.map':'application/json; charset=utf-8'
};
async function serveFrontend(pathname){
  const indexFile=path.join(frontendDirectory,'index.html');
  if(!existsSync(indexFile))return null;
  let decoded;
  try{decoded=decodeURIComponent(pathname)}catch{return response({detail:'Invalid path'},400)}
  if(decoded.includes('\0')||decoded.includes('\\'))return response({detail:'Invalid path'},400);
  const relativeRequest=decoded==='/'?'index.html':decoded.replace(/^\/+/, '');
  const candidate=path.resolve(frontendDirectory,relativeRequest);
  const relative=path.relative(frontendDirectory,candidate);
  if(relative==='..'||relative.startsWith(`..${path.sep}`)||path.isAbsolute(relative))return response({detail:'Invalid path'},400);
  let file=candidate;
  try{if(!(await stat(file)).isFile())file=indexFile}catch(error){
    if(error.code!=='ENOENT'&&error.code!=='ENOTDIR')throw error;
    if(path.extname(decoded))return response({detail:'Not found'},404);
    file=indexFile;
  }
  const [frontendRoot,canonicalFile]=await Promise.all([realpath(frontendDirectory),realpath(file)]);
  const canonicalRelative=path.relative(frontendRoot,canonicalFile);
  if(canonicalRelative==='..'||canonicalRelative.startsWith(`..${path.sep}`)||path.isAbsolute(canonicalRelative))return response({detail:'Invalid path'},400);
  const contents=await readFile(canonicalFile);
  const hashed=decoded.startsWith('/assets/')&&/-[A-Za-z0-9_-]{8,}\.[^/]+$/.test(path.basename(file));
  return response(contents,200,{
    'Content-Type':staticMimeTypes[path.extname(file).toLowerCase()]||'application/octet-stream',
    'Cache-Control':hashed?'public, max-age=31536000, immutable':'no-cache'
  });
}
function localizedAction(language){
  return language==='Hindi'?'माउंट, हवा के प्रवाह और करंट की जांच के लिए तकनीशियन से निरीक्षण कराएं।':
    language==='Kannada'?'ಮೌಂಟ್, ಗಾಳಿಯ ಹರಿವು ಮತ್ತು ಕರೆಂಟ್ ಪರಿಶೀಲಿಸಲು ತಂತ್ರಜ್ಞರಿಂದ ತಪಾಸಣೆ ಮಾಡಿಸಿ.':
    'Ask a technician to inspect the mount, airflow and current draw.';
}
async function route(req,url,body){
  if(req.method==='OPTIONS')return response({},204);
  if(url.pathname==='/api/health')return response({status:'ok',mode:'simulated',transport:'polling',assets:state.assets.length,demo:state.demo});
  if(url.pathname==='/api/tts/status'&&req.method==='GET')return response({azureConfigured:azureTtsConfigured()});
  if(url.pathname==='/api/tts'&&req.method==='POST'){
    const {audio,contentType}=await synthesizeAzure(body);
    return response(audio,200,{'Content-Type':contentType,'Cache-Control':'no-store'});
  }
  if(url.pathname==='/api/assets')return response(state.assets);
  if(url.pathname==='/api/alerts')return response(state.alerts.slice(0,50));
  if(url.pathname==='/api/tickets'&&req.method==='GET')return response(state.tickets);
  if(url.pathname==='/api/contacts')return response(contacts);
  if(url.pathname==='/api/audit')return response(state.audit.slice(0,100));

  const ack=url.pathname.match(/^\/api\/alerts\/(\d+)\/acknowledge$/);
  if(ack&&req.method==='POST'){
    const alert=acknowledgeAlert(state.alerts,ack[1]);
    if(!alert)return response({detail:'Alert not found'},404);
    state.audit.unshift({time:new Date().toISOString(),event:'Alert acknowledged',asset_id:alert.asset_id,detail:alert.title});
    await persist();return response({ok:true,alert});
  }
  if(url.pathname==='/api/demo/start'&&req.method==='POST'){
    resetMotor();state.demo=true;state.step=0;state.alerts=state.alerts.filter(item=>item.asset_id!=='MOTOR_014');
    await persist();return response({ok:true,message:'Motor health demo started'});
  }
  if(url.pathname==='/api/demo/reset'&&req.method==='POST'){
    state.demo=false;state.step=0;resetMotor();state.alerts=state.alerts.filter(item=>item.asset_id!=='MOTOR_014');
    await persist();return response({ok:true,message:'Demo reset'});
  }
  if(url.pathname==='/api/tickets'&&req.method==='POST'){
    if(!ids.includes(body.asset_id))return response({detail:'Unknown machine ID'},422);
    if(typeof body.issue!=='string'||body.issue.trim().length<3||body.issue.trim().length>400)return response({detail:'Issue must contain 3 to 400 characters'},422);
    if(body.priority&&!['LOW','MEDIUM','HIGH','CRITICAL'].includes(body.priority))return response({detail:'Invalid priority'},422);
    if(body.action&&String(body.action).length>400)return response({detail:'Action must be at most 400 characters'},422);
    const ticket={id:state.next++,asset_id:body.asset_id,issue:body.issue.trim(),priority:body.priority||'MEDIUM',
      status:'OPEN',assigned_to:contacts[0].name,action:body.action||'Inspect and report findings',created_at:new Date().toISOString()};
    state.tickets.unshift(ticket);state.audit.unshift({time:ticket.created_at,event:'Maintenance request created',asset_id:ticket.asset_id,detail:ticket.issue});
    await persist();return response({...ticket,notification:'Simulated notification recorded'});
  }
  if(url.pathname==='/api/assistant/interpret'&&req.method==='POST'){
    const text=String(body.text||'').trim();
    if(!text)return response({detail:'Please enter a question'},422);
    const language=resolveMessageLanguage(text,body.language||'AUTO',body.previous_language||'English');
    const upper=text.toUpperCase();
    const match=upper.match(/MOTOR[_ -]?0?14|CONVEYOR[_ -]?0?02|PUMP[_ -]?0?06|COMPRESSOR[_ -]?0?03/);
    const spokenMotor=/\bmotor\s+(?:fourteen|14)\b|मोटर\s*(?:14|१४)/i.test(text);
    const assetId=match?match[0].replace(/[ -]/g,'_'):spokenMotor?'MOTOR_014':null;
    const contextId=body.context?.asset_id||body.context_asset;
    const contextAsset=ids.includes(contextId)?state.assets.find(item=>item.id===contextId):null;
    const unknownAsset=/\b(?:motor|pump|conveyor|compressor)\s*[_ -]?\d+\b/i.test(text)&&!assetId;
    let asset=assetId?state.assets.find(item=>item.id===assetId):isContextualFollowup(text)?contextAsset:null;
    const alertIntent=/alert|warning|advisory|critical|चेतावनी|खतरा|ಎಚ್ಚರಿಕೆ|ಅಪಾಯ/i.test(text);
    if(!asset&&alertIntent&&state.alerts.length)asset=state.assets.find(item=>item.id===state.alerts[0].asset_id);
    if(!asset){
      const greeting=/^(hi|hello|hey|नमस्ते|नमस्कार|ನಮಸ್ಕಾರ)[!.\s]*$/i.test(text);
      const key=unknownAsset?'ambiguous':greeting?'greeting':/help|सहायता|मदद|ಸಹಾಯ/i.test(text)?'help':alertIntent&&state.alerts.length===0?'no_alerts':'clarify';
      return response({response:assistantMessage(language,key),response_language:language,confirmation_required:false,context:body.context||null});
    }
    const actionIntent=/\b(?:arrange|schedule|create|log|book|maintenance|ticket|repair|service|technician|inspection request)\b|\b(?:inspect|inspection)\s+(?:it|the machine|the motor|please)|\b(?:karwao|karvao|karwa|karayein|karaye|kar do|banwao)\b|करवा(?:एं|ना)?|निरीक्षण\s*(?:कराएं|करवाएं|दर्ज)|मरम्मत|रखरखाव\s*(?:अनुरोध|कराएं)|ತಪಾಸಣೆ\s*(?:ಮಾಡಿಸಿ|ಏರ್ಪಡಿಸಿ)|ನಿರ್ವಹಣೆ|ದುರಸ್ತಿ|ತಂತ್ರಜ್ಞರನ್ನು/i.test(text);
    if(actionIntent){
      const token=`demo-${asset.id}-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
      const values={name:asset.id,asset_id:asset.id,temperature:asset.temperature.toFixed(1),vibration:asset.vibration.toFixed(2)};
      const rawAlert=body.alert_context;
      const alertContext=rawAlert&&rawAlert.asset_id===asset.id&&['ADVISORY','WARNING','CRITICAL'].includes(rawAlert.severity)?{
        id:String(rawAlert.id||''),incident_id:String(rawAlert.incident_id||rawAlert.id||'').slice(0,100),asset_id:asset.id,
        severity:rawAlert.severity,time:String(rawAlert.time||''),explanation:String(rawAlert.explanation||'').slice(0,250),
        measurements:Object.fromEntries(Object.entries(rawAlert.measurements||{}).filter(([key,value])=>/temperature|vibration|current|voltage/i.test(key)&&Number.isFinite(Number(value))).map(([key,value])=>[String(key).slice(0,40),Number(value)]))
      }:null;
      const alertSummary=alertContext?alertContextSummary(alertContext,language):'';
      const issue=`${assistantMessage(language,'ticket_issue',{name:asset.id})}${alertSummary?` ${alertSummary}`:''}`.slice(0,400);
      const alertPriority={ADVISORY:'MEDIUM',WARNING:'HIGH',CRITICAL:'CRITICAL'};
      const currentPriority=asset.status==='CRITICAL'?'CRITICAL':asset.status==='WARNING'?'HIGH':'MEDIUM';
      const rank={LOW:0,MEDIUM:1,HIGH:2,CRITICAL:3};
      const requestedPriority=alertContext?alertPriority[alertContext.severity]:currentPriority;
      const priority=rank[requestedPriority]>rank[currentPriority]?requestedPriority:currentPriority;
      pending.set(token,{asset_id:asset.id,issue,priority,action:localizedAction(language),language,
        ...(alertContext?{incident_id:alertContext.incident_id,source_alert_id:alertContext.id,alert_severity:alertContext.severity,alert_measurements:alertContext.measurements}:{})});
      return response({response:`${assistantMessage(language,'inspection_confirm',values)}${alertSummary?` ${alertSummary}`:''}`,response_language:language,confirmation_required:true,
        asset_id:asset.id,action:'ticket',target_role:'maintenance technician',confirmation_token:token,incident_context:alertContext});
    }
    const topic=followupIntent(text),statusKey={ADVISORY:'advisory',WARNING:'warning',CRITICAL:'critical'}[asset.status];
    const statusText=statusKey?assistantMessage(language,statusKey,{asset_id:asset.id}):'';
    const statusLabels={English:{NORMAL:'normal',ADVISORY:'advisory',WARNING:'warning',CRITICAL:'critical'},Hindi:{NORMAL:'सामान्य',ADVISORY:'सलाह',WARNING:'चेतावनी',CRITICAL:'गंभीर'},Kannada:{NORMAL:'ಸಾಮಾನ್ಯ',ADVISORY:'ಸಲಹೆ',WARNING:'ಎಚ್ಚರಿಕೆ',CRITICAL:'ಗಂಭೀರ'}};
    const recommendation=statusKey?assistantMessage(language,statusKey,{asset_id:asset.id}):({English:'Continue routine checks during your normal shift.',Hindi:'सामान्य पारी में नियमित जांच जारी रखें।',Kannada:'ಸಾಮಾನ್ಯ ಪಾಳಿಯಲ್ಲಿ ನಿಯಮಿತ ತಪಾಸಣೆ ಮುಂದುವರಿಸಿ.'}[language]);
    const values={name:asset.name,asset_id:asset.id,temperature:asset.temperature.toFixed(1),vibration:asset.vibration.toFixed(2),
      current:asset.current.toFixed(1),voltage:asset.voltage.toFixed(1),status:statusLabels[language][asset.status],
      status_text:statusText||assistantMessage(language,'normal',{asset_id:asset.id,temperature:asset.temperature.toFixed(1),vibration:asset.vibration.toFixed(2),current:asset.current.toFixed(1)}),
      recommendation};
    const key=topic==='health'?(asset.status==='NORMAL'?'normal':'attention'):topic;
    const reply=assistantMessage(language,key,values);
    state.audit.unshift({time:new Date().toISOString(),event:'Machine health queried',asset_id:asset.id,detail:text});
    await persist();return response({response:reply,response_language:language,confirmation_required:false,data:{asset_id:asset.id},context:{asset_id:asset.id,intent:topic,measurements:{temperature:asset.temperature,vibration:asset.vibration,current:asset.current,voltage:asset.voltage},status:asset.status}});
  }
  if(url.pathname==='/api/assistant/confirm'&&req.method==='POST'){
    const item=pending.get(body.token);
    if(!item)return response({detail:'Confirmation expired or already used'},400);
    pending.delete(body.token);
    const {language:pendingLanguage,...ticketFields}=item;
    const language=confirmationResponseLanguage(body.language,body.previous_language,pendingLanguage);
    const ticket={id:state.next++,...ticketFields,status:'OPEN',assigned_to:contacts[0].name,created_at:new Date().toISOString()};
    state.tickets.unshift(ticket);state.audit.unshift({time:ticket.created_at,event:'Voice confirmed maintenance request',asset_id:ticket.asset_id,detail:ticket.issue});
    await persist();
    return response({id:ticket.id,response:assistantMessage(language,'ticket_success',{asset_id:ticket.asset_id}),response_language:language});
  }
  if(req.method==='GET'&&!url.pathname.startsWith('/api/')&&url.pathname!=='/api'&&!url.pathname.startsWith('/ws/')){
    const frontend=await serveFrontend(url.pathname);
    if(frontend)return frontend;
  }
  return response({detail:'Not found'},404);
}

const server=http.createServer(async(req,res)=>{
  const origin=req.headers.origin||'*';
  res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');
  try{
    let body={};
    if(req.method==='POST'){
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>1_000_000)throw new Error('Request body too large')}
      body=raw?JSON.parse(raw):{};
    }
    const result=await route(req,new URL(req.url,'http://localhost'),body);
    res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8',...(result.headers||{})});
    if(Buffer.isBuffer(result.body)||result.body instanceof Uint8Array)res.end(result.body);else res.end(JSON.stringify(result.body));
  }catch(error){
    const status=error.status||(error instanceof SyntaxError?400:500);
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify({detail:error.publicMessage||(status===400?'Invalid JSON':String(error.message||error))}));
  }
});
const port=Number(process.env.PORT||8000);
server.listen(port,'0.0.0.0',()=>console.log(`VAANI Node demo API listening on http://localhost:${port}`));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
  clearInterval(timer);
  server.close(()=>persist().then(()=>process.exit(0)).catch(error=>{console.error('Unable to save state during shutdown:',error);process.exit(1)}));
});
