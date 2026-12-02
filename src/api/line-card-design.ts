import { LineChannel, MessageTemplateKey } from '../enums/line';

/**
 * `CR-055` · `REQ-SET-053`..`REQ-SET-055` — **หน้าตาของการ์ด LINE OA ที่ปรับได้จากเมนูตั้งค่า**
 *
 * ของเดิม: ข้อความบนการ์ดแก้ได้ (`message_templates.content`) แต่ **หน้าตาแก้ไม่ได้เลย**
 * โครง Flex ถูก hardcode ไว้ในฟังก์ชัน `build*Card()` ของ API → ตัวอักษรใหญ่เกินไป
 * (ดู `[connect-card.png]`) ก็ต้องแก้โค้ดแล้ว deploy ใหม่
 *
 * CR นี้เพิ่ม "ชั้นหน้าตา" ทับของเดิม **โดยไม่แตะช่องข้อความเดิมสักช่อง**:
 *
 * | ชั้น | เก็บที่ | มีผลเมื่อ |
 * |---|---|---|
 * | ข้อความ | `message_templates.content` (เดิม) | เสมอ — ตอนที่ API ประกอบการ์ด |
 * | **ขนาดตัวอักษร** | `message_templates.design.fontScale` | ทุกการ์ด ทุกครั้ง (ทั้งโครงเดิมและโครงที่เขียนเอง) |
 * | **โครง JSON เอง** | `message_templates.design.flexJson` | เฉพาะเมื่อผู้ดูแลกดบันทึกโครงของตัวเอง |
 *
 * ⚠️ **ห้ามเพิ่มช่องใหม่เข้า `MESSAGE_TEMPLATE_DEFINITIONS`** เพื่อเก็บค่าพวกนี้ —
 *    ทุกช่องใน definition เป็นช่องบังคับ แถวเดิมของทุกไซต์จะ fail closed ทันที
 *    (ข้อควรระวังข้อ 304) จึงแยกไปอยู่คอลัมน์ `design` ที่เป็น nullable ล้วน
 */

/* ──────────────────────────── ขนาดตัวอักษร ──────────────────────────── */

/** บันไดขนาดตัวอักษรของ Flex Message เรียงจากเล็กไปใหญ่ — ค่าที่ LINE รับเป็น keyword */
export const LINE_FLEX_FONT_SIZES = [
  'xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl', '3xl', '4xl', '5xl',
] as const;
export type LineFlexFontSize = (typeof LINE_FLEX_FONT_SIZES)[number];

/**
 * ระดับที่ปรับได้ — `0` คือขนาดเดิมที่ระบบออกแบบไว้
 * เป็น **จำนวนขั้นบนบันไดข้างบน** ไม่ใช่เปอร์เซ็นต์ เพื่อให้ผลลัพธ์เดาได้และตรงกับที่ LINE รองรับ
 */
export const LINE_CARD_FONT_SCALE_MIN = -3;
export const LINE_CARD_FONT_SCALE_MAX = 3;
export const LINE_CARD_FONT_SCALE_DEFAULT = 0;

/** ตัวคูณของขนาดที่เขียนเป็น `px` (บันไดข้างบนห่างกันประมาณ 12.5% ต่อขั้น) */
const PX_STEP_RATIO = 1.125;
const PX_PATTERN = /^(\d+(?:\.\d+)?)px$/;

/** เลื่อนขนาดเดียวขึ้น/ลงตามจำนวนขั้น — ค่าที่ไม่รู้จักคืนค่าเดิม (ห้ามทำให้ LINE ปฏิเสธทั้งการ์ด) */
export function shiftLineFlexFontSize(size: string, step: number): string {
  if (step === 0) return size;
  const index = (LINE_FLEX_FONT_SIZES as readonly string[]).indexOf(size);
  if (index >= 0) {
    const next = Math.min(LINE_FLEX_FONT_SIZES.length - 1, Math.max(0, index + step));
    return LINE_FLEX_FONT_SIZES[next];
  }
  const px = PX_PATTERN.exec(size.trim());
  if (px) {
    const scaled = Number(px[1]) * PX_STEP_RATIO ** step;
    return `${Math.max(1, Math.round(scaled))}px`;
  }
  return size;
}

/** `size` มีความหมายเป็น "ขนาดตัวอักษร" เฉพาะกับ component สองชนิดนี้ (ของ `icon`/`image` คือความกว้าง) */
const TEXT_LIKE_TYPES = new Set(['text', 'span']);

/**
 * เลื่อนขนาดตัวอักษรทั้งการ์ด — `REQ-SET-053`
 *
 * ⚠️ แตะเฉพาะ `size` ของ `text`/`span` เท่านั้น · `image.size` / `icon.size` คือ **ความกว้าง**
 *    ถ้าไปขยายด้วย รูปจะล้นการ์ด · `button` ไม่มี `size` ของตัวอักษร (คุมด้วย `height`) จึงไม่แตะ
 * ⚠️ คืนก้อนใหม่เสมอ ไม่แก้ของเดิมในที่ (ผู้เรียกเอาค่าที่ประกอบไว้ไปใช้ต่อได้)
 */
export function applyLineFlexFontScale<T>(node: T, step: number): T {
  if (step === 0) return node;
  return walk(node, 0) as T;

  function walk(value: unknown, depth: number): unknown {
    if (depth > LINE_CARD_JSON_MAX_DEPTH) return value;
    if (Array.isArray(value)) return value.map((item) => walk(item, depth + 1));
    if (value === null || typeof value !== 'object') return value;

    const record = value as Record<string, unknown>;
    const next: Record<string, unknown> = {};
    const textLike = typeof record.type === 'string' && TEXT_LIKE_TYPES.has(record.type);
    for (const [key, item] of Object.entries(record)) {
      if (key === 'size' && textLike && typeof item === 'string') {
        next[key] = shiftLineFlexFontSize(item, step);
        continue;
      }
      next[key] = walk(item, depth + 1);
    }
    // `text` ที่ไม่ได้ระบุ `size` ใช้ `md` ของ LINE — ต้องเขียนค่าที่เลื่อนแล้วลงไปให้ชัด
    // ไม่งั้นข้อความส่วนนั้นจะไม่ขยับตามที่ผู้ดูแลสั่ง
    if (textLike && typeof next.size !== 'string') {
      next.size = shiftLineFlexFontSize('md', step);
    }
    return next;
  }
}

/* ──────────────────────────── โครง JSON ที่เขียนเอง ──────────────────────────── */

/** ความลึกสูงสุดที่ยอมเดิน — กัน JSON ที่ซ้อนลึกจนกินเวลา/หน่วยความจำตอน render */
export const LINE_CARD_JSON_MAX_DEPTH = 24;
/** เพดานขนาด JSON ที่ยอมเก็บ (ตัว bubble ของ LINE เองจำกัดไว้ราว 10 KB) */
export const LINE_CARD_JSON_MAX_BYTES = 30_000;

/**
 * แทน `{ตัวแปร}` ในทุก string ของโครง JSON ด้วยค่าจริง — `REQ-SET-054`
 * ตัวแปรที่ไม่มีค่าให้กลายเป็นค่าว่าง (กติกาเดียวกับ `renderMessageTemplateField`)
 */
export function substituteLineCardTokens<T>(
  node: T,
  values: Readonly<Record<string, string | null | undefined>>,
): T {
  return walk(node, 0) as T;

  function walk(value: unknown, depth: number): unknown {
    if (depth > LINE_CARD_JSON_MAX_DEPTH) return value;
    if (typeof value === 'string') {
      return value.replace(/\{([^{}]*)\}/g, (raw, name: string) => {
        const replacement = values[name.trim()];
        return replacement === undefined ? raw : (replacement ?? '');
      });
    }
    if (Array.isArray(value)) return value.map((item) => walk(item, depth + 1));
    if (value === null || typeof value !== 'object') return value;
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, walk(item, depth + 1)]),
    );
  }
}

/* ──────────────────────────── ค่าที่เก็บจริง ──────────────────────────── */

export interface LineCardDesign {
  /** จำนวนขั้นที่เลื่อนขนาดตัวอักษร — `0` = ขนาดเดิมของระบบ */
  fontScale: number;
  /** โครง bubble ที่ผู้ดูแลเขียนเอง · `null` = ใช้โครงที่ระบบประกอบให้ (ค่าเริ่มต้น) */
  flexJson: Record<string, unknown> | null;
}

export const LINE_CARD_DESIGN_DEFAULT: LineCardDesign = {
  fontScale: LINE_CARD_FONT_SCALE_DEFAULT,
  flexJson: null,
};

/** อ่านค่าที่เก็บใน DB แบบปลอดภัย — ค่าเสีย/คนละรูปแบบถือว่า "ยังไม่ได้ตั้ง" ไม่ใช่ error */
export function lineCardDesignOf(raw: unknown): LineCardDesign {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return { ...LINE_CARD_DESIGN_DEFAULT };
  const record = raw as Record<string, unknown>;
  const scale = typeof record.fontScale === 'number' && Number.isFinite(record.fontScale)
    ? clampLineCardFontScale(record.fontScale)
    : LINE_CARD_FONT_SCALE_DEFAULT;
  const flex = isFlexBubbleLike(record.flexJson) ? (record.flexJson as Record<string, unknown>) : null;
  return { fontScale: scale, flexJson: flex };
}

export function clampLineCardFontScale(value: number): number {
  return Math.min(LINE_CARD_FONT_SCALE_MAX, Math.max(LINE_CARD_FONT_SCALE_MIN, Math.round(value)));
}

/** `contents` ของ Flex message ที่ระบบรองรับ — bubble เดี่ยวเท่านั้น (ไม่รับ carousel) */
export function isFlexBubbleLike(value: unknown): boolean {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    (value as Record<string, unknown>).type === 'bubble'
  );
}

export const LineCardDesignError = {
  /** `flexJson` ไม่ใช่ object ที่มี `type: "bubble"` */
  NOT_A_BUBBLE: 'NOT_A_BUBBLE',
  /** JSON ใหญ่เกินเพดาน */
  TOO_LARGE: 'TOO_LARGE',
  /** ซ้อนลึกเกินเพดาน */
  TOO_DEEP: 'TOO_DEEP',
  /** `fontScale` อยู่นอกช่วงที่รับได้ */
  SCALE_OUT_OF_RANGE: 'SCALE_OUT_OF_RANGE',
} as const;
export type LineCardDesignError = (typeof LineCardDesignError)[keyof typeof LineCardDesignError];

/** ตรวจค่าที่ส่งมาจากหน้าเว็บ — คืน array ว่าง = ใช้ได้ (ไม่ throw ให้ผู้เรียกเลือก error code เอง) */
export function validateLineCardDesign(design: {
  fontScale?: unknown;
  flexJson?: unknown;
}): LineCardDesignError[] {
  const issues: LineCardDesignError[] = [];

  if (design.fontScale !== undefined && design.fontScale !== null) {
    const scale = design.fontScale;
    if (
      typeof scale !== 'number' ||
      !Number.isFinite(scale) ||
      scale < LINE_CARD_FONT_SCALE_MIN ||
      scale > LINE_CARD_FONT_SCALE_MAX
    ) {
      issues.push(LineCardDesignError.SCALE_OUT_OF_RANGE);
    }
  }

  const flex = design.flexJson;
  if (flex !== undefined && flex !== null) {
    if (!isFlexBubbleLike(flex)) issues.push(LineCardDesignError.NOT_A_BUBBLE);
    else {
      if (JSON.stringify(flex).length > LINE_CARD_JSON_MAX_BYTES) issues.push(LineCardDesignError.TOO_LARGE);
      if (jsonDepth(flex, 0) > LINE_CARD_JSON_MAX_DEPTH) issues.push(LineCardDesignError.TOO_DEEP);
    }
  }

  return issues;
}

function jsonDepth(value: unknown, depth: number): number {
  if (depth > LINE_CARD_JSON_MAX_DEPTH) return depth;
  if (Array.isArray(value)) {
    return value.reduce<number>((max, item) => Math.max(max, jsonDepth(item, depth + 1)), depth);
  }
  if (value === null || typeof value !== 'object') return depth;
  return Object.values(value as Record<string, unknown>).reduce<number>(
    (max, item) => Math.max(max, jsonDepth(item, depth + 1)),
    depth,
  );
}

/* ──────────────────────────── แม่แบบไหนเป็นการ์ดบ้าง ──────────────────────────── */

/**
 * การ์ด Flex ทุกใบที่ปรับหน้าตาได้ เรียงตามลำดับที่หน้าตั้งค่าแสดง
 * แม่แบบที่เป็นข้อความล้วน (`flex: false`) ไม่มีหน้าตาให้ปรับ จึงไม่อยู่ในรายการนี้
 */
export const LINE_CARD_TEMPLATE_KEYS: readonly MessageTemplateKey[] = [
  MessageTemplateKey.PATIENT_WELCOME,
  MessageTemplateKey.CHAT_LINE_CONNECT_PATIENT,
  MessageTemplateKey.CHAT_LINE_CONNECT_RIDER,
  MessageTemplateKey.CHAT_LINE_CONNECT_TECHNICIAN,
  MessageTemplateKey.CHAT_LINE_CONNECT_DEVICE_MANAGER,
  MessageTemplateKey.APPOINTMENT_TELE_PATIENT,
  MessageTemplateKey.APPOINTMENT_TELE_TECHNICIAN,
  MessageTemplateKey.JOB_NEW_RIDER,
] as const;

export function isLineCardTemplateKey(key: MessageTemplateKey): boolean {
  return LINE_CARD_TEMPLATE_KEYS.includes(key);
}

/**
 * ตัวแปรที่ระบบเติมให้ตอนส่งจริง — ผู้ดูแลพิมพ์ `{ชื่อ}` ลงใน JSON ได้เฉพาะชื่อในลิสต์ของการ์ดนั้น
 * ชื่อที่ไม่อยู่ในลิสต์จะถูกปล่อยไว้ดิบ ๆ (ไม่แทนค่า) เพื่อให้เห็นว่าพิมพ์ผิดตั้งแต่การ์ดใบแรก
 */
export const LINE_CARD_TOKENS: Readonly<Partial<Record<MessageTemplateKey, readonly string[]>>> = {
  /**
   * `CR-057` — ปุ่มในการ์ดต้อนรับเปลี่ยนจาก "เปิดลิงก์" เป็น "ส่งข้อความ" (`REQ-SRQ-029`)
   * `activationMessage` คือคำที่ปุ่มจะส่งแทนคนไข้ · `actionUrl` **คงไว้** เพราะไซต์ที่เคย
   * เขียนโครง JSON เองไว้แล้วยังอ้างชื่อนี้อยู่ — ถอดออกคือการ์ดของไซต์นั้นพังทันที
   */
  [MessageTemplateKey.PATIENT_WELCOME]: ['actionUrl', 'activationMessage'],
  [MessageTemplateKey.CHAT_LINE_CONNECT_PATIENT]: ['connectUrl', 'sentAt'],
  [MessageTemplateKey.CHAT_LINE_CONNECT_RIDER]: ['connectUrl', 'sentAt'],
  [MessageTemplateKey.CHAT_LINE_CONNECT_TECHNICIAN]: ['connectUrl', 'sentAt'],
  [MessageTemplateKey.CHAT_LINE_CONNECT_DEVICE_MANAGER]: ['connectUrl', 'sentAt'],
  [MessageTemplateKey.APPOINTMENT_TELE_PATIENT]: [
    'patientName', 'providerName', 'teleDate', 'teleTime', 'note', 'teleLink', 'sentAt',
  ],
  [MessageTemplateKey.APPOINTMENT_TELE_TECHNICIAN]: [
    'patientName', 'providerName', 'teleDate', 'teleTime', 'note', 'teleLink', 'sentAt',
  ],
  [MessageTemplateKey.JOB_NEW_RIDER]: [
    'orderCode', 'sentAt', 'acceptUrl', 'rejectUrl',
    'pickupName', 'pickupAddress', 'pickupPhone', 'pickupNote',
    'dropoffName', 'dropoffAddress', 'dropoffPhone', 'dropoffNote',
  ],
} as const;

export function lineCardTokensOf(key: MessageTemplateKey): readonly string[] {
  return LINE_CARD_TOKENS[key] ?? [];
}

/**
 * i18n key ของคำอธิบาย "การ์ดใบนี้ถูกส่งเมื่อไหร่" — `REQ-SET-055`
 * ⚠️ i18n key ห้ามมี `.` (ADR-012) จึงต้องแปลงเป็น `_` เหมือน `settingLabelKey()`
 */
export function lineCardHintKey(key: MessageTemplateKey): string {
  return `settings.lineCard.when.${key.replace(/\./g, '_')}`;
}

/** รูปแบบที่ API ส่งให้หน้าตั้งค่า — 1 การ์ด 1 ก้อน */
export interface LineCardDesignView {
  key: MessageTemplateKey;
  channel: LineChannel;
  fontScale: number;
  /** โครงที่ผู้ดูแลเขียนเอง · `null` = ยังใช้ของระบบ */
  flexJson: Record<string, unknown> | null;
  /** โครงที่ระบบประกอบให้จากข้อความปัจจุบัน — ใช้เป็นค่าตั้งต้นของ editor และปุ่ม "คืนค่าเดิม" */
  defaultFlexJson: Record<string, unknown> | null;
  /** ชื่อตัวแปรที่ใช้ได้ในการ์ดใบนี้ */
  tokens: readonly string[];
  /** มีค่าเมื่อข้อความของแม่แบบนี้ยังไม่พร้อม — ประกอบ `defaultFlexJson` ไม่ได้ */
  unavailableReason: 'TEMPLATE_NOT_CONFIGURED' | null;
}
