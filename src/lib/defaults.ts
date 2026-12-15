import type { EventPreset, L10n, PackageTemplate, RateItem, Settings, Stage, Studio } from './types';

/** Sample prices (INR) — meant to be replaced from Settings → Rate card. */
export const DEFAULT_RATES: RateItem[] = [
  // Photography — per person, per day
  { id: 'trad-photo', category: 'photo', price: 7000, active: true, name: { en: 'Traditional Photographer', gu: 'ટ્રેડિશનલ ફોટોગ્રાફર', hi: 'ट्रेडिशनल फोटोग्राफर' } },
  { id: 'candid-photo', category: 'photo', price: 15000, active: true, name: { en: 'Candid Photographer', gu: 'કેન્ડિડ ફોટોગ્રાફર', hi: 'कैंडिड फोटोग्राफर' } },
  { id: 'family-photo', category: 'photo', price: 5000, active: true, name: { en: 'Family Photographer', gu: 'ફેમિલી ફોટોગ્રાફર', hi: 'फैमिली फोटोग्राफर' } },
  // Videography
  { id: 'trad-video', category: 'video', price: 8000, active: true, name: { en: 'Traditional Videographer', gu: 'ટ્રેડિશનલ વિડિયોગ્રાફર', hi: 'ट्रेडिशनल वीडियोग्राफर' } },
  { id: 'cinemato', category: 'video', price: 18000, active: true, name: { en: 'Cinematographer', gu: 'સિનેમેટોગ્રાફર', hi: 'सिनेमैटोग्राफर' } },
  { id: 'semi-cine', category: 'video', price: 12000, active: true, name: { en: 'Semi Cinematographer', gu: 'સેમી સિનેમેટોગ્રાફર', hi: 'सेमी सिनेमैटोग्राफर' } },
  // Drone
  { id: 'drone', category: 'aerial', price: 10000, active: true, name: { en: 'Drone', gu: 'ડ્રોન', hi: 'ड्रोन' } },
  { id: 'fpv', category: 'aerial', price: 15000, active: true, name: { en: 'FPV Drone', gu: 'FPV ડ્રોન', hi: 'FPV ड्रोन' } },
  // Live & screens
  { id: 'live-setup', category: 'live', price: 18000, active: true, name: { en: 'Live Streaming Setup', gu: 'લાઇવ સ્ટ્રીમિંગ સેટઅપ', hi: 'लाइव स्ट्रीमिंग सेटअप' } },
  { id: 'camera-setup', category: 'live', price: 12000, active: true, name: { en: 'Multi-camera Setup', gu: 'મલ્ટી-કૅમેરા સેટઅપ', hi: 'मल्टी-कैमरा सेटअप' } },
  { id: 'led-screen', category: 'live', price: 6000, active: true, name: { en: 'LED / Plasma Screen', gu: 'LED / પ્લાઝ્મા સ્ક્રીન', hi: 'LED / प्लाज़्मा स्क्रीन' } },
  // Films & edits — per item
  { id: 'reels', category: 'films', price: 2500, delivery: 7, active: true, name: { en: 'Instagram Reel', gu: 'ઇન્સ્ટાગ્રામ રીલ', hi: 'इंस्टाग्राम रील' } },
  { id: 'teaser', category: 'films', price: 7000, delivery: 21, active: true, name: { en: 'Cinematic Teaser (1 min)', gu: 'સિનેમેટિક ટીઝર (1 મિનિટ)', hi: 'सिनेमैटिक टीज़र (1 मिनट)' } },
  { id: 'highlight', category: 'films', price: 15000, delivery: 45, active: true, name: { en: 'Cinematic Highlight (4–6 min)', gu: 'સિનેમેટિક હાઇલાઇટ (4–6 મિનિટ)', hi: 'सिनेमैटिक हाइलाइट (4–6 मिनट)' } },
  { id: 'short-film', category: 'films', price: 25000, delivery: 60, active: true, name: { en: 'Cinematic Short Film (15–20 min)', gu: 'સિનેમેટિક શોર્ટ ફિલ્મ (15–20 મિનિટ)', hi: 'सिनेमैटिक शॉर्ट फ़िल्म (15–20 मिनट)' } },
  { id: 'trad-film', category: 'films', price: 10000, delivery: 60, active: true, name: { en: 'Traditional Full Film', gu: 'ટ્રેડિશનલ ફુલ ફિલ્મ', hi: 'ट्रेडिशनल फुल फ़िल्म' } },
  { id: 'same-day', category: 'films', price: 12000, delivery: 0, active: true, name: { en: 'Same Day Highlight', gu: 'સેમ ડે હાઇલાઇટ', hi: 'सेम डे हाइलाइट' } },
  { id: 'prewed-song', category: 'films', price: 30000, delivery: 30, active: true, name: { en: 'Pre-wedding Teaser + Couple Song', gu: 'પ્રી-વેડિંગ ટીઝર + કપલ સોંગ', hi: 'प्री-वेडिंग टीज़र + कपल सॉन्ग' } },
  // Photos & albums
  { id: 'edited-photos', category: 'prints', price: 5000, delivery: 30, active: true, name: { en: 'Edited Photos (colour graded)', gu: 'એડિટેડ ફોટો (કલર ગ્રેડેડ)', hi: 'एडिटेड फ़ोटो (कलर ग्रेडेड)' } },
  { id: 'photo-story', category: 'prints', price: 4000, delivery: 30, active: true, name: { en: 'Edited Photo Story', gu: 'એડિટેડ ફોટો સ્ટોરી', hi: 'एडिटेड फ़ोटो स्टोरी' } },
  { id: 'album-premium', category: 'prints', price: 14000, delivery: 45, active: true, name: { en: 'Premium Album (40 sheets)', gu: 'પ્રીમિયમ આલ્બમ (40 શીટ)', hi: 'प्रीमियम एल्बम (40 शीट)' } },
  { id: 'album-mini', category: 'prints', price: 4000, delivery: 45, active: true, name: { en: "Mini Album (parents' copy)", gu: 'મિની આલ્બમ (માતા-પિતા માટે)', hi: 'मिनी एल्बम (माता-पिता के लिए)' } },
  { id: 'canvas', category: 'prints', price: 2500, delivery: 30, active: true, name: { en: 'Canvas Frame (16×24)', gu: 'કેનવાસ ફ્રેમ (16×24)', hi: 'कैनवास फ्रेम (16×24)' } },
  // Data & storage
  { id: 'all-data', category: 'data', price: 0, delivery: 30, active: true, name: { en: 'All Photos & Full Videos', gu: 'બધા ફોટો અને ફુલ વિડિયો', hi: 'सभी फ़ोटो और फुल वीडियो' } },
  { id: 'raw-data', category: 'data', price: 3000, delivery: 15, active: true, name: { en: 'All Raw Data', gu: 'બધો રો ડેટા', hi: 'सारा रॉ डेटा' } },
  { id: 'hdd', category: 'data', price: 5500, delivery: 30, active: true, name: { en: 'Hard Disk (1 TB)', gu: 'હાર્ડ ડિસ્ક (1 TB)', hi: 'हार्ड डिस्क (1 TB)' } },
  { id: 'pendrive', category: 'data', price: 1200, delivery: 30, active: true, name: { en: 'Pen Drive (64 GB)', gu: 'પેન ડ્રાઇવ (64 GB)', hi: 'पेन ड्राइव (64 GB)' } },
];

export const DEFAULT_PRESETS: EventPreset[] = [
  { id: 'jal', name: { en: 'Jal', gu: 'જલ', hi: 'जल' } },
  { id: 'sagai', name: { en: 'Sagai (Engagement)', gu: 'સગાઈ', hi: 'सगाई' } },
  { id: 'kanku-pagla', name: { en: 'Kanku Pagla', gu: 'કંકુ પગલાં', hi: 'कंकु पगला' } },
  { id: 'sagai-kanku', name: { en: 'Sagai + Kanku Pagla', gu: 'સગાઈ + કંકુ પગલાં', hi: 'सगाई + कंकु पगला' } },
  { id: 'prewedding', name: { en: 'Pre-wedding Shoot', gu: 'પ્રી-વેડિંગ શૂટ', hi: 'प्री-वेडिंग शूट' } },
  { id: 'lagan-lekhan', name: { en: 'Lagan Lekhan', gu: 'લગ્ન લેખન', hi: 'लग्न लेखन' } },
  { id: 'haldi', name: { en: 'Haldi / Pithi', gu: 'હલ્દી / પીઠી', hi: 'हल्दी / पीठी' } },
  { id: 'mehndi', name: { en: 'Mehndi', gu: 'મહેંદી', hi: 'मेहंदी' } },
  { id: 'mandap', name: { en: 'Mandap', gu: 'મંડપ', hi: 'मंडप' } },
  { id: 'vana-rasam', name: { en: 'Vana Rasam', gu: 'વાના રસમ', hi: 'वाना रस्म' } },
  { id: 'dandiya', name: { en: 'Dandiya Raas', gu: 'દાંડિયા રાસ', hi: 'डांडिया रास' } },
  { id: 'mandap-dandiya', name: { en: 'Mandap + Dandiya', gu: 'મંડપ + દાંડિયા', hi: 'मंडप + डांडिया' } },
  { id: 'sangeet', name: { en: 'Sangeet', gu: 'સંગીત સંધ્યા', hi: 'संगीत संध्या' } },
  { id: 'wedding', name: { en: 'Wedding Day', gu: 'લગ્ન દિવસ', hi: 'शादी का दिन' } },
  { id: 'reception', name: { en: 'Reception', gu: 'રિસેપ્શન', hi: 'रिसेप्शन' } },
  { id: 'birthday', name: { en: 'Birthday Party', gu: 'જન્મદિવસ પાર્ટી', hi: 'जन्मदिन पार्टी' } },
  { id: 'family', name: { en: 'Family Function', gu: 'પારિવારિક પ્રસંગ', hi: 'पारिवारिक समारोह' } },
  { id: 'babyshower', name: { en: 'Baby Shower (Simant)', gu: 'સીમંત', hi: 'गोद भराई' } },
  { id: 'panchmasi', name: { en: 'Panchmasi', gu: 'પંચમાસી', hi: 'पंचमासी' } },
  { id: 'baby', name: { en: 'Baby Photoshoot', gu: 'બેબી ફોટોશૂટ', hi: 'बेबी फोटोशूट' } },
];

export const EVENT_TYPES: { id: string; name: L10n }[] = [
  { id: 'wedding', name: { en: 'Wedding', gu: 'લગ્ન', hi: 'शादी' } },
  { id: 'prewedding', name: { en: 'Pre-wedding', gu: 'પ્રી-વેડિંગ', hi: 'प्री-वेडिंग' } },
  { id: 'engagement', name: { en: 'Engagement', gu: 'સગાઈ', hi: 'सगाई' } },
  { id: 'birthday', name: { en: 'Birthday', gu: 'જન્મદિવસ', hi: 'जन्मदिन' } },
  { id: 'babyshower', name: { en: 'Baby Shower', gu: 'સીમંત', hi: 'गोद भराई' } },
  { id: 'baby', name: { en: 'Baby & Kids', gu: 'બેબી અને કિડ્સ', hi: 'बेबी और किड्स' } },
  { id: 'family', name: { en: 'Family Function', gu: 'પારિવારિક પ્રસંગ', hi: 'पारिवारिक समारोह' } },
  { id: 'corporate', name: { en: 'Corporate Event', gu: 'કોર્પોરેટ ઇવેન્ટ', hi: 'कॉर्पोरेट इवेंट' } },
  { id: 'other', name: { en: 'Other', gu: 'અન્ય', hi: 'अन्य' } },
];

const i = (id: string, qty = 1) => ({ id, qty });

export const DEFAULT_PACKAGES: PackageTemplate[] = [
  {
    id: 'pkg-silver',
    tier: 'silver',
    eventType: 'wedding',
    name: { en: 'Silver', gu: 'સિલ્વર', hi: 'सिल्वर' },
    tagline: { en: 'Classic coverage for intimate weddings', gu: 'નાના લગ્ન માટે ક્લાસિક કવરેજ', hi: 'छोटी शादियों के लिए क्लासिक कवरेज' },
    days: [
      { presetId: 'mandap-dandiya', items: [i('trad-photo'), i('trad-video')] },
      { presetId: 'wedding', items: [i('trad-photo'), i('trad-video'), i('candid-photo')] },
    ],
    deliverables: [i('edited-photos'), i('trad-film'), i('album-premium'), i('all-data'), i('pendrive')],
  },
  {
    id: 'pkg-gold',
    tier: 'gold',
    eventType: 'wedding',
    name: { en: 'Gold', gu: 'ગોલ્ડ', hi: 'गोल्ड' },
    tagline: { en: 'Candid & cinematic storytelling', gu: 'કેન્ડિડ અને સિનેમેટિક સ્ટોરીટેલિંગ', hi: 'कैंडिड और सिनेमैटिक स्टोरीटेलिंग' },
    days: [
      { presetId: 'haldi', items: [i('candid-photo'), i('semi-cine')] },
      { presetId: 'mandap-dandiya', items: [i('trad-photo'), i('trad-video'), i('candid-photo'), i('cinemato')] },
      { presetId: 'wedding', items: [i('trad-photo'), i('trad-video'), i('candid-photo'), i('cinemato'), i('drone')] },
      { presetId: 'reception', items: [i('trad-photo'), i('trad-video'), i('candid-photo')] },
    ],
    deliverables: [i('reels', 3), i('teaser'), i('highlight'), i('trad-film'), i('edited-photos'), i('album-premium'), i('album-mini', 2), i('all-data'), i('hdd')],
  },
  {
    id: 'pkg-royal',
    tier: 'royal',
    eventType: 'wedding',
    name: { en: 'Royal', gu: 'રોયલ', hi: 'रॉयल' },
    tagline: { en: 'The complete luxury experience', gu: 'સંપૂર્ણ લક્ઝરી અનુભવ', hi: 'संपूर्ण लक्ज़री अनुभव' },
    days: [
      { presetId: 'prewedding', items: [i('candid-photo'), i('cinemato'), i('drone')] },
      { presetId: 'sagai-kanku', items: [i('trad-photo'), i('trad-video'), i('candid-photo')] },
      { presetId: 'haldi', items: [i('candid-photo'), i('cinemato')] },
      { presetId: 'mandap-dandiya', items: [i('trad-photo'), i('trad-video'), i('candid-photo', 2), i('cinemato'), i('drone')] },
      { presetId: 'wedding', items: [i('trad-photo', 2), i('trad-video'), i('candid-photo', 2), i('cinemato', 2), i('drone'), i('fpv'), i('live-setup'), i('led-screen', 2)] },
      { presetId: 'reception', items: [i('trad-photo'), i('trad-video'), i('candid-photo'), i('cinemato'), i('led-screen')] },
    ],
    deliverables: [i('reels', 5), i('teaser'), i('highlight'), i('short-film'), i('trad-film'), i('same-day'), i('prewed-song'), i('edited-photos'), i('album-premium'), i('album-mini', 2), i('canvas'), i('all-data'), i('raw-data'), i('hdd')],
  },
];

export const DEFAULT_TERMS: Record<'en' | 'gu' | 'hi', string> = {
  en: [
    'This quotation is valid until the date mentioned above; prices may change after that.',
    'A 20% advance payment is required to confirm the booking and reserve the event date. The booking is confirmed only after this advance is received.',
    '60% of the payment is due on the first day of the event.',
    'The remaining 20% is due on delivery of the final videos.',
    'The booking advance (token amount) is strictly non-refundable. If the client cancels, the advance paid at the time of booking will not be refunded under any circumstances.',
    'Raw data will be delivered within 2–3 weeks after full payment is received, subject to our workload and schedule.',
    'Final edited photos and videos will be delivered within approximately 3–4 months.',
    'All equipment is regularly maintained and backups are kept, but we are not responsible for any loss of photos or videos caused by technical failure, equipment malfunction or data loss.',
    'For out-of-city events, travel and stay for the team are arranged by the client unless included above.',
    'Extra hours beyond the agreed schedule are charged additionally.',
    'Selected photos and videos may be used for our portfolio and social media unless you ask us not to in writing.',
  ].join('\n'),
  gu: [
    'આ ક્વોટેશન ઉપર જણાવેલ તારીખ સુધી માન્ય છે; ત્યાર બાદ ભાવમાં ફેરફાર થઈ શકે છે.',
    'બુકિંગ કન્ફર્મ કરવા અને પ્રસંગની તારીખ રિઝર્વ કરવા માટે 20% એડવાન્સ ચુકવણી જરૂરી છે. આ એડવાન્સ મળ્યા પછી જ બુકિંગ કન્ફર્મ ગણાશે.',
    'પ્રસંગના પહેલા દિવસે 60% ચુકવણી કરવાની રહેશે.',
    'બાકીની 20% રકમ ફાઈનલ વિડિયોની ડિલિવરી સમયે ચૂકવવાની રહેશે.',
    'બુકિંગ એડવાન્સ (ટોકન રકમ) પરત મળશે નહીં. ગ્રાહક બુકિંગ રદ કરે તો, બુકિંગ સમયે ચૂકવેલ એડવાન્સ કોઈ પણ સંજોગોમાં પરત કરવામાં આવશે નહીં.',
    'સંપૂર્ણ ચુકવણી મળ્યા પછી 2–3 અઠવાડિયામાં રો ડેટા આપવામાં આવશે, જે અમારા કામના ભારણ અને સમયપત્રક પર આધાર રાખે છે.',
    'ફાઈનલ એડિટ કરેલા ફોટો અને વિડિયો આશરે 3–4 મહિનામાં આપવામાં આવશે.',
    'તમામ સાધનોની નિયમિત જાળવણી થાય છે અને બેકઅપ રાખવામાં આવે છે, છતાં ટેકનિકલ ખામી, સાધનોની ખરાબી અથવા ડેટા લોસને કારણે ફોટો કે વિડિયો ગુમ થાય તો તેની જવાબદારી અમારી રહેશે નહીં.',
    'શહેર બહારના પ્રસંગો માટે, ઉપર સમાવેલ ન હોય તો ટીમની મુસાફરી અને રહેવાની વ્યવસ્થા ગ્રાહકે કરવાની રહેશે.',
    'નક્કી કરેલ સમય કરતાં વધારાના કલાકો માટે અલગથી ચાર્જ લાગશે.',
    'તમે લેખિતમાં ના કહો ત્યાં સુધી, પસંદગીના ફોટો અને વિડિયો અમારા પોર્ટફોલિયો અને સોશિયલ મીડિયા માટે ઉપયોગમાં લઈ શકાય છે.',
  ].join('\n'),
  hi: [
    'यह कोटेशन ऊपर दी गई तिथि तक मान्य है; इसके बाद कीमतों में बदलाव हो सकता है।',
    'बुकिंग कन्फर्म करने और कार्यक्रम की तारीख रिज़र्व करने के लिए 20% अग्रिम भुगतान आवश्यक है। यह अग्रिम मिलने के बाद ही बुकिंग कन्फर्म मानी जाएगी।',
    'कार्यक्रम के पहले दिन 60% भुगतान देना होगा।',
    'शेष 20% राशि फ़ाइनल वीडियो की डिलीवरी पर देनी होगी।',
    'बुकिंग अग्रिम (टोकन राशि) वापस नहीं होगी। ग्राहक द्वारा बुकिंग रद्द करने पर, बुकिंग के समय दिया गया अग्रिम किसी भी स्थिति में वापस नहीं किया जाएगा।',
    'पूरा भुगतान मिलने के 2–3 सप्ताह के भीतर रॉ डेटा दिया जाएगा, जो हमारे काम के भार और समय-सारणी पर निर्भर करेगा।',
    'फ़ाइनल एडिट किए गए फ़ोटो और वीडियो लगभग 3–4 महीनों में दिए जाएंगे।',
    'सभी उपकरणों का नियमित रखरखाव किया जाता है और बैकअप रखा जाता है, फिर भी तकनीकी खराबी, उपकरण की गड़बड़ी या डेटा लॉस के कारण फ़ोटो या वीडियो खो जाने पर हम ज़िम्मेदार नहीं होंगे।',
    'शहर से बाहर के कार्यक्रमों के लिए, यदि ऊपर शामिल न हो, तो टीम की यात्रा और ठहरने की व्यवस्था ग्राहक को करनी होगी।',
    'तय समय से अधिक घंटों के लिए अलग से शुल्क लगेगा।',
    'जब तक आप लिखित में मना न करें, चुनिंदा फ़ोटो और वीडियो हमारे पोर्टफोलियो और सोशल मीडिया के लिए उपयोग किए जा सकते हैं।',
  ].join('\n'),
};

/** Payment schedule: 20% to book, 60% on the first event day, 20% on final delivery. */
export const DEFAULT_SCHEDULE: Stage[] = [
  { uid: 'st-1', pct: 20, label: { en: 'Booking advance (to confirm the date)', gu: 'બુકિંગ એડવાન્સ (તારીખ કન્ફર્મ કરવા)', hi: 'बुकिंग अग्रिम (तारीख कन्फर्म करने के लिए)' } },
  { uid: 'st-2', pct: 60, label: { en: 'On the first day of the event', gu: 'પ્રસંગના પહેલા દિવસે', hi: 'कार्यक्रम के पहले दिन' } },
  { uid: 'st-3', pct: 20, label: { en: 'On delivery of the final videos', gu: 'ફાઈનલ વિડિયોની ડિલિવરી સમયે', hi: 'फ़ाइनल वीडियो की डिलीवरी पर' } },
];

/** Hashes of the first version's default terms, so untouched copies can be updated. */
export const OLD_TERMS_HASH: Record<'en' | 'gu' | 'hi', string> = { en: 'j22drw', gu: 'pz5428', hi: 'ew1mcq' };
export function textHash(s: string) {
  let x = 5381;
  for (let i = 0; i < s.length; i++) x = ((x * 33) ^ s.charCodeAt(i)) >>> 0;
  return x.toString(36);
}

export const DEFAULT_STUDIO: Studio = {
  name: 'iKhodal Creation',
  owner: 'Parthiv Vadi',
  phone: '+91 99786 35321',
  phone2: '',
  email: 'vadiparthiv42@gmail.com',
  address: 'Mahi Studio, Pedak Rd, opp. Swami Vivekananda Swimming Pool, Gujarat Society, Arya Nagar, Rajkot, Gujarat 360003',
  mapLink: 'https://maps.app.goo.gl/Gvveep1YBdpNAjYy8',
  instagram: 'frames_by_parthiv',
  website: '',
  gstin: '',
  upi: '',
  bank: '',
};

export function defaultSettings(): Settings {
  return {
    version: 1,
    rev: 2,
    uiLang: 'en',
    studio: { ...DEFAULT_STUDIO },
    rates: DEFAULT_RATES.map((r) => ({ ...r, name: { ...r.name } })),
    presets: DEFAULT_PRESETS,
    packages: DEFAULT_PACKAGES,
    terms: { ...DEFAULT_TERMS },
    schedule: DEFAULT_SCHEDULE.map((s) => ({ ...s, label: { ...s.label } })),
    gstRate: 18,
    gstDefault: false,
    validityDays: 15,
    prefix: 'IKC',
    nextSeq: 1,
  };
}
