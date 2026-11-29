import test from 'node:test';
import assert from 'node:assert/strict';
import {acknowledgeAlert,advanceIncident,alertAnnouncement,alertContextSummary,alertInspectionCommand,browserNotificationContent,calculateSeverity,claimAlertIds,collectNewAlerts,notificationPermissionState} from '../shared/alerting.js';

test('sensor rules detect a combined advisory and single-sensor abnormalities',()=>{
  assert.equal(calculateSeverity({temperature:72,vibration:3.2,current:14}),'ADVISORY');
  assert.equal(calculateSeverity({temperature:64,vibration:5.7,current:12}),'WARNING');
  assert.equal(calculateSeverity({temperature:64,vibration:2,current:19}),'ADVISORY');
});

test('new incidents announce once and severity escalation creates one new event',()=>{
  const asset={id:'MOTOR_014'};let incidents={};
  let result=advanceIncident(incidents,asset,'ADVISORY','2026-11-29T00:00:00.000Z');
  assert.equal(result.event,null);incidents=result.incidents;
  result=advanceIncident(incidents,asset,'ADVISORY','2026-11-29T00:00:02.500Z');
  assert.equal(result.event.type,'new');incidents=result.incidents;
  result=advanceIncident(incidents,asset,'WARNING','2026-11-29T00:00:05.000Z');
  assert.equal(result.event,null);incidents=result.incidents;
  result=advanceIncident(incidents,asset,'WARNING','2026-11-29T00:00:07.500Z');
  assert.equal(result.event.type,'escalation');assert.equal(result.event.previous_severity,'ADVISORY');incidents=result.incidents;
  result=advanceIncident(incidents,asset,'WARNING','2026-11-29T00:00:10.000Z');
  assert.equal(result.event,null);
});

test('normal readings close an incident so a later deterioration starts a new one',()=>{
  const asset={id:'PUMP_006'};
  let result=advanceIncident({},asset,'WARNING','2026-11-29T00:00:00.000Z');
  result=advanceIncident(result.incidents,asset,'WARNING','2026-11-29T00:00:02.500Z');
  result=advanceIncident(result.incidents,asset,'NORMAL','2026-11-29T00:00:05.000Z');
  assert.equal(result.incidents.PUMP_006.active,true,'one normal sample should not close an incident');
  result=advanceIncident(result.incidents,asset,'NORMAL','2026-11-29T00:00:07.500Z');
  assert.equal(result.incidents.PUMP_006.active,false);
  result=advanceIncident(result.incidents,asset,'ADVISORY','2026-11-29T00:00:10.000Z');
  result=advanceIncident(result.incidents,asset,'ADVISORY','2026-11-29T00:00:12.500Z');
  assert.equal(result.event.type,'new');
});

test('frontend alert polling deduplicates ids across repeated snapshots',()=>{
  const seen=new Set(),alerts=[{id:1},{id:2}];
  assert.deepEqual(collectNewAlerts(alerts,seen),alerts);
  assert.deepEqual(collectNewAlerts(alerts,seen),[]);
  assert.deepEqual(collectNewAlerts([{id:2},{id:3}],seen),[{id:3}]);
});

test('session alert claims prevent rerenders from repeating voice or browser notification side effects',()=>{
  const claimed=new Set(),alerts=[{id:24}];
  assert.deepEqual(claimAlertIds(alerts,claimed),alerts);
  assert.deepEqual(claimAlertIds(alerts,claimed),[]);
});

test('acknowledgement updates a matching alert and ignores an unknown id',()=>{
  const alerts=[{id:11,acknowledged:false}];
  assert.equal(acknowledgeAlert(alerts,11),alerts[0]);
  assert.equal(alerts[0].acknowledged,true);
  assert.equal(acknowledgeAlert(alerts,12),null);
});

test('alert announcements use the selected language and preserve machine id',()=>{
  const alert={asset_id:'MOTOR_014',severity:'WARNING'};
  assert.match(alertAnnouncement(alert,'English'),/Warning.*MOTOR_014/);
  assert.match(alertAnnouncement(alert,'Hindi'),/चेतावनी.*MOTOR_014/);
});

test('notification permission state never requests permission automatically',()=>{
  assert.deepEqual(notificationPermissionState('default'),{canNotify:false,canRequest:true,blocked:false,disabled:false});
  assert.equal(notificationPermissionState('granted').canNotify,true);
  assert.equal(notificationPermissionState('denied').blocked,true);
  assert.equal(notificationPermissionState('denied').canRequest,false);
  assert.equal(notificationPermissionState('default',false).disabled,true);
  assert.equal(notificationPermissionState('granted',true,false).canNotify,false);
});

test('browser notification content includes the recommended action and incident dedupe tag',()=>{
  const content=browserNotificationContent({id:7,incident_id:'MOTOR_014-1',asset_id:'MOTOR_014',asset_name:'Motor 014',severity:'ADVISORY',time:'',title:'',explanation:'Temperature and vibration are rising.',action:'Inspect the mount.'});
  assert.equal(content.title,'Motor 014 · ADVISORY');
  assert.match(content.body,/Inspect the mount/);
  assert.equal(content.tag,'MOTOR_014-1-ADVISORY');
});

test('alert inspection command preserves machine, incident and alert measurements in English and Hindi',()=>{
  const alert={id:44,incident_id:'MOTOR_014-abc',asset_id:'MOTOR_014',severity:'WARNING',time:'2026-11-29T00:00:00Z',explanation:'Temperature and vibration rose together.',action:'Inspect the mount.',measurements:{'Temperature (°C)':85.7,'Vibration (mm/s)':4.76,'Current (A)':15.1}};
  const english=alertInspectionCommand(alert,'English'),hindi=alertInspectionCommand(alert,'Hindi');
  for(const text of [english,hindi])for(const term of ['MOTOR_014','MOTOR_014-abc','85.7','4.76','15.1'])assert.ok(text.includes(term),`${term} missing from ${text}`);
  assert.match(alertContextSummary(alert,'English'),/WARNING alert/);
  assert.match(alertContextSummary(alert,'Hindi'),/चेतावनी|WARNING/);
});
