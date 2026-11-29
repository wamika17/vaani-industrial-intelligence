import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSpeechSsml,synthesizeAzure,TtsError,validateTtsRequest} from './tts.js';

test('English and Hindi Azure voices remain available while Kannada is gated',()=>{
  assert.equal(validateTtsRequest({text:'hello',language:'English'}).voice,'en-IN-NeerjaNeural');
  assert.equal(validateTtsRequest({text:'नमस्ते',language:'Hindi',gender:'male'}).voice,'hi-IN-MadhurNeural');
  assert.throws(()=>validateTtsRequest({text:'ನಮಸ್ಕಾರ',language:'Kannada'}),error=>error instanceof TtsError&&error.status===422);
});

test('TTS input validates language, voice and maximum text length',()=>{
  assert.throws(()=>validateTtsRequest({text:'hello',language:'Tamil'}),error=>error instanceof TtsError&&error.status===422);
  assert.throws(()=>validateTtsRequest({text:'x'.repeat(3001),language:'English'}),error=>error instanceof TtsError&&error.status===413);
  assert.throws(()=>validateTtsRequest({text:'hi',language:'Hindi',gender:'other'}),error=>error instanceof TtsError&&error.status===422);
});

test('SSML safely escapes text and keeps the Hindi voice and locale fixed',()=>{
  const request=validateTtsRequest({text:'A&B <motor> "test"',language:'Hindi'});
  assert.equal(buildSpeechSsml(request),'<speak version="1.0" xml:lang="hi-IN"><voice name="hi-IN-SwaraNeural" xml:lang="hi-IN">A&amp;B &lt;motor&gt; &quot;test&quot;</voice></speak>');
});

test('Azure synthesis returns audio bytes and keeps the credential server-side',async()=>{
  let request;
  const key='test-secret-key';
  const result=await synthesizeAzure({text:'नमस्ते',language:'Hindi'},{env:{AZURE_SPEECH_KEY:key,AZURE_SPEECH_REGION:'westus2'},fetchImpl:async(url,options)=>{
    request={url,options};return new Response(Buffer.from([1,2,3]),{status:200,headers:{'Content-Type':'audio/mpeg'}});
  }});
  assert.equal(request.url,'https://westus2.tts.speech.microsoft.com/cognitiveservices/v1');
  assert.equal(request.options.headers['Ocp-Apim-Subscription-Key'],key);
  assert.match(request.options.body,/hi-IN-SwaraNeural/);
  assert.deepEqual([...result.audio],[1,2,3]);
  assert.equal(result.contentType,'audio/mpeg');
  assert.ok(!JSON.stringify(result).includes(key));
});

test('Missing Azure credentials produce an explicit optional-service response',async()=>{
  await assert.rejects(synthesizeAzure({text:'नमस्ते',language:'Hindi'},{env:{}}),error=>error instanceof TtsError&&error.status===503&&error.publicMessage.includes('AZURE_SPEECH_KEY'));
});
