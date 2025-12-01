import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp, 
  getDocs,
  where,
  writeBatch,
  doc
} from 'firebase/firestore';
import { 
  Trophy, 
  Timer, 
  Calculator, 
  Download, 
  RefreshCw, 
  Lock, 
  LogOut, 
  User, 
  CheckCircle, 
  XCircle,
  ChevronRight,
  School,
  Sparkles,
  AlertTriangle,
  FileSpreadsheet,
  ArrowRightLeft,
  Percent,
  HelpCircle,
  Delete,
  Space,
  Medal,
  Star,
  Zap,
  Target,
  TrendingUp,
  Award,
  Loader,
  Crown,
  Filter,
  Info,
  Wifi,
  WifiOff
} from 'lucide-react';

// --- Firebase Configuration (User Provided) ---
const firebaseConfig = {
  apiKey: "AIzaSyCNmqtzcE444Z6wMNYt9VG967NbA12atoQ",
  authDomain: "chuntok-math-multiplication.firebaseapp.com",
  projectId: "chuntok-math-multiplication",
  storageBucket: "chuntok-math-multiplication.firebasestorage.app",
  messagingSenderId: "305046051528",
  appId: "1:305046051528:web:80a33abd04f41b811863fd",
  measurementId: "G-KQRB5MGJWY"
};

// Initialize Firebase
let app, auth, db;
try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (e) {
  console.error("Firebase Init Error:", e);
}

// 獨立資料夾設定
const APP_ID_PATH = 'chuntok_math_master_v1';
const COLLECTION_NAME = 'scores'; 

// --- Constants & Types ---
const GRADES = [1, 2, 3, 4, 5, 6];
const CLASSES = ['信', '望', '愛'];
const STUDENT_NUMBERS = Array.from({length: 30}, (_, i) => String(i + 1).padStart(2, '0'));

const NUMBER_TYPES = [
  { id: 'integer', label: '🔢 整數' },
  { id: 'decimal', label: '🔹 小數' },
  { id: 'fraction', label: '📊 分數' },
  { id: 'percent', label: '٪ 百分數' },
];

const OPERATIONS = [
  { id: 'add', label: '➕ 加法' },
  { id: 'sub', label: '➖ 減法' },
  { id: 'mul', label: '✖️ 乘法' },
  { id: 'div', label: '➗ 除法' },
  { id: 'mix_as', label: '➕➖ 加減混合' },
  { id: 'mix_md', label: '✖️➗ 乘除混合' },
  { id: 'mix_all', label: '🔀 四則混合' },
  { id: 'conv_p_d', label: '🔹 小數互化' },
  { id: 'conv_p_f', label: '📊 分數互化' },
  { id: 'conv_p_mix', label: '🔀 三者互化' },
];

const DIFFICULTIES = [
  { id: 'basic', label: '⭐ 基礎題' },
  { id: 'advanced', label: '⭐⭐ 進階題' },
  { id: 'challenge', label: '🔥🔥 挑戰題' },
  { id: 'master', label: '🏆 大師賽' }
];

const GROWTH_QUOTES = [
  "錯誤是學習的最佳機會！", "還未做到，不是做不到！", "你的大腦就像肌肉，越練越強！",
  "困難代表你正在進步！", "不要說「我不行」，要說「我試試」！", "今天的努力是明天的實力！",
  "失敗只是成功的墊腳石！", "重點不是你有多聰明，而是你有多努力！", "相信自己，你比想像中更強大！",
  "每一個難題都是升級的挑戰！", "數學不只是計算，更是思考的藝術！", "多算一題，就多一份自信！",
  "堅持到底，答案就在轉角！", "犯錯沒關係，重要的是從中學習！", "你是數學小天才，只要你不放棄！",
  "挑戰難題，讓大腦更靈活！", "每天進步一點點，累積起來就是大躍進！", "學習新東西的感覺真棒！",
  "遇到困難深呼吸，再試一次！", "你的潛力無限大！"
];

const RANK_TITLES = [
  { title: "🏆 練功房盟主", desc: "武功蓋世，位列榜首" },
  { title: "🎖️ 一品高手", desc: "功夫非凡，名震江湖" },
  { title: "🎗️ 二品劍客", desc: "劍術超群，聲名遠揚" },
  { title: "⭐ 三品戰神", desc: "戰績彪悍，漸露鋒芒" },
  { title: "💫 四品俠士", desc: "修為日深，前景似錦" },
  { title: "✨ 五品劍手", desc: "勤學苦練，進步神速" },
  { title: "🌟 六品刀手", desc: "初展身手，潛力無限" },
  { title: "💥 七品練家子", desc: "脫穎而出，鋒芒初露" },
  { title: "🔥 八品學徒", desc: "日夜習武，不懈追求" },
  { title: "💪 九品新手", desc: "初入練功房，揚帆起航" }
];

// --- Math Helper Functions ---
const getRandomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const formatNum = (n) => parseFloat(n.toFixed(4)); 
const gcd = (a, b) => !b ? a : gcd(b, a % b);

const simplify = (n, d) => {
  const common = gcd(Math.abs(n), Math.abs(d));
  return [n / common, d / common];
};

const fracToString = (n, d) => {
  if (d === 0) return "0";
  if (n === 0) return "0";
  const [sn, sd] = simplify(n, d);
  if (sd === 1) return `${sn}`;
  const w = Math.floor(Math.abs(sn) / sd);
  const rem = Math.abs(sn) % sd;
  if (w > 0) return `${sn < 0 ? '-' : ''}${w} ${rem}/${sd}`;
  return `${sn}/${sd}`;
};

const parseFractionInput = (str) => {
  try {
    str = str.trim();
    let val = 0;
    if (str.includes(' ')) {
      const parts = str.split(' ');
      const w = parseInt(parts[0]);
      if (parts[1].includes('/')) {
        const [n, d] = parts[1].split('/').map(x => parseInt(x));
        val = w + (n / d);
      } else {
        val = w; 
      }
    } else if (str.includes('/')) {
      const [n, d] = str.split('/').map(x => parseInt(x));
      val = n / d;
    } else {
      val = parseFloat(str);
    }
    return val;
  } catch (e) {
    return NaN;
  }
};

const formatDuration = (seconds) => {
  if (seconds < 60) return `${seconds}秒`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}分${s}秒`;
};

const getShortLabel = (list, id) => {
    const l = list.find(x => x.id === id)?.label || id;
    if (!l) return id;
    if (l.includes('大師賽')) return '大師賽';
    return l.split(' ').pop(); 
};

const roundTo = (num, places) => {
    const factor = Math.pow(10, places);
    return Math.round(num * factor) / factor;
};

// --- Math Generation Logic ---
const generateQuestion = (grade, numType, op, diff) => {
  let qText = "";
  let answer = 0;
  let answerDisplay = ""; 
  let layout = 'horizontal'; 
  let inputMode = 'standard'; 
  let remainder = 0; 
  let requiresPercent = false; 
  let roundingInstruction = ""; 

  if (diff === 'basic') {
    if (['add', 'sub', 'mul'].includes(op) && (numType === 'integer' || numType === 'decimal')) {
      layout = 'vertical';
      inputMode = 'reverse'; 
    } else if (op === 'div' && (numType === 'integer' || numType === 'decimal')) {
      layout = 'vertical_div';
    }
  }

  // --- INTEGER LOGIC ---
  if (numType === 'integer') {
    let a=0, b=0, c=0;
    if (op === 'add') {
      if (grade === 1) {
        if (diff === 'basic') { a = getRandomInt(1, 10); b = getRandomInt(1, 9); } 
        else if (diff === 'advanced') { a = getRandomInt(10, 80); b = getRandomInt(1, 9); } 
        else { a = getRandomInt(15, 60); b = getRandomInt(15, 30); } 
      } else if (grade === 2) {
        if (diff === 'basic') { a = getRandomInt(100, 800); b = getRandomInt(1, 50); }
        else if (diff === 'advanced') { a = getRandomInt(100, 800); b = getRandomInt(10, 99); }
        else { a = getRandomInt(100, 600); b = getRandomInt(50, 200); } 
      } else { 
        a = getRandomInt(1000, 8000); b = getRandomInt(100, 1000);
      }
      if (diff === 'basic' && a < b) [a, b] = [b, a]; 
      
      qText = `${a} + ${b} = ?`;
      answer = a + b;
      if (diff === 'challenge' && grade >= 2) {
         c = getRandomInt(10, 100);
         qText = `${a} + ${b} + ${c} = ?`;
         answer = a + b + c;
      }
    } 
    else if (op === 'sub') {
      if (grade === 1) {
        a = getRandomInt(5, 18); b = getRandomInt(1, a-1);
        if (diff === 'basic') { while((a%10) < (b%10)) { a = getRandomInt(5, 18); b = getRandomInt(1, a-1); } }
      } else if (grade === 2) {
         a = getRandomInt(100, 900); b = getRandomInt(10, 99);
         if (diff === 'basic') { while((a%10) < (b%10)) { a = getRandomInt(100, 900); b = getRandomInt(10, 99); } }
      } else {
         a = getRandomInt(1000, 9000); b = getRandomInt(100, 1000);
      }
      if (a < b) [a, b] = [b, a]; 
      qText = `${a} - ${b} = ?`;
      answer = a - b;
    }
    else if (op === 'mul') {
      if (grade === 2) {
         if (diff === 'basic') { a = [2,5,10][getRandomInt(0,2)]; b = getRandomInt(1,9); }
         else { a = getRandomInt(2,9); b = getRandomInt(2,9); }
      } else if (grade === 3) {
         if (diff === 'basic') { a = getRandomInt(2,9); b = getRandomInt(2,9); } 
         else { a = getRandomInt(11, 99); b = getRandomInt(2, 9); } 
      } else if (grade === 4) {
         if (diff === 'challenge') { a = getRandomInt(100, 999); b = getRandomInt(2, 9); } 
         else { a = getRandomInt(11, 99); b = getRandomInt(2, 9); }
      } else { 
         if (diff === 'challenge') { a = getRandomInt(100, 999); b = getRandomInt(11, 99); } 
         else { a = getRandomInt(100, 999); b = getRandomInt(2, 9); } 
      }
      if (diff === 'basic' && a < b) [a, b] = [b, a]; 
      qText = `${a} × ${b} = ?`;
      answer = a * b;
    }
    else if (op === 'div') {
      let allowRemainder = false;
      if (diff !== 'basic') allowRemainder = true;
      if (grade === 2) {
         b = getRandomInt(2, 9);
         let qVal = getRandomInt(2, 9);
         a = b * qVal;
         if (allowRemainder) a += getRandomInt(1, b-1); 
      } else if (grade === 3) {
         b = getRandomInt(2, 9);
         a = getRandomInt(10, 99); 
         if (!allowRemainder) a = Math.floor(a/b) * b; 
      } else if (grade === 4) {
         b = getRandomInt(2, 9);
         a = getRandomInt(100, 999); 
         if (!allowRemainder) a = Math.floor(a/b) * b;
      } else { 
         b = getRandomInt(11, 40); 
         a = getRandomInt(100, 999);
         if (!allowRemainder) a = Math.floor(a/b) * b;
      }
      qText = `${a} ÷ ${b} = ?`;
      answer = Math.floor(a / b);
      remainder = a % b;
      if (remainder > 0) answerDisplay = `${answer}餘${remainder}`; 
      else answerDisplay = answer.toString();
    }
    else if (op.startsWith('mix') || diff === 'challenge') {
       if (diff === 'challenge') {
          let x = getRandomInt(2,10), y = getRandomInt(2,10), z = getRandomInt(2,10);
          if (grade >= 3) {
             let sum = x*10 + y*10;
             while (sum % z !== 0) { z = getRandomInt(2,9); } 
             qText = `(${x*10} + ${y*10}) ÷ ${z} = ?`;
             answer = sum / z;
          } else {
             qText = `${x*10} - ${y} + ${z} = ?`;
             answer = x*10 - y + z;
          }
       } else {
          a = getRandomInt(10, 50); b = getRandomInt(5, 20); c = getRandomInt(2, 10);
          qText = `${a} + ${b} - ${c} = ?`;
          answer = a + b - c;
       }
    }
  }

  // --- DECIMAL LOGIC ---
  else if (numType === 'decimal') {
    let prec = (grade === 4) ? 1 : 2; 
    const getD = () => parseFloat((Math.random() * 20).toFixed(prec));
    let a = getD();
    let b = getD();

    if (op === 'add') {
      if (diff === 'basic' && a < b) [a, b] = [b, a]; 
      qText = `${a} + ${b} = ?`;
      answer = formatNum(a + b);
    } else if (op === 'sub') {
      if (a < b) [a, b] = [b, a]; 
      qText = `${a} - ${b} = ?`;
      answer = formatNum(a - b);
    } 
    else if (op === 'mul') {
      if (diff === 'basic') {
         a = parseFloat((getRandomInt(100, 999) / 100).toFixed(2)); 
         b = getRandomInt(2, 9);
      }
      else if (grade === 4) {
         b = getRandomInt(2, 9);
      }
      
      if (diff === 'basic' && a < b) [a, b] = [b, a]; 
      qText = `${a} × ${b} = ?`;
      let exactAns = a * b;
      answer = formatNum(exactAns);

      if ((diff === 'advanced' || diff === 'challenge' || diff === 'master') && grade >= 5) {
         const decPart = exactAns.toString().split('.')[1] || '';
         const needsRounding = decPart.length >= 3;
         
         if ((needsRounding && Math.random() < 0.9) || (!needsRounding && Math.random() < 0.2)) {
            const rType = getRandomInt(1, 2);
            roundingInstruction = rType===1 ? "(取近似值至十分位)" : "(取近似值至百分位)";
            answer = roundTo(exactAns, rType);
         }
      }
    } 
    else if (op === 'div') {
       let ans = getD();
       if (grade === 4) b = getRandomInt(2, 9); 
       else b = (diff === 'basic' ? getRandomInt(2,9) : getD());
       
       b = parseFloat(b.toFixed(1));
       if (b === 0) b = 2;
       
       if (diff === 'basic') {
          ans = parseFloat(ans.toFixed(1));
          a = formatNum(ans * b);
          qText = `${a} ÷ ${b} = ?`;
          answer = ans;
       } else {
          a = getD();
          b = grade === 4 ? getRandomInt(2, 9) : getD();
          if (b===0) b=2;
          
          qText = `${a} ÷ ${b} = ?`;
          let exactAns = a / b;
          answer = formatNum(exactAns);

          if ((diff === 'advanced' || diff === 'challenge' || diff === 'master') && grade === 6) {
             const decPart = exactAns.toString().split('.')[1] || '';
             if ((decPart.length >= 3 && Math.random() < 0.9) || Math.random() < 0.2) {
                const rType = getRandomInt(1, 2);
                roundingInstruction = rType===1 ? "(取近似值至十分位)" : "(取近似值至百分位)";
                answer = roundTo(exactAns, rType);
             }
          }
       }
    }
  }

  // --- FRACTION LOGIC ---
  else if (numType === 'fraction') {
    const genFrac = (forceMixed = false) => {
        let d = getRandomInt(2, 12);
        let isMixed = forceMixed || (grade >= 4 && diff !== 'basic' && Math.random() > 0.4);
        let w = isMixed ? getRandomInt(1, 3) : 0;
        let n = getRandomInt(1, d-1);
        return { w, n, d, val: w + n/d, num: w*d + n, den: d };
    }

    let f1 = genFrac();
    let f2 = genFrac();
    
    if (grade >= 5 && diff !== 'basic') {
       while (f1.d === f2.d) { f2 = genFrac(); } 
    } else if (grade === 4 && diff !== 'basic') {
        f2.d = f1.d; 
    }

    const fmt = (f) => f.w > 0 ? `${f.w} ${f.n}/${f.d}` : `${f.n}/${f.d}`;

    let resNum = 0;
    let resDen = 1;

    if (op === 'add') {
      qText = `${fmt(f1)} + ${fmt(f2)} = ?`;
      resDen = f1.den * f2.den;
      resNum = f1.num * f2.den + f2.num * f1.den;
    } else if (op === 'sub') {
       if (f1.val < f2.val) { [f1, f2] = [f2, f1]; }
       qText = `${fmt(f1)} - ${fmt(f2)} = ?`;
       resDen = f1.den * f2.den;
       resNum = f1.num * f2.den - f2.num * f1.den;
    } else if (op === 'mul') {
       qText = `${fmt(f1)} × ${fmt(f2)} = ?`;
       resNum = f1.num * f2.num;
       resDen = f1.den * f2.den;
    } else if (op === 'div') {
       qText = `${fmt(f1)} ÷ ${fmt(f2)} = ?`;
       resNum = f1.num * f2.den;
       resDen = f1.den * f2.num;
    }
    else if (['mix_as', 'mix_md', 'mix_all'].includes(op) || diff === 'challenge') {
       let f3 = genFrac();
       qText = `${fmt(f1)} + ${fmt(f2)} - ${fmt(f3)} = ?`;
       resDen = f1.den * f2.den * f3.den;
       let n1 = f1.num * (f2.den * f3.den);
       let n2 = f2.num * (f1.den * f3.den);
       let n3 = f3.num * (f1.den * f2.den);
       resNum = n1 + n2 - n3;
       while(resNum < 0) {
          return generateQuestion(grade, numType, op, diff); 
       }
    }

    answer = resNum / resDen;
    answerDisplay = fracToString(resNum, resDen);
  }

  // --- PERCENTAGE LOGIC ---
  else if (numType === 'percent') {
     let val = getRandomInt(1, 100);
     if (op === 'conv_p_d') { 
        if (Math.random() > 0.5) {
           qText = `${val}% = ? (小數)`;
           answer = val / 100;
        } else {
           let dVal = val / 100;
           qText = `${dVal} = ? %`;
           answer = val;
           requiresPercent = true; 
        }
     } else if (op === 'conv_p_f') { 
        let denoms = [2, 4, 5, 10, 20, 25, 50];
        let d = denoms[getRandomInt(0, denoms.length-1)];
        let n = getRandomInt(1, d-1);
        if (Math.random() > 0.5) {
           let pVal = (n/d)*100;
           qText = `${pVal}% = ? (分數)`;
           answer = n/d;
           answerDisplay = `${n}/${d}`;
        } else {
           qText = `${n}/${d} = ? %`;
           answer = (n/d) * 100;
           requiresPercent = true;
        }
     } else { 
        let v = getRandomInt(1, 100);
        qText = `${v}% = ? (小數)`;
        answer = v/100;
     }
  }

  if (!answerDisplay) {
     if (remainder > 0) answerDisplay = `${Math.floor(answer)}餘${remainder}`;
     else if (requiresPercent) answerDisplay = `${answer}%`;
     else answerDisplay = answer.toString();
  }

  return { q: qText, a: answer, type: numType, layout, inputMode, remainder, answerDisplay, requiresPercent, roundingInstruction };
};

// --- Master Cup Question Generator ---
const generateMasterCupQuestions = (grade) => {
   const qs = [];
   const count = 30;
   
   for(let i=0; i<count; i++) {
      let type = 'integer';
      let op = 'add';
      
      if (grade >= 4 && Math.random() < 0.3) type = 'decimal';
      else if (grade >= 3 && Math.random() < 0.3) type = 'fraction';
      else if (grade === 6 && Math.random() < 0.2) type = 'percent';
      
      const r = Math.random();
      if (r < 0.25) op = 'add';
      else if (r < 0.5) op = 'sub';
      else if (r < 0.75) op = 'mul';
      else op = 'div';
      
      if (!isAvailable(grade, type, op)) {
         type = 'integer'; op = 'add';
      }
      
      if (type === 'percent') op = ['conv_p_d', 'conv_p_f', 'conv_p_mix'][getRandomInt(0,2)];

      qs.push(generateQuestion(grade, type, op, 'advanced'));
   }
   return qs;
};

const isAvailable = (grade, type, op) => {
  if (type === 'master_cup') return true;
  if (grade <= 2) {
    if (type !== 'integer') return false;
    if (grade === 1 && !['add', 'sub'].includes(op)) return false;
    if (grade === 2 && !['add', 'sub', 'mul', 'div', 'mix_as', 'mix_md'].includes(op)) return false;
    return true;
  }
  if (grade === 3) {
     if (type === 'percent' || type === 'decimal') return false;
     if (type === 'fraction' && !['add', 'sub'].includes(op)) return false;
     if (op.startsWith('conv')) return false; 
     return true;
  }
  if (grade === 4) {
     if (type === 'percent') return false;
     if (type === 'fraction' && !['add', 'sub'].includes(op)) return false;
     if (type === 'decimal') { if (!['add', 'sub'].includes(op)) return false; }
     if (op.startsWith('conv')) return false; 
     return true;
  }
  if (grade === 5) {
     if (type === 'percent') return false;
     if (op.startsWith('conv')) return false;
     if (type === 'decimal' && (op === 'div' || op === 'mix_md' || op === 'mix_all')) return false;
     return true;
  }
  if (grade === 6) {
     if (type === 'percent') {
        if (['conv_p_d', 'conv_p_f', 'conv_p_mix'].includes(op)) return true;
        return false; 
     }
     if (op.startsWith('conv')) return false; 
     return true;
  }
  return true;
};

// --- Components ---

const FractionRender = ({ text }) => {
  if (!text) return null;
  const parse = (s) => {
    s = s.trim();
    if (!s) return null;
    let whole = "", num = "", den = "";
    if (s.includes(' ')) {
      const parts = s.split(' ');
      whole = parts[0];
      if (parts[1].includes('/')) {
        [num, den] = parts[1].split('/');
      }
    } else if (s.includes('/')) {
      [num, den] = s.split('/');
    } else {
      whole = s;
    }
    return { whole, num, den };
  };

  const parts = text.split(/([\+\-×÷=])/).map(p => p.trim()).filter(p => p);

  return (
    <div className="flex items-center gap-2 flex-wrap justify-center font-bold text-gray-800">
      {parts.map((part, idx) => {
        if (['+', '-', '×', '÷', '=', '?'].includes(part)) return <span key={idx} className="mx-1 text-3xl">{part}</span>;
        if (part.includes('%') || part.includes('(') || part.includes(')')) return <span key={idx} className="text-3xl">{part}</span>;
        const f = parse(part);
        if (!f) return <span key={idx} className="text-3xl">{part}</span>;
        return (
          <div key={idx} className="flex items-center">
            {f.whole && <span className="mr-1 text-3xl">{f.whole}</span>}
            {f.num && f.den && (
              <div className="flex flex-col items-center mx-1 leading-none">
                <span className="border-b-2 border-gray-800 pb-0.5 mb-0.5 text-xl">{f.num}</span>
                <span className="text-xl">{f.den}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const QuoteFooter = () => {
  const quote = useMemo(() => GROWTH_QUOTES[Math.floor(Math.random() * GROWTH_QUOTES.length)], []);
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-yellow-400 p-2 text-center text-yellow-900 font-bold border-t-4 border-yellow-500 z-50 text-sm md:text-base">
      <div className="flex items-center justify-center gap-2">
        <Sparkles size={16} />
        <span>{quote}</span>
        <Sparkles size={16} />
      </div>
      <div className="text-[10px] text-yellow-800 mt-1">© 真鐸學校 數學科 數學練功房</div>
    </div>
  );
};

// --- View Components (Defined before main component to avoid hoisting issues) ---

const LoginView = ({ onLogin, userData, setUserData }) => (
  <div className="max-w-md mx-auto bg-white p-8 rounded-xl shadow-2xl border-4 border-yellow-400 mb-20 animate-fade-in relative overflow-hidden">
    <div className="absolute top-0 left-0 w-full h-4 bg-yellow-400"></div>
    <div className="text-center mb-8">
      <School className="w-20 h-20 mx-auto text-blue-600 mb-4" />
      <h2 className="text-2xl font-bold text-gray-600">真鐸學校</h2>
      <h1 className="text-4xl font-black text-blue-800 tracking-wider mt-2">數學練功房</h1>
      
      {/* Connection Status Check */}
      <div className="mt-4 flex justify-center">
         {auth?.currentUser ? 
           <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded flex items-center gap-1"><Wifi size={12}/> 資料庫已連線</span> :
           <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded flex items-center gap-1"><WifiOff size={12}/> 資料庫未連線 (請檢查網路或Firebase設定)</span>
         }
      </div>
    </div>
    <div className="space-y-5">
      <div>
        <label className="block text-gray-700 font-bold mb-2 text-lg">年級</label>
        <div className="grid grid-cols-6 gap-2">
          {GRADES.map(g => (
            <button key={g} onClick={() => setUserData({...userData, grade: g})}
              className={`py-3 rounded-lg font-bold border-2 transition ${userData.grade === g ? 'bg-blue-600 text-white border-blue-700 shadow-md transform scale-105' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}>
              P{g}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-gray-700 font-bold mb-2 text-lg">班別</label>
        <div className="grid grid-cols-3 gap-3">
          {CLASSES.map(c => (
            <button key={c} onClick={() => setUserData({...userData, classStr: c})}
              className={`py-3 rounded-lg font-bold border-2 transition ${userData.classStr === c ? 'bg-green-600 text-white border-green-700 shadow-md transform scale-105' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}>
              {c}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="block text-gray-700 font-bold mb-2 text-lg">學號</label>
        <select value={userData.number} onChange={(e) => setUserData({...userData, number: e.target.value})}
          className="w-full text-center text-xl p-4 border-2 border-gray-300 rounded-xl bg-gray-50 focus:border-blue-500 outline-none">
          {STUDENT_NUMBERS.map(num => <option key={num} value={num}>{num} 號</option>)}
        </select>
      </div>
      <button onClick={onLogin} className="w-full py-4 bg-yellow-400 hover:bg-yellow-500 text-yellow-900 font-black text-2xl rounded-xl shadow-lg border-b-4 border-yellow-600 active:scale-95 transition mt-4">
        開始練功！
      </button>
    </div>
    <div className="mt-8 pt-4 border-t text-center">
      <button onClick={() => window.appSetState('teacher')} className="text-gray-400 text-sm flex items-center justify-center gap-1 w-full hover:text-gray-600"><Lock size={14}/> 老師後台</button>
    </div>
  </div>
);

const MenuView = ({ userData, setAppState, config, setConfig, menuStep, setMenuStep, startQuiz, startMasterCup }) => {
    const validTypes = NUMBER_TYPES.filter(t => OPERATIONS.some(op => isAvailable(userData.grade, t.id, op.id)));
    const validOps = OPERATIONS.filter(op => isAvailable(userData.grade, config.type, op.id));

    return (
      <div className="max-w-4xl mx-auto bg-white min-h-[600px] rounded-xl shadow-xl overflow-hidden border-4 border-blue-500 flex flex-col mb-16 animate-fade-in">
        <div className="bg-blue-600 p-4 text-white flex justify-between items-center shadow-md">
          <div className="flex items-center gap-3">
            <div className="bg-white text-blue-600 px-4 py-1 rounded-full font-bold shadow-sm">P{userData.grade}{userData.classStr}</div>
            <div className="font-mono text-xl opacity-90">{userData.number}號</div>
          </div>
          <button onClick={() => setAppState('login')} className="text-white hover:bg-blue-700 px-3 py-1 rounded transition flex items-center gap-1"><LogOut size={18}/> 登出</button>
        </div>
        <div className="flex-1 p-8 flex flex-col items-center justify-center bg-blue-50">
          
          {menuStep === 1 && (
            <div className="w-full max-w-3xl">
              <h2 className="text-3xl font-bold text-center text-blue-900 mb-6">選擇數字類型</h2>
              
              {userData.grade >= 3 && (
                 <button onClick={startMasterCup} className="w-full mb-8 py-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-3xl shadow-xl transform hover:scale-105 transition flex items-center justify-center gap-3 border-4 border-white ring-4 ring-purple-200">
                    <Crown className="w-10 h-10 text-yellow-300 animate-pulse"/>
                    <div className="text-left">
                       <div className="text-3xl font-black italic">數學大師賽</div>
                       <div className="text-sm opacity-90 font-bold">全級爭霸 • 30題極限挑戰</div>
                    </div>
                 </button>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {validTypes.filter(t=>t.id!=='master_cup').map(t => (
                  <button key={t.id} onClick={() => { setConfig({...config, type: t.id}); setMenuStep(2); }}
                    className="h-40 bg-white border-b-8 border-blue-200 rounded-3xl shadow-xl hover:-translate-y-2 hover:border-blue-400 transition flex flex-col items-center justify-center text-3xl font-bold text-gray-700 group">
                    <span className="group-hover:scale-110 transition duration-300">{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {menuStep === 2 && (
            <div className="w-full max-w-4xl">
              <div className="flex items-center mb-8">
                 {userData.grade > 2 && <button onClick={() => setMenuStep(1)} className="text-gray-500 hover:text-blue-600 font-bold px-4 py-2 rounded-lg hover:bg-blue-100 transition">❮ 返回</button>}
                 <h2 className="text-3xl font-bold text-center text-blue-900 flex-1">選擇運算類型</h2>
              </div>

              {userData.grade <= 2 && (
                 <button onClick={startMasterCup} className="w-full mb-8 py-6 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-3xl shadow-xl transform hover:scale-105 transition flex items-center justify-center gap-3 border-4 border-white ring-4 ring-purple-200">
                    <Crown className="w-10 h-10 text-yellow-300 animate-pulse"/>
                    <div className="text-left">
                       <div className="text-3xl font-black italic">數學大師賽</div>
                       <div className="text-sm opacity-90 font-bold">全級爭霸 • 30題極限挑戰</div>
                    </div>
                 </button>
              )}

              <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {validOps.map(op => (
                  <button key={op.id} onClick={() => { setConfig({...config, op: op.id}); setMenuStep(3); }}
                    className="py-8 bg-white border-b-4 border-green-200 rounded-2xl shadow-md hover:bg-green-50 hover:border-green-400 transition text-xl font-bold text-gray-700">
                    {op.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {menuStep === 3 && (
            <div className="w-full max-w-2xl">
              <div className="flex items-center mb-8">
                 <button onClick={() => setMenuStep(2)} className="text-gray-500 hover:text-blue-600 font-bold px-4 py-2 rounded-lg hover:bg-blue-100 transition">❮ 返回</button>
                 <h2 className="text-3xl font-bold text-center text-blue-900 flex-1">選擇挑戰難度</h2>
              </div>
              <div className="grid grid-cols-1 gap-6">
                {DIFFICULTIES.filter(d=>d.id!=='master').map(d => (
                  <button key={d.id} onClick={() => startQuiz(d.id)}
                    className={`py-8 rounded-2xl shadow-lg text-3xl font-black transition transform hover:scale-105 flex items-center justify-center gap-4 border-b-8
                      ${d.id === 'basic' ? 'bg-green-100 text-green-800 border-green-300 hover:bg-green-200' : ''}
                      ${d.id === 'advanced' ? 'bg-yellow-100 text-yellow-800 border-yellow-300 hover:bg-yellow-200' : ''}
                      ${d.id === 'challenge' ? 'bg-red-100 text-red-800 border-red-300 hover:bg-red-200' : ''}
                    `}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
};

// Main Component
export default function MathApp() {
  const [user, setUser] = useState(null);
  const [userData, setUserData] = useState({ grade: 1, classStr: '信', number: '01' });
  const [appState, setAppState] = useState('login'); 
  const [menuStep, setMenuStep] = useState(1);
  const [config, setConfig] = useState({ type: 'integer', op: 'add', diff: 'basic' });
  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState(null); 
  const [correctAnswerShow, setCorrectAnswerShow] = useState(''); 
  const [leaderboard, setLeaderboard] = useState([]);
  const [teacherRecords, setTeacherRecords] = useState([]);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [lbViewMode, setLbViewMode] = useState('grade'); 
  const [teacherFilter, setTeacherFilter] = useState({ grade: 'all', classStr: 'all' });
  const [saveStatus, setSaveStatus] = useState(null); 
  const [myHistory, setMyHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Expose setAppState for LoginView hack
  useEffect(() => {
      window.appSetState = setAppState;
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      if(auth) {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    if(auth) onAuthStateChanged(auth, setUser);
  }, []);

  // Leaderboard data fetch
  useEffect(() => {
    if (appState === 'result' || appState === 'leaderboard' || appState === 'report') {
      const q = query(collection(db, 'artifacts', APP_ID_PATH, 'public', 'data', COLLECTION_NAME), orderBy('score', 'desc'), limit(500));
      const unsub = onSnapshot(q, snap => {
         const raw = snap.docs.map(d => ({id: d.id, ...d.data()}));
         raw.sort((a, b) => {
             if (b.score !== a.score) return b.score - a.score;
             return a.time - b.time;
         });
         const bestMap = new Map();
         raw.forEach(r => {
            if (!bestMap.has(r.fullId)) {
               bestMap.set(r.fullId, r);
            }
         });
         setLeaderboard(Array.from(bestMap.values()));
      });
      return () => unsub();
    }
  }, [appState]);

  // Personal History Fetch
  useEffect(() => {
      if (appState === 'report' && user) {
          setHistoryLoading(true);
          const currentFullId = `${userData.grade}${userData.classStr}_${userData.number}`;
          const q = query(
              collection(db, 'artifacts', APP_ID_PATH, 'public', 'data', COLLECTION_NAME),
              where('fullId', '==', currentFullId),
              limit(100) 
          );
          const unsub = onSnapshot(q, (snap) => {
              let docs = snap.docs.map(d => d.data());
              docs.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
              setMyHistory(docs);
              setHistoryLoading(false);
          });
          return () => unsub();
      }
  }, [appState, user, userData]);

  // Teacher data fetch
  useEffect(() => {
    if (appState === 'teacher' && user) {
      setTeacherLoading(true);
      const q = query(collection(db, 'artifacts', APP_ID_PATH, 'public', 'data', COLLECTION_NAME), limit(500));
      const unsub = onSnapshot(q, (snap) => {
        let records = snap.docs.map(d => ({id: d.id, ...d.data()}));
        records.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
        setTeacherRecords(records);
        setTeacherLoading(false);
      }, (err) => {
        console.error("Teacher fetch error", err);
        setTeacherLoading(false);
      });
      return () => unsub();
    }
  }, [appState, user]);

  const handleLogin = () => {
    if (!userData.number) return alert("請選擇學號");
    if (userData.grade <= 2) {
      setConfig(prev => ({ ...prev, type: 'integer' }));
      setMenuStep(2); 
    } else {
      setMenuStep(1);
    }
    setAppState('menu');
  };

  const startQuiz = (diff) => {
    setConfig(prev => ({ ...prev, diff }));
    const qs = Array(10).fill(null).map(() => generateQuestion(userData.grade, config.type, config.op, diff));
    setQuestions(qs);
    setCurrentQIndex(0);
    setScore(0);
    setUserInput('');
    setFeedback(null);
    setStartTime(Date.now());
    setSaveStatus(null);
    setAppState('quiz');
  };

  const startMasterCup = () => {
     setConfig({ type: 'master_cup', op: 'mix_all', diff: 'master' });
     const qs = generateMasterCupQuestions(userData.grade);
     setQuestions(qs);
     setCurrentQIndex(0);
     setScore(0);
     setUserInput('');
     setFeedback(null);
     setStartTime(Date.now());
     setSaveStatus(null);
     setAppState('quiz');
  };

  const submitAnswer = () => {
    const currentQ = questions[currentQIndex];
    let isCorrect = false;
    
    if (currentQ.requiresPercent) {
       if (!userInput.includes('%')) isCorrect = false; 
       else {
          let numPart = parseFloat(userInput.replace('%', ''));
          if (Math.abs(numPart - currentQ.a) < 0.01) isCorrect = true;
       }
    } else if (currentQ.remainder > 0) {
       let normInput = userInput.replace(/\.\.\./g, '餘').replace(/r/i, '餘');
       let expected = `${Math.floor(currentQ.a)}餘${currentQ.remainder}`;
       if (normInput === expected) isCorrect = true;
    } else if (currentQ.type === 'fraction' || userInput.includes('/') || userInput.includes(' ')) {
       const userVal = parseFractionInput(userInput);
       if (Math.abs(userVal - currentQ.a) < 0.001) isCorrect = true;
    } else {
       const userVal = parseFloat(userInput);
       if (Math.abs(userVal - currentQ.a) < 0.01) isCorrect = true;
    }

    if (isCorrect) {
       setScore(s => s + 10);
       setFeedback('correct');
    } else {
       setFeedback('wrong');
       setCorrectAnswerShow(currentQ.answerDisplay);
    }

    setTimeout(() => {
      setFeedback(null);
      setCorrectAnswerShow('');
      setUserInput('');
      const maxQ = config.type === 'master_cup' ? 29 : 9;
      if (currentQIndex < maxQ) {
        setCurrentQIndex(i => i + 1);
      } else {
        finishQuiz(isCorrect ? score + 10 : score);
      }
    }, 2000); 
  };

  const finishQuiz = async (finalScore) => {
    const end = Date.now();
    setEndTime(end);
    const timeTakenSec = Math.floor((end - startTime) / 1000);
    setAppState('result');
    setSaveStatus('saving');

    if (user) {
      const record = {
        grade: userData.grade,
        class: userData.classStr,
        number: userData.number,
        fullId: `${userData.grade}${userData.classStr}_${userData.number}`,
        type: config.type,
        op: config.op,
        diff: config.diff,
        score: finalScore,
        time: timeTakenSec,
        timestamp: serverTimestamp()
      };
      try {
        await addDoc(collection(db, 'artifacts', APP_ID_PATH, 'public', 'data', COLLECTION_NAME), record);
        setSaveStatus('success');
      } catch (err) { 
        console.error("Save Error:", err);
        setSaveStatus('error');
      }
    } else {
        setSaveStatus('error');
    }
  };

  const handleInput = (val) => {
     if (!questions[currentQIndex]) return;
     if (questions[currentQIndex].inputMode === 'reverse') setUserInput(prev => val + prev); 
     else setUserInput(prev => prev + val);
  };
  
  const handleDelete = () => {
    if (!questions[currentQIndex]) return;
    if (questions[currentQIndex].inputMode === 'reverse') setUserInput(prev => prev.slice(1)); 
    else setUserInput(prev => prev.slice(0, -1));
  };

  // Rendering logic
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-100 to-white font-sans text-gray-800 p-4 md:p-8 pb-16">
      {appState === 'login' && <LoginView onLogin={handleLogin} userData={userData} setUserData={setUserData} />}
      {appState === 'menu' && <MenuView userData={userData} setAppState={setAppState} config={config} setConfig={setConfig} menuStep={menuStep} setMenuStep={setMenuStep} startQuiz={startQuiz} startMasterCup={startMasterCup} />}
      {appState === 'quiz' && (
          <QuizView 
             q={questions[currentQIndex]} 
             currentQIndex={currentQIndex} 
             score={score} 
             startTime={startTime} 
             config={config} 
             userInput={userInput}
             handleInput={handleInput}
             handleDelete={handleDelete}
             submitAnswer={submitAnswer}
             feedback={feedback}
             correctAnswerShow={correctAnswerShow}
          />
      )}
      {appState === 'result' && (
          <ResultView 
             score={score} 
             startTime={startTime} 
             endTime={endTime} 
             userData={userData} 
             setAppState={setAppState} 
             config={config} 
             startQuiz={startQuiz}
             saveStatus={saveStatus}
             leaderboard={leaderboard}
             lbViewMode={lbViewMode}
             setLbViewMode={setLbViewMode}
          />
      )}
      {appState === 'report' && (
          <PersonalReportView 
             userData={userData} 
             setAppState={setAppState}
             myHistory={myHistory}
             isLoading={historyLoading}
             leaderboard={leaderboard}
          />
      )}
      {appState === 'teacher' && (
          <TeacherView 
             setAppState={setAppState} 
             teacherRecords={teacherRecords} 
             teacherLoading={teacherLoading}
             teacherFilter={teacherFilter}
             setTeacherFilter={setTeacherFilter}
          />
      )}
      <QuoteFooter />
    </div>
  );
}

// --- Sub Components defined outside MathApp to avoid ReferenceError ---

const QuizView = ({ q, currentQIndex, score, startTime, config, userInput, handleInput, handleDelete, submitAnswer, feedback, correctAnswerShow }) => {
    const [time, setTime] = useState(0);
    useEffect(() => {
      const i = setInterval(() => setTime(Math.floor((Date.now()-startTime)/1000)), 1000);
      return () => clearInterval(i);
    }, [startTime]);

    const renderVertical = () => {
      if (!q) return null;
      const parts = q.q.replace('=', '').replace('?', '').split(q.q.includes('+') ? '+' : q.q.includes('-') ? '-' : '×');
      const opSymbol = q.q.includes('+') ? '+' : q.q.includes('-') ? '-' : '×';
      return (
        <div className="font-mono text-6xl font-bold text-right leading-none tracking-widest inline-block p-6 bg-yellow-50 rounded-xl border-4 border-yellow-200 shadow-inner">
          <div className="mb-4 pr-2">{parts[0]}</div>
          <div className="border-b-4 border-gray-800 pb-4 mb-4 relative pr-2">
             <span className="absolute left-[-50px] bottom-[16px] text-gray-600">{opSymbol}</span>
             {parts[1]}
          </div>
          <div className="h-20 text-blue-700 bg-white border-2 border-blue-200 rounded px-2 flex items-center justify-end font-mono tracking-widest">
             {q.inputMode === 'reverse' ? <><span className="animate-pulse w-1 h-12 bg-blue-500 mr-2"></span>{userInput}</> : <>{userInput}<span className="animate-pulse w-1 h-12 bg-blue-500 ml-2"></span></>}
          </div>
        </div>
      );
    };

    const renderVerticalDiv = () => {
       const [dividend, divisor] = q.q.split('÷').map(s => s.trim().replace('=','').replace('?',''));
       return (
          <div className="font-mono text-6xl font-bold flex items-center justify-center gap-4 p-6">
             <div className="relative pt-2">
                <span className="mr-3">{divisor}</span>
                <span className="border-t-4 border-l-4 border-gray-800 px-6 py-2 rounded-tl-lg inline-block">{dividend}</span>
             </div>
             <div className="text-4xl text-gray-400">→</div>
             <div className="h-20 min-w-[140px] text-blue-700 bg-white border-2 border-blue-200 rounded px-4 flex items-center justify-center">
                 {userInput}<span className="animate-pulse w-1 h-10 bg-blue-500"></span>
             </div>
          </div>
       )
    };

    const isIntDiv = config.type === 'integer' && config.op === 'div';
    const showPercentKey = q?.requiresPercent || (config.type === 'percent');
    const showSpaceKey = (config.type === 'fraction');
    const maxQ = config.type === 'master_cup' ? 30 : 10;

    return (
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-indigo-500 flex flex-col min-h-[700px] mb-16 animate-fade-in relative">
        <div className="bg-indigo-600 p-4 text-white flex justify-between items-center shadow-lg z-10">
          <div className="font-bold text-2xl">第 {currentQIndex + 1} / {maxQ} 題</div>
          {config.diff === 'challenge' || config.type === 'master_cup' ? <div className="bg-indigo-800 px-5 py-2 rounded-full font-mono flex items-center gap-2 shadow-inner"><Timer size={18}/> {formatDuration(time)}</div> : <div className="text-white opacity-60 font-bold">練習模式</div>}
          <div className="font-bold text-yellow-300 text-2xl">分數: {score}</div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-gray-50 relative">
          {feedback && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center z-20 ${feedback === 'correct' ? 'bg-green-100' : 'bg-red-100'} bg-opacity-95 backdrop-blur-sm transition-opacity duration-300`}>
              {feedback === 'correct' ? (
                 <><CheckCircle className="text-green-500 w-32 h-32 mb-4 drop-shadow-lg animate-bounce" /><div className="text-5xl font-black text-green-700">答對了！</div></>
              ) : (
                 <>
                   <XCircle className="text-red-500 w-32 h-32 mb-4 drop-shadow-lg animate-pulse" />
                   <div className="text-3xl font-bold text-red-700 mb-4">加油！正確答案是：</div>
                   <div className="bg-white px-8 py-4 rounded-xl shadow-lg border-2 border-red-200"><FractionRender text={correctAnswerShow} /></div>
                 </>
              )}
            </div>
          )}

          <div className="mb-10 w-full flex justify-center min-h-[200px] items-center">
             {q?.layout === 'vertical' ? renderVertical() : q?.layout === 'vertical_div' ? renderVerticalDiv() : (
                <div className="text-center flex flex-col items-center w-full">
                   <div className="mb-8 scale-110"><FractionRender text={q?.q} /></div>
                   {q.roundingInstruction && <div className="mb-6 text-xl text-blue-600 font-bold bg-blue-50 px-4 py-2 rounded-lg border border-blue-200">{q.roundingInstruction}</div>}
                   <div className="h-20 min-w-[240px] max-w-full mx-auto bg-white border-4 border-indigo-200 rounded-2xl flex items-center justify-center text-4xl font-mono shadow-inner text-indigo-800 px-6">
                     {userInput}<span className="animate-pulse w-1 h-10 bg-indigo-400 ml-1"></span>
                   </div>
                   <div className="mt-4 flex gap-2 justify-center">
                     {q?.type === 'fraction' && <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">帶分數用空格 (例 1 1/2)</span>}
                     {isIntDiv && <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold animate-bounce">請輸入商數，如有餘數請按「餘」</span>}
                   </div>
                </div>
              )
             }
          </div>

          <div className="grid grid-cols-3 gap-3 w-full max-w-md">
            {[1,2,3,4,5,6,7,8,9].map(n => (
              <button key={n} onClick={() => handleInput(n.toString())}
                className="py-4 bg-white rounded-xl shadow-sm border-b-4 border-gray-200 active:border-b-0 active:translate-y-1 hover:bg-gray-50 text-3xl font-bold text-gray-700 transition">
                {n}
              </button>
            ))}
            <button onClick={() => handleInput(isIntDiv ? '餘' : showPercentKey ? '%' : showSpaceKey ? ' ' : '.')} className="py-4 bg-gray-100 rounded-xl shadow-sm border-b-4 border-gray-300 active:border-b-0 active:translate-y-1 hover:bg-gray-200 text-xl font-bold text-gray-800 flex items-center justify-center transition">
               {isIntDiv ? '餘' : showPercentKey ? '%' : showSpaceKey ? '空格' : '.'}
            </button>
            <button onClick={() => handleInput('0')} className="py-4 bg-white rounded-xl shadow-sm border-b-4 border-gray-200 active:border-b-0 active:translate-y-1 hover:bg-gray-50 text-3xl font-bold text-gray-700 transition">0</button>
            <button onClick={() => handleInput('/')} className="py-4 bg-gray-100 rounded-xl shadow-sm border-b-4 border-gray-300 active:border-b-0 active:translate-y-1 hover:bg-gray-200 text-2xl font-bold text-gray-800 transition">/</button>
            
            <button onClick={handleDelete} className="bg-red-50 text-red-600 font-bold py-4 rounded-xl shadow-sm border-b-4 border-red-200 active:border-b-0 active:translate-y-1 hover:bg-red-100 flex items-center justify-center transition"><Delete/></button>
            <button onClick={submitAnswer} className="col-span-2 bg-green-500 text-white font-bold py-4 rounded-xl shadow-md border-b-4 border-green-700 active:border-b-0 active:translate-y-1 hover:bg-green-600 text-2xl flex items-center justify-center gap-2 transition">
              確定 <ChevronRight/>
            </button>
          </div>
        </div>
      </div>
    );
};

const ResultView = ({ score, startTime, endTime, userData, setAppState, config, startQuiz, saveStatus, leaderboard, lbViewMode, setLbViewMode }) => {
    const displayLb = useMemo(() => {
        let filtered = leaderboard;
        if (lbViewMode === 'class') {
            filtered = filtered.filter(r => r.grade === userData.grade && r.class === userData.classStr);
        } else {
            filtered = filtered.filter(r => r.grade === userData.grade);
        }
        return filtered;
    }, [leaderboard, lbViewMode, userData]);

    return (
    <div className="max-w-4xl mx-auto space-y-8 mb-20 animate-pop-in">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border-4 border-yellow-400 text-center p-8 relative">
        <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 font-bold px-4 py-1 rounded-bl-xl text-sm">本次成績</div>
        <Trophy className="w-24 h-24 text-yellow-400 mx-auto mb-4 drop-shadow-md" />
        <h2 className="text-5xl font-black text-gray-800 mb-2">挑戰完成！</h2>
        <div className="text-xl text-gray-500 mb-8 font-bold">P{userData.grade}{userData.classStr} ({userData.number})</div>
        
        <div className="grid grid-cols-2 gap-6 max-w-lg mx-auto mb-8">
          <div className="bg-blue-50 p-6 rounded-2xl border-2 border-blue-100">
             <div className="text-sm text-gray-500 font-bold uppercase tracking-wider">最終得分</div>
             <div className="text-6xl font-black text-blue-600 mt-2">{score}</div>
          </div>
          <div className="bg-orange-50 p-6 rounded-2xl border-2 border-orange-100">
             <div className="text-sm text-gray-500 font-bold uppercase tracking-wider">使用時間</div>
             <div className="text-6xl font-black text-orange-600 mt-2">{formatDuration(Math.floor((endTime - startTime)/1000))}</div>
          </div>
        </div>

        <div className="mb-6 flex justify-center">
           {saveStatus === 'saving' && <span className="text-blue-500 flex gap-2"><Loader className="animate-spin"/> 成績上傳中...</span>}
           {saveStatus === 'success' && <span className="text-green-600 font-bold flex gap-2"><CheckCircle/> 成績已儲存</span>}
           {saveStatus === 'error' && <span className="text-red-600 font-bold flex gap-2 bg-red-100 px-4 py-2 rounded-lg border border-red-200"><AlertTriangle/> 儲存失敗 (請檢查網路/資料庫權限)</span>}
        </div>

        <div className="flex flex-col md:flex-row gap-4 justify-center">
          <button onClick={() => setAppState('report')} className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:-translate-y-1">
             <FileSpreadsheet size={20}/> 查看個人成績單
          </button>
          <button onClick={() => setAppState('menu')} className="px-8 py-4 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-bold transition">返回目錄</button>
          <button onClick={() => startQuiz(config.diff)} className="px-8 py-4 bg-green-500 hover:bg-green-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg transition transform hover:-translate-y-1">
             <RefreshCw size={20}/> 再玩一次
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-200">
         <div className="bg-gradient-to-r from-red-600 to-pink-600 p-4 text-white font-bold text-2xl flex items-center justify-between">
            <div className="flex items-center gap-2"><Trophy className="text-yellow-300" /> 真鐸龍虎榜</div>
            <div className="flex bg-white/20 rounded-lg p-1 text-sm">
                <button 
                    onClick={() => setLbViewMode('grade')}
                    className={`px-3 py-1 rounded transition ${lbViewMode==='grade' ? 'bg-white text-red-600 font-bold shadow' : 'text-white hover:bg-white/10'}`}
                >
                    全級排名
                </button>
                <button 
                    onClick={() => setLbViewMode('class')}
                    className={`px-3 py-1 rounded transition ${lbViewMode==='class' ? 'bg-white text-red-600 font-bold shadow' : 'text-white hover:bg-white/10'}`}
                >
                    班級排名
                </button>
            </div>
         </div>
         <div className="overflow-x-auto">
            <table className="w-full text-left">
               <thead className="bg-gray-50 border-b">
                  <tr>
                     <th className="p-4 text-gray-500">排名</th>
                     <th className="p-4 text-gray-500">稱號</th>
                     <th className="p-4 text-gray-500">班級</th>
                     <th className="p-4 text-right text-gray-500">分數</th>
                     <th className="p-4 text-right text-gray-500">用時</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {displayLb.slice(0, 50).map((row, idx) => { 
                     const rank = idx + 1;
                     const isMe = row.fullId === `${userData.grade}${userData.classStr}_${userData.number}`;
                     const titleData = rank <= 10 ? RANK_TITLES[rank-1] : {title: "練功學徒", desc: ""};
                     
                     return (
                        <tr key={row.id} className={isMe ? 'bg-yellow-50' : 'hover:bg-gray-50'}>
                           <td className="p-4 font-bold text-gray-600 text-xl">
                              {rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : rank}
                           </td>
                           <td className="p-4">
                              <div className="font-bold text-gray-800">{titleData.title}</div>
                              {rank <= 3 && <div className="text-xs text-gray-500">{titleData.desc}</div>}
                           </td>
                           <td className="p-4 font-mono text-gray-600">P{row.grade}{row.class} ({row.number})</td>
                           <td className="p-4 text-right font-bold text-blue-600 text-lg">{row.score}</td>
                           <td className="p-4 text-right text-gray-500 font-mono">{formatDuration(row.time)}</td>
                        </tr>
                     );
                  })}
                  {displayLb.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-gray-400">暫無排名數據</td></tr>}
               </tbody>
            </table>
         </div>
      </div>
    </div>
  )};
  
const PersonalReportView = ({ userData, setAppState, myHistory, isLoading, leaderboard }) => {
    const currentFullId = `${userData.grade}${userData.classStr}_${userData.number}`;
    const bestRecord = leaderboard.find(r => r.fullId === currentFullId);
    const myRank = leaderboard.findIndex(r => r.fullId === currentFullId) + 1;
    const rankData = myRank > 0 && myRank <= 10 ? RANK_TITLES[myRank-1] : { title: "💪 練功學徒", desc: "努力不懈，必成大器" };

    const totalPractice = myHistory.length;
    let currentStreak = 0;
    for (let h of myHistory) {
        if (h.score === 100) currentStreak++;
        else break;
    }

    if (isLoading) return <div className="text-center p-20"><Loader className="animate-spin mx-auto text-blue-500 w-12 h-12" /><p className="mt-4 text-gray-500">讀取武林秘笈中...</p></div>;

    let bestLabel = "尚未上榜";
    if (bestRecord) {
        if (bestRecord.type === 'master_cup') {
            bestLabel = '🏆 大師賽';
        } else {
            const dLabel = DIFFICULTIES.find(d=>d.id === bestRecord.diff)?.label.split(' ')[1] || '練習';
            bestLabel = `${getShortLabel(NUMBER_TYPES, bestRecord.type)} - ${getShortLabel(OPERATIONS, bestRecord.op)} (${dLabel})`;
        }
    }

    return (
      <div className="max-w-3xl mx-auto space-y-6 mb-20 animate-fade-in">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-xl text-white p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10"><Trophy size={150} /></div>
          <div className="relative z-10">
            <h2 className="text-3xl font-bold mb-2 flex items-center gap-3"><FileSpreadsheet/> P{userData.grade}{userData.classStr}_{userData.number} 我的練功房成績</h2>
            <div className="text-blue-100">持續修練，方能登峰造極！</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
            <h3 className="font-bold text-gray-800 text-xl mb-4 flex items-center gap-2 border-b pb-2"><Target className="text-red-500"/> 我的位置</h3>
            <div className="space-y-4">
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-sm text-gray-500 mb-1">全級排名 (最佳紀錄)</div>
                <div className="text-2xl font-bold text-yellow-800 flex items-center gap-2">
                  {myRank > 0 ? (myRank <= 3 ? ['🥇','🥈','🥉'][myRank-1] : '🏅') : ''} 第 {myRank > 0 ? myRank : '-'} 名
                </div>
                <div className="text-xs text-yellow-800 mt-1 font-bold bg-white/50 px-2 py-1 rounded inline-block">
                    紀錄來源: {bestLabel}
                </div>
                <div className="text-sm text-yellow-700 mt-2 font-medium">{rankData.title}</div>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-sm text-gray-500 mb-1">歷史練習總數</div>
                <div className="text-2xl font-bold text-blue-800">{totalPractice} 次</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 overflow-hidden">
            <h3 className="font-bold text-gray-800 text-xl mb-4 flex items-center gap-2 border-b pb-2"><TrendingUp className="text-green-500"/> 最近練習紀錄</h3>
            <div className="space-y-2 overflow-y-auto max-h-[200px] pr-2">
               {myHistory.slice(0, 8).map((h, i) => (
                  <div key={i} className="flex justify-between items-center text-sm p-2 bg-gray-50 rounded hover:bg-gray-100">
                     <div className="font-medium text-gray-700">
                        {h.type === 'master_cup' ? '🏆 大師賽' : `${getShortLabel(NUMBER_TYPES, h.type)} - ${getShortLabel(OPERATIONS, h.op)}`}
                     </div>
                     <div className={`font-bold ${h.score === 100 ? 'text-green-600' : 'text-gray-600'}`}>{h.score}分</div>
                  </div>
               ))}
               {myHistory.length === 0 && <div className="text-center text-gray-400 py-4">暫無紀錄</div>}
            </div>
          </div>
        </div>

        <div className="flex justify-center mt-8">
           <button onClick={() => setAppState('result')} className="px-8 py-3 bg-gray-200 hover:bg-gray-300 rounded-xl font-bold text-gray-700 transition">返回</button>
        </div>
      </div>
    );
  };

  const TeacherView = ({ setAppState, teacherRecords, teacherLoading, teacherFilter, setTeacherFilter }) => {
     const filteredRecords = useMemo(() => {
        return teacherRecords.filter(r => {
           if (teacherFilter.grade !== 'all' && r.grade !== parseInt(teacherFilter.grade)) return false;
           if (teacherFilter.classStr !== 'all' && r.class !== teacherFilter.classStr) return false;
           return true;
        });
     }, [teacherRecords, teacherFilter]);

     const downloadExcel = () => {
        let csv = "data:text/csv;charset=utf-8,\uFEFF日期,班級,學號,範圍,難度,分數,時間\n";
        filteredRecords.forEach(r => {
           const dLabel = DIFFICULTIES.find(d=>d.id===r.diff)?.label.replace('⭐','').trim() || r.diff;
           const scope = r.type === 'master_cup' ? '大師賽' : `${getShortLabel(NUMBER_TYPES, r.type)} ${getShortLabel(OPERATIONS, r.op)}`;
           csv += `${new Date(r.timestamp?.seconds*1000).toLocaleDateString()},${r.grade}${r.class},${r.number},${scope},${dLabel},${r.score},${formatDuration(r.time)}\n`;
        });
        const link = document.createElement("a");
        link.href = encodeURI(csv);
        link.download = `Math_Data_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(link);
        link.click();
     };

     const resetData = async () => {
        if (prompt("請輸入密碼") !== '23517244') return alert("密碼錯誤");
        if (confirm("⚠️ 警告：這將永久刪除所有數據！")) alert("預覽模式：模擬重設成功。");
     };

     return (
        <div className="max-w-5xl mx-auto bg-white p-8 rounded-xl shadow-2xl mb-20 animate-fade-in border-t-8 border-gray-800">
           <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-bold flex items-center gap-3 text-gray-800"><FileSpreadsheet className="text-gray-800"/> 教師後台管理</h2>
              <button onClick={() => setAppState('login')} className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1">返回 <LogOut size={18}/></button>
           </div>

           <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6 flex flex-wrap gap-4 items-end">
              <div>
                 <label className="block text-sm font-bold text-gray-700 mb-1">年級篩選</label>
                 <select 
                    value={teacherFilter.grade} 
                    onChange={e => setTeacherFilter({...teacherFilter, grade: e.target.value})}
                    className="p-2 border rounded-lg w-32"
                 >
                    <option value="all">全部年級</option>
                    {GRADES.map(g => <option key={g} value={g}>P{g}</option>)}
                 </select>
              </div>
              <div>
                 <label className="block text-sm font-bold text-gray-700 mb-1">班別篩選</label>
                 <select 
                    value={teacherFilter.classStr} 
                    onChange={e => setTeacherFilter({...teacherFilter, classStr: e.target.value})}
                    className="p-2 border rounded-lg w-32"
                 >
                    <option value="all">全部班別</option>
                    {CLASSES.map(c => <option key={c} value={c}>{c}班</option>)}
                 </select>
              </div>
              <button onClick={downloadExcel} className="px-6 py-2 bg-green-600 text-white rounded-lg font-bold flex items-center gap-2 shadow-sm hover:bg-green-700 transition ml-auto">
                 <Download size={18}/> 匯出篩選結果 (Excel)
              </button>
           </div>

           <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                 <span className="font-bold text-gray-700">顯示 {filteredRecords.length} 筆紀錄 (共 {teacherRecords.length} 筆)</span>
              </div>
              
              <div className="overflow-x-auto">
                 {teacherLoading ? (
                    <div className="p-12 text-center text-gray-500"><Loader className="animate-spin mx-auto mb-2"/> 載入數據中...</div>
                 ) : (
                 <table className="w-full text-left">
                    <thead className="bg-gray-100 text-gray-600 text-sm uppercase tracking-wider">
                       <tr>
                          <th className="px-6 py-3 font-bold">班級</th>
                          <th className="px-6 py-3 font-bold">學號</th>
                          <th className="px-6 py-3 font-bold">範圍</th>
                          <th className="px-6 py-3 font-bold">難度</th>
                          <th className="px-6 py-3 font-bold">分數</th>
                          <th className="px-6 py-3 font-bold">耗時</th>
                          <th className="px-6 py-3 font-bold">時間</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                       {filteredRecords.map(r => (
                          <tr key={r.id} className="hover:bg-gray-50 transition">
                             <td className="px-6 py-4 font-medium text-gray-800">{r.grade}{r.class}</td>
                             <td className="px-6 py-4 text-gray-600">{r.number}</td>
                             <td className="px-6 py-4 text-sm text-gray-800 font-bold">
                                {r.type === 'master_cup' ? '🏆 大師賽' : `${getShortLabel(NUMBER_TYPES, r.type)} ${getShortLabel(OPERATIONS, r.op)}`}
                             </td>
                             <td className="px-6 py-4 text-sm text-gray-500">
                                {DIFFICULTIES.find(d=>d.id===r.diff)?.label.split(' ')[1] || '練習'}
                             </td>
                             <td className="px-6 py-4 font-bold text-gray-800">{r.score}/100</td>
                             <td className="px-6 py-4 text-blue-600 font-medium">{formatDuration(r.time)}</td>
                             <td className="px-6 py-4 text-gray-400 text-sm">
                                {r.timestamp ? new Date(r.timestamp.seconds * 1000).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12: true}) : '-'}
                             </td>
                          </tr>
                       ))}
                       {filteredRecords.length === 0 && <tr><td colSpan="7" className="p-8 text-center text-gray-400">沒有符合條件的數據</td></tr>}
                    </tbody>
                 </table>
                 )}
              </div>
           </div>
           
           <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-red-800 font-bold text-lg mb-2 flex items-center gap-2"><AlertTriangle size={18}/> 危險區域</h3>
              <button onClick={resetData} className="px-6 py-2 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-lg font-bold shadow-sm transition">
                 <RefreshCw size={16} className="inline mr-2"/> 9/1 年度重設 (需密碼)
              </button>
           </div>
        </div>
     );
  };