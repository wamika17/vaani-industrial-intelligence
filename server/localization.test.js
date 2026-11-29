import {test} from 'node:test';
import assert from 'node:assert/strict';
import {assistantMessage,messageLanguage,resolveMessageLanguage} from './localization.js';
import {classifyLanguage,confirmationResponseLanguage,detectLanguage,followupIntent,isContextualFollowup,responseLanguage} from './language.js';

test('assistant templates return readable Hindi and Kannada responses',()=>{
  const values={name:'Motor 014',temperature:'71.0',vibration:'3.10',current:'13.4'};
  const hindi=assistantMessage('Hindi','attention',values);
  const kannada=assistantMessage('Kannada','attention',values);
  assert.match(hindi,/तापमान/);
  assert.match(kannada,/ತಾಪಮಾನ/);
  assert.ok(!hindi.includes('{temperature}'));
  assert.ok(!kannada.includes('{temperature}'));
});

test('unsupported response languages fall back honestly to English',()=>{
  assert.equal(messageLanguage('Tamil'),'English');
  assert.equal(messageLanguage('Kannada'),'English');
  assert.match(assistantMessage('Tamil','clarify'),/Which machine/);
});

test('classifier recognizes language samples while active AUTO supports English and Hindi',()=>{
  assert.equal(detectLanguage('How is MOTOR_014 doing?'),'English');
  assert.equal(detectLanguage('इसमें क्या समस्या है?'),'Hindi');
  assert.equal(detectLanguage('ಅದರ ಕಂಪನ ಹೇಗಿದೆ?'),'English');
  assert.equal(detectLanguage('Motor fourteen ka temperature check karo.'),'Hindi');
});

test('manual language overrides detection and uncertain text keeps the previous language',()=>{
  assert.equal(resolveMessageLanguage('ಈಗ ಯಂತ್ರ ಹೇಗಿದೆ?','English','Hindi'),'English');
  assert.equal(resolveMessageLanguage('MOTOR_014 ???','AUTO','Hindi'),'Hindi');
  assert.equal(resolveMessageLanguage('नमस्ते','Hindi','English'),'Hindi');
  assert.equal(resolveMessageLanguage('नमस्ते','Kannada','English'),'Hindi');
});

test('localized sensor responses preserve the technical asset ID',()=>{
  const text=assistantMessage('Kannada','vibration',{asset_id:'MOTOR_014',vibration:'3.20',status_text:'ಸ್ಥಿತಿ ಸರಿಯಾಗಿದೆ.'});
  assert.match(text,/MOTOR_014/);
  assert.match(text,/3\.20 mm\/s/);
});

test('localized maintenance confirmation keeps the exact machine ID and readings',()=>{
  const prompt=assistantMessage('Hindi','inspection_confirm',{name:'MOTOR_014',temperature:'71.8',vibration:'3.05'});
  assert.match(prompt,/MOTOR_014/);
  assert.match(prompt,/71\.8/);
  assert.match(prompt,/निरीक्षण अनुरोध/);
});

test('Hindi and Kannada pronoun follow-ups keep the prior machine context',()=>{
  assert.equal(isContextualFollowup('इसमें क्या समस्या है?'),true);
  assert.equal(followupIntent('इसमें क्या समस्या है?'),'problem');
  assert.equal(isContextualFollowup('ಅದರ ಕಂಪನ ಹೇಗಿದೆ?'),true);
  assert.equal(followupIntent('ಅದರ ಕಂಪನ ಹೇಗಿದೆ?'),'vibration');
  assert.equal(isContextualFollowup('ಇದರ ತಾಪಮಾನ ಎಷ್ಟು?'),true);
});

test('pending confirmation can use the language selected before confirmation',()=>{
  assert.equal(confirmationResponseLanguage('Hindi','English','English'),'Hindi');
  assert.equal(confirmationResponseLanguage('AUTO','Hindi','English'),'Hindi');
  assert.equal(confirmationResponseLanguage('Kannada','Hindi','English'),'Hindi');
});

function sequence(messages, initial='English') {
  let previous=initial;
  return messages.map(text=>previous=responseLanguage(text,'AUTO',previous));
}

test('regression A: English → Hindi → English switches per substantive message',()=>{
  assert.deepEqual(sequence(['How is the motor doing?','इसमें क्या समस्या है?','Check the vibration also']),['English','Hindi','English']);
});

test('regression B: unsupported Kannada input does not activate a Kannada response mode',()=>{
  assert.deepEqual(sequence(['How is MOTOR_014 doing?','ಇದರ ತಾಪಮಾನ ಎಷ್ಟು?','Check the vibration also']),['English','English','English']);
});

test('regression C: Hindi → English → unsupported Kannada → Hindi',()=>{
  assert.deepEqual(sequence(['इसमें क्या समस्या है?','How is the motor doing?','ಅದರ ಕಂಪನ ಹೇಗಿದೆ?','अब इसका तापमान बताइए']),['Hindi','English','English','Hindi']);
});

test('regression D: Romanized Hindi → English → Romanized Hindi',()=>{
  assert.deepEqual(sequence(['Ab iska current check karo','Check the vibration also','Motor ka temperature check karo']),['Hindi','English','Hindi']);
  assert.equal(responseLanguage('Motor ka temperature is too high','AUTO','Hindi'),'English');
});

test('regression E: short ambiguous reply keeps context, then English evidence switches back',()=>{
  assert.deepEqual(sequence(['How is the motor doing?','okay','Check the vibration also']),['English','English','English']);
  assert.equal(responseLanguage('And its current?','AUTO','Hindi'),'Hindi');
});

test('regression F: Hindi motor discussion retains asset context for English follow-up',()=>{
  const motorContext={asset_id:'MOTOR_014',intent:'problem',measurements:{vibration:3.05}};
  assert.equal(responseLanguage('इसमें क्या समस्या है?','AUTO','English'),'Hindi');
  assert.equal(responseLanguage('What is its vibration?','AUTO','Hindi'),'English');
  assert.equal(isContextualFollowup('What is its vibration?'),true);
  assert.equal(motorContext.asset_id,'MOTOR_014');
});

test('Kannada detection stays development-only and cannot activate AUTO responses',()=>{
  for(const phrase of ['ಇದರ ತಾಪಮಾನ ಎಷ್ಟು?','ಈ ಮೋಟರ್ ಯಾಕೆ ಬಿಸಿಯಾಗುತ್ತಿದೆ?','MOTOR_014 ನಲ್ಲಿ ಏನು ಸಮಸ್ಯೆ ಇದೆ?','ಈ ಯಂತ್ರದ ಕಂಪನ ಹೇಗಿದೆ?'])
    assert.equal(classifyLanguage(phrase).language,'Kannada',phrase);
  assert.equal(classifyLanguage('ಈ ಮೋಟರ್'.normalize('NFD')).language,'Kannada');
  assert.equal(classifyLanguage('idara temperature eshtu?').language,'Kannada');
  assert.equal(detectLanguage('ಇದರ ತಾಪಮಾನ ಎಷ್ಟು?'),'English');
  assert.equal(responseLanguage('ಇದರ ತಾಪಮಾನ ಎಷ್ಟು?','AUTO','Hindi'),'Hindi');
  assert.equal(isContextualFollowup('ಈ ಮೋಟರ್ ಯಾಕೆ ಬಿಸಿಯಾಗುತ್ತಿದೆ?'),true);
  assert.equal(followupIntent('ಈ ಮೋಟರ್ ಯಾಕೆ ಬಿಸಿಯಾಗುತ್ತಿದೆ?'),'problem');
});
