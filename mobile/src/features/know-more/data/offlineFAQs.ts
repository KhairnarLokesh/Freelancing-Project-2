import type { SupportedLanguage } from '../../../types/navigation';

export type KnowMoreCategory =
  | 'MENSTRUAL_HEALTH'
  | 'NUTRITION_QUESTION'
  | 'ANEMIA_AWARENESS'
  | 'HEALTH_QUESTION';

export interface OfflineFaqSeed {
  id: string;
  category: KnowMoreCategory;
  keywords: string[];
  isUrgent?: boolean;
  question: Record<SupportedLanguage, string>;
  answer: Record<SupportedLanguage, string>;
  followUp: Record<SupportedLanguage, string>;
  sourceLabel: Record<SupportedLanguage, string>;
}

export const OFFLINE_FAQ_SEEDS: OfflineFaqSeed[] = [
  {
    id: 'faq-cramps-pain',
    category: 'MENSTRUAL_HEALTH',
    keywords: [
      'hurt',
      'pain',
      'cramp',
      'cramps',
      'stomach',
      'belly',
      'ache',
      'manage',
      'period pain',
      'dysmenorrhea',
      'dard',
      'pet',
      'दर्द',
      'ऐंठन',
      'पोटदुखी',
      'वेदना',
    ],
    question: {
      en: 'Why do periods hurt and how can I manage cramps?',
      hi: 'पीरियड्स में दर्द क्यों होता है और ऐंठन से राहत कैसे पाएं?',
      mr: 'मासिक पाळीत पोट का दुखते आणि त्रास कसा कमी करावा?',
    },
    answer: {
      en: 'Period cramps happen because your uterus gently squeezes to shed its lining. This is very common! A warm water bottle on your lower belly, light stretching, warm water, and enough rest can help ease the discomfort.',
      hi: 'पीरियड्स में ऐंठन इसलिए होती है क्योंकि गर्भाशय अपनी परत बाहर निकालने के लिए हल्का संकुचन करता है। यह बहुत सामान्य है! पेट के निचले हिस्से पर गर्म पानी की सिकाई, हल्की स्ट्रेचिंग, गुनगुना पानी और आराम करने से काफी राहत मिलती है।',
      mr: 'पाळीदरम्यान गर्भाशयाचे स्नायू आकुंचन पावतात त्यामुळे पोटात दुखते किंवा कळा येतात. हे खूप सामान्य आहे! ओटीपोटावर गरम पाण्याच्या पिशवीने शेक घेतल्यास, हलका व्यायाम, कोमट पाणी आणि पुरेशी विश्रांती घेतल्यास आराम मिळतो.',
    },
    followUp: {
      en: 'Are your cramps usually mild, moderate, or severe enough to make you miss school?',
      hi: 'क्या आपका दर्द आमतौर पर हल्का, मध्यम या इतना तेज़ होता है कि स्कूल छूटना पड़े?',
      mr: 'तुमचा त्रास साधारणपणे सौम्य, मध्यम असतो की शाळा चुकवावी इतका तीव्र असतो?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Menstrual Comfort',
      hi: 'सहेजी गई मार्गदर्शिका · मासिक धर्म देखभाल',
      mr: 'जतन केलेली मार्गदर्शिका · पाळीची काळजी',
    },
  },
  {
    id: 'faq-hygiene',
    category: 'MENSTRUAL_HEALTH',
    keywords: [
      'hygiene',
      'clean',
      'pad',
      'pads',
      'cloth',
      'wash',
      'infection',
      'itch',
      'rash',
      'sanitary',
      'safai',
      'स्वच्छता',
      'पैड',
      'पॅड',
      'सफाई',
    ],
    question: {
      en: 'How can I maintain menstrual hygiene?',
      hi: 'पीरियड्स के दौरान स्वच्छता कैसे बनाए रखें?',
      mr: 'मासिक पाळीच्या काळात स्वच्छता कशी राखावी?',
    },
    answer: {
      en: 'Good hygiene keeps you comfortable and prevents infections! Change your pad or clean cloth every 4 to 6 hours, wash gently with clean water (no harsh soaps inside), and always wash your hands with soap before and after changing.',
      hi: 'अच्छी स्वच्छता आपको सहज रखती है और संक्रमण से बचाती है! हर 4 से 6 घंटे में अपना पैड या साफ सूती कपड़ा बदलें, साफ पानी से हल्की सफाई करें, और बदलने से पहले व बाद में साबुन से हाथ ज़रूर धोएं।',
      mr: 'चांगली स्वच्छता ठेवल्याने संसर्ग होत नाही आणि तुम्हाला आरामदायी वाटते! दर 4 ते 6 तासांनी पॅड किंवा स्वच्छ सुती कापड बदला, स्वच्छ पाण्याने सौम्यपणे धुवा आणि बदलण्यापूर्वी व नंतर साबणाने हात नक्की धुवा.',
    },
    followUp: {
      en: 'If you use reusable cloth pads, remember to wash them with soap and dry them in direct sunlight. Would you like tips for managing pads at school?',
      hi: 'यदि आप दोबारा उपयोग होने वाला कपड़ा इस्तेमाल करती हैं, तो उसे साबुन से धोकर सीधी धूप में सुखाएं। क्या आपको स्कूल में पैड प्रबंधन के सुझाव चाहिए?',
      mr: 'तुम्ही पुन्हा वापरता येणारे कापड वापरत असाल तर ते साबणाने धुवून कडक उन्हात वाळवा. शाळेत पॅड व्यवस्थापनाबद्दल टिप्स हव्यात का?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Menstrual Hygiene',
      hi: 'सहेजी गई मार्गदर्शिका · माहवारी स्वच्छता',
      mr: 'जतन केलेली मार्गदर्शिका · मासिक पाळी स्वच्छता',
    },
  },
  {
    id: 'faq-iron-foods',
    category: 'NUTRITION_QUESTION',
    keywords: [
      'iron',
      'food',
      'foods',
      'eat',
      'nutrition',
      'diet',
      'spinach',
      'jaggery',
      'hemoglobin',
      'hb',
      'vitamin c',
      'tea',
      'coffee',
      'khana',
      'पोषण',
      'आयरन',
      'खाना',
      'लोह',
      'आहार',
    ],
    question: {
      en: 'What foods are rich in iron?',
      hi: 'आयरन से भरपूर खाद्य पदार्थ कौन से हैं?',
      mr: 'लोहयुक्त (Iron-rich) पदार्थ कोणते आहेत?',
    },
    answer: {
      en: 'Eating iron-rich foods every day keeps your energy steady! Great choices include spinach, methi, rajma, chana, dals, jaggery (gur), dates, sesame seeds, and eggs or meat if you eat them. Pair them with vitamin C like lemon or amla to help your body absorb iron better!',
      hi: 'रोज़ाना आयरन से भरपूर भोजन आपकी ऊर्जा बनाए रखता है! पालक, मेथी, राजमा, चना, दालें, गुड़, खजूर, तिल (और यदि आप खाती हैं तो अंडे/मांस) बेहतरीन विकल्प हैं। शरीर में आयरन के बेहतर अवशोषण के लिए इन्हें नींबू या आंवले (विटामिन C) के साथ लें!',
      mr: 'दररोज लोहयुक्त आहार घेतल्याने ऊर्जा टिकून राहते! पालक, मेथी, राजमा, हरभरा, डाळी, गूळ, खजूर, तीळ (आणि खात असल्यास अंडी/मांस) हे उत्तम पर्याय आहेत. लोह शरीरात चांगले शोषले जाण्यासाठी लिंबू किंवा आवळा (व्हिटॅमिन C) सोबत घ्या!',
    },
    followUp: {
      en: 'Try to avoid tea or coffee right after meals, as they can block iron absorption. Do you eat iron-rich foods most days?',
      hi: 'भोजन के तुरंत बाद चाय या कॉफी पीने से बचें, क्योंकि यह आयरन के अवशोषण को रोकती है। क्या आप अधिकतर दिनों में आयरन युक्त भोजन खाती हैं?',
      mr: 'जेवणानंतर लगेच चहा किंवा कॉफी पिणे टाळा, कारण त्यामुळे लोह शोषणात अडथळा येतो. तुम्ही बहुतेक दिवशी लोहयुक्त अन्न खाता का?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Iron & Nutrition',
      hi: 'सहेजी गई मार्गदर्शिका · आयरन और पोषण',
      mr: 'जतन केलेली मार्गदर्शिका · लोह आणि पोषण',
    },
  },
  {
    id: 'faq-anemia-signs',
    category: 'ANEMIA_AWARENESS',
    keywords: [
      'anemia',
      'anaemia',
      'signs',
      'symptom',
      'symptoms',
      'pale',
      'dizzy',
      'dizziness',
      'weak',
      'weakness',
      'breath',
      'headache',
      'khoon ki kami',
      'एनीमिया',
      'कमजोरी',
      'चक्कर',
      'ॲनिमिया',
      'थकवा',
    ],
    question: {
      en: 'What are the signs of anemia?',
      hi: 'एनीमिया के लक्षण क्या हैं?',
      mr: 'ॲनिमियाची लक्षणे कोणती आहेत?',
    },
    answer: {
      en: 'Common early signs of low iron or anemia include feeling tired even after rest, dizziness, pale inner lower eyelids or palms, frequent headaches, and getting out of breath easily on stairs. Only a simple blood check at a health centre can confirm anemia—symptoms alone cannot diagnose it.',
      hi: 'आयरन की कमी या एनीमिया के सामान्य शुरुआती संकेतों में आराम के बाद भी थकान, चक्कर आना, निचली पलक के अंदर या हथेलियों का पीला दिखना, बार-बार सिरदर्द और सीढ़ियां चढ़ते समय सांस फूलना शामिल हैं। केवल स्वास्थ्य केंद्र पर साधारण खून की जांच ही इसकी पुष्टि कर सकती है।',
      mr: 'लोहाची कमतरता किंवा ॲनिमियाच्या सामान्य लक्षणांमध्ये विश्रांतीनंतरही थकवा जाणवणे, चक्कर येणे, डोळ्यांच्या खालच्या पापणीचा आतील भाग किंवा तळहात फिकट दिसणे, डोकेदुखी आणि जिने चढताना धाप लागणे यांचा समावेश होतो. केवळ आरोग्य केंद्रातील रक्त तपासणीच याचे निदान करू शकते.',
    },
    followUp: {
      en: 'Have you noticed any tiredness, dizziness, or shortness of breath lately? If so, speaking with your teacher or health worker is a great step.',
      hi: 'क्या आपने हाल ही में थकान, चक्कर या सांस फूलना महसूस किया है? यदि हाँ, तो अपनी शिक्षिका या स्वास्थ्य कार्यकर्ता से बात करना एक अच्छा कदम होगा।',
      mr: 'तुम्हाला अलीकडे थकवा, चक्कर किंवा धाप लागल्यासारखे वाटते का? तसे असल्यास तुमच्या शिक्षिका किंवा आरोग्य सेविकेशी बोलणे खूप उपयुक्त ठरेल.',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Anemia Awareness',
      hi: 'सहेजी गई मार्गदर्शिका · एनीमिया जागरूकता',
      mr: 'जतन केलेली मार्गदर्शिका · ॲनिमिया जनजागृती',
    },
  },
  {
    id: 'faq-tired-periods',
    category: 'ANEMIA_AWARENESS',
    keywords: [
      'tired',
      'fatigue',
      'exhausted',
      'sleepy',
      'low energy',
      'energy',
      'during periods',
      'thakan',
      'थकान',
      'सुस्ती',
      'थकवा',
      'गळून',
    ],
    question: {
      en: 'Why do I feel tired during periods?',
      hi: 'पीरियड्स के दौरान थकान क्यों महसूस होती है?',
      mr: 'मासिक पाळीदरम्यान थकवा का जाणवतो?',
    },
    answer: {
      en: 'Feeling a bit tired during your period is very common! Hormone shifts, blood loss, and poor sleep from cramps can lower your energy. Drinking water, sleeping well, and eating iron-rich meals with vitamin C can help your body recover.',
      hi: 'पीरियड्स के दौरान थोड़ी थकान महसूस होना बहुत आम है! हार्मोन में बदलाव, रक्तस्राव और दर्द के कारण नींद पूरी न होने से ऊर्जा कम हो सकती है। पर्याप्त पानी, अच्छी नींद और विटामिन C के साथ आयरन युक्त भोजन शरीर को जल्दी ठीक होने में मदद करते हैं।',
      mr: 'पाळीदरम्यान थोडा थकवा जाणवणे खूप सामान्य आहे! हार्मोनल बदल, रक्तस्त्राव आणि पोटदुखीमुळे झोप न लागणे यामुळे ऊर्जा कमी होऊ शकते. भरपूर पाणी पिणे, पुरेशी झोप आणि व्हिटॅमिन C सोबत लोहयुक्त आहार घेतल्याने ताकद परत येते.',
    },
    followUp: {
      en: 'Does your tiredness go away after your period ends, or does it stay throughout the month?',
      hi: 'क्या आपकी थकान पीरियड खत्म होने के बाद दूर हो जाती है, या पूरे महीने बनी रहती है?',
      mr: 'पाळी संपल्यानंतर तुमचा थकवा कमी होतो का, की महिनाभर जाणवत राहतो?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Energy & Wellness',
      hi: 'सहेजी गई मार्गदर्शिका · ऊर्जा और स्वास्थ्य',
      mr: 'जतन केलेली मार्गदर्शिका · ऊर्जा आणि आरोग्य',
    },
  },
  {
    id: 'faq-heavy-bleeding',
    category: 'MENSTRUAL_HEALTH',
    isUrgent: true,
    keywords: [
      'heavy',
      'clot',
      'clots',
      'flooding',
      'soak',
      'every hour',
      '2 hours',
      'bleed',
      'bleeding',
      'faint',
      'fainting',
      'more than 7',
      'ज्यादा ब्लीडिंग',
      'थक्के',
      'अतिरिक्त रक्तस्त्राव',
    ],
    question: {
      en: 'What if my bleeding is very heavy or I feel dizzy?',
      hi: 'अगर ब्लीडिंग बहुत ज़्यादा हो या चक्कर आए तो क्या करें?',
      mr: 'खूप जास्त रक्तस्त्राव होत असल्यास किंवा चक्कर येत असल्यास काय करावे?',
    },
    answer: {
      en: 'If you soak through a pad every 1–2 hours, pass large clots, bleed for more than 7 days, or feel faint or short of breath, please let a parent, teacher, or healthcare worker at your PHC/clinic know right away. Getting checked early keeps you safe and strong.',
      hi: 'यदि हर 1–2 घंटे में पैड भीग जाता है, बड़े थक्के आते हैं, 7 दिनों से अधिक रक्तस्राव रहता है, या चक्कर/बेहोशी जैसा लगता है, तो कृपया तुरंत अपने माता-पिता, शिक्षिका या स्वास्थ्य केंद्र (PHC) में बताएं। समय पर जांच आपको सुरक्षित रखती है।',
      mr: 'दर 1–2 तासांनी पॅड पूर्ण ओला होत असल्यास, मोठ्या गाठी पडत असल्यास, 7 दिवसांपेक्षा जास्त दिवस रक्तस्त्राव होत असल्यास किंवा चक्कर/दम लागत असल्यास कृपया लगेच पालक, शिक्षिका किंवा आरोग्य केंद्रातील डॉक्टरांना सांगा. वेळेवर तपासणी करणे सुरक्षित असते.',
    },
    followUp: {
      en: 'Are you experiencing any of these heavy bleeding signs right now?',
      hi: 'क्या आप अभी इनमें से किसी भारी ब्लीडिंग के संकेत का अनुभव कर रही हैं?',
      mr: 'तुम्हाला सध्या यापैकी कोणतीही जास्त रक्तस्त्रावाची लक्षणे जाणवत आहेत का?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Urgent Care Signs',
      hi: 'सहेजी गई मार्गदर्शिका · डॉक्टर से संपर्क कब करें',
      mr: 'जतन केलेली मार्गदर्शिका · वैद्यकीय सल्ला कधी घ्यावा',
    },
  },
  {
    id: 'faq-irregular-cycle',
    category: 'MENSTRUAL_HEALTH',
    keywords: [
      'irregular',
      'late',
      'missed',
      'skip',
      '90 days',
      'cycle',
      'first period',
      'menarche',
      'not started',
      'अनियमित',
      'देर',
      'अनिश्चित',
      'उशिरा',
    ],
    question: {
      en: 'Is it normal for periods to be irregular?',
      hi: 'क्या पीरियड्स का अनियमित होना सामान्य है?',
      mr: 'मासिक पाळी अनियमित येणे सामान्य आहे का?',
    },
    answer: {
      en: 'During the first 1 to 2 years after your periods start, it is completely normal for cycles to be a bit irregular as your body adjusts! However, if you miss your period for 90 days or more, or have sudden changes, it is a good idea to check in with a doctor or health worker.',
      hi: 'पीरियड्स शुरू होने के शुरुआती 1 से 2 वर्षों में शरीर के तालमेल बिठाने के कारण चक्र का थोड़ा अनियमित होना पूरी तरह सामान्य है! हालांकि, यदि 90 दिनों या उससे अधिक समय तक पीरियड न आए, तो डॉक्टर या स्वास्थ्य कार्यकर्ता से सलाह लेना अच्छा रहता है।',
      mr: 'पाळी सुरू झाल्यानंतर पहिल्या 1 ते 2 वर्षांत शरीर जुळवून घेत असल्याने पाळी थोडी मागे-पुढे येणे पूर्णपणे सामान्य आहे! मात्र, 90 दिवस किंवा त्याहून अधिक काळ पाळी न आल्यास डॉक्टर किंवा आरोग्य सेविकेचा सल्ला घेणे चांगले.',
    },
    followUp: {
      en: 'Tracking your start date in Sakhi Care helps you spot your own rhythm over time. Would you like to log a period or check your cycle summary?',
      hi: 'Sakhi Care में तारीख दर्ज करने से आपको अपने चक्र को समझने में मदद मिलती है। क्या आप अपना पीरियड लॉग करना चाहेंगी?',
      mr: 'Sakhi Care मध्ये तारीख नोंदवल्याने तुमचे मासिक चक्र समजण्यास मदत होते. तुम्हाला तुमची पाळी नोंदवायची आहे का?',
    },
    sourceLabel: {
      en: 'Saved Health Guide · Cycle Rhythm',
      hi: 'सहेजी गई मार्गदर्शिका · मासिक चक्र',
      mr: 'जतन केलेली मार्गदर्शिका · मासिक चक्र',
    },
  },
];
