/**
 * สถานะระดับใบงาน (Order) — DOM-02 §2.2 · REQ-ORD-020 [MUST]
 * ⚠️ ห้ามเพิ่ม/แก้ค่าใด ๆ โดยไม่แก้ docs/10-domain/02-order-state-machine.md ก่อน
 */
export const OrderStatus = {
  PENDING_APPOINTMENT: 'PENDING_APPOINTMENT',
  APPOINTED: 'APPOINTED',
  READY_TO_DISPATCH: 'READY_TO_DISPATCH',
  DELIVERED: 'DELIVERED',
  AWAITING_PICKUP: 'AWAITING_PICKUP',
  COLLECTED: 'COLLECTED',
  RETURNED_TO_STOCK: 'RETURNED_TO_STOCK',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  /** derived เท่านั้น — ไม่เคยถูกเขียนลง `orders.status` (ADR-003) */
  NO_ACTION: 'NO_ACTION',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];
export const ORDER_STATUSES = Object.values(OrderStatus) as readonly OrderStatus[];

/** ค่าที่อนุญาตให้เก็บลงคอลัมน์ `orders.status` จริง (ตัด NO_ACTION ออก — ADR-003) */
export const PERSISTED_ORDER_STATUSES = [
  OrderStatus.PENDING_APPOINTMENT,
  OrderStatus.APPOINTED,
  OrderStatus.READY_TO_DISPATCH,
  OrderStatus.DELIVERED,
  OrderStatus.AWAITING_PICKUP,
  OrderStatus.COLLECTED,
  OrderStatus.RETURNED_TO_STOCK,
  OrderStatus.COMPLETED,
  OrderStatus.CANCELLED,
] as const;
export type PersistedOrderStatus = (typeof PERSISTED_ORDER_STATUSES)[number];

/** แหล่งที่มาของ link consult — DOM-04 §4.5 */
export const TeleLinkSource = {
  AUTO: 'AUTO',
  EXTERNAL: 'EXTERNAL',
} as const;
export type TeleLinkSource = (typeof TeleLinkSource)[keyof typeof TeleLinkSource];

/** สถานะปลายทาง — เปลี่ยนต่อไม่ได้อีก */
export const TERMINAL_ORDER_STATUSES = [OrderStatus.COMPLETED, OrderStatus.CANCELLED] as const;

/** กลุ่มสถานะสำหรับ drill-down จาก Dashboard โดยไม่สร้างสถานะใหม่ในฐานข้อมูล (`T-090`) */
export const OrderStatusGroup = {
  IN_PROGRESS: 'IN_PROGRESS',
} as const;
export type OrderStatusGroup = (typeof OrderStatusGroup)[keyof typeof OrderStatusGroup];

/** นิยาม KPI “กำลังดำเนินการ” = สถานะลำดับ 3–7 ตาม FT-12 */
export const IN_PROGRESS_ORDER_STATUSES = [
  OrderStatus.READY_TO_DISPATCH,
  OrderStatus.DELIVERED,
  OrderStatus.AWAITING_PICKUP,
  OrderStatus.COLLECTED,
  OrderStatus.RETURNED_TO_STOCK,
] as const;

/**
 * `REQ-LIF-042` [MUST] — สถานะที่ **คนไข้แก้ตำแหน่งจัดส่งเองได้** จากหน้า LIFF
 *
 * "รอยืนยันนัดหมาย" กับ "รอจัดส่ง" เท่านั้น — เลยจากนี้อุปกรณ์ออกเดินทางแล้ว
 * การย้ายหมุดจะทำให้ไรเดอร์ถือการ์ดที่อยู่คนละที่กับปลายทางจริง (`CR-010` ข้อ 4.2.2)
 * ⚠️ API เป็นผู้ตัดสินเสมอ หน้าเว็บอ่านจาก `locationEditable` ที่ส่งมาให้ ห้ามคำนวณซ้ำ (ADR-035)
 */
export const PATIENT_EDITABLE_LOCATION_STATUSES = [
  OrderStatus.PENDING_APPOINTMENT,
  OrderStatus.READY_TO_DISPATCH,
] as const;

/** `REQ-LIF-042` — ใบงานนี้ยังให้คนไข้ย้ายหมุดได้ไหม */
export function canPatientEditOrderLocation(status: OrderStatus): boolean {
  return (PATIENT_EDITABLE_LOCATION_STATUSES as readonly OrderStatus[]).includes(status);
}

/** สถานะที่ต้องปกปิดข้อมูลคนไข้ใน LIFF — REQ-LIF-023.4 / REQ-SEC-012 [MUST] */
export const MASKED_ORDER_STATUSES = TERMINAL_ORDER_STATUSES;

/**
 * ตารางการเปลี่ยนสถานะ — DOM-02 §2.4 · REQ-ORD-023 [MUST]
 * ใช้เป็นแหล่งความจริงเดียวของทั้ง API guard และการ enable ปุ่มฝั่ง UI
 */
export const ORDER_STATUS_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  PENDING_APPOINTMENT: [OrderStatus.APPOINTED, OrderStatus.CANCELLED],
  APPOINTED: [OrderStatus.READY_TO_DISPATCH, OrderStatus.CANCELLED],
  READY_TO_DISPATCH: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
  DELIVERED: [OrderStatus.AWAITING_PICKUP, OrderStatus.CANCELLED],
  AWAITING_PICKUP: [OrderStatus.COLLECTED, OrderStatus.CANCELLED],
  COLLECTED: [OrderStatus.RETURNED_TO_STOCK, OrderStatus.CANCELLED],
  RETURNED_TO_STOCK: [OrderStatus.COMPLETED, OrderStatus.CANCELLED],
  COMPLETED: [],
  CANCELLED: [],
  NO_ACTION: [],
} as const;

/** บทบาทผู้รับงาน — DOM-02 §2.5 */
export const AssignmentRole = {
  RIDER_OUTBOUND: 'RIDER_OUTBOUND',
  RIDER_INBOUND: 'RIDER_INBOUND',
  /** ช่าง Tele — บทบาทเดิมที่มีปุ่มเดินงานตาม DOM-02 §2.6 (ชื่อ enum คงเดิมเพื่อไม่ต้อง migrate ข้อมูล) */
  TECHNICIAN: 'TECHNICIAN',
  /**
   * `CR-011` ข้อ 4.2 · `REQ-ORD-055` — ช่างผู้อ่านผล
   * ⚠️ **ไม่มีปุ่มเดินงานใด ๆ** — DOM-02 §2.6 ไม่มีแถวของบทบาทนี้ จึงไม่ถูกใส่ใน
   *    `ORDER_TRANSITION_RULES` เลย (กติกาเดียวกับ `Q-053`) และไม่มีการแจ้งเตือน LINE
   */
  TECHNICIAN_READER: 'TECHNICIAN_READER',
  /**
   * `CR-012` ข้อ 4 · `REQ-DVM-003` — ผู้ดูแลอุปกรณ์ประจำใบงาน
   * ⚠️ **ไม่มีปุ่มเดินงานใด ๆ** และไม่มีการแจ้งเตือน LINE — กติกาเดียวกับ `TECHNICIAN_READER`
   *    จึงไม่ถูกใส่ใน `ORDER_TRANSITION_RULES` และไม่มีใน `OrderNotificationRecipient`
   */
  DEVICE_MANAGER: 'DEVICE_MANAGER',
  /**
   * `CR-070` ข้อ 1 · `REQ-CSP-003` — Customer Support ประจำใบงาน (**หลายคนได้** · ไม่บังคับ)
   * ⚠️ **ไม่มีปุ่มเดินงานใด ๆ** · **ไม่มี LINE OA / LIFF / แชท** — กติกาเดียวกับ `TECHNICIAN_READER`
   *    จึงไม่ถูกใส่ใน `ORDER_TRANSITION_RULES` และไม่มีใน `OrderNotificationRecipient`
   */
  CUSTOMER_SUPPORT: 'CUSTOMER_SUPPORT',
} as const;
export type AssignmentRole = (typeof AssignmentRole)[keyof typeof AssignmentRole];

/** แถวคงที่ใน popup Memo ติดตามงาน (`REQ-ORD-060`) */
export const ORDER_FOLLOW_UP_MEMO_ROLES = [
  AssignmentRole.RIDER_OUTBOUND,
  AssignmentRole.RIDER_INBOUND,
  AssignmentRole.TECHNICIAN,
  AssignmentRole.TECHNICIAN_READER,
  AssignmentRole.DEVICE_MANAGER,
] as const;

/** สถานะระดับผู้รับงาน — DOM-02 §2.5 · REQ-DOM-021 [MUST] */
export const AssignmentStatus = {
  NOT_ASSIGNED: 'NOT_ASSIGNED',
  PENDING_ACCEPT: 'PENDING_ACCEPT',
  ACCEPTED: 'ACCEPTED',
  CANCELLED: 'CANCELLED',
} as const;
export type AssignmentStatus = (typeof AssignmentStatus)[keyof typeof AssignmentStatus];

/** ผู้ชมของ label สถานะ — ADR-005 (Technician เห็น DELIVERED เป็น "รอทำ Tele") */
export const StatusAudience = {
  ADMIN: 'ADMIN',
  PATIENT: 'PATIENT',
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
} as const;
export type StatusAudience = (typeof StatusAudience)[keyof typeof StatusAudience];

/** ผู้ก่อให้เกิดการเปลี่ยนสถานะ — DOM-04 §4.6 */
export const ActorType = {
  SYSTEM_USER: 'SYSTEM_USER',
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
  SYSTEM: 'SYSTEM',
} as const;
export type ActorType = (typeof ActorType)[keyof typeof ActorType];

/**
 * ชนิดของผู้รับงานใน `order_assignments.assignee_type` — DOM-01 §D2
 * (คู่ขนานกับ `line_accounts.owner_type` ที่มี `PATIENT` เพิ่มมาอีกค่า — ใบงานไม่ assign คนไข้)
 */
export const AssigneeType = {
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
  /** `CR-012` · `REQ-DVM-003` — ผู้ดูแลอุปกรณ์ (คนละตารางกับไรเดอร์/ช่าง) */
  DEVICE_MANAGER: 'DEVICE_MANAGER',
  /** `CR-070` · `REQ-CSP-003` — Customer Support (ตาราง `customer_supports`) */
  CUSTOMER_SUPPORT: 'CUSTOMER_SUPPORT',
} as const;
export type AssigneeType = (typeof AssigneeType)[keyof typeof AssigneeType];

/** บทบาทของช่าง — ใช้แยก "ใครเป็นช่าง" ออกจากไรเดอร์โดยไม่ต้องไล่เทียบชื่อ role เอง */
export const TECHNICIAN_ASSIGNMENT_ROLES = [
  AssignmentRole.TECHNICIAN,
  AssignmentRole.TECHNICIAN_READER,
] as const;

/**
 * `CR-045` ข้อ 1 · `REQ-ORD-085` — บทบาทที่ **มีได้มากกว่า 1 คนต่อใบงาน**
 *
 * เคสพิเศษของคลินิก: 1 เคสอาจต้องใช้ช่าง Tele หรือช่างอ่านผลมากกว่า 1 คน
 * (ปกติประเภทละ 1 คน) · ค่าตอบแทนคิด **รายเคสต่อคน** จึงทวีคูณตามจำนวนคนที่ลงชื่อ
 *
 * ⚠️ ไรเดอร์และผู้ดูแลอุปกรณ์ **ไม่อยู่ในรายการนี้** — ยังคนเดียวต่อบทบาทเหมือนเดิม
 *    (ขาส่ง/ขากลับแยกบทบาทกันอยู่แล้ว · ฟอร์มไม่มีปุ่มเพิ่มให้)
 * ⚠️ คนแรกของบทบาท (`position = 0`) เป็น **คนหลัก** — เป็นผู้รับการ์ดแจ้งเตือน LINE
 *    และเป็นค่าที่ API คืนใน `assignees[role]` (รูปแบบเดิมที่หน้า list/print ใช้อยู่)
 */
export const MULTI_ASSIGNEE_ROLES = [
  AssignmentRole.TECHNICIAN,
  AssignmentRole.TECHNICIAN_READER,
  // `CR-070` ข้อ 1 · `REQ-CSP-003` — Customer Support ใส่ได้หลายคนต่อใบงาน (ฟอร์มมีปุ่ม "เพิ่ม")
  AssignmentRole.CUSTOMER_SUPPORT,
] as const;

/** `REQ-ORD-085` — บทบาทนี้ใส่ได้หลายคนไหม (ห้ามเทียบชื่อ role เองตามจุดใช้งาน) */
export function roleAcceptsManyAssignees(role: AssignmentRole): boolean {
  return (MULTI_ASSIGNEE_ROLES as readonly AssignmentRole[]).includes(role);
}

/**
 * `REQ-ORD-085` — เพดานจำนวนคนต่อบทบาท (กันฟอร์ม/payload บวม ไม่ใช่กฎธุรกิจ)
 * เคสจริงใช้ 1–2 คน · ตั้งเป็นค่าคงที่เพราะเจ้าของงานไม่ได้ขอให้ปรับในเมนูตั้งค่า
 */
export const MAX_ASSIGNEES_PER_ROLE = 10;

/** บทบาทในใบงาน → ชนิดของผู้รับงาน — ห้ามเดาเอง ใช้ตัวนี้ที่เดียว */
export function assigneeTypeForRole(role: AssignmentRole): AssigneeType {
  if (role === AssignmentRole.DEVICE_MANAGER) return AssigneeType.DEVICE_MANAGER;
  // `CR-070` · `REQ-CSP-003`
  if (role === AssignmentRole.CUSTOMER_SUPPORT) return AssigneeType.CUSTOMER_SUPPORT;
  return (TECHNICIAN_ASSIGNMENT_ROLES as readonly AssignmentRole[]).includes(role)
    ? AssigneeType.TECHNICIAN
    : AssigneeType.RIDER;
}

/** กติกาของ 1 ช่องในตาราง DOM-02 §2.4 — "ใครทำได้" + "ต้องมีอะไร" */
export interface OrderTransitionRule {
  /** Admin (system_user ที่มีสิทธิ์ `orders = MAINTAIN`) ทำได้หรือไม่ */
  readonly admin: boolean;
  /** บทบาทใน `order_assignments` ที่ทำได้**หลังกด "รับงาน" แล้ว** — ว่าง = ไม่มีใครนอกจาก Admin */
  readonly assignmentRoles: readonly AssignmentRole[];
  /**
   * บทบาทที่ทำ transition นี้ได้**ทั้งที่ยังไม่กด "รับงาน"** (`assignment.status = PENDING_ACCEPT`)
   * — มาจากแถว "รอรับงาน" ของ DOM-02 §2.6 ซึ่งมีปุ่ม `รับงาน` · `ยกเลิก` เท่านั้น
   * จึงว่างเสมอยกเว้น transition ไป `CANCELLED`
   */
  readonly pendingAcceptRoles: readonly AssignmentRole[];
  /** REQ-ORD-024 — ยกเลิกต้องกรอกหมายเหตุเสมอ */
  readonly noteRequired: boolean;
}

/**
 * บทบาทที่ **มีแถวอยู่ในตารางปุ่ม DOM-02 §2.6** — ใช้เป็น `pendingAcceptRoles` ของการยกเลิก
 * ⚠️ `TECHNICIAN_READER` ไม่อยู่ในนี้โดยตั้งใจ (`CR-011` ข้อ 4.2) — ช่างอ่านผลไม่มีปุ่มใด ๆ
 */
const ALL_ASSIGNMENT_ROLES: readonly AssignmentRole[] = [
  AssignmentRole.RIDER_OUTBOUND,
  AssignmentRole.RIDER_INBOUND,
  AssignmentRole.TECHNICIAN,
];

/**
 * ✅ `Q-052` ตอบแล้ว (2026-09-04 · `cancel-per-table`) — **ตารางปุ่ม DOM-02 §2.6 เป็นตัวตัดสิน**
 * ผู้รับงานยกเลิกได้เฉพาะสถานะที่แถวของบทบาทตนมีปุ่ม `ยกเลิก` เขียนไว้จริงเท่านั้น
 * (แถวที่เป็น "ไม่มีปุ่ม (View Only)" หรือไม่มีแถวของบทบาทนั้นเลย = ยกเลิกไม่ได้ · `Q-053`)
 *
 * ⚠️ **Admin ยังยกเลิกได้ทุกสถานะที่ยังไม่จบ** ตาม §2.4 แถวสุดท้าย — §2.6 เป็นตารางของฝั่ง LIFF เท่านั้น
 * ⚠️ ตราบใดที่ยังไม่กด "รับงาน" ทุกบทบาทเห็นแถว "รอรับงาน" ซึ่งมีปุ่ม `ยกเลิก` → `pendingAcceptRoles`
 */
const cancelRule = (...rolesAfterAccept: AssignmentRole[]): OrderTransitionRule => ({
  admin: true,
  assignmentRoles: rolesAfterAccept,
  pendingAcceptRoles: ALL_ASSIGNMENT_ROLES,
  noteRequired: true,
});

const ADMIN_ONLY: OrderTransitionRule = {
  admin: true,
  assignmentRoles: [],
  pendingAcceptRoles: [],
  noteRequired: false,
};

const withRoles = (...roles: AssignmentRole[]): OrderTransitionRule => ({
  admin: true,
  assignmentRoles: roles,
  pendingAcceptRoles: [],
  noteRequired: false,
});

/**
 * ⭐ ตารางการเปลี่ยนสถานะพร้อม "ใครทำได้" — DOM-02 §2.4 · REQ-ORD-023 [MUST]
 *
 * เป็นแหล่งความจริงเดียวของทั้ง API (`OrderStateMachine`) และการ enable ปุ่มฝั่ง CMS/LIFF
 * (`REQ-LIF-021/022`) — **ห้ามเขียนกติกาใหม่ที่อื่น**
 *
 * ⚠️ ต้องสอดคล้องกับ `ORDER_STATUS_TRANSITIONS` เสมอ (มีเทสต์ใน `hst-api/test/contracts.spec.ts` ดักไว้)
 */
export const ORDER_TRANSITION_RULES: Readonly<
  Record<PersistedOrderStatus, Readonly<Partial<Record<PersistedOrderStatus, OrderTransitionRule>>>>
> = {
  PENDING_APPOINTMENT: {
    [OrderStatus.APPOINTED]: ADMIN_ONLY,
    /** §2.6 ไม่มีแถวของสถานะ "รอนัดหมาย" เลยทั้งสองฝั่ง → ผู้รับงานที่กดรับแล้วยกเลิกไม่ได้ (`Q-053`) */
    [OrderStatus.CANCELLED]: cancelRule(),
  },
  APPOINTED: {
    [OrderStatus.READY_TO_DISPATCH]: ADMIN_ONLY,
    /** §2.6 แถว "ยืนยันรับงาน" — ทั้ง Rider (ขาส่ง/ขากลับ) และ Technician มีปุ่ม `ยกเลิก` เท่านั้น */
    [OrderStatus.CANCELLED]: cancelRule(...ALL_ASSIGNMENT_ROLES),
  },
  READY_TO_DISPATCH: {
    [OrderStatus.DELIVERED]: withRoles(AssignmentRole.RIDER_OUTBOUND),
    /** §2.6 แถว "รอจัดส่ง" — ขาส่ง (`ส่งมอบอุปกรณ์แล้ว` · `ยกเลิก`) และ Technician (`ยกเลิก`)
     *  ขากลับเป็น View Only ตาม §2.7 ข้อ 3 */
    [OrderStatus.CANCELLED]: cancelRule(AssignmentRole.RIDER_OUTBOUND, AssignmentRole.TECHNICIAN),
  },
  DELIVERED: {
    [OrderStatus.AWAITING_PICKUP]: withRoles(AssignmentRole.TECHNICIAN),
    /** §2.6 — ขาส่งเห็น "ส่งมอบอุปกรณ์แล้ว" = ไม่มีปุ่ม · Technician เห็น "รอทำ Tele" ที่มี `ยกเลิก` */
    [OrderStatus.CANCELLED]: cancelRule(AssignmentRole.TECHNICIAN),
  },
  AWAITING_PICKUP: {
    [OrderStatus.COLLECTED]: withRoles(AssignmentRole.RIDER_INBOUND),
    /** §2.6 แถว "รอรับอุปกรณ์กลับ" — เฉพาะขากลับ (`รับคืนอุปกรณ์แล้ว` · `ยกเลิก`) · Technician View Only */
    [OrderStatus.CANCELLED]: cancelRule(AssignmentRole.RIDER_INBOUND),
  },
  COLLECTED: {
    [OrderStatus.RETURNED_TO_STOCK]: withRoles(AssignmentRole.RIDER_INBOUND),
    /** §2.6 แถว "รับคืนอุปกรณ์แล้ว" — ขากลับมีแค่ปุ่ม `เก็บอุปกรณ์แล้ว` · ไม่มี `ยกเลิก` */
    [OrderStatus.CANCELLED]: cancelRule(),
  },
  RETURNED_TO_STOCK: {
    /** ✅ Q-005 — ปิดงานเป็น "สำเร็จ" ได้เฉพาะ Admin · LIFF ต้องไม่มีปุ่มนี้เลย */
    [OrderStatus.COMPLETED]: ADMIN_ONLY,
    /** §2.6 แถว "เก็บอุปกรณ์แล้ว" — View Only ทั้งสองฝั่ง */
    [OrderStatus.CANCELLED]: cancelRule(),
  },
  COMPLETED: {},
  CANCELLED: {},
} as const;

/**
 * ⭐ เส้นทางหลักของใบงาน (happy path) — `REQ-ORD-014` [MUST]
 * "หน้า view ต้องแสดง **journey สถานะของ order ไว้บนสุด** เพื่อให้เข้าใจว่าตอนนี้อยู่ขั้นตอนไหน"
 *
 * **derive จาก `ORDER_STATUS_TRANSITIONS`** โดยเดินตามปลายทางที่ไม่ใช่ `CANCELLED` ไปเรื่อย ๆ
 * → เพิ่ม/ย้ายสถานะในตารางเดียว แล้ว journey ขยับตามเอง (ไม่มีลำดับสถานะเขียนซ้ำที่ไหนอีก · ADR-035)
 *
 * ⚠️ `CANCELLED` ไม่อยู่ในเส้นทางนี้เพราะแตกออกได้จากทุกขั้น — UI ต้องแสดงแยกเมื่อใบงานถูกยกเลิก
 */
export const ORDER_STATUS_JOURNEY: readonly PersistedOrderStatus[] = (() => {
  const steps: PersistedOrderStatus[] = [];
  let current: PersistedOrderStatus | undefined = OrderStatus.PENDING_APPOINTMENT;
  while (current && !steps.includes(current)) {
    steps.push(current);
    current = ORDER_STATUS_TRANSITIONS[current].find(
      (next): next is PersistedOrderStatus => next !== OrderStatus.CANCELLED,
    );
  }
  return steps;
})();

/**
 * ตอนนี้ใบงานอยู่ขั้นที่เท่าไรของ journey — `-1` เมื่อสถานะไม่อยู่บนเส้นทางหลัก (เช่น `CANCELLED`)
 * `NO_ACTION` เป็น derived ของ `APPOINTED` จึงชี้ไปขั้นเดียวกัน (ADR-003)
 */
export function orderJourneyIndex(status: OrderStatus): number {
  const persisted = status === OrderStatus.NO_ACTION ? OrderStatus.APPOINTED : status;
  return ORDER_STATUS_JOURNEY.indexOf(persisted as PersistedOrderStatus);
}

/**
 * ขาของไรเดอร์ — เรียง **ขาส่งก่อนขากลับเสมอ** (`CR-068` · `REQ-LIF-053`)
 * ใช้ตัวนี้ทุกที่ที่ต้องวนขางาน ห้ามเขียน `[RIDER_OUTBOUND, RIDER_INBOUND]` ซ้ำเอง
 */
export const RIDER_LEG_ROLES = [
  AssignmentRole.RIDER_OUTBOUND,
  AssignmentRole.RIDER_INBOUND,
] as const;
export type RiderLegRole = (typeof RIDER_LEG_ROLES)[number];

export function isRiderLegRole(role: AssignmentRole): role is RiderLegRole {
  return (RIDER_LEG_ROLES as readonly AssignmentRole[]).includes(role);
}

/** สถานะแรกที่ขานั้น "เริ่มทำงานจริง" — ขาส่งเริ่มที่รอจัดส่ง · ขากลับเริ่มที่รอรับอุปกรณ์กลับ */
const RIDER_LEG_REPORT_OPENS_AT: Readonly<Record<RiderLegRole, PersistedOrderStatus>> = {
  [AssignmentRole.RIDER_OUTBOUND]: OrderStatus.READY_TO_DISPATCH,
  [AssignmentRole.RIDER_INBOUND]: OrderStatus.AWAITING_PICKUP,
};

/**
 * `CR-068` · `REQ-LIF-052` [MUST] — ขานี้เปิดให้ไรเดอร์รายงานผล (รูป + คอมเมนต์) อยู่ไหม
 *
 * "ตั้งแต่สถานะที่ขานั้นเริ่มทำงาน ขึ้นไป แต่ยังไม่ `สำเร็จ`/`ยกเลิก`" — เจ้าของงานข้อ 1.3.4.2/4
 *
 * ⚠️ **ตัวตัดสินตัวเดียว** ของทั้ง API และหน้า LIFF (`REQ-SEC-010` — UI เปิดปุ่มได้ก็เมื่อ server
 *    ยอมเท่านั้น) · ห้ามเทียบสถานะเองที่จุดเรียกใช้
 * ⚠️ ลำดับสถานะอ่านจาก `ORDER_STATUS_JOURNEY` ที่ derive มาจากตาราง transition
 *    → เพิ่ม/ย้ายสถานะในตารางเดียว แล้วช่วงนี้ขยับตามเอง (ADR-035)
 */
export function riderLegReportWindowOpen(leg: RiderLegRole, status: OrderStatus): boolean {
  if (status === OrderStatus.COMPLETED || status === OrderStatus.CANCELLED) return false;
  const index = orderJourneyIndex(status);
  return index >= 0 && index >= orderJourneyIndex(RIDER_LEG_REPORT_OPENS_AT[leg]);
}

/**
 * `CR-011` ข้อ 2.3 · `REQ-ORD-052` [MUST] — โหมดของ popup "อัพเดทสถานะใบงาน"
 *
 * `SEQUENTIAL` (ค่าเริ่มต้น) = เดินตามตาราง DOM-02 §2.4 **บวกสถานะย้อนหลังบนเส้นทางหลัก**
 * สำหรับกรณีกดผิด · `CUSTOM` = ข้ามไปสถานะไหนก็ได้
 * ⚠️ ทั้งสองโหมดที่ออกนอกตาราง §2.4 ต้องมีสิทธิ์ `orders = FULL` — API บังคับซ้ำเสมอ
 */
export const OrderStatusUpdateMode = {
  SEQUENTIAL: 'SEQUENTIAL',
  CUSTOM: 'CUSTOM',
} as const;
export type OrderStatusUpdateMode =
  (typeof OrderStatusUpdateMode)[keyof typeof OrderStatusUpdateMode];

/**
 * `CR-011` ข้อ 2.3.1 · `REQ-ORD-052` — สถานะ "ย้อนหลัง" ที่กดกลับได้ในโหมด `SEQUENTIAL`
 *
 * ขั้นก่อนหน้าบนเส้นทางหลัก เรียงจากขั้นที่ใกล้ที่สุดก่อน
 * · `CANCELLED` ไม่อยู่บนเส้นทางหลัก จึงย้อนกลับได้ทุกขั้น (เรียงจากขั้นท้ายสุดก่อน)
 * · ค่าที่คืนไม่ซ้ำกับสิ่งที่ `ORDER_TRANSITION_RULES` อนุญาตอยู่แล้ว (ปลายทางเดินหน้า/ยกเลิก)
 */
export function backwardOrderStatuses(from: PersistedOrderStatus): PersistedOrderStatus[] {
  const index = ORDER_STATUS_JOURNEY.indexOf(from);
  const steps =
    index < 0 ? [...ORDER_STATUS_JOURNEY] : ORDER_STATUS_JOURNEY.slice(0, index);
  const forward = Object.keys(ORDER_TRANSITION_RULES[from] ?? {});
  return steps.reverse().filter((status) => status !== from && !forward.includes(status));
}

/**
 * `CR-011` ข้อ 2.3.2 · `REQ-ORD-052` — สถานะทั้งหมดที่โหมด `CUSTOM` เลือกได้
 * = ทุกสถานะที่เก็บลง `orders.status` ได้ ยกเว้นสถานะปัจจุบัน (เรียงตามลำดับ journey เสมอ)
 */
export function customOrderStatuses(from: PersistedOrderStatus): PersistedOrderStatus[] {
  return PERSISTED_ORDER_STATUSES.filter((status) => status !== from);
}

/**
 * `CR-011` ข้อ 2.3 — transition นี้ต้องใช้สิทธิ์ระดับ `FULL` (override) หรือไม่
 * `false` = อยู่ในตาราง DOM-02 §2.4 อยู่แล้ว → `MAINTAIN` พอ
 */
export function requiresOrderStatusOverride(
  from: PersistedOrderStatus,
  to: PersistedOrderStatus,
): boolean {
  return orderTransitionRule(from, to) === undefined;
}

/** สถานะนี้เปลี่ยนต่อไม่ได้อีกแล้วหรือยัง — DOM-02 §2.4 */
export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return (TERMINAL_ORDER_STATUSES as readonly OrderStatus[]).includes(status);
}

/**
 * บทบาทที่ทำ transition นี้ได้ **เมื่อ assignment ของคนกดอยู่ในสถานะที่ให้มา** — DOM-02 §2.6
 *
 * `PENDING_ACCEPT` ใช้แถว "รอรับงาน" (ยกเลิกได้อย่างเดียว) · `ACCEPTED` ใช้แถวตามสถานะของใบงาน
 * · `CANCELLED`/`NOT_ASSIGNED` = ถูกถอดออกแล้ว ทำอะไรไม่ได้ (`REQ-LIF-023.2`)
 */
export function transitionRolesFor(
  rule: OrderTransitionRule,
  assignmentStatus: AssignmentStatus,
): readonly AssignmentRole[] {
  if (assignmentStatus === AssignmentStatus.ACCEPTED) return rule.assignmentRoles;
  if (assignmentStatus === AssignmentStatus.PENDING_ACCEPT) return rule.pendingAcceptRoles;
  return [];
}

/** กติกาของ transition นี้ (undefined = ทำไม่ได้เลย ไม่ว่าใครก็ตาม) */
export function orderTransitionRule(
  from: PersistedOrderStatus,
  to: PersistedOrderStatus,
): OrderTransitionRule | undefined {
  return ORDER_TRANSITION_RULES[from]?.[to];
}

/**
 * REQ-ORD-011/064 [MUST] — ขอบเขตของช่องค้นหาในหน้า list ใบงาน
 * HN มีเฉพาะคนไข้; บุคลากรค้นด้วยชื่อ/เบอร์/รหัส; อุปกรณ์ค้นด้วยรหัสเครื่อง/ชื่อรุ่น
 */
export const OrderSearchTarget = {
  PATIENT: 'PATIENT',
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
  DEVICE_MANAGER: 'DEVICE_MANAGER',
  EQUIPMENT: 'EQUIPMENT',
  /** REQ-ORD-078: text search only. */
  ORDER_CODE: 'ORDER_CODE',
} as const;
export type OrderSearchTarget = (typeof OrderSearchTarget)[keyof typeof OrderSearchTarget];

export const ORDER_SEARCH_TARGETS = Object.values(
  OrderSearchTarget,
) as readonly OrderSearchTarget[];

export const DEFAULT_ORDER_SEARCH_TARGET: OrderSearchTarget = OrderSearchTarget.PATIENT;

/**
 * `CR-022` ข้อ 3 · `REQ-ORD-071` — วิธีค้นในหน้า list ใบงาน
 * `SELECT` เลือกจาก dropdown (ค่าเริ่มต้น · แม่นกว่าและยิงค้นทันทีที่เลือก)
 * `TEXT` พิมพ์คำค้นเอง (พฤติกรรมเดิมก่อน `CR-022`)
 */
export const OrderSearchMode = {
  SELECT: 'SELECT',
  TEXT: 'TEXT',
} as const;
export type OrderSearchMode = (typeof OrderSearchMode)[keyof typeof OrderSearchMode];

export const ORDER_SEARCH_MODES = Object.values(OrderSearchMode) as readonly OrderSearchMode[];

export const DEFAULT_ORDER_SEARCH_MODE: OrderSearchMode = OrderSearchMode.SELECT;

/**
 * REQ-ORD-017 [MUST] — เรียงลำดับได้ 4 แบบเท่านั้น (ห้ามเปิดเป็นช่อง sort อิสระ)
 * ชื่อคอลัมน์จริงอยู่ฝั่ง API — ที่นี่เก็บแค่ "ตัวเลือกที่ผู้ใช้เลือกได้" เพื่อให้ UI กับ API ตรงกัน
 */
export const OrderListSort = {
  CREATED_DESC: 'CREATED_DESC',
  CREATED_ASC: 'CREATED_ASC',
  APPOINTMENT_DESC: 'APPOINTMENT_DESC',
  APPOINTMENT_ASC: 'APPOINTMENT_ASC',
} as const;
export type OrderListSort = (typeof OrderListSort)[keyof typeof OrderListSort];

export const ORDER_LIST_SORTS = Object.values(OrderListSort) as readonly OrderListSort[];

export const DEFAULT_ORDER_LIST_SORT: OrderListSort = OrderListSort.CREATED_DESC;

/**
 * FT-09 §B · `REQ-ORD-040/043` [MUST] — ชนิดของ entity ที่ popup selector ในฟอร์มใบงานเลือกได้
 * (คนไข้ / ไรเดอร์ / Technician / อุปกรณ์) — ใช้ร่วมกันทั้ง API `GET /orders/picker-options` และ CMS
 */
export const OrderPickerTarget = {
  PATIENT: 'PATIENT',
  RIDER: 'RIDER',
  TECHNICIAN: 'TECHNICIAN',
  EQUIPMENT: 'EQUIPMENT',
  /** `CR-012` ข้อ 4 · `REQ-DVM-003` */
  DEVICE_MANAGER: 'DEVICE_MANAGER',
  /** `CR-070` ข้อ 1 · `REQ-CSP-003` */
  CUSTOMER_SUPPORT: 'CUSTOMER_SUPPORT',
} as const;
export type OrderPickerTarget = (typeof OrderPickerTarget)[keyof typeof OrderPickerTarget];

export const ORDER_PICKER_TARGETS = Object.values(
  OrderPickerTarget,
) as readonly OrderPickerTarget[];

/**
 * FT-09 · `REQ-ORD-002/003` [MUST] · F03.1 — ฝั่งผู้รับของแจ้งเตือนใบงานที่ยิงเข้า LINE
 *
 * ⚠️ เป็น "ฝั่งในใบงาน" ไม่ใช่ LINE channel — ไรเดอร์คนเดียวรับทั้งสองขาได้
 *    จึงต้องแยก `RIDER_OUTBOUND`/`RIDER_INBOUND` เหมือน `AssignmentRole` (ADR-031)
 * ⚠️ ตารางประวัติ `order_notifications` เก็บค่านี้เป็น VARCHAR — เพิ่มค่าใหม่ไม่ต้องแก้ schema
 */
export const OrderNotificationRecipient = {
  PATIENT: 'PATIENT',
  TECHNICIAN: 'TECHNICIAN',
  RIDER_OUTBOUND: 'RIDER_OUTBOUND',
  RIDER_INBOUND: 'RIDER_INBOUND',
} as const;
export type OrderNotificationRecipient =
  (typeof OrderNotificationRecipient)[keyof typeof OrderNotificationRecipient];

/** `REQ-ORD-002` — checkbox เลือกผู้รับของปุ่ม "ส่งนัดหมาย" มีได้แค่ 2 ฝั่งนี้ (F03.1 `appointment.tele`) */
export const APPOINTMENT_NOTIFICATION_RECIPIENTS = [
  OrderNotificationRecipient.PATIENT,
  OrderNotificationRecipient.TECHNICIAN,
] as const satisfies readonly OrderNotificationRecipient[];

/** `REQ-ORD-003` — เที่ยว Rider ที่ปุ่ม "แจ้งงาน Rider" ต้องส่งให้ แยกขาส่ง/ขากลับตาม ADR-031 */
export const RIDER_NOTIFICATION_RECIPIENTS = [
  OrderNotificationRecipient.RIDER_OUTBOUND,
  OrderNotificationRecipient.RIDER_INBOUND,
] as const satisfies readonly OrderNotificationRecipient[];

/**
 * `REQ-ORD-048` [MUST] — "รอบการแจ้งงาน" ของผู้รับ 1 ฝั่งบนหน้า list ใบงาน
 *
 * เป็นค่า **derived ตอนอ่าน** จาก `AssignmentStatus` + ประวัติใน `order_notifications`
 * ไม่เคยเก็บลง DB (กติกาเดียวกับ `NO_ACTION` · ADR-003)
 *
 * ⚠️ `PENDING_ACCEPT` ถูกแตกเป็นสองสถานะ: ยังไม่ได้ส่งการ์ด = `NOT_NOTIFIED` (เทา)
 *    · ส่งแล้วรอตอบรับ = `NOTIFIED` (น้ำเงิน) — "เปลี่ยนคนใหม่แล้วกลับไปเริ่มที่เทา" จึงเป็นจริงเสมอ
 *    เพราะการ์ดที่เคยส่งผูกกับ `line_user_id` ของคนเดิม ไม่ใช่ของช่องนั้น (`Q-065`)
 */
export const OrderNotifyState = {
  /** ยังไม่มีคนในช่อง หรือมีคนแล้วแต่ยังไม่เคยส่งการ์ดให้ **คนปัจจุบัน** */
  NOT_NOTIFIED: 'NOT_NOTIFIED',
  NOTIFIED: 'NOTIFIED',
  ACCEPTED: 'ACCEPTED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderNotifyState = (typeof OrderNotifyState)[keyof typeof OrderNotifyState];

/**
 * `REQ-ORD-048` — ประกอบสีจุดของช่องผู้รับงาน 1 ช่อง
 * ลำดับความสำคัญ: ยกเลิก → ยืนยันรับงาน → แจ้งแล้ว → ยังไม่แจ้ง
 */
export function orderNotifyState(
  assignment: AssignmentStatus,
  notified: boolean,
): OrderNotifyState {
  if (assignment === AssignmentStatus.CANCELLED) return OrderNotifyState.CANCELLED;
  if (assignment === AssignmentStatus.ACCEPTED) return OrderNotifyState.ACCEPTED;
  if (assignment === AssignmentStatus.NOT_ASSIGNED) return OrderNotifyState.NOT_NOTIFIED;
  return notified ? OrderNotifyState.NOTIFIED : OrderNotifyState.NOT_NOTIFIED;
}

/** ประวัติการส่งล่าสุดของแต่ละฝั่ง — `null` ใน `sentAt` = ยังไม่เคยส่งฝั่งนั้น */
export interface OrderNotificationView {
  recipient: OrderNotificationRecipient;
  /**
   * `REQ-ORD-086` (`CR-049`) — ตัวบุคคลของแถวนี้ (`technicians.id` / `patients.id`)
   *
   * ⚠️ ช่าง Tele มีได้ **หลายคนต่อใบงาน** (`REQ-ORD-085`) จึงมีได้หลายแถวที่ `recipient`
   *    เป็น `TECHNICIAN` เหมือนกัน — คีย์ของผู้รับหนึ่งรายคือคู่ **`recipient` + `ownerId`**
   *    ห้ามใช้ `recipient` เดี่ยว ๆ เป็นคีย์ของ map/checkbox อีกต่อไป
   * `null` = ใบงานยังไม่มีคนฝั่งนั้น (แถวว่างไว้บอกผู้ใช้)
   */
  ownerId: string | null;
  /** ชื่อผู้รับ ณ ตอนแสดงผล (ชื่อไทย) — `null` เมื่อใบงานยังไม่มีคนฝั่งนั้น */
  name: string | null;
  /** ยังไม่ได้ผูก LINE = ส่งไม่ได้ ต้องบอกผู้ใช้ก่อนกดปุ่ม ไม่ใช่ปล่อยให้ error ตอนส่ง */
  linked: boolean;
  sentAt: string | null;
  sentCount: number;
}
