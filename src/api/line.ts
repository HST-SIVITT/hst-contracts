import type { LiffPage, LineChannel } from '../enums/line';
import type { LineLinkStatus, OwnerType, ServiceRequestStatus } from '../enums/profile';
import type {
  AssignmentRole,
  AssignmentStatus,
  OrderStatus,
  PersistedOrderStatus,
} from '../enums/order';
import type { Availability } from '../enums/profile';
import type { AccountStatus } from '../enums/equipment';

/** ตัวตนจาก LINE ID token หลัง server verify กับ LINE แล้วเท่านั้น (REQ-SEC-030) */
export interface VerifiedLineIdentity {
  /**
   * **บทบาท** ที่หน้า LIFF นั้นให้บริการ — มาจาก path `/liff/:channel/...`
   *
   * ⚠️ ตั้งแต่ `REQ-SET-046` ค่านี้ **ไม่ใช่ OA เสมอไป** · ใช้ตัดสิน "ใครเป็นใคร/หน้าไหนของใคร"
   * เท่านั้น (สิทธิ์ · เจ้าของ profile · token เชื่อมต่อบัญชี)
   */
  channel: LineChannel;
  /**
   * **LINE OA จริง** ที่บทบาทนี้ถูกจัดสรรไปอยู่ (`REQ-SET-040`) — ใช้กับ **ทุกอย่างที่เป็นของ OA**:
   * channel secret · access token · Login Channel ID · LIFF ID · แถว `line_accounts` ·
   * `chat_threads` · ทุก endpoint ของ LINE
   *
   * ไซต์ที่มี OA ครบ 4 บัญชีค่านี้เท่ากับ `channel` เสมอ (การจัดสรรตั้งต้นเป็น 1:1)
   */
  oaChannel: LineChannel;
  lineUserId: string;
  displayName: string | null;
  pictureUrl: string | null;
}

/**
 * ผลของหน้า LIFF "เชื่อมต่อบัญชี" (REQ-SRQ-005 · REQ-SRQ-012 · F01.4)
 * client แสดงผลจาก `outcome` เท่านั้น ห้ามตัดสินจาก `serviceRequestStatus` เอง
 * — CONNECTED ครอบคลุมทั้งคำร้องที่เพิ่งสร้าง คำร้องที่ยังรออยู่ และที่ admin อนุมัติแล้ว
 */
export const LiffLinkOutcome = {
  CONNECTED: 'CONNECTED',
  REJECTED: 'REJECTED',
} as const;
export type LiffLinkOutcome = (typeof LiffLinkOutcome)[keyof typeof LiffLinkOutcome];

/** payload ที่หน้า LIFF เชื่อมต่อบัญชีได้รับกลับ — ไม่มี token/secret ใด ๆ อยู่ในนี้ */
export interface LiffLinkAccountResult {
  outcome: LiffLinkOutcome;
  /** สถานะคำร้องล่าสุดของ LINE account นี้ (ที่เดียวที่เก็บสถานะคำร้อง — Q-046) */
  serviceRequestStatus: ServiceRequestStatus;
  /** true เฉพาะรอบที่สร้างคำร้องใหม่จริง — รอบถัด ๆ ไปเป็น false (REQ-SRQ-012) */
  created: boolean;
  displayName: string | null;
  pictureUrl: string | null;
  /** สถานะการผูกกับ profile ในระบบ — ผูกจริงเมื่อ admin กด Accept/Link Profile (T-045) */
  linkStatus: LineLinkStatus;
}

/**
 * ค่าที่หน้า LIFF ต้องรู้ "ก่อน" จะ init SDK ได้ — จึงเป็น endpoint สาธารณะที่ยังไม่มี ID token
 * มีแค่ LIFF ID ซึ่งเปิดเผยอยู่แล้วใน URL `https://liff.line.me/<liffId>` — ห้ามใส่ค่าอื่นเพิ่ม
 */
export interface LiffPageConfig {
  channel: LineChannel;
  page: LiffPage;
  liffId: string;
}

/**
 * `CR-054` · `REQ-SRQ-029` — คำที่หน้า LIFF จะส่งเข้าห้องแชท **ในนามคนไข้** ผ่าน `liff.sendMessages()`
 * ค่ามาจากช่อง `activationMessage` ของแม่แบบ `patient.welcome` (เมนูตั้งค่า → ข้อความอัตโนมัติ)
 * ต้องดึงสด ๆ ตอนเปิดหน้า **ห้ามฝังในลิงก์** ไม่งั้นการ์ดเก่าจะส่งคำเดิมตลอดไป
 */
export interface LiffWelcomeActivationView {
  message: string;
}

/**
 * คำร้องขอใช้บริการที่ฝั่ง CMS เห็น — FT-05 · REQ-SRQ-020
 * ข้อมูล LINE (ชื่อ/รูป/user id) อยู่ใน `line_accounts` แต่ list ของเมนูนี้ต้องแสดงคู่กันเสมอ
 */
export interface ServiceRequestListItemView {
  id: string;
  status: ServiceRequestStatus;
  channel: LineChannel;
  lineUserId: string;
  displayName: string | null;
  pictureUrl: string | null;
  linkStatus: LineLinkStatus;
  ownerType: OwnerType | null;
  ownerId: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface ServiceRequestView extends ServiceRequestListItemView {
  linkedAt: string | null;
}

/**
 * ลิงก์/QR เชื่อมต่อบัญชี LINE รายบุคคล — REQ-PAT-011 · REQ-TEC-005 · REQ-RDR-005 · REQ-SEC-031
 * `token` ถูกส่งกลับ **ครั้งเดียวตอนสร้าง** เท่านั้น (ฝั่ง server เก็บเฉพาะ hash)
 * `url` เป็น null เมื่อยังไม่ได้กรอก LIFF ID ของหน้าเชื่อมต่อใน channel นั้น — UI ต้องบอกให้ไปตั้งค่า
 */
export interface LineLinkTokenView {
  token: string;
  url: string | null;
  channel: LineChannel;
  ownerType: OwnerType;
  ownerId: string;
  expiresAt: string;
}

/** query param ที่แนบไปกับลิงก์เชื่อมต่อ — หน้า LIFF อ่านค่านี้แล้วส่งกลับมาที่ API */
export const LINE_LINK_TOKEN_PARAM = 'linkToken';

/**
 * query param ที่ LINE ห่อ query เดิมของ LIFF URL ไว้ตอนพาไปหน้า login — `REQ-SEC-032`
 * หน้า LIFF ต้องอ่าน `linkToken` จากในนี้ด้วย ไม่งั้นลิงก์ที่เจ้าหน้าที่แชร์จะกลายเป็น "ไม่มี token"
 */
export const LIFF_STATE_PARAM = 'liff.state';

/**
 * ขั้น "ยืนยันตัวตนก่อนผูกบัญชี" ของลิงก์/QR ที่เจ้าหน้าที่ออกให้ — `REQ-SEC-032`
 * คืนค่าโดย **ไม่ใช้ token ทิ้ง** เพื่อให้ผู้ใช้เห็น LINE profile ของตัวเองแล้วกรอกรหัสประจำตัวก่อน
 * ไม่มีข้อมูลของ profile ปลายทางอยู่ในนี้เลย (ชื่อ/เบอร์/รหัสประจำตัว) — กันลิงก์หลุดแล้วอ่านข้อมูลพนักงานได้
 */
export interface LiffLinkVerifyView {
  lineUserId: string;
  displayName: string | null;
  pictureUrl: string | null;
  ownerType: OwnerType;
  /** true = ต้องกรอกรหัสประจำตัวให้ตรงกับ record ปลายทางก่อนจึงจะผูกได้ */
  staffCodeRequired: boolean;
}

/** นัดหมายที่ยังดำเนินการของคนไข้ใน LIFF profile — REQ-LIF-001 */
export interface LiffPatientAppointmentView {
  id: string;
  code: string;
  status: OrderStatus;
  teleAppointmentAt: string;
  teleLink: string;
}

/**
 * `REQ-LIF-041` [MUST] — 1 แถวใน section "รายการนัดหมาย" ของ LIFF คนไข้
 *
 * ⚠️ ฝั่งคนไข้ **ไม่ใช้คำว่า "ใบงาน"** — label ทุกตัวเป็น "รายการนัดหมาย" (`CR-010` ข้อ 4.2.1)
 * ⚠️ ไม่มี field ของผู้รับงาน/ไรเดอร์อยู่ในนี้เลย — คนไข้ต้องไม่เห็นข้อมูลคนอื่น (`REQ-SEC-012`)
 */
export interface LiffPatientOrderListItemView {
  id: string;
  code: string;
  status: OrderStatus;
  teleAppointmentAt: string;
  /** ที่อยู่จัดส่ง (ประกอบเป็นข้อความแล้ว) — `null` = คนไข้ยังไม่มีที่อยู่ชนิด SHIPPING */
  shippingAddress: string | null;
  /** ตำแหน่งจัดส่งอุปกรณ์ — มาจาก `patients.lat/lng` (ยังไม่มีพิกัดรายใบงาน · `Q-061`) */
  lat: string | null;
  lng: string | null;
  /**
   * `REQ-LIF-042` — แก้ตำแหน่งจัดส่งจากรายการนี้ได้หรือไม่
   * API เป็นผู้ตัดสินจากสถานะใบงาน **ห้ามให้หน้าเว็บคำนวณเองซ้ำ** (กติกาเดียวกับ ADR-035)
   */
  locationEditable: boolean;
}

/** `REQ-LIF-041` — หน้า detail ของรายการนัดหมายฝั่งคนไข้ */
export interface LiffPatientOrderDetailView extends LiffPatientOrderListItemView {
  teleLink: string;
  note: string | null;
  /** browser key ของ Maps JavaScript API (ADR-028) — `null` = ยังไม่ได้ตั้งค่า */
  googleMapsApiKey: string | null;
}

/** หน้า Profile ครั้งแรกยังไม่มี patient record แต่ต้องแสดง LINE profile และสถานะคำร้องได้ (REQ-SRQ-005) */
export interface LiffPatientPendingProfileView {
  profileState: 'PENDING';
  displayName: string | null;
  pictureUrl: string | null;
  lineLinkStatus: LineLinkStatus;
  serviceRequestStatus: ServiceRequestStatus;
}

/** payload หน้า LIFF Patient Profile ที่ผูกกับ patient แล้ว — ไม่มีข้อมูลคนอื่นปะปนอยู่ในนี้ */
export interface LiffPatientLinkedProfileView {
  profileState: 'LINKED';
  id: string;
  displayName: string | null;
  pictureUrl: string | null;
  nameTh: string;
  nameEn: string;
  phone: string;
  hn: string | null;
  lineLinkStatus: LineLinkStatus;
  lat: string | null;
  lng: string | null;
  googleMapsApiKey: string | null;
  /**
   * `REQ-LIF-001` · `CR-010` ข้อ 4.2 — "นัดหมายและสถานะปัจจุบัน"
   * **เฉพาะรายการของวันนี้ (วันไทย)** · ว่าง = หน้าเว็บต้องไม่แสดง section นี้เลย
   */
  appointments: LiffPatientAppointmentView[];
  /** `REQ-LIF-041` — section "รายการนัดหมาย": ทุกใบที่ยังไม่จบของคนไข้คนนี้ */
  orders: LiffPatientOrderListItemView[];
}

export type LiffPatientProfileView =
  | LiffPatientPendingProfileView
  | LiffPatientLinkedProfileView;

export interface LiffRiderTodayJobView {
  id: string;
  code: string;
  role: AssignmentRole;
  assignmentStatus: AssignmentStatus;
  status: OrderStatus;
  teleAppointmentAt: string;
}

/** โปรไฟล์ไรเดอร์ที่ได้จาก LINE owner mapping เท่านั้น — REQ-LIF-010 */
export interface LiffRiderProfileView {
  id: string;
  displayName: string | null;
  pictureUrl: string | null;
  nameTh: string;
  nameEn: string;
  staffCode: string | null;
  phone: string;
  accountStatus: AccountStatus;
  availability: Availability;
  todayJobs: LiffRiderTodayJobView[];
}

export interface LiffRiderWorkloadView {
  weekJobCount: number;
  monthJobCount: number;
  completedJobCount: number;
  inProgressJobCount: number;
  acceptanceRate: number;
  byRole: Array<{
    role: AssignmentRole;
    completedJobCount: number;
    inProgressJobCount: number;
    totalJobCount: number;
  }>;
}

export interface LiffRiderJobsView {
  items: LiffRiderTodayJobView[];
  workload: LiffRiderWorkloadView;
}

export interface LiffOrderShippingAddressView {
  addressLine: string | null;
  provinceNameTh: string | null;
  provinceNameEn: string | null;
  districtNameTh: string | null;
  districtNameEn: string | null;
  subdistrictNameTh: string | null;
  subdistrictNameEn: string | null;
  postcode: string | null;
  contactPhone: string | null;
}

export interface LiffOrderPatientView {
  nameTh: string;
  nameEn: string;
  phone: string;
  shippingAddress: LiffOrderShippingAddressView | null;
}

export interface LiffOrderAssignmentView {
  role: AssignmentRole;
  status: AssignmentStatus;
}

/** `CR-068` · `REQ-LIF-052` — รูป 1 ใบในรายงานผลของขางาน (ไม่มี `storageKey` — รายละเอียดภายใน) */
export interface LiffRiderLegPhotoView {
  id: string;
  originalName: string;
  mime: string;
}

/**
 * `CR-068` · `REQ-LIF-052` — รายงานผลงานของ **หนึ่งขา** (ขาส่ง/ขากลับ) ที่ไรเดอร์แก้ย้อนหลังได้
 * `updatedAt = null` = ยังไม่เคยบันทึก → หน้า LIFF ขึ้นปุ่มใหญ่ชวนให้กดอัปโหลด
 */
export interface LiffRiderLegReportView {
  role: AssignmentRole;
  comment: string;
  photos: LiffRiderLegPhotoView[];
  updatedAt: string | null;
  /** ช่วงสถานะของขานี้เปิดให้รายงานผลอยู่ไหม — คิดจาก `riderLegReportWindowOpen()` ที่ฝั่ง server */
  open: boolean;
}

/**
 * รายละเอียดใบงานฝั่ง LIFF — server ตัดข้อมูลคนไข้ทิ้งทั้งก้อนเมื่อจบงาน
 * และคำนวณ allowedTransitions จาก state machine กลางเท่านั้น (REQ-LIF-012/023)
 */
export interface LiffRiderJobDetailView {
  id: string;
  code: string;
  status: PersistedOrderStatus;
  displayStatus: OrderStatus;
  teleAppointmentAt: string;
  assignments: LiffOrderAssignmentView[];
  allowedTransitions: PersistedOrderStatus[];
  patient: LiffOrderPatientView | null;
  maxAttachmentFiles: number;
  /**
   * `CR-068` · `REQ-LIF-053` — หมุดจุดส่งของใบงาน · **ถูกตัดทิ้งพร้อมข้อมูลคนไข้** เมื่อ `patient`
   * เป็น null (ตำแหน่งบ้านคนไข้เป็น PII ไม่น้อยกว่าที่อยู่ · `REQ-SEC-012`)
   */
  lat: string | null;
  lng: string | null;
  /** browser key ของ Maps JavaScript API — เปิดเผยกับ client อยู่แล้ว (ADR-028) */
  googleMapsApiKey: string | null;
  /**
   * `CR-068` · `REQ-LIF-052` — รายงานผลของ **ขาที่ไรเดอร์คนนี้ถืออยู่** เท่านั้น
   * เรียง **ขาส่งก่อนขากลับเสมอ** ตามที่เจ้าของงานสั่ง (`REQ-LIF-053`)
   */
  legReports: LiffRiderLegReportView[];
}

export interface LiffTechnicianJobView {
  id: string;
  code: string;
  assignmentStatus: AssignmentStatus;
  status: OrderStatus;
  teleAppointmentAt: string;
}

export interface LiffTechnicianProfileView {
  id: string;
  displayName: string | null;
  pictureUrl: string | null;
  nameTh: string;
  nameEn: string;
  staffCode: string | null;
  phone: string;
  accountStatus: AccountStatus;
  availability: Availability;
  todayJobs: LiffTechnicianJobView[];
}

export interface LiffTechnicianJobsView {
  items: LiffTechnicianJobView[];
  workload: {
    weekJobCount: number;
    monthJobCount: number;
    completedJobCount: number;
    inProgressJobCount: number;
    acceptanceRate: number;
  };
}

/**
 * payload หน้ารายละเอียดงานของ Technician — `REQ-LIF-032` · DOM-02 §2.6 ตารางฝั่ง Technician
 *
 * ⚠️ `teleLink` มีเฉพาะตอนที่ยังไม่ terminal — จบงานแล้วถือเป็นข้อมูลของใบงานที่ไม่ต้องเปิดต่อ
 * ⚠️ ไม่มี `maxAttachmentFiles` เพราะฝั่ง Technician ไม่มีปุ่มที่แนบไฟล์ (DOM-02 §2.6 · `Q-049`)
 */
export interface LiffTechnicianJobDetailView {
  id: string;
  code: string;
  status: PersistedOrderStatus;
  displayStatus: OrderStatus;
  teleAppointmentAt: string;
  teleLink: string | null;
  assignments: LiffOrderAssignmentView[];
  allowedTransitions: PersistedOrderStatus[];
  patient: LiffOrderPatientView | null;
}

/**
 * `CR-022` ข้อ 5 · `REQ-DVM-008` — งาน 1 ใบในหน้า LIFF ของ Device Manager
 * บทบาทนี้มีแถวเดียวต่อใบงาน จึงไม่ต้องมี `role` เหมือนฝั่งไรเดอร์
 */
export interface LiffDeviceManagerJobView {
  id: string;
  code: string;
  assignmentStatus: AssignmentStatus;
  status: OrderStatus;
  teleAppointmentAt: string;
}

/** `REQ-DVM-008` — โปรไฟล์ Device Manager ที่ได้จาก LINE owner mapping เท่านั้น */
export interface LiffDeviceManagerProfileView {
  id: string;
  displayName: string | null;
  pictureUrl: string | null;
  nameTh: string;
  nameEn: string;
  staffCode: string | null;
  phone: string;
  accountStatus: AccountStatus;
  availability: Availability;
  /** `REQ-DVM-005` — เพดานงานอ่านผลต่อวันไทยของคนนี้ (แสดงคู่กับจำนวนงานวันนี้) */
  readingJobLimitPerDay: number;
  todayJobs: LiffDeviceManagerJobView[];
}

export interface LiffDeviceManagerJobsView {
  items: LiffDeviceManagerJobView[];
  workload: {
    completedJobCount: number;
    inProgressJobCount: number;
    cancelledJobCount: number;
    totalJobCount: number;
  };
}

/**
 * `REQ-DVM-008` — รายละเอียดงาน 1 ใบของ Device Manager
 *
 * ⚠️ **ไม่มี `allowedTransitions` และไม่มี `maxAttachmentFiles`** โดยตั้งใจ — บทบาทนี้
 *    ไม่มีแถวใน `ORDER_TRANSITION_RULES` (กติกาเดียวกับ `TECHNICIAN_READER`) จึงไม่มีปุ่มเดินงานใด ๆ
 *    หน้านี้เป็น **อ่านอย่างเดียว** ห้ามเพิ่มปุ่มโดยไม่แก้ state machine กลางก่อน (ADR-035)
 * ⚠️ ข้อมูลคนไข้ถูกตัดทิ้งทั้งก้อนเมื่อใบงานจบแล้ว เหมือนฝั่งไรเดอร์ (`REQ-SEC-012`)
 */
export interface LiffDeviceManagerJobDetailView {
  id: string;
  code: string;
  status: PersistedOrderStatus;
  displayStatus: OrderStatus;
  teleAppointmentAt: string;
  assignments: LiffOrderAssignmentView[];
  patient: LiffOrderPatientView | null;
  /** อุปกรณ์ที่ผูกกับใบงาน — เป็นเหตุผลหลักที่บทบาทนี้ต้องเปิดดูใบงาน */
  equipment: { code: string; modelName: string } | null;
}
