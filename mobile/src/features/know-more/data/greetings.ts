import type { SupportedLanguage } from '../../../types/navigation';

export type GreetingSubIntent =
  | 'hello'
  | 'hi'
  | 'hey'
  | 'good_morning'
  | 'good_afternoon'
  | 'good_evening'
  | 'how_are_you';

export interface GreetingRule {
  subIntent: GreetingSubIntent;
  patterns: string[];
  responses: Record<SupportedLanguage, string>;
}

export const WELCOME_MESSAGES: Record<SupportedLanguage, string> = {
  en: "Hey there! 🌸 I'm your SakhiCare friend. Whether you have questions about your periods, nutrition, menstrual hygiene or general wellness, I'm here to help you understand your body better. So, tell me... what can I help you with today? 💗",
  hi: 'नमस्ते! 🌸 मैं आपकी SakhiCare सहेली हूँ। चाहे आपके मन में पीरियड्स, पोषण, माहवारी स्वच्छता या सामान्य स्वास्थ्य से जुड़े सवाल हों, मैं आपको अपने शरीर को बेहतर समझने में मदद करने के लिए यहाँ हूँ। तो बताइए... आज मैं आपकी क्या मदद कर सकती हूँ? 💗',
  mr: 'नमस्कार! 🌸 मी तुमची SakhiCare मैत्रीण आहे. तुम्हाला मासिक पाळी, पोषण, स्वच्छता किंवा एकूण आरोग्याबद्दल कोणतेही प्रश्न असतील, तर तुमच्या शरीराला अधिक चांगले समजून घेण्यासाठी मी मदत करायला येथे आहे. सांगा... आज मी तुम्हाला कशी मदत करू शकते? 💗',
};

export const GREETING_RULES: GreetingRule[] = [
  {
    subIntent: 'good_morning',
    patterns: ['good morning', 'morning', 'suprabhat', 'सुप्रभात', 'शुभ सकाळ'],
    responses: {
      en: 'Good morning! 🌸 How can I help you today?',
      hi: 'सुप्रभात! 🌸 आज मैं आपकी क्या मदद कर सकती हूँ?',
      mr: 'शुभ सकाळ! 🌸 आज मी तुम्हाला कशी मदत करू शकते?',
    },
  },
  {
    subIntent: 'good_afternoon',
    patterns: ['good afternoon', 'afternoon', 'शुभ दुपार', 'नमस्कार'],
    responses: {
      en: 'Good afternoon! 🌸 What health or period question is on your mind today?',
      hi: 'शुभ दोपहर! 🌸 आज आपके मन में स्वास्थ्य या पीरियड्स से जुड़ा कौन सा सवाल है?',
      mr: 'शुभ दुपार! 🌸 आज तुमच्या मनात आरोग्य किंवा पाळीबद्दल कोणता प्रश्न आहे?',
    },
  },
  {
    subIntent: 'good_evening',
    patterns: ['good evening', 'evening', 'शुभ संध्या', 'शुभ संध्याकाळ'],
    responses: {
      en: 'Good evening! 🌸 Hope your day went well. How can I support you today?',
      hi: 'शुभ संध्या! 🌸 उम्मीद है आपका दिन अच्छा रहा। आज मैं आपकी क्या मदद कर सकती हूँ?',
      mr: 'शुभ संध्याकाळ! 🌸 तुमचा दिवस चांगला गेला असेल अशी आशा आहे. आज मी कशी मदत करू?',
    },
  },
  {
    subIntent: 'how_are_you',
    patterns: [
      'how are you',
      'how r u',
      'how are u',
      'kaise ho',
      'kaisi ho',
      'kashi ahes',
      'कैसे हो',
      'कैसी हो',
      'कशी आहेस',
    ],
    responses: {
      en: "I'm doing great, thank you for asking! 💗 How are you feeling today? Let me know if you have any questions about your cycle, energy, or food.",
      hi: 'मैं बिल्कुल ठीक हूँ, पूछने के लिए धन्यवाद! 💗 आज आप कैसा महसूस कर रही हैं? यदि आपके चक्र, ऊर्जा या भोजन से जुड़ा कोई सवाल हो तो बेझिझक पूछें।',
      mr: 'मी मजेत आहे, विचारल्याबद्दल धन्यवाद! 💗 आज तुम्हाला कसे वाटत आहे? मासिक पाळी, ऊर्जा किंवा आहाराबद्दल काही प्रश्न असल्यास नक्की विचारा.',
    },
  },
  {
    subIntent: 'hello',
    patterns: ['hello', 'helo', 'hlo', 'namaste', 'namaskar', 'नमस्ते', 'हॅलो', 'हेलो'],
    responses: {
      en: "Hello! 💗 Welcome to SakhiCare. What's on your mind today?",
      hi: 'नमस्ते! 💗 SakhiCare में आपका स्वागत है। आज आपके मन में क्या चल रहा है?',
      mr: 'नमस्कार! 💗 SakhiCare मध्ये तुमचे स्वागत आहे. आज तुमच्या मनात काय प्रश्न आहेत?',
    },
  },
  {
    subIntent: 'hey',
    patterns: ['hey', 'heyy', 'hey there', 'हे', 'अरे'],
    responses: {
      en: "Hey there! 🌸 I'm right here with you. What would you like to talk about today?",
      hi: 'हाय! 🌸 मैं यहीं आपके साथ हूँ। आज आप किस बारे में बात करना चाहेंगी?',
      mr: 'हाय! 🌸 मी तुमच्यासोबतच आहे. आज तुम्हाला कशाबद्दल जाणून घ्यायला आवडेल?',
    },
  },
  {
    subIntent: 'hi',
    patterns: ['hi', 'hii', 'hiii', 'hi there', 'हाय'],
    responses: {
      en: 'Hey there! 👋 How are you doing today? What can I help you with?',
      hi: 'हाय! 👋 आज आप कैसी हैं? मैं आपकी किस बात में मदद कर सकती हूँ?',
      mr: 'हाय! 👋 आज तुम्ही कशा आहात? मी तुम्हाला कशी मदत करू शकते?',
    },
  },
];

export const GRATITUDE_PATTERNS: string[] = [
  'thank you',
  'thanks',
  'thank u',
  'thanx',
  'thx',
  'ty',
  'tysm',
  'thankyou',
  'dhanyawad',
  'dhanyavad',
  'shukriya',
  'धन्यवाद',
  'शुक्रिया',
  'आभारी',
];

export const GRATITUDE_RESPONSES: Record<SupportedLanguage, string> = {
  en: "You're most welcome! Take care of yourself. 💗",
  hi: 'आपका बहुत-बहुत स्वागत है! अपना ख्याल रखिएगा। 💗',
  mr: 'तुमचे मनापासून स्वागत आहे! स्वतःची काळजी घ्या. 💗',
};

export const GOODBYE_PATTERNS: string[] = [
  'bye',
  'goodbye',
  'good bye',
  'see you',
  'see ya',
  'take care',
  'cya',
  'alvida',
  'अलविदा',
  'बाय',
  'पुन्हा भेटू',
];

export const GOODBYE_RESPONSES: Record<SupportedLanguage, string> = {
  en: "Goodbye! Stay healthy. I'll be here whenever you need me. 🌸",
  hi: 'अलविदा! स्वस्थ रहिए। जब भी आपको मेरी ज़रूरत हो, मैं यहीं मिलूँगी। 🌸',
  mr: 'निरोप घेत आहे! निरोगी राहा. जेव्हा गरज असेल तेव्हा मी येथेच आहे. 🌸',
};

export const ACKNOWLEDGEMENT_PATTERNS: string[] = [
  'ok',
  'okay',
  'k',
  'kk',
  'got it',
  'understood',
  'sure',
  'alright',
  'fine',
  'cool',
  'nice',
  'great',
  'good',
  'yes',
  'yeah',
  'yep',
  'no',
  'nope',
  'theek hai',
  'thik hai',
  'accha',
  'achha',
  'ठीक है',
  'अच्छा',
  'समझ गई',
  'हो',
  'ठीक आहे',
  'समजले',
];

export const ACKNOWLEDGEMENT_RESPONSES: Record<SupportedLanguage, string> = {
  en: "Got it! 🌸 Feel free to ask anytime if you have questions about your period, iron-rich foods, or feeling tired.",
  hi: 'ठीक है! 🌸 यदि आपको पीरियड्स, आयरन से भरपूर भोजन या थकान के बारे में कोई भी सवाल पूछना हो, तो बेझिझक पूछें।',
  mr: 'ठीक आहे! 🌸 तुम्हाला पाळी, लोहयुक्त आहार किंवा थकव्याबद्दल कोणताही प्रश्न असल्यास कधीही विचारा.',
};

export const ABOUT_ASSISTANT_RESPONSES: Record<SupportedLanguage, string> = {
  en: "I'm your SakhiCare friend! 💗 I can share simple, trusted tips about periods, menstrual hygiene, cramps, nutrition, and anemia awareness—even when you're offline. What would you like to ask?",
  hi: 'मैं आपकी SakhiCare सहेली हूँ! 💗 मैं आपको पीरियड्स, स्वच्छता, ऐंठन, पोषण और एनीमिया जागरूकता के बारे में आसान और भरोसेमंद जानकारी दे सकती हूँ—ऑफ़लाइन होने पर भी। आप क्या पूछना चाहेंगी?',
  mr: 'मी तुमची SakhiCare मैत्रीण आहे! 💗 मी मासिक पाळी, स्वच्छता, पोटदुखी, पोषण आणि ॲनिमियाबद्दल सोपी आणि विश्वासार्ह माहिती देऊ शकते—ऑफलाइन असतानाही. तुम्हाला काय विचारायचे आहे?',
};

export const OFFLINE_FALLBACK_RESPONSES: Record<SupportedLanguage, string> = {
  en: "That's an interesting question! 💗 I don't have enough saved information to answer that accurately right now. When your internet connection returns, I can try finding a more detailed answer. Is there anything else about menstrual health or wellness I can help you with?",
  hi: 'यह एक अच्छा सवाल है! 💗 अभी मेरे पास इसका सटीक जवाब देने के लिए पर्याप्त सहेजी हुई जानकारी नहीं है। जब आपका इंटरनेट वापस आएगा, तो मैं अधिक विस्तृत उत्तर खोजने की कोशिश करूँगी। क्या मासिक धर्म स्वास्थ्य या तंदुरुस्ती से जुड़ा कोई और सवाल है जिसमें मैं मदद कर सकूँ?',
  mr: 'हा खूप चांगला प्रश्न आहे! 💗 सध्या याचे अचूक उत्तर देण्यासाठी माझ्याकडे पुरेशी जतन केलेली माहिती नाही. तुमचे इंटरनेट सुरू झाल्यावर मी अधिक सविस्तर उत्तर शोधण्याचा प्रयत्न करेन. मासिक पाळी किंवा आरोग्याबद्दल मी आणखी कशात मदत करू शकते का?',
};

export const UNKNOWN_ONLINE_RESPONSES: Record<SupportedLanguage, string> = {
  en: "I want to make sure I give you accurate and safe information! 💗 I'm best at answering questions about periods, cramps, menstrual hygiene, iron-rich foods, and tiredness/anemia signs. Could you rephrase your question around one of those topics?",
  hi: 'मैं चाहती हूँ कि आपको सटीक और सुरक्षित जानकारी मिले! 💗 मैं पीरियड्स, ऐंठन, स्वच्छता, आयरन से भरपूर भोजन और थकान/एनीमिया के संकेतों से जुड़े सवालों में सबसे अच्छी मदद कर सकती हूँ। क्या आप अपना सवाल इन विषयों के आसपास थोड़ा और स्पष्ट कर सकती हैं?',
  mr: 'मला तुम्हाला अचूक आणि सुरक्षित माहिती द्यायची आहे! 💗 मी मासिक पाळी, पोटदुखी, स्वच्छता, लोहयुक्त आहार आणि थकवा/ॲनिमियाची लक्षणे याबद्दलच्या प्रश्नांना उत्तम मदत करू शकते. तुम्ही तुमचा प्रश्न या विषयांशी जोडून थोडा स्पष्ट विचारू शकता का?',
};
