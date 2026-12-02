import { LiffPage, type LineChannel } from '../enums/line';
import { TeleUserType, telePath } from './videocon';

/**
 * กลุ่มค่าตั้งค่า — FT-11 · TEC-03 §3.5 (`GET/PATCH /settings/:group`)
 * ⚠️ ค่าที่เอกสารระบุว่า "ปรับได้ในเมนูตั้งค่า" ห้าม hardcode ในโค้ดเด็ดขาด (REQ-SET-001)
 */
export const SettingGroup = {
  LINE: 'line',
  GOOGLE: 'google',
  S3: 's3',
  MAIL: 'mail',
  SECURITY: 'security',
  GENERAL: 'general',
  CONSULT: 'consult',
  /**
   * หน้าต้อนรับของห้องประชุมทางไกล (hst-videocon) — `REQ-SET-032`
   * แยกจาก `CONSULT` (ที่เก็บ URL/path template) เพราะเป็น "หน้าตา" ไม่ใช่ "ปลายทาง"
   * และมี 2 ค่าที่เป็นไฟล์รูป ซึ่งฟอร์มกลางของหมวดอื่นเรนเดอร์เป็นช่องข้อความไม่ได้
   */
  VIDEOCON: 'videocon',
  /**
   * อัตลักษณ์ของระบบ: โลโก้ + ชื่อระบบ TH/EN — `REQ-SET-049` (`CR-051`)
   * แยกจาก `GENERAL` เพราะมีค่าที่เป็นไฟล์รูป ซึ่งฟอร์มกลางเรนเดอร์ไม่ได้ (แม่แบบเดียวกับ `VIDEOCON`)
   */
  BRANDING: 'branding',
  ORDER_STATUS_COLORS: 'order-status-colors',
  /**
   * `CR-055` · `REQ-CHT-026` — สีของห้องแชทแยกตาม LINE OA (4 จุด × 4 channel)
   * มีหน้าของตัวเองที่ `settings/chat-channel-colors` เพราะต้องมีตัวอย่างสดให้เห็นก่อนบันทึก
   * (แม่แบบเดียวกับ `VIDEOCON` / `BRANDING`)
   */
  CHAT_CHANNEL_COLORS: 'chat-channel-colors',
  /**
   * รูปแบบรหัสใบงาน — `CR-035` · `REQ-SET-037`..`REQ-SET-039`
   * มีหน้าของตัวเองที่ `settings/order-code` (ต้องแสดงเลขวิ่งปัจจุบัน + ตัวอย่างรหัสสด ๆ
   * ซึ่งฟอร์มกลางของหมวดอื่นเรนเดอร์ไม่ได้ · แม่แบบเดียวกับ `VIDEOCON`)
   */
  ORDER_CODE: 'order-code',
} as const;
export type SettingGroup = (typeof SettingGroup)[keyof typeof SettingGroup];

export const SETTING_GROUPS = Object.values(SettingGroup) as readonly SettingGroup[];

/** ชนิดค่าที่เก็บใน `settings.value` (เก็บเป็น JSON string เสมอ) */
export const SettingValueType = {
  STRING: 'STRING',
  NUMBER: 'NUMBER',
  BOOLEAN: 'BOOLEAN',
  JSON: 'JSON',
  /** ค่า secret — เข้ารหัส AES-GCM ก่อนเก็บ + ส่งออกแบบ masked เท่านั้น (REQ-SEC-020) */
  SECRET: 'SECRET',
} as const;
export type SettingValueType = (typeof SettingValueType)[keyof typeof SettingValueType];

/**
 * คำนำหน้าของค่า secret ที่ถูก mask ก่อนส่งออก (REQ-SEC-020)
 * ใช้ร่วมกันทั้ง server (ข้ามค่านี้ตอนเขียน) และ web (รู้ว่าค่าที่เห็นไม่ใช่ค่าจริง) — REQ-SET-014
 */
export const SECRET_MASK_PREFIX = '••••';

/** ค่าที่ถูกอ่านบ่อยจนต้องมี helper กันพิมพ์ key ผิด — DOM-04 §4.9 · REQ-SET-020 [MUST] */
export const SettingKey = {
  SECURITY_MAX_LOGIN_ATTEMPTS: 'security.maxLoginAttempts',
  SECURITY_LOCKOUT_MINUTES: 'security.lockoutMinutes',
  SECURITY_PASSWORD_POLICY: 'security.passwordPolicy',
  SECURITY_AUDIT_LOG_RETENTION_DAYS: 'security.auditLogRetentionDays',
  /** CMS ไม่มี activity เกินจำนวนนี้ให้เพิกถอน session — REQ-AUTH-011 */
  SECURITY_SESSION_IDLE_MINUTES: 'security.sessionIdleMinutes',
  /** รอบตรวจ session ของ secret page — REQ-AUTH-012 */
  SECURITY_SESSION_CHECK_INTERVAL_SECONDS: 'security.sessionCheckIntervalSeconds',
  /** อายุลิงก์/QR เชื่อมต่อ LINE (ชั่วโมง) — TEC-05 §5.5 · REQ-SEC-031 · ห้าม hardcode (REQ-SET-001) */
  SECURITY_LINE_LINK_TOKEN_TTL_HOURS: 'security.lineLinkTokenTtlHours',
  GENERAL_PAGINATION_OPTIONS: 'general.paginationOptions',
  GENERAL_DEFAULT_PER_PAGE: 'general.defaultPerPage',
  /** REQ-SET-031: navigation screen loading, default enabled. */
  GENERAL_NAVIGATION_LOADING_ENABLED: 'general.navigationLoadingEnabled',
  /** จำนวนไฟล์สูงสุดต่อการอัปเดตสถานะ 1 ครั้ง — REQ-ORD-030 · คำตอบ `Q-042` ข้อ 3 (T-095) */
  GENERAL_ORDER_STATUS_ATTACHMENT_MAX_FILES: 'general.orderStatusAttachmentMaxFiles',
  /**
   * `CR-041` · `CR-043` ข้อ 4 · `REQ-SET-047` — toast แจ้งผลกลางหน้าจอค้างกี่ **มิลลิวินาที**
   *
   * ⚠️ คีย์เดิมคือ `general.toastDurationSeconds` (หน่วยวินาที) — `CR-043` เปลี่ยนหน่วยเพราะ
   *    หลักวินาทีหยาบเกินไป · migration `0058` ย้ายค่าเดิมมาคีย์นี้แล้ว **ห้ามอ่านคีย์เดิมอีก**
   * ⚠️ ห้าม hardcode ที่ component (REQ-SET-001) · `0` ไม่อนุญาต เพราะจะกลายเป็นกะพริบแล้วหาย
   */
  GENERAL_TOAST_DURATION_MS: 'general.toastDurationMs',
  /**
   * `Q-098` · `REQ-SET-048` — origin ของ **API ของไซต์นี้** ที่ใช้ประกอบลิงก์ไฟล์ส่งเข้า LINE
   *
   * ว่าง = ใช้ env `APP_BASE_URL` ของ deployment (ถูกแล้วเมื่อทุกไซต์ใช้โดเมน API เดียวกัน)
   * ⚠️ ต้องเป็น **https สาธารณะ** ที่เซิร์ฟเวอร์ของ LINE ดึงถึง — localhost รูปจะไม่ขึ้น (ADR-076)
   * ⚠️ ห้ามประกอบลิงก์จาก `Host` ของคำขอแทนค่านี้ (ADR-079) — header นั้นผู้เรียกปลอมได้
   *    และลิงก์ที่ประกอบจากมันจะไปโผล่ในห้องแชต LINE ของคนไข้
   */
  GENERAL_API_BASE_URL: 'general.apiBaseUrl',
  /** base URL ของหน้าห้องประชุม; ว่าง = ใช้ origin จาก LIFF_BASE_URL (`REQ-SET-027`) */
  CONSULT_BASE_URL: 'consult.baseUrl',
  CONSULT_PATIENT_PATH_TEMPLATE: 'consult.patientPathTemplate',
  CONSULT_TECHNICIAN_PATH_TEMPLATE: 'consult.technicianPathTemplate',
  /**
   * `REQ-SET-032` · `REQ-SET-035` — 7 ค่าที่หน้า `/tele` แสดง เรียงตามลำดับบนหน้าจอ
   * ⚠️ 2 ค่าที่เป็นรูปเก็บเป็น JSON `VideoconBrandingImage` (ไม่ใช่ URL)
   *    เพราะต้องรู้ `driver` ด้วยว่าไฟล์อยู่บน S3 หรือดิสก์ (โหมด mock ตอน dev — ADR-027)
   */
  VIDEOCON_LOGO: 'videocon.logo',
  VIDEOCON_SYSTEM_NAME: 'videocon.systemName',
  VIDEOCON_ILLUSTRATION: 'videocon.illustration',
  VIDEOCON_DESCRIPTION: 'videocon.description',
  /** `REQ-SET-035` — ลิงก์ปุ่ม "ประกาศความเป็นส่วนตัวของสถานพยาบาล" · ว่าง = ใช้ของเดิมที่มากับระบบ */
  VIDEOCON_FACILITY_PRIVACY_URL: 'videocon.facilityPrivacyUrl',
  /** `REQ-SET-035` — ลิงก์ปุ่ม "ประกาศความเป็นส่วนตัว" · ว่าง = ใช้ของเดิมที่มากับระบบ */
  VIDEOCON_PRIVACY_URL: 'videocon.privacyUrl',
  VIDEOCON_COPYRIGHT: 'videocon.copyright',
  /**
   * `REQ-SET-049`..`REQ-SET-052` (`CR-051`) — อัตลักษณ์ของระบบทั้ง CMS
   * ⚠️ `branding.logo` เก็บเป็น JSON `BrandingImage` (ไม่ใช่ URL) ด้วยเหตุผลเดียวกับ `videocon.logo`
   * ⚠️ ชื่อระบบแยก 2 คอลัมน์ตามภาษา **ไม่ใช่** JSON ก้อนเดียว — ฟอร์มกลาง/`check:locales`
   *    และ `TEXT_MAX_LENGTH` ตรวจความยาวได้ต่อภาษาตรง ๆ
   */
  BRANDING_LOGO: 'branding.logo',
  BRANDING_SYSTEM_NAME_TH: 'branding.systemNameTh',
  BRANDING_SYSTEM_NAME_EN: 'branding.systemNameEn',
  GOOGLE_MAPS_API_KEY: 'google.mapsApiKey',
  S3_ENDPOINT: 's3.endpoint',
  S3_REGION: 's3.region',
  S3_BUCKET: 's3.bucket',
  /** prefix กลางของ object key ใหม่ทั้งหมด — REQ-SET-022 */
  S3_UPLOAD_FOLDER: 's3.uploadFolder',
  S3_ACCESS_KEY_ID: 's3.accessKeyId',
  S3_SECRET_ACCESS_KEY: 's3.secretAccessKey',
  S3_FORCE_PATH_STYLE: 's3.forcePathStyle',
  /** ขนาดไฟล์แนบสูงสุดต่อไฟล์ (MB) — REQ-PAT-021 · ห้าม hardcode (REQ-SET-001) */
  S3_MAX_UPLOAD_SIZE_MB: 's3.maxUploadSizeMb',
  /**
   * `CR-035` · `REQ-SET-037` — รหัสไซต์ที่ใช้เป็นค่ากลางอ้างอิง (token `[site_code]`)
   * ⚠️ **ไม่ใช่** `sites.code` ของแพลตฟอร์ม (ค่านั้นเป็น prefix ของ S3/subdomain ห้ามแก้จาก CMS)
   */
  ORDER_CODE_SITE_CODE: 'orderCode.siteCode',
  /** `CR-035` · `REQ-SET-038` — pattern ของรหัสใบงาน · ว่าง = `ORDER_CODE_PATTERN_DEFAULT` */
  ORDER_CODE_PATTERN: 'orderCode.pattern',
  MAIL_HOST: 'mail.host',
  MAIL_PORT: 'mail.port',
  MAIL_SECURE: 'mail.secure',
  MAIL_USER: 'mail.user',
  MAIL_PASSWORD: 'mail.password',
  MAIL_FROM: 'mail.from',
} as const;
export type SettingKey = (typeof SettingKey)[keyof typeof SettingKey];

/**
 * ค่าเริ่มต้นของ path template — `REQ-SET-027` · แก้เป็น `/tele/...` ใน `CR-033` (`REQ-SET-036`)
 *
 * ประกอบจาก `telePath()` เพื่อให้ "ที่อยู่ที่ระบบส่งให้คนไข้" กับ "route ที่ hst-web มีจริง"
 * เพี้ยนจากกันไม่ได้ · `HST_` เป็นคำนำหน้าชื่อห้องของ Jitsi ไม่ใช่ส่วนของ path (คงไว้ตามเดิม)
 *
 * ⚠️ ค่าเดิม `/room/jitsi/HST_{orderCode}/user` ถูก `INSERT` ลงตาราง `settings` ไว้แล้วตั้งแต่
 *    migration `0047` → **เปลี่ยนค่าคงที่ตัวนี้เพียงที่เดียวไม่พอ** ต้องมี migration ที่ `UPDATE`
 *    แถวที่ยังเป็นค่าเดิมด้วย (`0053`) และลิงก์เก่าที่ snapshot ลงใบงานไปแล้วต้องพึ่ง redirect
 *    `/room/jitsi/*` → `/tele/*` ของ hst-web
 */
export const CONSULT_PATIENT_PATH_TEMPLATE_DEFAULT = telePath('HST_{orderCode}', TeleUserType.PATIENT);
export const CONSULT_TECHNICIAN_PATH_TEMPLATE_DEFAULT = telePath(
  'HST_{orderCode}',
  TeleUserType.TECHNICIAN,
);

/** ค่าเดิมก่อน `CR-033` — migration `0053` ใช้เทียบว่าไซต์ "ยังไม่เคยแก้เอง" */
export const CONSULT_PATIENT_PATH_TEMPLATE_LEGACY = '/room/jitsi/HST_{orderCode}/user';
export const CONSULT_TECHNICIAN_PATH_TEMPLATE_LEGACY = '/room/jitsi/HST_{orderCode}/moderator';

/** key สีสถานะใบงาน — แยก group เพื่อให้เป็นปุ่มเฉพาะในเมนูตั้งค่า (`REQ-SET-026`) */
export function orderStatusColorSettingKey(status: string): string {
  return `orderStatusColors.${status}`;
}

export const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/**
 * อายุขั้นต่ำของ audit log ที่ปุ่มลบจะแตะได้ — REQ-LOG-005 · ADR-024 (คำตอบของ `Q-022`)
 * เจ้าของงานกำหนดว่า "90 วันเป็นค่าเริ่มต้น ปรับได้ในเมนูตั้งค่า แต่ห้ามต่ำกว่า 30 วัน"
 * ค่านี้เป็นเพดานล่างที่ทั้ง UI, การบันทึกค่า และตอนอ่านค่าไปใช้ ต้องบังคับเหมือนกัน
 */
export const AUDIT_LOG_RETENTION_MIN_DAYS = 30;
export const AUDIT_LOG_RETENTION_DEFAULT_DAYS = 90;
/** 10 ปี — กันพิมพ์ผิดจนปุ่มลบไม่มีวันทำงาน ไม่ใช่ข้อกำหนดจากเอกสาร */
export const AUDIT_LOG_RETENTION_MAX_DAYS = 3650;

/** ค่าเริ่มต้นของอายุลิงก์เชื่อมต่อ LINE — TEC-05 §5.5 "แนะนำ 24 ชม. ปรับได้ในตั้งค่า" */
export const LINE_LINK_TOKEN_TTL_DEFAULT_HOURS = 24;

export const SESSION_IDLE_DEFAULT_MINUTES = 30;
export const SESSION_CHECK_INTERVAL_DEFAULT_SECONDS = 60;
/** เพดานระยะเวลาล็อกบัญชีเมื่อ deployment ไม่ได้ override — REQ-AUTH-013 */
export const SECURITY_LOCKOUT_MAX_MINUTES_DEFAULT = 15;

/**
 * `CR-043` ข้อ 4 · `REQ-SET-047` — อายุ toast แจ้งผลตั้งต้น (**มิลลิวินาที**)
 *
 * เจ้าของงานแจ้งว่าหน่วยวินาทีของ `CR-041` นานเกินไป → เริ่มใหม่ที่ 4 วินาที
 * ซึ่งเป็นค่าที่อ่านทันแต่ไม่ค้างข้ามงาน (assumption `Q-096`) · ปรับได้ในเมนูตั้งค่าเสมอ
 */
export const TOAST_DURATION_DEFAULT_MS = 4000;

/** ค่าตั้งต้นเดิมหน่วยวินาที — เหลือไว้ให้ migration `0058` อ้างว่า "ยังไม่เคยถูกตั้งเอง" */
export const TOAST_DURATION_LEGACY_DEFAULT_SECONDS = 300;

/**
 * ขอบเขตของค่าตั้งค่าที่เป็นตัวเลข — **แหล่งความจริงเดียว** ที่ทั้ง API และ web ใช้ร่วมกัน
 *
 * ค่าของ `auditLogRetentionDays` มาจากเจ้าของงานโดยตรง (ADR-024)
 * ส่วนอีก 3 ตัวยังเป็น assumption ที่รอคำตอบใน `Q-019` — เอกสารไม่ได้ระบุช่วงไว้
 * แต่ปล่อยว่างไม่ได้ เช่น `maxLoginAttempts = 0` จะล็อกทุกคนออกตั้งแต่ login ครั้งแรก
 */
export const SETTING_NUMBER_BOUNDS: Readonly<Record<string, { min: number; max: number }>> = {
  [SettingKey.SECURITY_MAX_LOGIN_ATTEMPTS]: { min: 1, max: 10 },
  // TEC-05 §5.5 แนะนำ 24 ชม. · ต่ำกว่า 1 ชม. ใช้งานจริงไม่ทัน · เกิน 30 วันลิงก์ที่หลุดออกไปยังใช้ได้นานเกินไป
  [SettingKey.SECURITY_LINE_LINK_TOKEN_TTL_HOURS]: { min: 1, max: 720 },
  [SettingKey.SECURITY_LOCKOUT_MINUTES]: { min: 1, max: SECURITY_LOCKOUT_MAX_MINUTES_DEFAULT },
  // Assumption Q-056 — ห้าม 0 เพราะจะทำให้ทุก session หมดทันที
  [SettingKey.SECURITY_SESSION_IDLE_MINUTES]: { min: 1, max: 1440 },
  // Assumption Q-056 — ถี่กว่า 10 วินาทีเพิ่มโหลด DB โดยไม่ช่วย UX อย่างมีนัยสำคัญ
  [SettingKey.SECURITY_SESSION_CHECK_INTERVAL_SECONDS]: { min: 10, max: 600 },
  [SettingKey.SECURITY_AUDIT_LOG_RETENTION_DAYS]: {
    min: AUDIT_LOG_RETENTION_MIN_DAYS,
    max: AUDIT_LOG_RETENTION_MAX_DAYS,
  },
  [SettingKey.MAIL_PORT]: { min: 1, max: 65535 },
  // เจ้าของงานตอบ `Q-042` ว่าให้ปรับได้ · เพดานบน 30 คือ ORDER_STATUS_ATTACHMENT_MAX_FILES_HARD_CAP
  [SettingKey.GENERAL_ORDER_STATUS_ATTACHMENT_MAX_FILES]: { min: 1, max: 30 },
  // `CR-043` ข้อ 4 — ต่ำกว่า 300 ms กะพริบแล้วหาย · เกิน 60 วินาที toast ค้างข้ามงานไปหลายหน้า
  [SettingKey.GENERAL_TOAST_DURATION_MS]: { min: 300, max: 60_000 },
  // เพดานบน 100 MB เป็นค่าที่ตั้งไว้ก่อน รอเจ้าของงานยืนยัน (`Q-028`)
  [SettingKey.S3_MAX_UPLOAD_SIZE_MB]: { min: 1, max: 100 },
};

/** บีบค่าให้อยู่ในช่วงที่รับได้ — ใช้ตอน "อ่าน" ค่าที่อาจถูกเขียนไว้ก่อนมีกฎนี้ */
export function clampSettingNumber(key: string, value: number, fallback: number): number {
  const bounds = SETTING_NUMBER_BOUNDS[key];
  if (!Number.isFinite(value)) return fallback;
  if (!bounds) return value;
  return Math.min(Math.max(value, bounds.min), bounds.max);
}

/** key ของ LINE ต่อ channel — เช่น lineSettingKey('PATIENT', 'channelSecret') → 'line.patient.channelSecret' */
export function lineSettingKey(
  channel: LineChannel,
  field: LineSettingField,
): string {
  return `line.${channel.toLowerCase()}.${field}`;
}

/**
 * ค่าที่ต้องมีต่อ channel — FT-11 §1 (REQ-SET-002)
 * ⚠️ **LIFF ID ไม่อยู่ในลิสต์นี้** เพราะแยกต่อ "หน้า" ไม่ใช่ค่าเดียวต่อ channel (FT-13 §E)
 * → ใช้ `lineLiffSettingKey()` กับ `LINE_CHANNEL_LIFF_PAGES` แทน
 */
export const LINE_SETTING_FIELDS = [
  'channelId',
  'channelSecret',
  'channelAccessToken',
  'basicId',
  'loginChannelId',
] as const;
export type LineSettingField = (typeof LINE_SETTING_FIELDS)[number];

/**
 * key ของ LIFF ID รายหน้า — `lineLiffSettingKey('RIDER', 'jobs')` → `line.rider.liff.jobs`
 * (`REQ-SET-002` · migration `0015` ย้ายค่า `line.<ch>.liffId` เดิมมาเป็น `liff.profile` ให้แล้ว)
 */
export function lineLiffSettingKey(
  channel: LineChannel,
  page: LiffPage,
): string {
  return `line.${channel.toLowerCase()}.liff.${page}`;
}

/** อ่านชื่อหน้าจาก key ของ LIFF — คืน `null` ถ้า key นั้นไม่ใช่ค่า LIFF */
export function liffPageOfSettingKey(key: string): LiffPage | null {
  const match = /^line\.(?:patient|rider|technician|device_manager)\.liff\.(.+)$/.exec(key);
  const page = match?.[1];
  return page && (Object.values(LiffPage) as string[]).includes(page) ? (page as LiffPage) : null;
}

/** field ที่เป็น secret — ต้องเข้ารหัสและ mask (REQ-SEC-020) */
export const LINE_SECRET_FIELDS: readonly LineSettingField[] = [
  'channelSecret',
  'channelAccessToken',
];
