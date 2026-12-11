// ส่องใบปาล์ม: วิเคราะห์อาการขาดธาตุอาหารของปาล์มน้ำมันจากภาพถ่ายใบ
// เขียนด้วย TypeScript แล้วแปลง (compile) เป็น JavaScript ด้วยคำสั่ง tsc เพื่อให้เบราว์เซอร์รันได้
// ทุกขั้นตอนทำงานในเครื่องผู้ใช้ ไม่มีการส่งรูปออกไปไหน

// ---------- ชนิดข้อมูล (Types) ----------
type RGB = [number, number, number];
type Nutrient = 'N' | 'K' | 'Mg' | 'B' | 'Cu';

/** กลุ่มสีของพิกเซล: 0 พื้นหลัง, 1 เขียวปกติ, 2 เขียวซีด, 3 เหลือง, 4 ส้ม, 5 น้ำตาล/แห้ง */
type ColorClass = 0 | 1 | 2 | 3 | 4 | 5;

interface ClassInfo { name: string; color: RGB | null; }
interface NutrientInfo { sym: string; th: string; col: string; symptom: string; steps: string[]; }
interface FieldAnswers { frond: string; soil: string; signs: Set<string>; }
interface SpotResult { leaf: number; spotDensity: number; blob: number; }
interface HistoryItem { r: string; t: string; img: string; }

// ---------- ข้อมูลคงที่ ----------
const CLASSES: ClassInfo[] = [
  { name: 'พื้นหลัง', color: null },
  { name: 'เขียวปกติ', color: [52, 132, 64] },
  { name: 'เขียวซีด', color: [188, 222, 140] },
  { name: 'เหลือง', color: [248, 210, 48] },
  { name: 'ส้ม', color: [240, 128, 30] },
  { name: 'น้ำตาล/แห้ง', color: [118, 78, 52] },
];

const INFO: Record<Nutrient, NutrientInfo> = {
  N: { sym: 'N', th: 'ไนโตรเจน', col: '#6fa83c',
    symptom: 'ใบซีดเป็นสีเขียวอมเหลืองเกือบทั้งทาง สีค่อนข้างเท่ากันทั้งใบ ไม่มีจุดส้ม มักเริ่มเป็นที่ทางใบล่างก่อน',
    steps: ['ใส่ปุ๋ยยูเรีย (46‑0‑0) หรือแอมโมเนียมซัลเฟต (21‑0‑0) ช่วงที่ดินมีความชื้น', 'กำจัดหญ้ารอบโคนต้น', 'ดูแลไม่ให้น้ำขังในแปลง', 'ปลูกพืชคลุมดินตระกูลถั่ว'] },
  K: { sym: 'K', th: 'โพแทสเซียม', col: '#e8781f',
    symptom: 'มีจุดเล็ก ๆ สีเหลืองถึงส้มกระจายบนใบล่าง ต่อมาจุดรวมกันเป็นปื้น ขอบและปลายใบแห้งเป็นสีน้ำตาล เป็นอาการที่พบบ่อยที่สุดในปาล์มน้ำมัน',
    steps: ['ใส่ปุ๋ยโพแทสเซียมคลอไรด์ (0‑0‑60)', 'แบ่งใส่ปีละ 2 ถึง 3 ครั้ง โรยรอบทรงพุ่ม', 'เอาทางใบที่ตัดแล้วคลุมโคน ช่วยไม่ให้ปุ๋ยถูกน้ำชะ โดยเฉพาะดินทรายและดินพรุ'] },
  Mg: { sym: 'Mg', th: 'แมกนีเซียม', col: '#d99a00',
    symptom: 'ทางใบล่างเหลืองส้มสดทั้งแผ่นตรงที่โดนแดด แต่ส่วนที่ถูกใบอื่นบังยังเขียวอยู่ โคนใบมักยังเขียว',
    steps: ['ใส่คีเซอไรต์ (แมกนีเซียมซัลเฟต)', 'ถ้าดินเปรี้ยว ใช้โดโลไมต์แทนได้', 'อย่าใส่ปุ๋ยโพแทสเซียมมากเกินไป เพราะต้นจะดูดแมกนีเซียมได้น้อยลง'] },
  B: { sym: 'B', th: 'โบรอน', col: '#8a6a58',
    symptom: 'ใบยอดย่น ปลายใบงอเป็นตะขอ ใบสั้นทู่ ใบอ่อนแตกไม่ปกติ อาการนี้ดูจากรูปทรงใบมากกว่าสี',
    steps: ['ใส่ปุ๋ยโบเรตรอบโคน ปริมาณน้อยตามที่เจ้าหน้าที่แนะนำ', 'ระวังอย่าใส่มากเกิน เพราะโบรอนเกินเป็นพิษต่อต้น'] },
  Cu: { sym: 'Cu', th: 'ทองแดง', col: '#2e8b7e',
    symptom: 'พบมากในดินพรุ ใบกลางต้นซีดเหลือง ปลายใบแห้ง ทางใบสั้นลง',
    steps: ['ใช้คอปเปอร์ซัลเฟตปริมาณน้อย ตามที่เจ้าหน้าที่แนะนำ', 'ดูแลระดับน้ำในดินพรุไม่ให้แฉะเกินไป'] },
};

// ---------- สถานะของแอป ----------
const answers: FieldAnswers = { frond: 'unk', soil: 'unk', signs: new Set<string>() };
let img: HTMLImageElement | null = null;
let classes: Uint8Array | null = null;   // กลุ่มสีของทุกพิกเซล
let W = 0, H = 0;
let lastThumb = '';

// ---------- โมเดล AI ที่เทรนด้วย Teachable Machine ----------
// โมเดลเรียนจากรูปใบย่อยปาล์ม 460 รูป (ชุดข้อมูล Oil palm nutrient deficiency, Beh, Roboflow Universe, CC BY 4.0)
// ใช้ไลบรารี TensorFlow.js รันในเบราว์เซอร์ รูปไม่ถูกส่งออกจากเครื่อง
interface TfTensor { dispose(): void; dataSync(): Float32Array; }
interface TfModel { predict(x: TfTensor): TfTensor; }
interface PalmModelData { labels: string[]; topology: unknown; specs: unknown; weights: string; }
interface TfLib {
  loadLayersModel(src: unknown): Promise<TfModel>;
  io: { fromMemory(a: { modelTopology: unknown; weightSpecs: unknown; weightData: ArrayBuffer }): unknown };
  tidy<T>(fn: () => T): T;
  browser: { fromPixels(c: HTMLCanvasElement): TfTensor & { toFloat(): TfTensor & { sub(v: number): TfTensor & { div(v: number): TfTensor & { expandDims(): TfTensor } } } } };
}
declare global { interface Window { tf?: TfLib; PALM_MODEL?: PalmModelData; } }

const AI_LABELS: Nutrient[] = ['N', 'K', 'Mg', 'B'];   // ลำดับเดียวกับ metadata.json
let aiModel: TfModel | null = null;
let aiPromise: Promise<TfModel | null> | null = null;

/** โหลดโมเดลครั้งเดียว ถ้าโหลดไม่ได้ (เช่น ไม่มีเน็ตตอนเปิดครั้งแรก) จะคืน null แล้วใช้การวิเคราะห์สีอย่างเดียว */
function loadModel(): Promise<TfModel | null> {
  if (!aiPromise) {
    aiPromise = (async () => {
      try {
        const tf = window.tf;
        if (!tf) return null;
        // โหลดไฟล์โมเดลตอนต้องใช้ ลองในโฟลเดอร์ model ก่อน ถ้าไม่เจอลองข้าง ๆ index.html
        const addScript = (src: string): Promise<boolean> => new Promise(ok => {
          const sc = document.createElement('script');
          sc.src = src; sc.onload = () => ok(true); sc.onerror = () => { sc.remove(); ok(false); };
          document.head.append(sc);
        });
        if (!window.PALM_MODEL && !(await addScript('model/palm-model.js'))) await addScript('palm-model.js');
        const M = window.PALM_MODEL;
        if (!M) return null;
        const bin = atob(M.weights), buf = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        aiModel = await tf.loadLayersModel(tf.io.fromMemory({ modelTopology: M.topology, weightSpecs: M.specs, weightData: buf.buffer }));
        return aiModel;
      } catch { return null; }
    })();
  }
  return aiPromise;
}

/** ยืดรูปเป็น 224x224 แบบเดียวกับรูปที่ใช้เทรน แล้วให้โมเดลทาย คืนความน่าจะเป็นของ N, K, Mg, B */
function predictCanvas(model: TfModel, c: HTMLCanvasElement): number[] {
  const tf = window.tf as TfLib;
  return tf.tidy(() => Array.from(model.predict(tf.browser.fromPixels(c).toFloat().sub(127.5).div(127.5).expandDims()).dataSync()));
}
function toRecord(out: number[]): Record<string, number> {
  const r: Record<string, number> = {};
  AI_LABELS.forEach((k, i) => { r[k] = out[i] ?? 0; });
  return r;
}

// ---------- เตรียมรูปให้เหมือนรูปที่ AI เคยเรียน ----------
// รูปในชุดข้อมูลเป็นภาพใกล้ของใบย่อยที่วางแนวนอนพาดเต็มกรอบ บนพื้นเทาอ่อน ใบสูงประมาณ 1 ใน 3 ของภาพ
// รูปจากมือถือมักวางเอียง ใบเล็กกว่า และพื้นต่างกัน ระบบจึง (1) หาตัวใบ (2) หมุนให้ใบเป็นแนวนอน
// (3) ตัดเป็นช่องสี่เหลี่ยมหลายช่องตามความยาวใบ (4) เปลี่ยนพื้นหลังเป็นสีเทาแบบชุดข้อมูล แล้วให้ AI ดูทุกช่องแล้วเฉลี่ยผล
const BG: [number, number, number] = [206, 214, 212];
interface LeafGeom { cx: number; cy: number; ang: number; u0: number; u1: number; thick: number; }

/** หากลุ่มพิกเซลใบที่ใหญ่ที่สุด (ไม่นับพื้นหลังสีเทา ขาว ฟ้า) คืน mask 1 = ใบ */
function largestLeaf(cls: Uint8Array, w: number, h: number): { mask: Uint8Array; area: number } {
  const lab = new Int32Array(w * h), stack: number[] = [];
  let best = 0, bestId = 0, id = 0;
  for (let i = 0; i < w * h; i++) {
    if (!cls[i] || lab[i]) continue;
    id++; let size = 0; stack.push(i); lab[i] = id;
    while (stack.length) {
      const q = stack.pop() as number, x = q % w;
      size++;
      const nb = [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w];
      for (const n of nb) if (n >= 0 && n < w * h && cls[n] && !lab[n]) { lab[n] = id; stack.push(n); }
    }
    if (size > best) { best = size; bestId = id; }
  }
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (lab[i] === bestId && bestId) mask[i] = 1;
  return { mask, area: best };
}

/** หาทิศทาง ความยาว และความกว้างของใบด้วย PCA ของพิกเซลใบ (หน่วยเป็นพิกเซลของรูปที่ย่อแล้ว) */
function leafGeom(mask: Uint8Array, w: number, h: number): LeafGeom | null {
  let n = 0, sx = 0, sy = 0;
  for (let i = 0; i < w * h; i++) if (mask[i]) { n++; sx += i % w; sy += (i / w) | 0; }
  if (n < 50) return null;
  const mx = sx / n, my = sy / n;
  let cxx = 0, cyy = 0, cxy = 0;
  for (let i = 0; i < w * h; i++) if (mask[i]) {
    const dx = i % w - mx, dy = ((i / w) | 0) - my;
    cxx += dx * dx; cyy += dy * dy; cxy += dx * dy;
  }
  const ang = 0.5 * Math.atan2(2 * cxy, cxx - cyy), co = Math.cos(ang), si = Math.sin(ang);
  const us: number[] = []; let vv = 0;
  for (let i = 0; i < w * h; i++) if (mask[i]) {
    const dx = i % w - mx, dy = ((i / w) | 0) - my;
    us.push(dx * co + dy * si); const v = -dx * si + dy * co; vv += v * v;
  }
  us.sort((a, b) => a - b);
  return { cx: mx, cy: my, ang, u0: us[Math.floor(n * 0.03)], u1: us[Math.floor(n * 0.97)], thick: Math.sqrt(vv / n) * 3.46 };
}

const isBackdrop = (r: number, g: number, b: number): boolean => {
  const [h, s, v] = rgbToHsv(r, g, b);
  return (s < 0.16 && v > 0.38) || (h >= 175 && h < 330 && s < 0.4 && v > 0.3);
};

/** ตัดรูปเป็นช่อง 224x224 ตามแนวใบ ใบอยู่แนวนอนกลางช่อง สูงราว 38% ของช่อง */
function makeTiles(src: CanvasImageSource, k: number, g: LeafGeom, replaceBg: boolean, flip: boolean): HTMLCanvasElement[] {
  const S = Math.min(Math.max(g.thick / 0.38, 24), Math.max(g.u1 - g.u0, 24));   // ขนาดช่อง (พิกเซลรูปย่อ)
  const len = g.u1 - g.u0;
  const n = Math.max(1, Math.min(6, Math.floor((len - S) / (S * 0.6)) + 1));
  const out: HTMLCanvasElement[] = [];
  for (let t = 0; t < n; t++) {
    const u = n === 1 ? (g.u0 + g.u1) / 2 : g.u0 + S / 2 + (len - S) * t / (n - 1);
    const px = (g.cx + u * Math.cos(g.ang)) / k, py = (g.cy + u * Math.sin(g.ang)) / k;
    for (const fl of flip ? [1, -1] : [1]) {
      const c = document.createElement('canvas'); c.width = c.height = 224;
      const x = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
      x.fillStyle = `rgb(${BG})`; x.fillRect(0, 0, 224, 224);
      x.translate(112, 112); x.scale(fl * 224 * k / S, 224 * k / S); x.rotate(-g.ang); x.translate(-px, -py);
      x.drawImage(src, 0, 0);
      x.setTransform(1, 0, 0, 1, 0, 0);
      if (replaceBg) {
        const id = x.getImageData(0, 0, 224, 224), d = id.data;
        for (let i = 0; i < d.length; i += 4) if (isBackdrop(d[i], d[i + 1], d[i + 2])) { d[i] = BG[0]; d[i + 1] = BG[1]; d[i + 2] = BG[2]; }
        x.putImageData(id, 0, 0);
      }
      out.push(c);
    }
  }
  return out;
}

type PredictMode = 'stretch' | 'tiles' | 'tilesBg' | 'tilesBgFlip';
/** ให้ AI ทายจากรูป คืนความน่าจะเป็นของ N, K, Mg, B (เฉลี่ยจากทุกช่อง) */
function predictImage(model: TfModel, src: HTMLImageElement, mode: PredictMode = 'tilesBgFlip'): Record<string, number> | null {
  if (!window.tf) return null;
  if (mode !== 'stretch') {
    const k = Math.min(1, 260 / Math.max(src.naturalWidth, src.naturalHeight));
    const w = Math.round(src.naturalWidth * k), h = Math.round(src.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    x.drawImage(src, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, cls = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { const [hh, s, v] = rgbToHsv(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); cls[i] = classify(hh, s, v); }
    const g = leafGeom(largestLeaf(cls, w, h).mask, w, h);
    if (g) {
      const tiles = makeTiles(src, k, g, mode !== 'tiles', mode === 'tilesBgFlip');
      const sum = [0, 0, 0, 0];
      tiles.forEach(t => predictCanvas(model, t).forEach((p, i) => { sum[i] += p / tiles.length; }));
      return toRecord(sum);
    }
  }
  const c = document.createElement('canvas'); c.width = 224; c.height = 224;
  (c.getContext('2d') as CanvasRenderingContext2D).drawImage(src, 0, 0, 224, 224);
  return toRecord(predictCanvas(model, c));
}
function predictAI(model: TfModel): Record<string, number> | null {
  return img ? predictImage(model, img) : null;
}

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

// ---------- ขั้นที่ 1: แปลงสี RGB เป็น HSV ----------
/** คืนค่า [h องศา 0-360, s 0-1, v 0-1] */
function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) {
    if (mx === r) h = ((g - b) / d) % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, mx ? d / mx : 0, mx];
}

// ---------- ขั้นที่ 2: จำแนกพิกเซลเป็น 5 กลุ่มสี ----------
function classify(h: number, s: number, v: number): ColorClass {
  if (v < 0.13 || s < 0.14) return 0;          // มืดเกินหรือเทา = พื้นหลัง
  if (h >= 175 && h < 330) return 0;            // ฟ้า/ม่วง = ท้องฟ้า พื้นหลัง
  if (h >= 75) return (s < 0.3 && v > 0.55) ? 2 : 1;
  if (h >= 58) return v > 0.45 ? 2 : 5;
  if (h >= 42) return v > 0.42 ? 3 : 5;
  if (h >= 14) return (v < 0.48 || s < 0.35) ? 5 : 4;
  return v < 0.55 ? 5 : 4;
}

// ---------- ขั้นที่ 3: หาจุดอาการด้วย Connected Components ----------
/** นับกลุ่มพิกเซลเหลือง/ส้มที่ติดกัน กลุ่มเล็กที่ล้อมด้วยเขียว = "จุด" (แบบขาด K) กลุ่มใหญ่ = "ปื้น" (แบบขาด Mg) */
/** หาปื้นสีน้ำตาล/ส้มก้อนใหญ่ที่ติดขอบล่างของภาพ (มักเป็นดินหรือพื้นสวน) คืนสัดส่วนต่อพื้นที่ภาพทั้งหมด */
function groundBlob(cls: Uint8Array): number {
  const seen = new Uint8Array(W * H);
  const isGround = (i: number): boolean => cls[i] === 4 || cls[i] === 5;
  let best = 0;
  const stack: number[] = [];
  for (let i = 0; i < W * H; i++) {
    if (seen[i] || !isGround(i)) continue;
    let size = 0, border = false;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const q = stack.pop() as number, x = q % W, y = (q - x) / W;
      size++;
      if (y === H - 1) border = true;
      const nb = [x > 0 ? q - 1 : -1, x < W - 1 ? q + 1 : -1, y > 0 ? q - W : -1, y < H - 1 ? q + W : -1];
      for (const n of nb) if (n >= 0 && !seen[n] && isGround(n)) { seen[n] = 1; stack.push(n); }
    }
    if (border && size > best) best = size;
  }
  return best / (W * H);
}

function findSpots(cls: Uint8Array): SpotResult {
  const isSymptom = (i: number) => cls[i] === 3 || cls[i] === 4;
  const seen = new Uint8Array(W * H);
  let leaf = 0, nSpot = 0, maxArea = 0;
  for (let i = 0; i < W * H; i++) if (cls[i]) leaf++;
  const maxSpot = Math.max(30, leaf * 0.004);
  const stack: number[] = [];
  const dirs: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  for (let s = 0; s < W * H; s++) {
    if (seen[s] || !isSymptom(s)) continue;
    let area = 0, edge = 0, greenEdge = 0;
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const p = stack.pop() as number;
      area++;
      const px = p % W, py = (p / W) | 0;
      for (const [dx, dy] of dirs) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (isSymptom(q)) { if (!seen[q]) { seen[q] = 1; stack.push(q); } }
        else { edge++; if (cls[q] === 1 || cls[q] === 2) greenEdge++; }
      }
    }
    if (area > maxArea) maxArea = area;
    if (area >= 3 && area <= maxSpot && edge && greenEdge / edge > 0.5) nSpot++;
  }
  return { leaf, spotDensity: leaf ? nSpot / (leaf / 1000) : 0, blob: leaf ? maxArea / leaf : 0 };
}

// ---------- ขั้นที่ 4-5: รวมข้อมูลแปลงแล้วคิดคะแนนแต่ละธาตุ ----------
const pick = (cond: boolean, a: number, b: number): number => (cond ? a : b);

function scoreNutrients(p: number[], spot: SpotResult, a: FieldAnswers): Record<Nutrient, number> {
  const [, , pale, yellow, orange, brown] = p; // p[0] พื้นหลัง, p[1] เขียวปกติ
  const F = a.frond, S = a.soil, sg = a.signs, { spotDensity: sd, blob } = spot;
  return {
    N: 100 * (pale * 1.6 + yellow * 0.6) * pick(sd < 1.5, 1, 0.6) * pick(orange < 0.08, 1, 0.6)
      * pick(F === 'old', 1.2, pick(F === 'mid', 1.1, pick(F === 'young', 0.8, 1))) * pick(sg.has('stunt'), 1.25, 1),
    K: 100 * (orange * 1.2 + yellow * 0.5 + brown * 0.6) * (0.5 + Math.min(sd, 4) / 4)
      * pick(F === 'old', 1.3, pick(F === 'young', 0.5, 1)) * pick(S === 'sandy' || S === 'peat', 1.2, 1)
      * pick(sg.has('tip'), 1.15, 1) * pick(sg.has('shade'), 0.8, 1),
    Mg: 100 * (orange * 1.4 + yellow) * pick(blob > 0.12, 1.2, 0.55) * pick(sd > 1, 0.75, 1) * pick(brown < 0.2, 1, 0.8)
      * pick(F === 'old', 1.3, pick(F === 'young', 0.4, 1)) * pick(sg.has('shade'), 1.8, 1) * pick(S === 'sandy', 1.15, 1),
    B: 100 * (yellow * 0.3 + brown * 0.3) * pick(F === 'young', 1.5, pick(F === 'old', 0.6, 1)) + pick(sg.has('hook'), 45, 0),
    Cu: 100 * (pale * 1.2 + yellow * 0.6 + brown * 0.4) * pick(F === 'mid' || F === 'young', 1.3, 0.7)
      * pick(sg.has('tip'), 1.3, 1) * pick(S === 'peat', 1, 0.15),
  };
}

// ---------- การเปลี่ยนหน้า (ทำทีละขั้น) ----------
function goTo(n: 1 | 2 | 3): void {
  [1, 2, 3].forEach(i => {
    $('p' + i).hidden = i !== n;
    $('s' + i).classList.toggle('on', i === n);
  });
  $('stepTxt').textContent = `ขั้นที่ ${n} จาก 3`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- ขั้นถ่ายรูป ----------
function loadFile(f?: File | null): void {
  if (!f || !f.type.startsWith('image/')) return;
  const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { img = im; prepare(); URL.revokeObjectURL(u); };
  im.onerror = () => { URL.revokeObjectURL(u); alertBox('เปิดรูปนี้ไม่ได้ ลองถ่ายใหม่ หรือเลือกรูปอื่นครับ'); };
  im.src = u;
}

function alertBox(msg: string): void {
  $('h1').textContent = msg;
}

/** ย่อรูปแล้วจำแนกสีทุกพิกเซลเก็บไว้ */
function prepare(): void {
  if (!img) return;
  const k = Math.min(1, 520 / Math.max(img.naturalWidth, img.naturalHeight));
  W = Math.round(img.naturalWidth * k); H = Math.round(img.naturalHeight * k);
  const c = $<HTMLCanvasElement>('cv'); c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
  ctx.drawImage(img, 0, 0, W, H);
  const d = ctx.getImageData(0, 0, W, H).data;
  const cls = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const [h, s, v] = rgbToHsv(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    cls[i] = classify(h, s, v);
  }
  classes = cls;
  const t = document.createElement('canvas'), tk = 180 / Math.max(W, H);
  t.width = Math.round(W * tk); t.height = Math.round(H * tk);
  (t.getContext('2d') as CanvasRenderingContext2D).drawImage(img, 0, 0, t.width, t.height);
  lastThumb = t.toDataURL('image/jpeg', 0.7);
  $('h1').textContent = 'รูปนี้ใช้ได้ไหมครับ';
  $('howBox').hidden = true; $('pickBox').hidden = true; $('previewBox').hidden = false;
}

function resetPhoto(): void {
  img = null; classes = null;
  $('h1').textContent = 'ถ่ายรูปใบปาล์มให้ดูหน่อยครับ';
  $('howBox').hidden = false; $('pickBox').hidden = false; $('previewBox').hidden = true;
}

/** วาดแผนที่สีอาการทับบนรูป ให้เห็นว่าระบบมองตรงไหนเป็นอะไร */
function drawMap(): void {
  if (!img || !classes) return;
  const c = $<HTMLCanvasElement>('mapCv'); c.width = W; c.height = H;
  const ctx = c.getContext('2d') as CanvasRenderingContext2D;
  ctx.drawImage(img, 0, 0, W, H);
  const id = ctx.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < W * H; i++) {
    const col = CLASSES[classes[i]].color, j = i * 4;
    if (!col) { const g = (d[j] + d[j + 1] + d[j + 2]) / 3 * 0.3; d[j] = d[j + 1] = d[j + 2] = g; }
    else { for (let ch = 0; ch < 3; ch++) d[j + ch] = d[j + ch] * 0.3 + col[ch] * 0.7; }
  }
  ctx.putImageData(id, 0, 0);
}

// ---------- ขั้นตอบคำถาม ----------
document.querySelectorAll<HTMLElement>('.opts').forEach(g => g.addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('.opt');
  if (!b) return;
  const key = g.dataset.k, v = b.dataset.v || '';
  if (key === 'signs') {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    if (on) answers.signs.add(v); else answers.signs.delete(v);
  } else if (key === 'frond' || key === 'soil') {
    g.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true');
    answers[key] = v;
  }
}));

// ---------- ขั้นผลตรวจ ----------
const esc = (s: string): string => s.replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] as string));

function analyse(ai: Record<string, number> | null): void {
  if (!classes) return;
  const cnt = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < W * H; i++) cnt[classes[i]]++;
  const spot = findSpots(classes);
  const box = $('verdict');
  if (spot.leaf < W * H * 0.06) {
    box.className = 'verdict bad';
    $('vTitle').textContent = 'ยังมองไม่เห็นใบชัดเจนครับ';
    $('vSub').textContent = 'ลองถ่ายใหม่ให้ใกล้ขึ้น วางใบย่อยบนพื้นเรียบ ให้ใบเต็มรูป';
    $('sureRow').hidden = true; $('detail').innerHTML = '';
    return;
  }

  const p = cnt.map(c => c / spot.leaf);          // สัดส่วนแต่ละสีบนเนื้อใบ
  // ภาพทั้งทางใบในสวนมักมีดินติดมา ระบบจะนับดินเป็น "ใบแห้ง" และโมเดลไม่เคยเห็นภาพแบบนี้ จึงให้ถ่ายใหม่
  if (groundBlob(classes) > 0.1) {
    box.className = 'verdict bad';
    $('vTitle').textContent = 'ภาพนี้มีดินหรือฉากหลังติดมาเยอะครับ';
    $('vSub').textContent = 'ระบบเรียนจากภาพใบย่อยใบเดียว ภาพทั้งทางใบในสวนจะอ่านผลผิดได้ง่าย';
    $('sureRow').hidden = true;
    $('detail').innerHTML = `<div class="blk"><h3><b>!</b>ลองถ่ายใหม่แบบนี้</h3><ul class="todo"><li>ตัดใบย่อยที่มีอาการมา 1 ใบ</li><li>วางบนพื้นเรียบสีเทาหรือสีพื้น เช่น กระดาษ พื้นปูน</li><li>ถ่ายใกล้ ๆ ให้ใบเต็มรูป ไม่ให้ดินหรือต้นไม้ติดมา</li></ul></div>`;
    $('rank').innerHTML = '';
    drawMap();
    $('spotTxt').textContent = 'สีน้ำตาลในแผนที่ส่วนใหญ่คือดินหรือพื้นสวน ไม่ใช่ใบ';
    return;
  }
  const rule = scoreNutrients(p, spot, answers);
  const ruleTot = (Object.values(rule) as number[]).reduce((a, b) => a + b, 0) || 1;
  // รวมผล: ถ้ามีโมเดล AI ให้น้ำหนัก AI 70% กฎสีและคำตอบ 30% (ทองแดงไม่มีในโมเดล ใช้กฎอย่างเดียว)
  const sc = {} as Record<Nutrient, number>;
  (Object.keys(rule) as Nutrient[]).forEach(k => {
    const r = rule[k] / ruleTot * 100;
    sc[k] = ai ? (k === 'Cu' ? r * 0.3 : (ai[k] ?? 0) * 100 * 0.7 + r * 0.3) : r;
  });
  if (ai && answers.signs.has('hook')) sc.B += 20;
  const keys = (Object.keys(sc) as Nutrient[]).sort((a, b) => sc[b] - sc[a]);
  const tot = keys.reduce((s, k) => s + sc[k], 0) || 1, top = keys[0], share = sc[top] / tot;
  const ruleHealthy = p[1] > 0.85 && spot.spotDensity < 0.6 && (Object.values(rule) as number[]).every(v => v < 25);
  // โมเดลยังไม่มีกลุ่ม "ใบปกติ" จึงบอกว่าปกติได้เฉพาะเมื่อสีดูปกติ และ AI ไม่มั่นใจว่าขาดธาตุใด (ต่ำกว่า 50%)
  const healthy = ruleHealthy && (!ai || Math.max(...AI_LABELS.map(k => ai[k] ?? 0)) < 0.5);
  // ใบเขียวสด ไม่มีจุดหรือสีผิดปกติ และผู้ใช้ไม่ได้เลือกอาการอื่น: โมเดลยังไม่มีกลุ่มใบปกติ
  // จึงมักเดาเป็นไนโตรเจน (กลุ่มที่มีภาพมากที่สุด) ให้แสดงว่ายังบอกไม่ได้ชัด แทนการฟันธงว่าขาดธาตุ
  const noSigns = !['hook', 'tip', 'stunt'].some(x => answers.signs.has(x));
  const unclear = !healthy && ruleHealthy && noSigns && (p[2] + p[3]) < 0.05 && (p[4] + p[5]) < 0.05;
  $('sureRow').hidden = false;

  if (unclear) {
    box.className = 'verdict';
    $('vTitle').textContent = 'ยังไม่เห็นอาการขาดธาตุชัดเจนครับ';
    $('vSub').textContent = `ใบส่วนใหญ่ยังเขียวดี (${Math.round(p[1] * 100)}%) ไม่พบจุดหรือสีซีดที่ชัดเจน`;
    $('vConf').textContent = 'บอกได้ไม่ชัด'; setDots(1);
    $('detail').innerHTML =
      `<div class="blk"><h3><b>1</b>AI เห็นแววอะไรบ้าง</h3><p>AI เดาว่าอาจขาด${INFO[top].th}เล็กน้อย แต่สีใบยังไม่ซีด จึงยังไม่ควรใส่ปุ๋ยเพิ่มเพราะผลนี้อย่างเดียว</p></div>` +
      `<div class="blk"><h3><b>2</b>ควรดูอะไรต่อ</h3><ul class="todo"><li>ดูทั้งต้นว่าทางใบล่างเหลืองซีดทั่วทั้งใบหรือไม่ ถ้าใช่อาจขาดไนโตรเจนจริง</li><li>ลองถ่ายใบที่มีอาการชัดกว่านี้ เช่น ใบที่มีจุดหรือสีส้ม</li><li>ถ้าผลผลิตลดลง เก็บใบทางที่ 17 ไปตรวจที่สถานีพัฒนาที่ดินครับ</li></ul></div>`;
  } else if (healthy) {
    box.className = 'verdict';
    $('vTitle').textContent = 'ใบดูปกติดีครับ';
    $('vSub').textContent = `ใบส่วนใหญ่ยังเขียวดี (${Math.round(p[1] * 100)}%) ยังไม่เห็นอาการขาดธาตุชัดเจน`;
    $('vConf').textContent = 'มั่นใจค่อนข้างมาก'; setDots(3);
    $('detail').innerHTML = `<div class="blk"><h3><b>!</b>ถ้าผลผลิตยังน้อยอยู่</h3><p>อาจขาดธาตุที่ยังไม่แสดงอาการบนใบ เช่น ฟอสฟอรัส ลองเก็บใบทางที่ 17 ไปตรวจที่สถานีพัฒนาที่ดินครับ</p></div>`;
  } else {
    const I = INFO[top];
    box.className = 'verdict bad';
    $('vTitle').textContent = `ต้นนี้น่าจะขาด${I.th}`;
    $('vSub').textContent = `ธาตุ ${I.th} (สัญลักษณ์ ${I.sym})`;
    const lv = share > 0.45 ? 3 : share > 0.3 ? 2 : 1; setDots(lv);
    $('vConf').textContent = ['', 'มั่นใจน้อย อาการคล้ายหลายธาตุ', 'มั่นใจปานกลาง', 'มั่นใจค่อนข้างมาก'][lv];

    const second = keys[1];
    const alsoHtml = sc[second] / tot > 0.25
      ? `<div class="also"><h3>อาจขาด${INFO[second].th}ร่วมด้วย</h3><p>${esc(INFO[second].symptom)}</p></div>` : '';
    const boronHint = top !== 'B' && !answers.signs.has('hook') && answers.frond !== 'old'
      ? `<div class="also"><h3>ถ้าใบยอดย่น หรือปลายใบงอเป็นตะขอ</h3><p>กด "กลับไปแก้คำตอบ" แล้วเลือกข้อนั้น เพราะการขาดโบรอนดูจากสีอย่างเดียวไม่ได้ครับ</p></div>` : '';
    $('detail').innerHTML =
      `<div class="blk"><h3><b>1</b>อาการที่มักเห็น</h3><p>${esc(I.symptom)}</p></div>` +
      `<div class="blk"><h3><b>2</b>ควรทำอย่างไร</h3><ul class="todo">${I.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` +
      alsoHtml + boronHint;
  }

  $('rank').innerHTML = keys.map(k => {
    const v = Math.round(sc[k] / tot * 100);
    return `<div class="row"><span>${INFO[k].th}</span><div class="bar"><b data-w="${v}" style="background:${INFO[k].col}"></b></div><span>${v}%</span></div>`;
  }).join('');
  requestAnimationFrame(() => requestAnimationFrame(() =>
    document.querySelectorAll<HTMLElement>('#rank .bar b').forEach(b => { b.style.width = b.dataset.w + '%'; })));
  drawMap();
  $('spotTxt').textContent = `พบจุดอาการแบบกระจาย ${spot.spotDensity.toFixed(1)} จุด ต่อเนื้อใบ 1,000 พิกเซล` +
    (ai ? ' · ผลนี้รวมการทายของโมเดล AI (70%) กับการดูสีและคำตอบของคุณ (30%)' : ' · โหลดโมเดล AI ไม่ได้ ผลนี้ดูจากสีและคำตอบอย่างเดียว');
  saveHistory(healthy ? 'ใบปกติดี' : 'น่าจะขาด' + INFO[top].th);
}

function setDots(n: number): void {
  $('dots').querySelectorAll('i').forEach((d, i) => d.classList.toggle('on', i < n));
}


// ---------- ประวัติการตรวจ (เก็บในเครื่อง) ----------
function getHistory(): HistoryItem[] {
  try { return JSON.parse(localStorage.getItem('palmHist') || '[]') as HistoryItem[]; }
  catch { return []; }
}
function saveHistory(r: string): void {
  const h = getHistory(), d = new Date();
  const two = (n: number): string => String(n).padStart(2, '0');
  h.unshift({ r, t: `${d.getDate()}/${d.getMonth() + 1} เวลา ${two(d.getHours())}:${two(d.getMinutes())} น.`, img: lastThumb });
  try { localStorage.setItem('palmHist', JSON.stringify(h.slice(0, 6))); } catch { /* ไม่มีที่เก็บก็ข้ามไป */ }
  renderHistory();
}
function renderHistory(): void {
  const h = getHistory();
  $('histBand').hidden = !h.length;
  const el = $('hist'); el.innerHTML = '';
  h.forEach(x => {
    const d = document.createElement('div'), i = document.createElement('img'), p = document.createElement('p');
    const b = document.createElement('b'), s = document.createElement('span');
    if (String(x.img).startsWith('data:image/')) i.src = x.img;
    i.alt = '';
    b.textContent = x.r; s.textContent = x.t;
    p.append(b, s); d.append(i, p); el.append(d);
  });
}

// ---------- ผูกปุ่มต่าง ๆ ----------
$<HTMLInputElement>('file').onchange = e => {
  const input = e.target as HTMLInputElement;
  loadFile(input.files?.[0]); input.value = '';
};
$('retake').onclick = () => { resetPhoto(); $('file').click(); };
$('usePhoto').onclick = () => goTo(2);
$('back1').onclick = () => goTo(1);
$('back2').onclick = () => goTo(2);
$('go').onclick = () => {
  if (!classes) { goTo(1); return; }
  goTo(3);
  $('waitBox').hidden = false; $('resBox').hidden = true;
  const started = Date.now();
  void loadModel().then(m => {
    let ai: Record<string, number> | null = null;
    try { ai = m ? predictAI(m) : null; } catch { ai = null; }
    setTimeout(() => { analyse(ai); $('waitBox').hidden = true; $('resBox').hidden = false; }, Math.max(0, 900 - (Date.now() - started)));
  });
};
$('again').onclick = () => { resetPhoto(); goTo(1); };
$('clr').onclick = () => { try { localStorage.removeItem('palmHist'); } catch { /* ข้าม */ } renderHistory(); };
$('legend').innerHTML = CLASSES.slice(1).map(c => `<span><i style="background:rgb(${c.color})"></i>${c.name}</span>`).join('');

renderHistory();
void loadModel();   // เริ่มโหลดโมเดลไว้ก่อน ระหว่างที่ผู้ใช้ถ่ายรูป

export {};
