const severityRank={NORMAL:0,ADVISORY:1,WARNING:2,CRITICAL:3};

export function calculateSeverity(asset){
  const {temperature=0,vibration=0,current=0}=asset;
  if(temperature>94||vibration>7||current>24)return 'CRITICAL';
  if(temperature>83||vibration>5.5||current>21)return 'WARNING';
  if((temperature>70&&vibration>3&&current>13)||temperature>75||vibration>3.6||current>18)return 'ADVISORY';
  return 'NORMAL';
}

export function advanceIncident(incidents,asset,severity,time=new Date().toISOString()){
  const current=incidents[asset.id];
  if(severity==='NORMAL'){
    if(current?.active){
      const normalCount=current.candidate_severity==='NORMAL'?(current.candidate_count||0)+1:1;
      if(normalCount<2)return {incidents:{...incidents,[asset.id]:{...current,candidate_severity:'NORMAL',candidate_count:normalCount}},event:null};
      return {incidents:{...incidents,[asset.id]:{...current,active:false,candidate_severity:null,candidate_count:0,resolved_at:time}},event:null};
    }
    if(current?.candidate_severity)return {incidents:{...incidents,[asset.id]:{...current,candidate_severity:null,candidate_count:0}},event:null};
    return {incidents,event:null};
  }
  if(!current?.active){
    const candidateCount=current?.candidate_severity===severity?(current.candidate_count||0)+1:1;
    if(candidateCount<2)return {incidents:{...incidents,[asset.id]:{...(current||{}),active:false,candidate_severity:severity,candidate_count:candidateCount}},event:null};
    const incident={id:`${asset.id}-${Date.parse(time)}`,active:true,started_at:time,highest_severity:severity,candidate_severity:null,candidate_count:0};
    return {incidents:{...incidents,[asset.id]:incident},event:{type:'new',incident_id:incident.id,previous_severity:'NORMAL'}};
  }
  if(severityRank[severity]>severityRank[current.highest_severity]){
    const candidateCount=current.candidate_severity===severity?(current.candidate_count||0)+1:1;
    if(candidateCount<2)return {incidents:{...incidents,[asset.id]:{...current,candidate_severity:severity,candidate_count:candidateCount}},event:null};
    const incident={...current,highest_severity:severity};
    incident.candidate_severity=null;incident.candidate_count=0;
    return {incidents:{...incidents,[asset.id]:incident},event:{type:'escalation',incident_id:incident.id,previous_severity:current.highest_severity}};
  }
  if(current.candidate_severity)return {incidents:{...incidents,[asset.id]:{...current,candidate_severity:null,candidate_count:0}},event:null};
  return {incidents,event:null};
}

export function collectNewAlerts(alerts,seenIds){
  const fresh=[];
  for(const alert of alerts){
    const id=String(alert.id);
    if(!seenIds.has(id)){seenIds.add(id);fresh.push(alert)}
  }
  return fresh;
}

export function claimAlertIds(alerts,claimedIds){
  const claimed=[];
  for(const alert of alerts){
    const id=String(alert.id);
    if(!claimedIds.has(id)){claimedIds.add(id);claimed.push(alert)}
  }
  return claimed;
}

export function acknowledgeAlert(alerts,id){
  const alert=alerts.find(item=>String(item.id)===String(id));
  if(!alert)return null;
  alert.acknowledged=true;
  return alert;
}

export function alertAnnouncement(alert,language='English'){
  const id=alert.asset_id||'the machine';
  if(language==='Hindi'){
    if(alert.severity==='CRITICAL')return `गंभीर चेतावनी। ${id} की स्थिति गंभीर है। मशीन को सुरक्षित रूप से रोकें और दोबारा चलाने से पहले तकनीशियन से जाँच कराएँ।`;
    if(alert.severity==='WARNING')return `चेतावनी। ${id} की स्थिति बिगड़कर चेतावनी स्तर पर पहुँच गई है। कृपया जल्द निरीक्षण की व्यवस्था करें।`;
    return `ध्यान दें। ${id} का तापमान और कंपन बढ़ रहे हैं। अगले विराम में मोटर माउंट और हवा के प्रवाह की जाँच कराएँ।`;
  }
  if(alert.severity==='CRITICAL')return `Critical alert. ${id} has reached a critical condition. Stop the machine when safe and ask a technician to inspect it before restarting.`;
  if(alert.severity==='WARNING')return `Warning. ${id} has escalated to a warning condition. Please arrange an inspection soon.`;
  return `Attention. ${id} is showing an unusual increase in temperature and vibration. An inspection is recommended.`;
}

export function notificationPermissionState(permission,enabled=true,supported=true){
  if(!enabled)return {canNotify:false,canRequest:false,blocked:false,disabled:true};
  if(!supported)return {canNotify:false,canRequest:false,blocked:false,disabled:false};
  if(permission==='granted')return {canNotify:true,canRequest:false,blocked:false,disabled:false};
  if(permission==='denied')return {canNotify:false,canRequest:false,blocked:true,disabled:false};
  return {canNotify:false,canRequest:true,blocked:false,disabled:false};
}

export function browserNotificationContent(alert){
  const id=alert.asset_id||'Machine';
  return {
    title:`${alert.asset_name||id} · ${alert.severity}`,
    body:`${alert.explanation||'An abnormal machine condition was detected.'} Recommended action: ${alert.action||'Inspect the equipment.'}`,
    tag:`${alert.incident_id||id}-${alert.severity}`,
  };
}

export function alertInspectionCommand(alert,language='English'){
  const id=alert.asset_id||'MOTOR_014';
  const readings=Object.entries(alert.measurements||{}).filter(([,value])=>Number.isFinite(Number(value))).map(([label,value])=>`${label}: ${value}`).join(', ');
  const details=[alert.explanation,readings].filter(Boolean).join(' Measurements: ');
  if(language==='Hindi')return `${id} के लिए inspection arrange करें। ${alert.severity||'ADVISORY'} alert (${alert.incident_id||alert.id||'new incident'}) के बाद जाँच करें। Alert विवरण: ${details}`;
  return `Arrange an inspection for ${id} based on its ${alert.severity||'ADVISORY'} alert (${alert.incident_id||alert.id||'new incident'}). Alert details: ${details}`;
}

export function alertContextSummary(context,language='English'){
  if(!context)return '';
  const readings=Object.entries(context.measurements||{}).filter(([,value])=>Number.isFinite(Number(value))).map(([label,value])=>`${label}: ${value}`).join(', ');
  const id=context.incident_id||context.id||'the incident';
  const when=context.time?` at ${context.time}`:'';
  const level=context.severity||'ADVISORY';
  if(language==='Hindi')return `यह अनुरोध incident ${id} के ${level} alert से जुड़ा है${when}। Alert के समय के माप: ${readings||context.explanation||'मशीन में असामान्य बदलाव दर्ज हुआ।'}`;
  return `This inspection is linked to incident ${id}, a ${level} alert${when}. Readings when the alert was recorded: ${readings||context.explanation||'An abnormal machine change was recorded.'}`;
}
