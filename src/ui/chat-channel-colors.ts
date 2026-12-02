import { LINE_CHANNELS, LineChannel } from '../enums/line';

/**
 * `CR-055` · `REQ-CHT-026` — **สีของห้องแชทแยกตาม LINE OA**
 *
 * ปัญหาที่แก้: หน้า Chat ของทุก channel หน้าตาเหมือนกันเป๊ะ เจ้าหน้าที่ที่สลับไปมา
 * ระหว่าง "คนไข้ / ไรเดอร์ / Technician / Device Manager" จึงตอบผิดห้องได้ง่าย
 * ให้ตั้งสีประจำ OA ได้ → กวาดตาปุ๊บรู้ทันทีว่ากำลังคุยกับใคร
 *
 * ⚠️ ค่า default ของทุก channel = **สีเดิมของหน้าจอก่อน CR นี้** โดยตั้งใจ
 *    ไซต์ที่ยังไม่ได้ตั้งค่าต้องไม่เห็นหน้าจอเปลี่ยนเองตั้งแต่ deploy แรก
 *    (กติกาเดียวกับ `VideoconBrandingService` / `SystemBrandingService`)
 *    ชุดสีที่ "แยกกันด้วยตา" อยู่ที่ `CHAT_CHANNEL_COLOR_SUGGESTIONS` — ผู้ดูแลกดเลือกเอง
 */

/** 4 จุดที่ปรับสีได้ ตามกรอบแดงใน `[chat_color_custom.png]` */
export const ChatColorSlot = {
  /** 1. แถบหัวห้อง (ชื่อ/รูป/สถานะ LINE ของคู่สนทนา) */
  TOP_BAR: 'topBar',
  /** 2. พื้นหลังของกล่องบทสนทนาทั้งกล่อง */
  BACKGROUND: 'background',
  /** 3. บับเบิลของคู่สนทนา (ขาเข้า — ชิดซ้าย) */
  INBOUND: 'inbound',
  /** 4. บับเบิลที่แอดมินพิมพ์เอง (ขาออก — ชิดขวา) */
  OUTBOUND: 'outbound',
} as const;
export type ChatColorSlot = (typeof ChatColorSlot)[keyof typeof ChatColorSlot];

export const CHAT_COLOR_SLOTS = [
  ChatColorSlot.TOP_BAR,
  ChatColorSlot.BACKGROUND,
  ChatColorSlot.INBOUND,
  ChatColorSlot.OUTBOUND,
] as const;

export type ChatChannelColorSet = Readonly<Record<ChatColorSlot, string>>;
export type ChatChannelColorTheme = Readonly<Record<LineChannel, ChatChannelColorSet>>;

/**
 * สีเดิมของหน้า Chat ก่อน `CR-055` — ตรงกับ design token ใน `hst-web/src/app/globals.css`
 * `background` คือค่าที่ `bg-surface-muted/40` ผสมลงบนพื้นขาวแล้ว (`#F3F4F6` 40% บน `#FFFFFF`)
 */
const DEFAULT_SET: ChatChannelColorSet = {
  [ChatColorSlot.TOP_BAR]: '#FFFFFF',
  [ChatColorSlot.BACKGROUND]: '#FAFBFB',
  [ChatColorSlot.INBOUND]: '#FFFFFF',
  [ChatColorSlot.OUTBOUND]: '#2563EB',
} as const;

/** ค่าเริ่มต้น — ทุก channel เหมือนกันหมด = หน้าจอไม่เปลี่ยนจนกว่าผู้ดูแลจะตั้งค่าเอง */
export const CHAT_CHANNEL_COLOR_DEFAULTS: ChatChannelColorTheme = Object.fromEntries(
  LINE_CHANNELS.map((channel) => [channel, { ...DEFAULT_SET }]),
) as ChatChannelColorTheme;

/**
 * ชุดสีแนะนำที่ **แยกกันด้วยตาได้ทันที** — ปุ่ม "ใช้ชุดสีแนะนำ" ในหน้าตั้งค่าเติมค่าชุดนี้ให้
 * ไม่ใช่ค่า default (ดูหมายเหตุหัวไฟล์) · เลือกโทนให้ตรงกับสีประจำบทบาทที่ผู้ใช้คุ้นอยู่แล้ว
 */
export const CHAT_CHANNEL_COLOR_SUGGESTIONS: ChatChannelColorTheme = {
  // คนไข้ — เขียว LINE (ผู้ใช้เห็นการ์ดเขียวของ OA คนไข้อยู่แล้ว)
  [LineChannel.PATIENT]: {
    [ChatColorSlot.TOP_BAR]: '#E7F8EE',
    [ChatColorSlot.BACKGROUND]: '#F4FCF7',
    [ChatColorSlot.INBOUND]: '#FFFFFF',
    [ChatColorSlot.OUTBOUND]: '#15803D',
  },
  // ไรเดอร์ — ส้ม (สีเดียวกับ `AssignmentStatus.PENDING_ACCEPT` ที่ใช้กับงานขนส่ง)
  [LineChannel.RIDER]: {
    [ChatColorSlot.TOP_BAR]: '#FFF3E8',
    [ChatColorSlot.BACKGROUND]: '#FFF9F3',
    [ChatColorSlot.INBOUND]: '#FFFFFF',
    [ChatColorSlot.OUTBOUND]: '#C2410C',
  },
  // Technician — น้ำเงินคราม (สีเดียวกับ `TECHNICIAN_JOB_TYPE_COLORS.TELE`)
  [LineChannel.TECHNICIAN]: {
    [ChatColorSlot.TOP_BAR]: '#E8EFFE',
    [ChatColorSlot.BACKGROUND]: '#F5F8FF',
    [ChatColorSlot.INBOUND]: '#FFFFFF',
    [ChatColorSlot.OUTBOUND]: '#1D4ED8',
  },
  // Device Manager — ม่วง (สีเดียวกับ `EquipmentLocationStatus.IN_TRANSIT`)
  [LineChannel.DEVICE_MANAGER]: {
    [ChatColorSlot.TOP_BAR]: '#F1EBFC',
    [ChatColorSlot.BACKGROUND]: '#FAF7FE',
    [ChatColorSlot.INBOUND]: '#FFFFFF',
    [ChatColorSlot.OUTBOUND]: '#6D28D9',
  },
} as const;

/**
 * key ใน `settings` ของสีหนึ่งช่อง — **ห้ามพิมพ์ string นี้เองที่อื่น**
 * รูปแบบ: `chatChannelColors.<CHANNEL>.<slot>` (ตามแบบ `orderStatusColorSettingKey()`)
 */
export function chatChannelColorSettingKey(channel: LineChannel, slot: ChatColorSlot): string {
  return `chatChannelColors.${channel}.${slot}`;
}

/** ทุก key ของหมวดนี้ เรียงตาม channel → slot (ใช้ทั้งตอน seed migration และตอนทำฟอร์ม) */
export const CHAT_CHANNEL_COLOR_SETTING_KEYS: readonly string[] = LINE_CHANNELS.flatMap((channel) =>
  CHAT_COLOR_SLOTS.map((slot) => chatChannelColorSettingKey(channel, slot)),
);

/**
 * CSS custom property ที่หน้า Chat เติมค่าให้ — `--chat-<slot>-bg` / `--chat-<slot>-fg`
 * `fg` คือสีตัวอักษรที่อ่านออกบนพื้นนั้น (คำนวณจาก `readableTextColor()`)
 */
export function chatColorVar(slot: ChatColorSlot, part: 'bg' | 'fg'): string {
  return `--chat-${slot.toLowerCase()}-${part}`;
}

/** `#RGB` / `#RRGGBB` → `{r,g,b}` · คืน `null` เมื่ออ่านไม่ออก (ห้าม throw — เป็นค่าที่ผู้ใช้กรอก) */
export function parseHexColor(value: string): { r: number; g: number; b: number } | null {
  const hex = value.trim().replace(/^#/, '');
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

/** ความสว่างสัมพัทธ์ตาม WCAG 2.1 — ใช้ตัดสินว่าควรวางตัวอักษรสีเข้มหรือสีอ่อนบนพื้นนี้ */
export function relativeLuminance(value: string): number | null {
  const rgb = parseHexColor(value);
  if (!rgb) return null;
  const channel = (raw: number) => {
    const c = raw / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

/** สีตัวอักษรเข้ม/อ่อนที่คู่กับ design token เดิม (`--color-text-primary` / `--color-text-inverse`) */
export const CHAT_TEXT_ON_LIGHT = '#111827';
export const CHAT_TEXT_ON_DARK = '#FFFFFF';

/**
 * สีตัวอักษรที่อ่านออกบนพื้นสีที่ผู้ดูแลเลือก — `REQ-CHT-026`
 *
 * ⚠️ จุดสำคัญของ CR นี้: ผู้ดูแลเลือกสีพื้นได้อิสระ แต่ **ห้ามปล่อยให้เลือกจนอ่านไม่ออก**
 *    เราจึงไม่ให้ตั้งสีตัวอักษรเอง แต่คำนวณให้จากความสว่างของพื้นเสมอ
 *    (เกณฑ์ 0.5 ให้ contrast ≥ 4.5:1 กับสีใดสีหนึ่งในสองสีนี้เกือบทุกกรณี)
 */
export function readableTextColor(background: string): string {
  const luminance = relativeLuminance(background);
  if (luminance === null) return CHAT_TEXT_ON_LIGHT;
  return luminance > 0.5 ? CHAT_TEXT_ON_LIGHT : CHAT_TEXT_ON_DARK;
}

/**
 * สีจาง ๆ ของ "ข้อความรอง" (เวลา/คำอธิบาย) บนพื้นนั้น — ใช้ `color-mix` ให้เบราว์เซอร์ผสมให้
 * เพราะต้องจางลงจากสีตัวอักษรหลักเท่านั้น ไม่ใช่สีเทาคงที่ที่จะหายไปบนพื้นเข้ม
 */
export function mutedTextColor(background: string): string {
  return `color-mix(in srgb, ${readableTextColor(background)} 70%, transparent)`;
}

/** อ่าน theme ทั้งชุดแบบปลอดภัย — ค่าที่หาย/เสียถอยไปใช้ default ของ channel นั้นทีละช่อง */
export function chatChannelColorsOf(
  theme: Partial<Record<LineChannel, Partial<Record<ChatColorSlot, string>>>> | null | undefined,
  channel: LineChannel,
): ChatChannelColorSet {
  const fallback = CHAT_CHANNEL_COLOR_DEFAULTS[channel];
  const incoming = theme?.[channel];
  if (!incoming) return fallback;
  return Object.fromEntries(
    CHAT_COLOR_SLOTS.map((slot) => {
      const value = incoming[slot];
      const parsed = typeof value === 'string' ? parseHexColor(value) : null;
      return [slot, parsed ? value!.trim().toUpperCase() : fallback[slot]];
    }),
  ) as ChatChannelColorSet;
}
