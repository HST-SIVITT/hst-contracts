import {
  ChatMessageDirection,
  ChatMessageType,
  ChatContactState,
  type ChatMessageAuthor,
  type ChatSystemMessageKind,
  type ChatThreadState,
} from '../enums/chat';
import type { LineChannel } from '../enums/line';
import type { LineLinkStatus, OwnerType } from '../enums/profile';

/** รายการคู่สนทนาที่ CMS เห็น — ข้อมูลตัวตนมาจาก LINE account เท่านั้น (`REQ-CHT-001`) */
export interface ChatThreadListItemView {
  id: string;
  channel: LineChannel;
  displayName: string | null;
  pictureUrl: string | null;
  lineUserId: string | null;
  lineLinkStatus: LineLinkStatus;
  ownerType: OwnerType | null;
  ownerId: string | null;
  /** ชื่อจริงจาก profile ที่ผูกแล้ว — ไม่ใช่ชื่อ LINE display name */
  ownerNameTh: string | null;
  ownerNameEn: string | null;
  unreadCount: number;
  lastMessageAt: string | null;
  /** ข้อความล่าสุดแบบตัวอักษร — มีค่าเฉพาะข้อความชนิด `TEXT` เท่านั้น */
  lastMessagePreview: string | null;
  /**
   * ชนิดของข้อความล่าสุด — UI ใช้แปลคำว่า "รูปภาพ"/"สติกเกอร์" เอง
   * (ห้ามให้ API เขียนคำไทยลง `lastMessagePreview` เพราะผู้ใช้ภาษาอังกฤษจะเห็นคำไทย · `REQ-INF-002`)
   */
  lastMessageType: ChatMessageType | null;
  /**
   * `CR-043` · `REQ-CHT-016/017` — สถานะการแสดงในรายชื่อของ channel นี้
   * รายการปกติเป็น `ACTIVE` เสมอ · ค่าอื่นโผล่เฉพาะใน popup จัดการรายชื่อ (`REQ-CHT-019`)
   */
  state: ChatThreadState;
  /** เวลาที่ถูกซ่อน/ถูกบล็อค — ใช้เรียงใน popup และบอกผู้ใช้ว่าทำไปเมื่อไหร่ */
  hiddenAt: string | null;
  blockedAt: string | null;
  /**
   * `CR-052` · `REQ-CHT-023` — ยังติดตาม OA อยู่ไหม (`UNKNOWN` = ไม่เคยเห็น event เลย)
   * ⚠️ **ไม่ใช่** `ChatThreadState` ที่เป็นสถานะที่ "แอดมินทำกับรายชื่อ" — ตัวนี้มาจากฝั่งผู้ใช้
   */
  contactState: ChatContactState;
  /** `REQ-CHT-022` — เวลาที่ add OA ล่าสุด (NULL = ไม่เคยเห็น event `follow`) */
  followedAt: string | null;
  /** `REQ-CHT-023` — เวลาที่บล็อค/เลิกติดตามล่าสุด (NULL = ยังไม่เคยเลิกติดตาม) */
  unfollowedAt: string | null;
  /**
   * `REQ-CHT-022` — ข้อความ **ขาเข้า** ใบแรกเมื่อไหร่ (NULL = ยังไม่เคยพิมพ์อะไรเลย)
   * ⚠️ ไม่ถูกล้างตอน "ลบประวัติ" (`REQ-CHT-018`) — คนที่เคยตอบแล้วต้องไม่กลับไปอยู่กลุ่ม
   *    "ยังไม่เคยตอบ" เพียงเพราะแอดมินล้างข้อความทิ้ง
   */
  firstInboundAt: string | null;
  /** `REQ-CHT-022` — อยู่ในกลุ่ม "ยังไม่เคยตอบ" ไหม (ไม่เคยมีขาเข้า **และ** ยังไม่เลิกติดตาม) */
  awaitingReply: boolean;
  /**
   * `CR-057` · `REQ-CHT-027` — เวลาที่ระบบส่ง **ข้อความอัตโนมัติ** ใบล่าสุดที่แอดมิน
   * **ยังไม่ได้เปิดดู** (NULL = ไม่มีค้างอยู่) → แถวขึ้นป้าย `auto` ในรายชื่อ
   *
   * ⚠️ **คนละตัวกับ `unreadCount`** โดยตั้งใจ — ยอดค้างอ่านยังนับเฉพาะข้อความ INBOUND
   *    ตามนิยามเดิมของ `REQ-CHT-011/013` ทุกบรรทัด (ข้อความที่เราส่งเองไม่เคยนับในนั้น)
   *    ค่านี้จึงเป็นสัญญาณของตัวเอง: "ระบบเพิ่งส่งอะไรออกไปแทนแอดมิน ไปดูหน่อย"
   */
  autoUnseenAt: string | null;
}

/**
 * `CR-052` · `REQ-CHT-022` — ตัวตัดสินกลุ่ม "ยังไม่เคยตอบ" **ที่เดียวของระบบ**
 * API ใช้ประกอบ view + SQL ของตัวนับ · UI ใช้ตรวจซ้ำได้ → ห้ามเขียนเงื่อนไขนี้ซ้ำที่อื่น
 */
export function isChatThreadAwaitingReply(row: {
  firstInboundAt: string | Date | null;
  unfollowedAt: string | Date | null;
}): boolean {
  return row.firstInboundAt === null && row.unfollowedAt === null;
}

/** `CR-052` · `REQ-CHT-023` — แปลงเวลา follow/unfollow เป็นสถานะการติดตาม (ที่เดียวของระบบ) */
export function chatContactStateOf(row: {
  followedAt: string | Date | null;
  unfollowedAt: string | Date | null;
}): ChatContactState {
  if (row.unfollowedAt !== null) return ChatContactState.UNFOLLOWED;
  if (row.followedAt !== null) return ChatContactState.FOLLOWING;
  return ChatContactState.UNKNOWN;
}

/**
 * ข้อความชนิดนี้มีไฟล์ให้ดึงผ่าน `GET /chat/messages/:id/content` (`REQ-CHT-004`)
 * — API ใช้ตัดสินว่าจะยอม proxy ให้ไหม และ UI ใช้ตัดสินว่าจะโหลดรูปมาแสดงไหม **ต้องตรงกันเสมอ**
 */
export function hasChatMessageContent(type: ChatMessageType): boolean {
  return (
    type === ChatMessageType.IMAGE ||
    type === ChatMessageType.STICKER ||
    // `CR-043` · `REQ-CHT-020` — ไฟล์ที่ CMS ส่งออกอยู่บนที่เก็บไฟล์ของระบบ ไม่ใช่ที่ LINE
    type === ChatMessageType.FILE
  );
}

/**
 * `CR-043` · `REQ-CHT-020` — ชนิดไฟล์ที่ LINE รับเป็น **image message** ได้จริง
 *
 * ⚠️ LINE รับแค่ JPEG/PNG · `image/webp` ส่งไปแล้วผู้ใช้จะเห็นช่องรูปเสียในแอป LINE
 *    ชนิดอื่นที่ระบบยอมให้อัปโหลดจึงถูกส่งเป็น "ข้อความ + ลิงก์ดาวน์โหลด" แทน
 */
export const LINE_IMAGE_MESSAGE_MIME: readonly string[] = ['image/jpeg', 'image/png'];

/** ไฟล์นี้ส่งเป็น image message ของ LINE ได้ไหม — API และ UI ต้องตัดสินด้วยตัวเดียวกัน */
export function sendsAsLineImage(mime: string): boolean {
  return LINE_IMAGE_MESSAGE_MIME.includes(mime);
}

/**
 * payload ของข้อความ OUTBOUND ที่มีไฟล์แนบ (`REQ-CHT-020`)
 * — UI อ่าน `attachmentId` ไปขอไฟล์ที่ `GET /chat/messages/:id/content` เหมือนรูปขา INBOUND
 */
export interface ChatOutboundFilePayload {
  attachmentId: string;
  originalName: string;
  mime: string;
  size: number;
}

/** อ่าน payload ไฟล์แนบออกจากข้อความแบบปลอดภัย — คืน `null` เมื่อข้อความนี้ไม่มีไฟล์ของระบบ */
export function chatOutboundFileOf(
  payload: Record<string, unknown> | null,
): ChatOutboundFilePayload | null {
  const id = payload?.attachmentId;
  if (typeof id !== 'string' || !id) return null;
  return {
    attachmentId: id,
    originalName: typeof payload?.originalName === 'string' ? payload.originalName : '',
    mime: typeof payload?.mime === 'string' ? payload.mime : '',
    size: typeof payload?.size === 'number' ? payload.size : 0,
  };
}

export interface ChatMessageView {
  id: string;
  threadId: string;
  direction: ChatMessageDirection;
  messageType: ChatMessageType;
  body: string | null;
  payload: Record<string, unknown> | null;
  sentAt: string;
  /**
   * `CR-052` · `REQ-CHT-021` — คนส่งข้อความใบนี้ (`CONTACT` / `ADMIN` / `SYSTEM`)
   * **required โดยตั้งใจ** — ทุกที่ที่ประกอบ `ChatMessageView` ต้องตอบคำถามนี้ให้ได้
   * ไม่งั้นบับเบิลของข้อความอัตโนมัติจะหน้าตาเหมือนที่แอดมินพิมพ์เอง (ข้อควรระวังข้อ 258)
   */
  author: ChatMessageAuthor;
  /** `REQ-CHT-021` — ข้อความอัตโนมัติตัวไหน (NULL = ไม่ใช่ข้อความอัตโนมัติ) */
  systemKind: ChatSystemMessageKind | null;
}

/**
 * `CR-052` · `REQ-CHT-021` — เนื้อการ์ดที่ระบบส่งออก (`ChatMessageType.CARD`)
 *
 * เก็บ "สิ่งที่ผู้ใช้เห็นในแอป LINE" แบบแบน ๆ ไม่ใช่ Flex JSON ทั้งก้อน เพราะ
 *   1. ประวัติในแชทต้องอ่านได้ตลอด แม้ภายหลังจะเปลี่ยนโครง Flex ของการ์ดใบนั้น
 *   2. หน้าเว็บไม่ต้องรู้จักสเปก Flex ของ LINE เลย
 */
export interface ChatCardPayload {
  /** ข้อความแทนการ์ดที่ LINE ใช้ตอนแสดงใน list — ใช้เป็นหัวการ์ดในแชท */
  altText: string;
  /** บรรทัดข้อความบนการ์ด เรียงตามที่ปรากฏจริง */
  lines: string[];
  /** ปุ่มบนการ์ด (ลิงก์ LIFF/tele) — แสดงเป็นป้าย ไม่ใช่ปุ่มกดจริงในหน้า CMS */
  actions: Array<{ label: string; uri: string }>;
}

/** อ่าน payload การ์ดออกจากข้อความแบบปลอดภัย — คืน `null` เมื่อใบนี้ไม่ใช่การ์ด */
export function chatCardOf(payload: Record<string, unknown> | null): ChatCardPayload | null {
  const altText = payload?.altText;
  if (typeof altText !== 'string') return null;
  const rawLines = Array.isArray(payload?.lines) ? payload.lines : [];
  const rawActions = Array.isArray(payload?.actions) ? payload.actions : [];
  return {
    altText,
    lines: rawLines.filter((line): line is string => typeof line === 'string'),
    actions: rawActions.flatMap((item) => {
      const action = item as { label?: unknown; uri?: unknown } | null;
      return typeof action?.label === 'string' && typeof action?.uri === 'string'
        ? [{ label: action.label, uri: action.uri }]
        : [];
    }),
  };
}

/**
 * `CR-052` · `REQ-CHT-021` — ตัวตัดสิน `author` **ที่เดียวของระบบ**
 * ⚠️ `systemKind` กินก่อน `sentByUserId` เสมอ (ดูเหตุผลที่ `ChatMessageAuthor`)
 */
export function chatMessageAuthorOf(row: {
  direction: ChatMessageDirection;
  sentByUserId: string | null;
  systemKind: ChatSystemMessageKind | null;
}): ChatMessageAuthor {
  if (row.direction === ChatMessageDirection.INBOUND) return 'CONTACT';
  if (row.systemKind !== null) return 'SYSTEM';
  return row.sentByUserId === null ? 'SYSTEM' : 'ADMIN';
}

export interface ChatThreadView extends ChatThreadListItemView {
  messages: ChatMessageView[];
}

/**
 * payload ของ `GET /chat/updates` (SSE) — `REQ-CHT-010` · `REQ-CHT-011`
 *
 * - `revision` เปลี่ยนเมื่อมีข้อความใหม่ **ในช่องทางที่สตรีมนี้กรองไว้** → หน้าเว็บ refresh
 * - `unread` เป็นยอดค้างอ่าน **ของทุกช่องทาง** ไม่ใช่แค่ช่องทางที่กรอง เพราะผู้ใช้ที่เปิดแท็บ
 *   "คนไข้" อยู่ ต้องรู้ด้วยว่ามีข้อความใหม่เข้าช่องทาง "ไรเดอร์" (`REQ-CHT-011`)
 *   ช่องทางที่ยังไม่มีคู่สนทนาเลยจะไม่มีคีย์ — ผู้อ่านต้องถือว่าเป็น 0
 */
export interface ChatUpdateEvent {
  revision: string;
  unread: Partial<Record<LineChannel, number>>;
  /**
   * `CR-052` · `REQ-CHT-022` — จำนวนคู่สนทนากลุ่ม **"ยังไม่เคยตอบ"** รายช่องทาง
   *
   * ⚠️ **ตัวนับคนละตัวกับ `unread`** และต้องไม่ถูกนำไปบวกกัน: `unread` = ข้อความ INBOUND
   *    ที่ค้างอ่าน (`REQ-CHT-011/013`) ส่วนตัวนี้นับ "แถว" ของคนที่ยังไม่เคยพิมพ์อะไรเลย
   *    (ยอดค้างอ่านของคนกลุ่มนี้เป็น 0 เสมอ) · ตัวนี้ **ห้ามทำให้ toast/desktop
   *    notification/badge sidebar เด้งเพิ่ม** — ใช้โชว์ตัวเลขบนแท็บกรองเท่านั้น
   *
   * ช่องทางที่ไม่มีใครในกลุ่มนี้จะไม่มีคีย์ — ผู้อ่านต้องถือว่าเป็น 0
   */
  awaitingReply: Partial<Record<LineChannel, number>>;
}

/** ตัวเลือก profile ที่ยังไม่ผูก LINE และอยู่ใน channel เดียวกับ thread (`REQ-CHT-007`) */
export interface ChatLineLinkCandidateView {
  id: string;
  nameTh: string;
  nameEn: string;
  /** Patient = HN, Rider/Technician = staff code; ไม่มีค่าให้เป็น null */
  referenceCode: string | null;
  phone: string;
}

export interface ChatLineConnectCardResult {
  sent: true;
  ownerType: OwnerType;
  ownerId: string;
}

/** ผลของการซ่อน/บล็อค/ปลด 1 คู่สนทนา (`REQ-CHT-016/017`) */
export interface ChatThreadStateResult {
  id: string;
  state: ChatThreadState;
  hiddenAt: string | null;
  blockedAt: string | null;
}

/** ผลของการลบประวัติการสนทนาเฉพาะราย (`REQ-CHT-018`) */
export interface ChatThreadHistoryClearedResult {
  id: string;
  /** จำนวนข้อความที่ถูกลบจริง — ใช้บอกผู้ใช้ใน toast ว่าล้างไปกี่ข้อความ */
  deletedMessages: number;
}
