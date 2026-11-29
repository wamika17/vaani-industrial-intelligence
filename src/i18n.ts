export type VoiceLanguage='English'|'Hindi'|'Kannada'|'Tamil'|'Telugu';
export const KANNADA_TEST_SENTENCE='ನಮಸ್ಕಾರ! ನಾನು ವಾಣಿ. ನಿಮ್ಮ ಯಂತ್ರದ ಆರೋಗ್ಯವನ್ನು ಪರಿಶೀಲಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.';
const locales:Record<VoiceLanguage,string>={English:'en-IN',Hindi:'hi-IN',Kannada:'kn-IN',Tamil:'ta-IN',Telugu:'te-IN'};
const copy={
  English:{confirmEyebrow:'PLEASE CONFIRM',confirmTitle:'Ready to take action?',cancel:'Not now',confirm:'Confirm action',waiting:'Waiting for your confirmation before creating a ticket.',ticketSaved:'Your maintenance request has been logged. The workshop technician has been notified in this demo.',voiceUnsupported:'Voice recognition is not available in this browser. You can type your question below, or try a supported browser with microphone permission enabled.',micDenied:'Microphone access was unavailable. You can type instead.',speechUnsupported:'Spoken replies are not available in this browser. The written reply is shown above.',speechVoiceMissing:'No matching English voice is installed; the written reply is shown above.',speechLanguageMissing:'No matching voice is installed for this language; the written reply is shown above.',speechPlaybackFailed:'Audio playback failed. The written reply is still available.',kannadaAudioUnavailable:'Kannada audio is unavailable here. Install a Kannada browser voice or configure Azure Speech on the Node API. The written reply is shown above.',kannadaPlanned:'Kannada is coming soon; VAANI currently supports English and Hindi responses.',recognitionLanguageUnsupported:'This browser does not support speech recognition in the selected language. Please use the text box or choose another language.',englishReplyOnly:'Tamil and Telugu recognition depends on browser support. VAANI replies in English for these languages; choose English or Hindi for localized replies.'},
  Hindi:{confirmEyebrow:'कृपया पुष्टि करें',confirmTitle:'क्या मैं यह कार्रवाई करूं?',cancel:'अभी नहीं',confirm:'कार्रवाई की पुष्टि करें',waiting:'अनुरोध दर्ज करने से पहले आपकी पुष्टि की प्रतीक्षा है।',ticketSaved:'रखरखाव अनुरोध दर्ज हो गया है। इस डेमो में कार्यशाला तकनीशियन को सूचना दी गई है।',voiceUnsupported:'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। नीचे अपना सवाल लिखें या माइक्रोफ़ोन अनुमति के साथ समर्थित ब्राउज़र आज़माएं।',micDenied:'माइक्रोफ़ोन अनुमति नहीं मिली। आप सवाल लिख सकते हैं।',speechUnsupported:'इस ब्राउज़र में बोलकर जवाब देना उपलब्ध नहीं है। लिखित जवाब ऊपर दिख रहा है।',speechVoiceMissing:'इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है। जवाब लिखित रूप में दिखाया गया है।',speechLanguageMissing:'इस भाषा की आवाज़ उपलब्ध नहीं है। जवाब लिखित रूप में दिखाया गया है।',speechPlaybackFailed:'ऑडियो नहीं चल पाया। लिखित जवाब अभी भी उपलब्ध है।',kannadaAudioUnavailable:'कन्नड़ ऑडियो यहां उपलब्ध नहीं है। कन्नड़ ब्राउज़र वॉइस इंस्टॉल करें या Node API में Azure Speech कॉन्फ़िगर करें। लिखित जवाब ऊपर है।',kannadaPlanned:'कन्नड़ भाषा जल्द उपलब्ध होगी। अभी VAANI अंग्रेज़ी और हिंदी में जवाब देता है।',recognitionLanguageUnsupported:'यह ब्राउज़र चुनी हुई भाषा की आवाज़ पहचान का समर्थन नहीं करता। कृपया सवाल टाइप करें या दूसरी भाषा चुनें।',englishReplyOnly:'तमिल और तेलुगु में आवाज़ पहचान ब्राउज़र पर निर्भर है। VAANI के जवाब अभी इन भाषाओं के लिए अंग्रेज़ी में हैं। स्थानीय जवाब के लिए अंग्रेज़ी या हिंदी चुनें।'},
  Kannada:{confirmEyebrow:'ದಯವಿಟ್ಟು ದೃಢೀಕರಿಸಿ',confirmTitle:'ಈ ಕ್ರಮ ಕೈಗೊಳ್ಳಬಹುದೇ?',cancel:'ಈಗ ಬೇಡ',confirm:'ಕ್ರಮವನ್ನು ದೃಢೀಕರಿಸಿ',waiting:'ವಿನಂತಿ ದಾಖಲಿಸುವ ಮೊದಲು ನಿಮ್ಮ ದೃಢೀಕರಣಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದ್ದೇನೆ.',ticketSaved:'ನಿರ್ವಹಣಾ ವಿನಂತಿ ದಾಖಲಾಗಿದೆ. ಈ ಡೆಮೋದಲ್ಲಿ ಕಾರ್ಯಾಗಾರದ ತಂತ್ರಜ್ಞರಿಗೆ ತಿಳಿಸಲಾಗಿದೆ.',voiceUnsupported:'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿಯಿರುವ ಬೆಂಬಲಿತ ಬ್ರೌಸರ್ ಬಳಸಿ.',micDenied:'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಲಭ್ಯವಾಗಲಿಲ್ಲ. ನೀವು ಟೈಪ್ ಮಾಡಬಹುದು.',speechUnsupported:'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮಾತಿನ ಉತ್ತರ ಲಭ್ಯವಿಲ್ಲ. ಲಿಖಿತ ಉತ್ತರವನ್ನು ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ.',speechVoiceMissing:'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಉತ್ತರವನ್ನು ಲಿಖಿತವಾಗಿ ತೋರಿಸಲಾಗಿದೆ.',speechLanguageMissing:'ಈ ಭಾಷೆಯ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಉತ್ತರವನ್ನು ಲಿಖಿತವಾಗಿ ತೋರಿಸಲಾಗಿದೆ.',speechPlaybackFailed:'ಆಡಿಯೋ ಪ್ಲೇ ಆಗಲಿಲ್ಲ. ಲಿಖಿತ ಉತ್ತರ ಇನ್ನೂ ಲಭ್ಯವಿದೆ.',kannadaAudioUnavailable:'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಇಲ್ಲ ಮತ್ತು Azure Speech ಸಿದ್ಧವಾಗಿಲ್ಲ. ಕನ್ನಡ ಬ್ರೌಸರ್ ಧ್ವನಿ ಬಳಸಿ ಅಥವಾ Node API ಯಲ್ಲಿ Azure Speech ಅನ್ನು ಸಂರಚಿಸಿ. ಲಿಖಿತ ಉತ್ತರವನ್ನು ಮೇಲೆ ತೋರಿಸಲಾಗಿದೆ.',kannadaPlanned:'ಕನ್ನಡ ಭಾಷೆ ಶೀಘ್ರದಲ್ಲೇ ಲಭ್ಯವಾಗಲಿದೆ. ಈಗ VAANI ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಉತ್ತರಿಸುತ್ತದೆ.',recognitionLanguageUnsupported:'ಈ ಬ್ರೌಸರ್ ಆಯ್ಕೆ ಮಾಡಿದ ಭಾಷೆಯಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆಯನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಬೇರೆ ಭಾಷೆಯನ್ನು ಆರಿಸಿ.',englishReplyOnly:'ತಮಿಳು ಮತ್ತು ತೆಲುಗು ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬ್ರೌಸರ್ ಬೆಂಬಲವನ್ನು ಅವಲಂಬಿಸಿದೆ. ಈ ಭಾಷೆಗಳಿಗೆ VAANI ಉತ್ತರಗಳು ಈಗ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿವೆ. ಸ್ಥಳೀಯ ಉತ್ತರಗಳಿಗಾಗಿ ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿ ಆಯ್ಕೆಮಾಡಿ.'}
} as const;

export function speechLocale(language:string){return locales[language as VoiceLanguage]||locales.English}
export function voiceCopy(language:string,key:keyof typeof copy.English|'error'){
  if(key==='error')return language==='Hindi'?'यह अनुरोध पूरा नहीं हो पाया। कृपया फिर से कोशिश करें।':language==='Kannada'?'ಆ ವಿನಂತಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಲು ಆಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.':'I could not complete that request. Please try again.';
  const selected=language as keyof typeof copy;return (copy[selected]||copy.English)[key]
}

export function findSpeechVoice(language:string,voices:SpeechSynthesisVoice[]){
  const locale=speechLocale(language).toLowerCase(),base=locale.split('-')[0];
  const normalized=(voice:SpeechSynthesisVoice)=>voice.lang.trim().toLowerCase();
  return voices.find(voice=>normalized(voice)===locale)||voices.find(voice=>normalized(voice)===base||normalized(voice).startsWith(base+'-'))||
    (language==='English'?voices.find(voice=>normalized(voice).startsWith('en-')):undefined);
}

export function speechVoiceStatus(language:string,azureConfigured=false){
  if(language==='Kannada')return voiceCopy(language,'kannadaPlanned');
  const credentialNote=azureConfigured?'':' Azure Speech: Key not set; browser speech remains available when supported.';
  if('speechSynthesis'in window){
    const voice=findSpeechVoice(language,window.speechSynthesis.getVoices());
    if(voice)return `Browser voice available: ${voice.name} (${voice.lang}).${credentialNote}`;
  }
  if(azureConfigured&&['English','Hindi','Kannada'].includes(language))return `Azure Speech is configured for ${language}.`;
  if(language==='Kannada')return voiceCopy(language,'kannadaAudioUnavailable');
  if(language==='English')return `No English speech voice is currently available. Written replies remain available.${credentialNote}`;
  return `${voiceCopy(language,'speechVoiceMissing')}${credentialNote}`;
}

export type SpeechCallbacks={onSpeaking?:(active:boolean)=>void;onLoading?:(active:boolean)=>void;onError?:(message:string)=>void};
let speechGeneration=0,activeAudio:HTMLAudioElement|null=null,activeObjectUrl:string|null=null;

function releaseAudio(){
  if(activeAudio){activeAudio.onplaying=null;activeAudio.onended=null;activeAudio.onerror=null;activeAudio.pause();activeAudio.removeAttribute('src');activeAudio.load();activeAudio=null}
  if(activeObjectUrl){URL.revokeObjectURL(activeObjectUrl);activeObjectUrl=null}
}

export function cancelSpeech(callbacks:SpeechCallbacks={}){
  speechGeneration++;
  if('speechSynthesis'in window)window.speechSynthesis.cancel();
  releaseAudio();callbacks.onLoading?.(false);callbacks.onSpeaking?.(false);
}

function loadVoices(language:string):Promise<SpeechSynthesisVoice[]>{
  if(!('speechSynthesis'in window))return Promise.resolve([]);
  const synth=window.speechSynthesis;let voices=synth.getVoices();
  if(findSpeechVoice(language,voices))return Promise.resolve(voices);
  return Promise.race([new Promise<SpeechSynthesisVoice[]>(resolve=>synth.addEventListener('voiceschanged',()=>resolve(synth.getVoices()),{once:true})),
    new Promise<SpeechSynthesisVoice[]>(resolve=>window.setTimeout(()=>resolve(synth.getVoices()),700))]);
}

async function playAzure(text:string,language:string,generation:number,callbacks:SpeechCallbacks){
  const response=await fetch('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,language})});
  if(!response.ok){let detail='';try{detail=(await response.json()).detail||''}catch{};throw new Error(detail||`Speech service error (${response.status}).`)}
  const blob=await response.blob();
  if(!blob.size)throw new Error('Speech service returned an empty audio file.');
  if(generation!==speechGeneration)return null;
  activeObjectUrl=URL.createObjectURL(blob);activeAudio=new Audio(activeObjectUrl);
  const audio=activeAudio,url=activeObjectUrl;
  const cleanup=()=>{if(activeAudio===audio){activeAudio=null;activeObjectUrl=null}URL.revokeObjectURL(url);callbacks.onSpeaking?.(false);callbacks.onLoading?.(false)};
  audio.onplaying=()=>{if(generation===speechGeneration){callbacks.onLoading?.(false);callbacks.onSpeaking?.(true)}};
  audio.onended=cleanup;audio.onerror=()=>{cleanup();callbacks.onError?.(voiceCopy(language,'speechPlaybackFailed'))};
  await audio.play();
  return null;
}

export async function speakReply(text:string,language:string,callbacks:SpeechCallbacks={}):Promise<string|null>{
  cancelSpeech(callbacks);const generation=speechGeneration;callbacks.onLoading?.(true);
  if(language==='Kannada'){callbacks.onLoading?.(false);const notice=voiceCopy('English','kannadaPlanned');callbacks.onError?.(notice);return notice}
  const fallbackOnly=language==='Tamil'||language==='Telugu',spokenLanguage=fallbackOnly?'English':language;
  const locale=speechLocale(spokenLanguage);
  try{
    const voices=await loadVoices(spokenLanguage);
    if(generation!==speechGeneration)return null;
    const voice=findSpeechVoice(spokenLanguage,voices);
    if(voice&&typeof SpeechSynthesisUtterance!=='undefined'){
      const utterance=new SpeechSynthesisUtterance(text);utterance.lang=spokenLanguage==='English'&&voice.lang?voice.lang:locale;utterance.voice=voice;
      utterance.onstart=()=>{if(generation===speechGeneration){callbacks.onLoading?.(false);callbacks.onSpeaking?.(true)}};
      utterance.onend=()=>{if(generation===speechGeneration){callbacks.onSpeaking?.(false);callbacks.onLoading?.(false)}};
      utterance.onerror=()=>{if(generation===speechGeneration){callbacks.onSpeaking?.(false);callbacks.onLoading?.(false);callbacks.onError?.(voiceCopy(language,'speechPlaybackFailed'))}};
      window.speechSynthesis.speak(utterance);
      return fallbackOnly?voiceCopy(language,'englishReplyOnly'):null;
    }
    if(['English','Hindi','Kannada'].includes(spokenLanguage)){
      try{
        const notice=await playAzure(text,spokenLanguage,generation,callbacks);
        return fallbackOnly?voiceCopy(language,'englishReplyOnly'):notice;
      }catch(error){
        if(generation!==speechGeneration)return null;
        const detail=error instanceof Error?error.message:'';
        const unavailable=detail.includes('not configured')||detail.includes('AZURE_SPEECH_')||/\bnot found\b/i.test(detail);
        const notice=spokenLanguage==='Kannada'&&unavailable?voiceCopy(language,'kannadaAudioUnavailable'):detail||voiceCopy(language,'speechPlaybackFailed');
        callbacks.onLoading?.(false);callbacks.onSpeaking?.(false);callbacks.onError?.(notice);return notice;
      }
    }
    callbacks.onLoading?.(false);return voiceCopy(language,'speechVoiceMissing');
  }catch{
    callbacks.onLoading?.(false);callbacks.onSpeaking?.(false);const notice=voiceCopy(language,'speechPlaybackFailed');callbacks.onError?.(notice);return notice;
  }
}
