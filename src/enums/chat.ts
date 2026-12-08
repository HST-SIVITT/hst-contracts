/** ทิศทางข้อความในบทสนทนา LINE OA — FT-10 */
export const ChatMessageDirection = {
  INBOUND: 'INBOUND',
  OUTBOUND: 'OUTBOUND',
} as const;
export type ChatMessageDirection = (typeof ChatMessageDirection)[keyof typeof ChatMessageDirection];

/** ชนิดข้อความขั้นต่ำที่ UI Chat ต้องแสดงได้ (`REQ-CHT-004`) */
export const ChatMessageType = {
  TEXT: 'TEXT',
  IMAGE: 'IMAGE',
  STICKER: 'STICKER',
  /**
   * `CR-043` · `REQ-CHT-020` — ไฟล์เอกสารที่ CMS **ส่งออก** ไปให้คู่สนทนา (ขา OUTBOUND เท่านั้น)
   * ⚠️ LINE **ไม่มี** message type สำหรับไฟล์เอกสาร ขาส่งจริงจึงเป็นข้อความ + ลิงก์ดาวน์โหลด
   *    ค่านี้มีไว้ให้ประวัติในหน้า Chat แสดงเป็นการ์ดไฟล์ ไม่ใช่ข้อความเปล่า
   */
  FILE: 'FILE',
  /**
   * `CR-052` · `REQ-CHT-021` — **การ์ด/ข้อความมีปุ่ม ที่ระบบส่งออกเอง** (Flex · buttons template)
   * เช่น การ์ด "เชื่อมต่อบัญชี" · การ์ดนัดหมาย Tele · การ์ดแจ้งงานไรเดอร์
   *
   * ⚠️ ไม่มีไฟล์ให้ดึง จึง **ห้ามใส่ใน `hasChatMessageContent()`** — เนื้อหาที่ UI ต้องวาด
   *    อยู่ใน `payload` ทั้งก้อน (`ChatCardPayload`) ไม่ต้องเรียก API เพิ่ม
   */
  CARD: 'CARD',
  UNKNOWN: 'UNKNOWN',
} as const;
export type ChatMessageType = (typeof ChatMessageType)[keyof typeof ChatMessageType];

/**
 * `CR-043` · `REQ-CHT-016/017/019` — สถานะการแสดงคู่สนทนาในรายชื่อของ **channel นั้น**
 *
 * - `ACTIVE`  = อยู่ในรายชื่อหลัก (ค่าที่หน้า Chat ใช้เป็นปกติ)
 * - `HIDDEN`  = admin กด "ซ่อน" · **ข้อความ INBOUND ใหม่ปลดให้เองเป็น `ACTIVE`** (`REQ-CHT-016`)
 * - `BLOCKED` = admin กด "บล็อค" · ปลดได้ด้วยมือเท่านั้น และข้อความ INBOUND ถูกทิ้ง (`REQ-CHT-017`)
 *
 * ⚠️ "ลบประวัติ" (`REQ-CHT-018`) **ไม่ใช่สถานะในชุดนี้** — มันล้างข้อความแล้วปล่อยให้แถวกลับมา
 *    เองเมื่อมีข้อความใหม่ จึงไม่มี tab ให้จัดการใน popup ของ `REQ-CHT-019`
 */
export const ChatThreadState = {
  ACTIVE: 'ACTIVE',
  HIDDEN: 'HIDDEN',
  BLOCKED: 'BLOCKED',
} as const;
export type ChatThreadState = (typeof ChatThreadState)[keyof typeof ChatThreadState];

/** tab ที่ popup "จัดการรายชื่อที่ซ่อน/บล็อค" มีให้เลือก — เรียงตามลำดับบนหน้าจอ (`REQ-CHT-019`) */
export const CHAT_RESTRICTED_STATES = [
  ChatThreadState.HIDDEN,
  ChatThreadState.BLOCKED,
] as const satisfies readonly ChatThreadState[];

/**
 * `CR-052` · `REQ-CHT-021` — **ใครเป็นคนส่งข้อความใบนี้** (หน้า Chat ต้องแยกด้วยตาได้)
 *
 * - `CONTACT` = คู่สนทนาส่งเข้ามา (`direction = INBOUND`)
 * - `ADMIN`   = แอดมินพิมพ์/แนบไฟล์เองจากหน้า Chat
 * - `SYSTEM`  = **ระบบส่งอัตโนมัติ** (ข้อความต้อนรับ · onboarding คำร้อง · การ์ดนัดหมาย/แจ้งงาน)
 *
 * ⚠️ `SYSTEM` กินก่อน `ADMIN` เสมอ — การ์ด "เชื่อมต่อบัญชี" มีทั้ง `systemKind` และคนกดปุ่ม
 *    (เก็บ `sent_by_user_id` ไว้เป็นร่องรอย) แต่ **ผู้ใช้ไม่ได้พิมพ์เนื้อหาเอง** จึงต้องขึ้นว่าระบบส่ง
 */
export const ChatMessageAuthor = {
  CONTACT: 'CONTACT',
  ADMIN: 'ADMIN',
  SYSTEM: 'SYSTEM',
} as const;
export type ChatMessageAuthor = (typeof ChatMessageAuthor)[keyof typeof ChatMessageAuthor];

/**
 * `CR-052` · `REQ-CHT-021` — ข้อความอัตโนมัติใบนี้ **คือตัวไหน** (เก็บที่ `chat_messages.system_kind`)
 *
 * ค่าในชุดนี้ = จุดที่ระบบ push/reply ออกไปจริงเท่านั้น · **ห้ามออกค่าใหม่เองโดยไม่มีจุดส่งจริง**
 * (กฎข้อ 3 · เพิ่มค่าใหม่ต้องมีคีย์ i18n `chat.systemKind.*` ครบ th/en ด้วย)
 */
export const ChatSystemMessageKind = {
  /** `REQ-SRQ-003` — ข้อความต้อนรับตอน add เพื่อน (reply token ของ `follow`) */
  WELCOME: 'WELCOME',
  /** `REQ-SRQ-006` + `REQ-SRQ-007` — ยืนยันรับคำร้อง + ขอให้รอแอดมิน (ส่งคู่กันเสมอ) */
  SERVICE_REQUEST_ONBOARDING: 'SERVICE_REQUEST_ONBOARDING',
  /** `REQ-SRQ-012` — เคยถูกปฏิเสธแล้วกด "เริ่มใช้งาน" ซ้ำ */
  SERVICE_REQUEST_REJECTED: 'SERVICE_REQUEST_REJECTED',
  /**
   * `REQ-CHT-007` — การ์ด "เชื่อมต่อบัญชี"
   * ส่งได้ 2 ทาง: แอดมินกดส่งจากห้องแชท (`REQ-CHT-007`) และระบบตอบเอง
   * เมื่อคนไข้กดปุ่มในการ์ดต้อนรับแล้วส่งคำ "เริ่มต้นใช้งาน" เข้ามา (`CR-057` · `REQ-SRQ-030`)
   */
  LINE_CONNECT_CARD: 'LINE_CONNECT_CARD',
  /** `CR-057` · `REQ-SRQ-031` — แจ้งผู้ใช้ว่าระบบเชื่อมบัญชีให้เรียบร้อยแล้ว */
  ACCOUNT_LINKED: 'ACCOUNT_LINKED',
  /** `REQ-ORD-002` — การ์ดนัดหมาย Tele (คนไข้ / ช่าง) */
  ORDER_APPOINTMENT: 'ORDER_APPOINTMENT',
  /** `REQ-ORD-003` — การ์ดแจ้งงานไรเดอร์ */
  ORDER_RIDER_JOB: 'ORDER_RIDER_JOB',
  /** `CR-068` · `REQ-LIF-051` — ไรเดอร์กดรับ/ปฏิเสธขางานจากหน้า LIFF แล้วระบบตอบกลับเข้าแชท */
  ORDER_RIDER_RESPONSE: 'ORDER_RIDER_RESPONSE',
} as const;
export type ChatSystemMessageKind =
  (typeof ChatSystemMessageKind)[keyof typeof ChatSystemMessageKind];

/** ใช้ให้ด่าน i18n/เทสไล่ครบทุกค่าได้ — เรียงตามลำดับที่ผู้ใช้เจอใน flow จริง */
export const CHAT_SYSTEM_MESSAGE_KINDS = [
  ChatSystemMessageKind.WELCOME,
  ChatSystemMessageKind.SERVICE_REQUEST_ONBOARDING,
  ChatSystemMessageKind.SERVICE_REQUEST_REJECTED,
  ChatSystemMessageKind.LINE_CONNECT_CARD,
  ChatSystemMessageKind.ACCOUNT_LINKED,
  ChatSystemMessageKind.ORDER_APPOINTMENT,
  ChatSystemMessageKind.ORDER_RIDER_JOB,
  ChatSystemMessageKind.ORDER_RIDER_RESPONSE,
] as const satisfies readonly ChatSystemMessageKind[];

/**
 * `CR-052` · `REQ-CHT-023` — คู่สนทนายังติดตาม OA อยู่ไหม (จาก event `follow`/`unfollow`)
 *
 * - `UNKNOWN`    = ระบบ **ไม่เคยเห็น** event follow/unfollow ของคนนี้ → ห้ามเดาว่ายังอยู่หรือไม่อยู่
 *   (ห้องที่เกิดก่อน `CR-052` และห้องที่เกิดจากข้อความขาเข้าล้วน ๆ อยู่สถานะนี้ · LINE
 *   ไม่มี API ให้ถามว่า "คนนี้เป็นเพื่อนอยู่ไหม" จึง backfill ไม่ได้ — `Q-107`)
 * - `FOLLOWING`  = เห็น `follow` แล้วยังไม่เห็น `unfollow`
 * - `UNFOLLOWED` = เห็น `unfollow` ล่าสุด (บล็อค/เลิกติดตาม) → push ไปจะถูก LINE ปฏิเสธ
 */
export const ChatContactState = {
  UNKNOWN: 'UNKNOWN',
  FOLLOWING: 'FOLLOWING',
  UNFOLLOWED: 'UNFOLLOWED',
} as const;
export type ChatContactState = (typeof ChatContactState)[keyof typeof ChatContactState];

/**
 * `CR-052` · `REQ-CHT-022` — มุมมองของรายชื่อคู่สนทนาในหน้า Chat
 *
 * - `ALL`            = รายชื่อหลักเหมือนเดิมทุกอย่าง (ค่าตั้งต้น — ไม่ส่ง param = ค่านี้)
 * - `AWAITING_REPLY` = **ยังไม่เคยมีข้อความขาเข้าเลย** และยังไม่เลิกติดตาม
 *
 * ⚠️ `AWAITING_REPLY` **ไม่ใช่** "ยังไม่ได้อ่าน" ของ `REQ-CHT-011/013` — ตัวนั้นนับข้อความ
 *    INBOUND ที่ค้างอ่าน ส่วนตัวนี้นับ "คนที่ยังไม่เคยพิมพ์อะไรเลย" ซึ่งมียอดค้างอ่าน = 0 เสมอ
 */
export const ChatThreadFilter = {
  ALL: 'ALL',
  AWAITING_REPLY: 'AWAITING_REPLY',
} as const;
export type ChatThreadFilter = (typeof ChatThreadFilter)[keyof typeof ChatThreadFilter];

export const CHAT_THREAD_FILTERS = [
  ChatThreadFilter.ALL,
  ChatThreadFilter.AWAITING_REPLY,
] as const satisfies readonly ChatThreadFilter[];
