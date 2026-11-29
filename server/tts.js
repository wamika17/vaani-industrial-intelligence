const MAX_TTS_TEXT = 3000;
const VOICES = {
  English: {locale:'en-IN',female:'en-IN-NeerjaNeural',male:'en-IN-PrabhatNeural'},
  Hindi: {locale:'hi-IN',female:'hi-IN-SwaraNeural',male:'hi-IN-MadhurNeural'},
  Kannada: {locale:'kn-IN',female:'kn-IN-SapnaNeural',male:'kn-IN-GaganNeural'},
};

export class TtsError extends Error {
  constructor(status,message){super(message);this.status=status;this.publicMessage=message;}
}

export function validateTtsRequest(body={}){
  const language=body.language;
  if(language!=='English'&&language!=='Hindi')throw new TtsError(422,'Audio responses currently support English and Hindi. Kannada is coming soon.');
  if(typeof body.text!=='string')throw new TtsError(422,'Text is required.');
  const text=body.text.normalize('NFC').trim();
  if(!text)throw new TtsError(422,'Text is required.');
  if(text.length>MAX_TTS_TEXT)throw new TtsError(413,`Text must be ${MAX_TTS_TEXT} characters or fewer.`);
  const gender=body.gender===undefined?'female':body.gender;
  if(gender!=='female'&&gender!=='male')throw new TtsError(422,'Voice gender must be female or male.');
  return {text,language,gender,locale:VOICES[language].locale,voice:VOICES[language][gender]};
}

export function escapeXmlText(value){
  return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
}

export function buildSpeechSsml({text,locale,voice}){
  return `<speak version="1.0" xml:lang="${locale}"><voice name="${voice}" xml:lang="${locale}">${escapeXmlText(text)}</voice></speak>`;
}

export async function synthesizeAzure(body,{env=process.env,fetchImpl=fetch}={}){
  const request=validateTtsRequest(body);
  const key=String(env.AZURE_SPEECH_KEY||'').trim(),region=String(env.AZURE_SPEECH_REGION||'').trim();
  if(!key||!region)throw new TtsError(503,'Speech audio is not configured. Add AZURE_SPEECH_KEY and AZURE_SPEECH_REGION to the Node API environment.');
  if(!/^[a-z0-9-]+$/i.test(region))throw new TtsError(503,'Azure Speech region configuration is invalid.');
  let result;
  try{
    result=await fetchImpl(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,{
      method:'POST',headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml',
        'X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'VAANI'},
      body:buildSpeechSsml(request),signal:AbortSignal.timeout(20000),
    });
  }catch(error){
    if(error?.name==='TimeoutError')throw new TtsError(504,'Speech synthesis timed out. Please try again.');
    throw new TtsError(502,'Could not connect to Azure Speech. Check the service region and network, then try again.');
  }
  if(!result.ok)throw new TtsError(502,`Azure Speech could not synthesize this response (HTTP ${result.status}).`);
  const contentType=(result.headers.get('content-type')||'audio/mpeg').split(';')[0].trim();
  if(!contentType.startsWith('audio/'))throw new TtsError(502,'Azure Speech returned an unexpected response format.');
  const audio=Buffer.from(await result.arrayBuffer());
  if(!audio.length)throw new TtsError(502,'Azure Speech returned an empty audio response.');
  return {audio,contentType};
}

export function azureTtsConfigured(env=process.env){
  const key=String(env.AZURE_SPEECH_KEY||'').trim(),region=String(env.AZURE_SPEECH_REGION||'').trim();
  return Boolean(key&&region&&/^[a-z0-9-]+$/i.test(region));
}
