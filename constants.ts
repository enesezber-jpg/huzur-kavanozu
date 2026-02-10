import { Emotion, Verse } from './types';

export const INITIAL_VERSES: Record<string, Verse[]> = {
  whyme: [
    { text: "İnsanlar, (sadece) 'İman ettik' demekle, hiç sınanmadan bırakılacaklarını mı sandılar? Andolsun ki biz, onlardan öncekileri de sınadık.", source: "Ankebut Suresi, 2-3", note: "Bir kuyumcunun altını ateşe tutması, onu yakmak için değil, saf ve değerli hale getirmek içindir. Allah seni 'has kul' yapmak için imtihan ateşinde parlatıyor." },
    { text: "Müslümanın başına gelen yorgunluk, hastalık, endişe, hüzün, eziyet, gam ve hatta ayağına batan bir diken bile yoktur ki, Allah bu sebeple onun hatalarını affetmesin.", source: "Buhari", note: "Ayağına batan küçücük bir diken bile boşa gitmiyor. Şu an çektiğin sıkıntılar bir arınma kurnasıdır; yıkanıyorsun, üzülme." },
    { text: "Yeryüzünde vuku bulan hiçbir musibet yoktur ki, biz onu yaratmadan önce bir kitapta yazılmış olmasın.", source: "Hadid Suresi, 22", note: "'Keşke' deme. O olay sen doğmadan senin hayrın için yazıldı. Kalemi tutan O, senaryo kusursuz." },
    { text: "Eyyüb’ü de an! Hani Rabbine: 'Başıma bu dert geldi. Ama sen merhametlilerin en merhametlisin' diye niyaz etmişti.", source: "Enbiya Suresi, 83", note: "Hz. Eyyüb yıllarca en ağır hastalıklarla sınandı ama 'Rabbim beni unuttu' demedi. Sabrın sonu selamet olacak." },
    { text: "Sizin hayır sandığınız şer, şer sandığınız şeyde hayır olabilir. Allah bilir, siz bilemezsiniz.", source: "Bakara Suresi, 216", note: "Hz. Musa ve Hızır kıssasını hatırla. Gemi delindiğinde 'felaket' dediler, oysa o delik onları korsanlardan kurtardı." }
  ],
  sad_yas: [
    { text: "O seni yetim bulup barındırmadı mı?", source: "Duha Suresi, 6", note: "Peygamberimiz (s.a.v) en büyük yasları taşıdı ama Rabbi onu hiç bırakmadı. Seni de bırakmayacak." },
    { text: "Onlar ki, kendilerine bir musibet geldiğinde 'İnna lillahi ve inna ileyhi raciun' derler.", source: "Bakara Suresi, 156", note: "'Benim sahibim Allah' demek, kalbi teslimiyetle ferahlatmaktır." }
  ],
  anxious: [
    { text: "Allah kuluna yetmez mi?", source: "Zümer Suresi, 36", note: "Kainatın sahibi senin yanındayken, aciz sebepler sana ne yapabilir?" },
    { text: "Allah bize yeter, O ne güzel vekildir.", source: "Âl-i İmrân Suresi, 173", note: "Dertlerini O'na devret. Gerçek bir vekil, işini aslından daha iyi takip eder." }
  ],
  hopeless: [
    { text: "Allah’ın rahmetinden ümit kesmeyin.", source: "Zümer Suresi, 53", note: "Günahın veya derdin ne kadar büyük olursa olsun, O'nun rahmeti hepsinden büyüktür." }
  ],
  lonely: [
    { text: "Biz ona şah damarından daha yakınız.", source: "Kaf Suresi, 16", note: "Herkes gitse de O gitmez. Yalnızlık, sadece O'nunla baş başa kalman için bir davettir." }
  ],
  tired: [
    { text: "Şüphesiz güçlükle beraber bir kolaylık vardır.", source: "İnşirah Suresi, 5", note: "Yokuşun bittiği yerdesin. Biraz daha sabır, manzara çok güzel olacak." }
  ],
  angry: [
    { text: "Öfkelendiğinde sus.", source: "Hadis-i Şerif", note: "Öfke şeytandandır. Susmak, ruhundaki yangına su serpmektir." }
  ],
  // Empty arrays for other emotions trigger AI immediately
  indecisive: [],
  happy: [],
  grateful: [],
  scared: [],
  confused: []
};

export const EMOTIONS_LIST: Emotion[] = [
  { id: 'whyme', label: 'Neden Ben?', colorClass: 'bg-stone-100 hover:bg-stone-200', iconName: 'HelpCircle' },
  { id: 'sad_yas', label: 'Hüzünlü / Yas', colorClass: 'bg-blue-50 hover:bg-blue-100', iconName: 'CloudRain' },
  { id: 'anxious', label: 'Kaygılı', colorClass: 'bg-purple-50 hover:bg-purple-100', iconName: 'Activity' },
  { id: 'hopeless', label: 'Umutsuz', colorClass: 'bg-gray-100 hover:bg-gray-200', iconName: 'Anchor' },
  { id: 'lonely', label: 'Yalnız', colorClass: 'bg-indigo-50 hover:bg-indigo-100', iconName: 'Moon' },
  { id: 'angry', label: 'Öfkeli', colorClass: 'bg-red-50 hover:bg-red-100', iconName: 'Flame' },
  { id: 'indecisive', label: 'Kararsız', colorClass: 'bg-yellow-50 hover:bg-yellow-100', iconName: 'Split' },
  { id: 'tired', label: 'Yorgun', colorClass: 'bg-orange-50 hover:bg-orange-100', iconName: 'BatteryLow' },
  { id: 'happy', label: 'Mutlu', colorClass: 'bg-green-50 hover:bg-green-100', iconName: 'Sun' },
  { id: 'grateful', label: 'Minnettar', colorClass: 'bg-teal-50 hover:bg-teal-100', iconName: 'HeartHandshake' },
  { id: 'scared', label: 'Korkmuş', colorClass: 'bg-slate-100 hover:bg-slate-200', iconName: 'ShieldAlert' },
  { id: 'confused', label: 'Kafası Karışık', colorClass: 'bg-pink-50 hover:bg-pink-100', iconName: 'Wind' },
];