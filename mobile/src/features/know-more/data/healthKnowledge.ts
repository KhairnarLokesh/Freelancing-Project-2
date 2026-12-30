import type { SupportedLanguage } from '../../../types/navigation';
import type { KnowMoreCategory } from './offlineFAQs';

export interface KnowledgeArticle {
  id: string;
  category: KnowMoreCategory;
  keywords: string[];
  title: Record<SupportedLanguage, string>;
  content: Record<SupportedLanguage, string>;
  followUp: Record<SupportedLanguage, string>;
  sourceCitation: string;
  isUrgent?: boolean;
}

/**
 * Curated, approved educational knowledge base grounded in WHO Adolescent Health,
 * MoHFW Menstrual Hygiene Management (MHM), and NHM Anemia Mukt Bharat / WIFS guidance.
 * Never fabricates external citations or clinical diagnoses.
 */
export const TRUSTED_HEALTH_KNOWLEDGE: KnowledgeArticle[] = [
  {
    id: 'kb-cramps-mechanism',
    category: 'MENSTRUAL_HEALTH',
    keywords: [
      'hurt',
      'pain',
      'cramp',
      'cramps',
      'stomach',
      'belly',
      'back pain',
      'ache',
      'manage',
      'relief',
      'why do periods',
      'dard',
      'दर्द',
      'ऐंठन',
      'पोटदुखी',
    ],
    title: {
      en: 'Understanding and easing period cramps',
      hi: 'पीरियड्स के दर्द को समझना और राहत पाना',
      mr: 'मासिक पाळीतील पोटदुखी समजून घेणे व उपाय',
    },
    content: {
      en: 'Period cramps happen because your uterus contracts to shed its lining. This is common, although the intensity can vary. A warm compress and gentle movement may help.',
      hi: 'पीरियड्स में ऐंठन इसलिए होती है क्योंकि आपका गर्भाशय अपनी परत बाहर निकालने के लिए संकुचन करता है। यह सामान्य बात है, हालांकि इसकी तीव्रता अलग-अलग हो सकती है। गर्म पानी की सिकाई और हल्की चहलकदमी से आराम मिल सकता है।',
      mr: 'पाळीदरम्यान गर्भाशय आपले आवरण बाहेर टाकण्यासाठी आकुंचन पावते, त्यामुळे कळा येतात. हे सामान्य आहे, जरी प्रत्येकीला याचा त्रास वेगवेगळ्या प्रमाणात होऊ शकतो. गरम पाण्याचा शेक आणि हलक्या हालचालींमुळे आराम मिळू शकतो.',
    },
    followUp: {
      en: 'Are your cramps usually mild, moderate or severe?',
      hi: 'क्या आपकी ऐंठन आमतौर पर हल्की, मध्यम या तेज़ होती है?',
      mr: 'तुमची पोटदुखी साधारणपणे सौम्य, मध्यम की तीव्र असते?',
    },
    sourceCitation: 'WHO Adolescent Health & MoHFW MHM Guide',
  },
  {
    id: 'kb-menstrual-hygiene',
    category: 'MENSTRUAL_HEALTH',
    keywords: [
      'hygiene',
      'pad',
      'pads',
      'cloth',
      'clean',
      'wash',
      'soap',
      'change',
      'school',
      'infection',
      'rash',
      'स्वच्छता',
      'पैड',
      'पॅड',
    ],
    title: {
      en: 'Safe menstrual hygiene practices',
      hi: 'सुरक्षित माहवारी स्वच्छता के तरीके',
      mr: 'मासिक पाळीदरम्यान सुरक्षित स्वच्छता',
    },
    content: {
      en: 'Keeping clean during your period helps prevent skin rashes and infections. Change pads or clean cotton cloth every 4 to 6 hours, wash gently with clean water, and wash your hands with soap before and after changing. Dispose of used pads wrapped in paper—never flush them.',
      hi: 'पीरियड्स में सफाई रखने से रैशेज़ और संक्रमण से बचाव होता है। हर 4 से 6 घंटे में पैड या साफ सूती कपड़ा बदलें, साफ पानी से धोएं, और बदलने से पहले व बाद में साबुन से हाथ धोएं। उपयोग किए गए पैड को कागज़ में लपेटकर कूड़ेदान में डालें।',
      mr: 'पाळीत स्वच्छता राखल्यास जळजळ आणि संसर्ग टळतो. दर 4 ते 6 तासांनी पॅड किंवा स्वच्छ सुती कापड बदला, स्वच्छ पाण्याने धुवा आणि बदलण्यापूर्वी व नंतर साबणाने हात धुवा. वापरलेले पॅड कागदात गुंडाळून कचऱ्याच्या डब्यात टाका.',
    },
    followUp: {
      en: 'Do you have access to clean water and private changing spaces at school?',
      hi: 'क्या आपके स्कूल में साफ पानी और पैड बदलने की सुरक्षित जगह उपलब्ध है?',
      mr: 'तुमच्या शाळेत स्वच्छ पाणी आणि पॅड बदलण्याची सोय उपलब्ध आहे का?',
    },
    sourceCitation: 'MoHFW Menstrual Hygiene Management (MHM) Guidelines',
  },
  {
    id: 'kb-iron-nutrition',
    category: 'NUTRITION_QUESTION',
    keywords: [
      'iron',
      'food',
      'foods',
      'eat',
      'diet',
      'nutrition',
      'vitamin c',
      'spinach',
      'jaggery',
      'dates',
      'tea',
      'coffee',
      'पोषण',
      'आयरन',
      'लोह',
      'आहार',
    ],
    title: {
      en: 'Iron-rich foods and absorption tips',
      hi: 'आयरन युक्त आहार और अवशोषण के टिप्स',
      mr: 'लोहयुक्त अन्न आणि शोषणाच्या टिप्स',
    },
    content: {
      en: 'Your body needs extra iron during adolescence and menstruation. Good everyday foods include leafy greens (spinach, methi), pulses (rajma, chana, masoor), jaggery, dates, and roasted peanuts. Pairing meals with vitamin C—like lemon juice, amla, or guava—helps your body absorb more iron, while avoiding tea or coffee within an hour of eating prevents iron blocking.',
      hi: 'किशोरावस्था और मासिक धर्म के दौरान शरीर को अतिरिक्त आयरन की ज़रूरत होती है। पालक, मेथी, राजमा, चना, दाल, गुड़, खजूर और मूंगफली अच्छे स्रोत हैं। नींबू, आंवला या अमरूद (विटामिन C) के साथ खाने से आयरन बेहतर पचता है, जबकि खाने के 1 घंटे के भीतर चाय/कॉफी न पिएं।',
      mr: 'किशोरवयात आणि मासिक पाळीदरम्यान शरीराला अधिक लोहाची गरज असते. पालक, मेथी, राजमा, हरभरा, डाळी, गूळ, खजूर आणि शेंगदाणे हे चांगले स्रोत आहेत. जेवणात लिंबू, आवळा किंवा पेरू (व्हिटॅमिन C) घेतल्यास लोह चांगले शोषले जाते; जेवणानंतर १ तास चहा किंवा कॉफी टाळावी.',
    },
    followUp: {
      en: 'Which iron-rich foods are easiest for you to include in your meals at home?',
      hi: 'घर के खाने में आपके लिए कौन से आयरन युक्त खाद्य पदार्थ शामिल करना सबसे आसान है?',
      mr: 'घरच्या जेवणात यापैकी कोणते लोहयुक्त पदार्थ समाविष्ट करणे तुम्हाला सोपे वाटते?',
    },
    sourceCitation: 'NHM Anemia Mukt Bharat / WIFS Nutrition Guidance',
  },
  {
    id: 'kb-anemia-awareness',
    category: 'ANEMIA_AWARENESS',
    keywords: [
      'anemia',
      'anaemia',
      'signs',
      'pale',
      'dizzy',
      'dizziness',
      'breath',
      'headache',
      'hemoglobin',
      'hb',
      'tired',
      'fatigue',
      'एनीमिया',
      'थकान',
      'ॲनिमिया',
      'थकवा',
    ],
    title: {
      en: 'Recognizing anemia signs and getting checked',
      hi: 'एनीमिया के संकेतों को पहचानना और जांच कराना',
      mr: 'ॲनिमियाची लक्षणे ओळखणे आणि तपासणी करणे',
    },
    content: {
      en: 'Anemia happens when your blood does not carry enough oxygen, often due to low iron. Feeling unusually tired during or between periods, dizziness, pale inner eyelids or palms, and shortness of breath on stairs can be early warning signs. Because symptoms alone cannot confirm anemia, a quick hemoglobin check by a healthcare worker is the best way to know for sure.',
      hi: 'एनीमिया तब होता है जब रक्त में पर्याप्त ऑक्सीजन नहीं पहुंच पाती, जो अक्सर आयरन की कमी से होता है। पीरियड्स के दौरान या सामान्य दिनों में ज़्यादा थकान, चक्कर आना, निचली पलक या हथेली का पीला दिखना और सांस फूलना शुरुआती संकेत हो सकते हैं। सटीक जानकारी के लिए स्वास्थ्य कार्यकर्ता से हीमोग्लोबिन की जांच कराना ज़रूरी है।',
      mr: 'रक्तात पुरेसा ऑक्सिजन वाहून नेला जात नसल्यास ॲनिमिया होतो, ज्याचे मुख्य कारण लोहाची कमतरता असते. जास्त थकवा, चक्कर येणे, डोळ्यांची खालची पापणी किंवा तळहात फिकट दिसणे आणि धाप लागणे ही सुरुवातीची लक्षणे असू शकतात. खात्री करण्यासाठी आरोग्य सेविका किंवा डॉक्टरांकडून हिमोग्लोबिन तपासणी करणे सर्वात उत्तम ठरते.',
    },
    followUp: {
      en: 'Have you been feeling more tired than usual lately, or had a recent hemoglobin check?',
      hi: 'क्या आप हाल में सामान्य से अधिक थकान महसूस कर रही हैं, या हाल ही में हीमोग्लोबिन जांच हुई है?',
      mr: 'तुम्हाला अलीकडे नेहमीपेक्षा जास्त थकवा जाणवत आहे का, किंवा तुमची हिमोग्लोबिन तपासणी झाली आहे का?',
    },
    sourceCitation: 'NHM Weekly Iron & Folic Acid Supplementation (WIFS) Guide',
  },
  {
    id: 'kb-urgent-red-flags',
    category: 'MENSTRUAL_HEALTH',
    isUrgent: true,
    keywords: [
      'heavy',
      'flooding',
      'clot',
      'clots',
      'soaking',
      'every hour',
      '2 hours',
      'faint',
      'fainting',
      'severe',
      '90 days',
      '7 days',
      'bleeding',
      'ज्यादा ब्लीडिंग',
      'बेहोशी',
      'जास्त रक्तस्त्राव',
    ],
    title: {
      en: 'When to seek prompt medical care',
      hi: 'तुरंत चिकित्सा सहायता कब लें',
      mr: 'त्वरित वैद्यकीय सल्ला कधी घ्यावा',
    },
    content: {
      en: 'Please never ignore very heavy bleeding or severe discomfort. If you soak a pad every 1–2 hours, pass large clots, bleed longer than 7 days, miss periods for 90 days, or feel dizzy or faint, tell a trusted parent, teacher, or visit a Primary Health Centre (PHC) doctor promptly.',
      hi: 'कृपया बहुत भारी ब्लीडिंग या तेज़ तकलीफ को नज़रअंदाज़ न करें। यदि हर 1–2 घंटे में पैड बदलना पड़े, बड़े थक्के आएं, 7 दिन से अधिक ब्लीडिंग हो, 90 दिनों तक पीरियड न आए, या चक्कर/बेहोशी लगे, तो तुरंत माता-पिता, शिक्षिका या नज़दीकी स्वास्थ्य केंद्र (PHC) के डॉक्टर से मिलें।',
      mr: 'कृपया खूप जास्त रक्तस्त्राव किंवा तीव्र त्रास दुर्लक्षित करू नका. दर 1–2 तासांनी पॅड ओला होत असल्यास, मोठ्या गाठी पडत असल्यास, 7 दिवसांपेक्षा जास्त दिवस रक्तस्त्राव राहिल्यास, 90 दिवस पाळी न आल्यास किंवा चक्कर येत असल्यास लगेच पालक, शिक्षिका किंवा प्राथमिक आरोग्य केंद्रातील (PHC) डॉक्टरांना भेटा.',
    },
    followUp: {
      en: 'Would you like help knowing what to tell your teacher or healthcare worker?',
      hi: 'क्या आप जानना चाहेंगी कि अपनी शिक्षिका या स्वास्थ्य कार्यकर्ता को क्या बताना है?',
      mr: 'तुम्हाला तुमच्या शिक्षिका किंवा आरोग्य सेविकेला नेमके काय सांगावे याची मदत हवी आहे का?',
    },
    sourceCitation: 'WHO & MoHFW Adolescent Reproductive Health Triage Guide',
  },
  {
    id: 'kb-cycle-wellness',
    category: 'HEALTH_QUESTION',
    keywords: [
      'cycle',
      'irregular',
      'normal',
      'how long',
      'days',
      'late',
      'early',
      'premenarche',
      'water',
      'sleep',
      'exercise',
      'chakra',
      'चक्र',
      'मासिक पाळी',
    ],
    title: {
      en: 'Healthy cycle basics and daily wellness',
      hi: 'स्वस्थ मासिक चक्र और दैनिक तंदुरुस्ती',
      mr: 'निरोगी मासिक चक्र आणि दैनंदिन आरोग्य',
    },
    content: {
      en: 'A typical period lasts 3 to 7 days, and a full cycle is usually around 21 to 35 days (though teens often take 1–2 years to settle into a steady pattern). Drinking plenty of water, sleeping 8 hours, staying active, and eating balanced meals support a healthy cycle.',
      hi: 'सामान्य पीरियड 3 से 7 दिनों तक चलता है और पूरा चक्र आमतौर पर 21 से 35 दिनों का होता है (हालांकि शुरुआती 1–2 वर्षों में यह थोड़ा ऊपर-नीचे हो सकता है)। पर्याप्त पानी पीना, 8 घंटे की नींद, हल्का व्यायाम और संतुलित आहार स्वस्थ चक्र में मदद करते हैं।',
      mr: 'साधारण मासिक पाळी 3 ते 7 दिवस राहते आणि संपूर्ण चक्र 21 ते 35 दिवसांचे असते (सुरुवातीच्या 1–2 वर्षांत ते थोडे मागे-पुढे असू शकते). भरपूर पाणी पिणे, 8 तासांची झोप, नियमित हलका व्यायाम आणि संतुलित आहार यामुळे आरोग्य उत्तम राहते.',
    },
    followUp: {
      en: 'Are you tracking your cycle length or curious about how predictions work?',
      hi: 'क्या आप अपने मासिक चक्र के दिनों को ट्रैक कर रही हैं?',
      mr: 'तुम्ही तुमच्या मासिक चक्राची नोंद ठेवत आहात का?',
    },
    sourceCitation: 'WHO Adolescent Menstrual Health Education',
  },
];
