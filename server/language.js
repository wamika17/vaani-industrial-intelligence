const SUPPORTED = new Set(['English', 'Hindi']);

const englishWords = new Set('a an the and or but is are was were be been being do does did have has had how what when where why which who me my your its it this that these those about also too very high low normal doing running going check explain tell show please could would should can will current temperature vibration voltage problem issue reading readings machine motor asset alert warning recommend'.split(' '));
const hindiWords = new Set('ka ki ke ko karo kar karna karvao karwao karayein hai hain ho kya kyun kyon mein mai mujhe mera meri mere iska iski iske ab batao bataiye dikhao dikhayein theek thik zyada jyada kam accha achha kitna kitni kaisa kaisi kaisa checkkaro'.split(' '));
const romanKannadaWords = new Set('idu idara idannu idaralli ee eega yake yaake yeke hege eshtu enu yenu yavudu yava tumba jaasti jasthi kadime bisi bisiyagide ide illa aagide agide maadi madi maadu beku beda heli nodi samasya'.split(' '));
const ambiguousShort = /^(?:yes|yeah|yep|yup|okay|ok|no|nope|what about that|and its current|and the current|that one|sure)[?.!\s]*$/i;

export function classifyLanguage(text) {
  const value = String(text || '').normalize('NFC').trim();
  const hindiChars = (value.match(/[\u0900-\u097f]/g) || []).length;
  const kannadaChars = (value.match(/[\u0c80-\u0cff]/g) || []).length;
  if (hindiChars || kannadaChars) {
    if (hindiChars && kannadaChars && Math.abs(hindiChars - kannadaChars) < 2)
      return {language: null, confidence: 0, reason: 'mixed-scripts'};
    return {language: kannadaChars > hindiChars ? 'Kannada' : 'Hindi', confidence: 1, reason: 'script'};
  }

  const lower = value.toLowerCase().replace(/\b(?:motor|conveyor|pump|compressor)[_ -]?0?\d+\b/gi, ' ');
  if (ambiguousShort.test(lower)) return {language: null, confidence: 0, reason: 'short-ambiguous'};
  const words = lower.match(/[a-z]+/g) || [];
  let english = 0, hindi = 0, kannada = 0;
  for (const word of words) {
    if (englishWords.has(word)) english += 1;
    if (hindiWords.has(word)) hindi += 2;
    if (romanKannadaWords.has(word)) kannada += 2;
  }
  if (/\b(?:how is|what is|what are|please tell me|can you|check the|is too|are too)\b/.test(lower)) english += 2;
  if (/\b(?:check karo|kar do|karna hai|ka temperature|ki vibration|ab iska|ab iski)\b/.test(lower)) hindi += 2;
  if (/\b(?:idara temperature|idara vibration|yake bisi|tumba bisi|temperature eshtu)\b/.test(lower)) kannada += 2;

  const scores={English:english,Hindi:hindi,Kannada:kannada};
  const ranked=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
  const [dominant,top]=ranked[0],runnerUp=ranked[1][1],difference=top-runnerUp;
  if(top>=2&&difference>=1)return {language:dominant,confidence:Math.min(1,difference/top),reason:'word-score',scores};
  return {language:null,confidence:0,reason:'insufficient-evidence',scores};
}

export function detectLanguage(text, fallback = 'English') {
  const result = classifyLanguage(text);
  return (result.language&&SUPPORTED.has(result.language)?result.language:null)||(SUPPORTED.has(fallback)?fallback:'English');
}

export function responseLanguage(text, mode = 'AUTO', fallback = 'English') {
  if (mode === 'English' || mode === 'Hindi') return mode;
  return detectLanguage(text, fallback);
}

export function confirmationResponseLanguage(mode, latestLanguage, pendingLanguage) {
  return responseLanguage('', mode || 'AUTO', latestLanguage || pendingLanguage || 'English');
}

export function isContextualFollowup(text) {
  return /\b(it|its|this|that|same|there|what about|how about|why|explain|temperature|vibration|current|voltage|problem|issue|recommendation|readings?|idara|idalli|ee motor|ee yantra)\b|इसमें|इसका|इसकी|इसको|उसमें|उसका|समस्या|दिक्कत|तापमान|कंपन|करंट|वोल्टेज|क्यों|बताइए|समझाइए|ಅದರ|ಇದರ|ಇದರಲ್ಲಿ|ಇದಕ್ಕೆ|ಈ ಯಂತ್ರ|ಈ ಮೋಟರ್|ಈ ಮೋಟಾರ್|ಯಂತ್ರದ|ಸಮಸ್ಯೆ|ತೊಂದರೆ|ತಾಪಮಾನ|ಕಂಪನ|ಕರೆಂಟ್|ವೋಲ್ಟೇಜ್|ಏಕೆ|ಹೇಳಿ|ವಿವರಿಸಿ/i.test(text);
}

export function followupIntent(text) {
  if (/problem|issue|wrong|anomal|why|ಯಾಕೆ|ಏಕೆ|ಸಮಸ್ಯೆ|ತೊಂದರೆ|ತಪ್ಪು|समस्या|दिक्कत|ખराब/i.test(text)) return 'problem';
  if (/temperature|heat|ತಾಪಮಾನ|ಬಿಸಿ|ಬಿಸಿಯಾಗುತ್ತಿದೆ|ತಾಪಮಾನ|तापमान|गर्मी|\b(?:bisi|bisiyagide|eshtu)\b/i.test(text)) return 'temperature';
  if (/vibration|shake|ಕಂಪನ| कंपन|ಕಂಪನ|ಅಲುಗಾಟ/i.test(text)) return 'vibration';
  if (/\bcurrent\b|करंट|ಕರೆಂಟ್/i.test(text)) return 'current';
  if (/\bvoltage\b|ವೋಲ್ಟೇಜ್|वोल्टेज/i.test(text)) return 'voltage';
  if (/recommend|what should|next step|क्या करें|क्या करना|सलाह|ಸಲಹೆ|ಏನು ಮಾಡ/i.test(text)) return 'recommendation';
  return 'health';
}
