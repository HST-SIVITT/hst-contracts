/**
 * LINE OA 4 channel — TEC-05 · แยกขาดจากกัน (credential / LIFF ID / rich menu คนละชุด)
 * ค่าใน enum นี้ใช้เป็น path param ของ webhook ด้วย: /api/v1/webhooks/line/:channel (ตัวพิมพ์เล็ก)
 */
export const LineChannel = {
  PATIENT: 'PATIENT',
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
  /**
   * `CR-022` ข้อ 5 · `REQ-DVM-007` — OA ของ Device Manager
   * ⚠️ กลับคำตอบเดิมของ `Q-065` ("บทบาทนี้ไม่มี LINE OA") — ดู ADR-052
   *    path ของ webhook/LIFF เป็น `device_manager` (ตัวพิมพ์เล็กของค่านี้)
   */
  DEVICE_MANAGER: 'DEVICE_MANAGER',
} as const;
export type LineChannel = (typeof LineChannel)[keyof typeof LineChannel];

export const LINE_CHANNELS = [
  LineChannel.PATIENT,
  LineChannel.RIDER,
  LineChannel.TECHNICIAN,
  LineChannel.DEVICE_MANAGER,
] as const;

/** key ข้อความอัตโนมัติที่ implement แล้ว — เพิ่มตาม F03 ทีละงาน ห้ามพิมพ์ string ซ้ำใน service */
export const MessageTemplateKey = {
  PATIENT_WELCOME: 'patient.welcome',
  /** F03 · REQ-SRQ-006 — OA ยืนยันว่าได้รับคำขอเริ่มต้นใช้งาน (ส่งในนาม OA ไม่ใช่ในนามคนไข้ · Q-011) */
  PATIENT_START_ACKNOWLEDGED: 'patient.startAcknowledged',
  /** F03 · REQ-SRQ-007 — ขอให้รอ admin ทำประวัติ ส่งต่อทันทีหลังสร้างคำร้อง */
  PATIENT_WAITING_ADMIN: 'patient.waitingAdmin',
  /** F03 · REQ-SRQ-012 — เคยถูก Reject แล้วกด "เริ่มใช้งาน" ซ้ำ */
  PATIENT_LINK_FAILED: 'patient.linkFailed',
  /**
   * `CR-057` · `REQ-SRQ-031` — ผูกบัญชีสำเร็จแล้ว (ส่งทันทีที่ `line_accounts.status`
   * กลายเป็น `LINE_LINKED` ผ่านลิงก์/QR ที่เจ้าหน้าที่ออกให้)
   */
  PATIENT_LINK_SUCCEEDED: 'patient.linkSucceeded',
  /**
   * ⭐ `CR-060` · `REQ-SRQ-035` (`Q-110` ตอบแล้ว 2026-12-03) — **เจ้าหน้าที่ผูกบัญชีให้จาก CMS**
   *
   * คนละแถวกับ `PATIENT_LINK_SUCCEEDED` โดยตั้งใจ: จังหวะนี้ **คนไข้ไม่ได้เป็นคนลงมือ**
   * (แอดมินกด Accept / Link Profile ในเมนูคำร้อง) → ข้อความควรเขียนต่างกันได้
   * และเจ้าของงานขอ **สวิตช์ปิดของตัวเอง** เพราะคนไข้ที่มาตามเส้นทางคำร้องได้
   * `patient.startAcknowledged` ไปแล้ว บางไซต์จึงไม่อยากให้มีอีกใบ
   */
  PATIENT_LINKED_BY_ADMIN: 'patient.linkedByAdmin',
  /**
   * F03 · REQ-ORD-002 — Flex "แจ้งเตือน Tele" (T-060)
   * `Q-048` (ตอบแล้ว 2026-09-04) — **แยกคนละแถวต่อผู้รับ** เพื่อให้แก้ข้อความสองฝั่งต่างกันได้
   * (การ์ดของ Technician ไม่ต้องขึ้นต้นว่า "คุณ<ชื่อคนไข้>")
   */
  APPOINTMENT_TELE_PATIENT: 'appointment.tele.patient',
  APPOINTMENT_TELE_TECHNICIAN: 'appointment.tele.technician',
  /** F03 · REQ-ORD-003 — Flex "แจ้งงาน Rider" พร้อมปุ่มรับงาน/ยกเลิก (T-061) */
  JOB_NEW_RIDER: 'job.newRider',
  /**
   * `CR-068` · `REQ-LIF-051` — ข้อความยืนยันกลับเข้าแชทเมื่อไรเดอร์ **กดรับงาน** จากหน้า LIFF
   *
   * แยกคนละแถวกับใบ "ปฏิเสธ" ด้านล่าง (แนวเดียวกับ `appointment.tele.*` ของ `Q-048`)
   * เพื่อให้เจ้าของไซต์ตั้งคำและเปิด/ปิดแยกกันได้
   * ⚠️ `legOutbound`/`legInbound` คือคำที่แทน `{role}` — **คำที่ไรเดอร์อ่าน ไม่ใช่ค่า enum**
   *    จึงต้องเป็นแถวใน DB ที่แอดมินแก้ได้ ห้ามให้ API คิดคำไทยเอง (ข้อควรระวัง 315)
   */
  JOB_RIDER_ACCEPTED: 'job.riderAccepted',
  /** `CR-068` · `REQ-LIF-051` — ไรเดอร์ **ปฏิเสธ** ขางานจากหน้า LIFF */
  JOB_RIDER_REJECTED: 'job.riderRejected',
  /** F03 · REQ-DOM-012 — แจ้ง Technician เมื่อถูก assign งาน/นัดหมาย */
  TECHNICIAN_NEW_JOB: 'technician.newJob',
  /**
   * REQ-CHT-007 — card ที่เจ้าหน้าที่ส่งจาก Chat ให้ผู้ใช้เปิด flow ผูกบัญชีรายบุคคล
   * `CR-011` ข้อ 1.1 — **แยกคนละแถวต่อประเภทผู้ใช้** เพื่อให้ตั้งข้อความของคนไข้/Technician/ไรเดอร์
   * ต่างกันได้ (แนวเดียวกับ `appointment.tele.*` ของ `Q-048`)
   */
  CHAT_LINE_CONNECT_PATIENT: 'chat.lineConnect.patient',
  CHAT_LINE_CONNECT_RIDER: 'chat.lineConnect.rider',
  CHAT_LINE_CONNECT_TECHNICIAN: 'chat.lineConnect.technician',
  /** `CR-022` ข้อ 5 · `REQ-DVM-007` — การ์ดเชื่อมต่อบัญชีของ Device Manager */
  CHAT_LINE_CONNECT_DEVICE_MANAGER: 'chat.lineConnect.deviceManager',
} as const;
export type MessageTemplateKey = (typeof MessageTemplateKey)[keyof typeof MessageTemplateKey];

/**
 * `CR-011` ข้อ 1.1 · `REQ-CHT-008` — แม่แบบ "ปุ่มเชื่อมต่อ LINE" ของช่องทางนั้น
 * ใช้ตัวนี้ตัวเดียวทั้งฝั่ง API และหน้าเว็บ **ห้ามพิมพ์ชื่อ key เองในโค้ดเรียกใช้**
 */
export function chatLineConnectTemplateKey(channel: LineChannel): MessageTemplateKey {
  switch (channel) {
    case LineChannel.RIDER:
      return MessageTemplateKey.CHAT_LINE_CONNECT_RIDER;
    case LineChannel.TECHNICIAN:
      return MessageTemplateKey.CHAT_LINE_CONNECT_TECHNICIAN;
    case LineChannel.DEVICE_MANAGER:
      return MessageTemplateKey.CHAT_LINE_CONNECT_DEVICE_MANAGER;
    default:
      return MessageTemplateKey.CHAT_LINE_CONNECT_PATIENT;
  }
}

/** `CR-011` ข้อ 1.1 — ทุก key ของการ์ดเชื่อมต่อบัญชี (ใช้กรอง/ตรวจให้ครบทั้งสามช่องทาง) */
export const CHAT_LINE_CONNECT_TEMPLATE_KEYS: readonly MessageTemplateKey[] = [
  MessageTemplateKey.CHAT_LINE_CONNECT_PATIENT,
  MessageTemplateKey.CHAT_LINE_CONNECT_RIDER,
  MessageTemplateKey.CHAT_LINE_CONNECT_TECHNICIAN,
  MessageTemplateKey.CHAT_LINE_CONNECT_DEVICE_MANAGER,
];

/** แปลง path param เป็น channel กลาง โดยรับตัวพิมพ์เล็ก/ใหญ่และปฏิเสธค่าอื่น */
export function lineChannelFromPath(value: string): LineChannel | null {
  return (
    LINE_CHANNELS.find((channel) => channel.toLowerCase() === value.trim().toLowerCase()) ?? null
  );
}

/**
 * path ของ webhook ต่อ channel (ต่อท้าย base URL ของ API) — TEC-05 §5.3 · REQ-LIF-040
 * หน้าตั้งค่าเอาไปประกอบเป็น URL เต็มให้ผู้ดูแลระบบ copy ไปใส่ใน LINE Developer Console (REQ-SET-004)
 */
export function lineWebhookPath(channel: LineChannel): string {
  return `/webhooks/line/${channel.toLowerCase()}`;
}

/** path ฝั่งเว็บของ LIFF แต่ละหน้า — T-096 คู่มือและ Phase 5 ต้องอ้างตัวเดียวกัน */
export function liffEndpointPath(channel: LineChannel, page: LiffPage): string {
  return `/liff/${channel.toLowerCase()}/${page}`;
}

/** URL ตั้งต้นของ LIFF — ต่อด้วย LIFF ID จะได้ link ที่ใช้ใน rich menu ได้เลย (REQ-SET-004) */
export const LIFF_URL_PREFIX = 'https://liff.line.me/';

/**
 * หน้า LIFF ที่ระบบมี — `REQ-SET-002` · FT-13 §E "LIFF ID แยกต่อ channel และ**อาจแยกต่อหน้า**"
 * ค่าที่นี่คือส่วนท้ายของ setting key: `line.<channel>.liff.<page>`
 */
export const LiffPage = {
  /** rich menu ปุ่ม 1 ของทุก channel — REQ-LIF-001 / 010 / 030 */
  PROFILE: 'profile',
  /** rich menu ปุ่ม 2 ของ Rider/Technician — REQ-LIF-011 / 031 */
  JOBS: 'jobs',
  /**
   * `CR-068` · `REQ-LIF-050` — ปฏิทินงานของตัวเอง (เฉพาะไรเดอร์)
   *
   * แยกออกมาจากแท็บ "ปฏิทิน" ที่เคยอยู่ในหน้า `JOBS` เพื่อให้หน้ารายการงานเหลือแต่ลิสต์
   * (เจ้าของงานแจ้งว่าไรเดอร์สับสนเมื่อหน้าเดียวมีทั้งสรุป/ปฏิทิน/ลิสต์)
   */
  CALENDAR: 'calendar',
  /** หน้าเชื่อมต่อ account (เปิดจาก QR/link ไม่ใช่ rich menu) — REQ-SEC-031 · T-044 · T-046 */
  LINK: 'link',
} as const;
export type LiffPage = (typeof LiffPage)[keyof typeof LiffPage];

/** ทุกหน้า LIFF ที่ระบบมี เรียงตามลำดับที่แสดงในฟอร์มตั้งค่า */
export const LIFF_PAGES = [LiffPage.PROFILE, LiffPage.JOBS, LiffPage.CALENDAR, LiffPage.LINK] as const;

/**
 * หน้า LIFF ที่แต่ละ channel **มีจริง** — FT-13 §A/B/C
 * คนไข้ไม่มีหน้า list งาน (ต้นฉบับให้ rich menu คนไข้ปุ่มเดียว)
 *
 * ⚠️ ตัวนี้เป็น **ด่านความปลอดภัย** ของ `LineLiffAuthService` (`REQ-SEC-030`) —
 *    `/liff/patient/jobs` ต้องถูกปฏิเสธเพราะไม่มีหน้านั้นอยู่จริง
 *    **ห้ามขยายตัวนี้เพื่อให้ฟอร์มตั้งค่ามีช่องกรอกเพิ่ม** — ใช้
 *    `LINE_CHANNEL_CONFIGURABLE_LIFF_PAGES` สำหรับงานตั้งค่าแทน (`CR-039` · `Q-095`)
 */
export const LINE_CHANNEL_LIFF_PAGES: Readonly<Record<LineChannel, readonly LiffPage[]>> = {
  [LineChannel.PATIENT]: [LiffPage.PROFILE, LiffPage.LINK],
  // `CR-068` · `REQ-LIF-050` — `CALENDAR` มีจริง **เฉพาะไรเดอร์** (ช่องอื่นยังไม่มีหน้านี้)
  [LineChannel.RIDER]: [LiffPage.PROFILE, LiffPage.JOBS, LiffPage.CALENDAR, LiffPage.LINK],
  [LineChannel.TECHNICIAN]: [LiffPage.PROFILE, LiffPage.JOBS, LiffPage.LINK],
  // `REQ-DVM-007` — ชุดหน้าเดียวกับไรเดอร์: ดูโปรไฟล์/สลับสถานะพร้อมรับงาน + รายการงานของตัวเอง
  [LineChannel.DEVICE_MANAGER]: [LiffPage.PROFILE, LiffPage.JOBS, LiffPage.LINK],
};

/**
 * หน้า LIFF ที่ **ตั้งค่า LIFF ID ได้** ต่อ channel — `CR-039` · `REQ-SET-041` · `Q-095`
 *
 * LIFF app ผูกกับ LINE Login channel ของ OA นั้น ๆ · `REQ-SET-040` ให้ย้าย **บทบาท**
 * ไปอยู่ OA ไหนก็ได้ → ไซต์ที่ให้ Technician อยู่บน OA คนไข้ ต้องสร้าง LIFF app ของหน้า
 * `jobs` **ใต้ channel คนไข้** แล้วต้องมีช่องให้กรอก ID นั้น
 *
 * แยกจาก `LINE_CHANNEL_LIFF_PAGES` โดยเจตนา: ตัวนั้นเป็นด่านของ auth (หน้าไหนเปิดได้)
 * ตัวนี้เป็นเรื่องของ "ที่เก็บค่า" (ช่องไหนกรอกได้) — การกรอกค่าไว้ไม่ได้เปิดหน้าใหม่ให้ใคร
 */
export const LINE_CHANNEL_CONFIGURABLE_LIFF_PAGES: Readonly<
  Record<LineChannel, readonly LiffPage[]>
> = {
  [LineChannel.PATIENT]: LIFF_PAGES,
  [LineChannel.RIDER]: LIFF_PAGES,
  [LineChannel.TECHNICIAN]: LIFF_PAGES,
  [LineChannel.DEVICE_MANAGER]: LIFF_PAGES,
};

/**
 * ปุ่มของ rich menu **เรียงตามลำดับปุ่ม** — TEC-05 §5.6
 * หน้าตั้งค่าต้องแสดง link ของทุกปุ่มให้ copy ไปตั้งใน LINE Developer Console (`REQ-SET-004`)
 * `LINK` ไม่อยู่ที่นี่โดยตั้งใจ — เข้าผ่าน QR/link ที่ออกให้รายบุคคล ไม่ใช่ปุ่มบน rich menu
 */
export const LINE_CHANNEL_RICH_MENU: Readonly<Record<LineChannel, readonly LiffPage[]>> = {
  [LineChannel.PATIENT]: [LiffPage.PROFILE],
  [LineChannel.RIDER]: [LiffPage.PROFILE, LiffPage.JOBS],
  [LineChannel.TECHNICIAN]: [LiffPage.PROFILE, LiffPage.JOBS],
  [LineChannel.DEVICE_MANAGER]: [LiffPage.PROFILE, LiffPage.JOBS],
};

/** URL เต็มของหน้า LIFF — คืน `null` เมื่อยังไม่ได้กรอก LIFF ID (หน้าเว็บเอาไปแสดงข้อความ "ยังกรอกไม่ครบ") */
export function liffUrl(liffId: string | null | undefined): string | null {
  const trimmed = (liffId ?? '').trim();
  return trimmed.length > 0 ? `${LIFF_URL_PREFIX}${trimmed}` : null;
}

/**
 * `CR-054` · `REQ-SRQ-029` — ตัวชี้ว่า "หน้า LIFF ถูกเปิดจาก **ปุ่มในการ์ดต้อนรับ**"
 *
 * ⚠️ ฝัง **ตัวชี้** ไม่ใช่ตัวข้อความ (ข้อควรระวัง 260 — ลิงก์ที่ส่งเข้า LINE แล้วแก้ย้อนหลังไม่ได้)
 *    แอดมินแก้คำในเมนูตั้งค่าเมื่อไรก็ได้ การ์ดเก่าที่ค้างอยู่ในห้องแชทจะส่งคำใหม่ตามไปด้วย
 *    หน้า `link` ยังถูกเปิดจาก QR/ลิงก์ของเจ้าหน้าที่ได้ด้วย ตัวชี้นี้จึงเป็นตัวแยกสองเส้นทาง
 */
export const LIFF_WELCOME_PARAM = 'welcome';
export const LIFF_WELCOME_PARAM_VALUE = '1';

/** ต่อตัวชี้เข้ากับ LIFF URL — LIFF ส่ง query ต่อไปให้ endpoint ของหน้าเอง */
export function liffWelcomeUrl(url: string): string {
  const separator = url.includes('?') ? '&' : '?';
  return `${url}${separator}${LIFF_WELCOME_PARAM}=${LIFF_WELCOME_PARAM_VALUE}`;
}

/** หน้านี้ถูกเปิดจากการ์ดต้อนรับหรือเปล่า — รับ query string ดิบ (`window.location.search`) */
export function isLiffWelcomeEntry(search: string): boolean {
  return new URLSearchParams(search).get(LIFF_WELCOME_PARAM) === LIFF_WELCOME_PARAM_VALUE;
}
