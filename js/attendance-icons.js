// ============================================================
// ATTENDANCE ICONS - SVG (✅ ⚠️ ❌ o'rniga real ikonkalar)
// v3.0 - Barcha statuslar + Teacher/Staff + Davomat modal
// ============================================================

const AttIcons = {
    // ✅ Keldi — check-circle
    present: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
        <polyline points="22 4 12 14.01 9 11.01"/>
    </svg>`,

    // ⚠️ Sababli — alert-circle
    reason: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>`,

    // ❌ Kelmadi — x-circle
    absent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <circle cx="12" cy="12" r="10"/>
        <line x1="15" y1="9" x2="9" y2="15"/>
        <line x1="9" y1="9" x2="15" y2="15"/>
    </svg>`,

    // ⏳ Belgilanmagan — minus-circle
    notMarked: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <circle cx="12" cy="12" r="10"/>
        <line x1="8" y1="12" x2="16" y2="12"/>
    </svg>`,

    // 🔒 Muzlatilgan — lock
    frozen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
        <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
    </svg>`,

    // User
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
    </svg>`,

    // Teacher
    teacher: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M12 2L2 7l10 5 10-5-10-5z"/>
        <path d="M2 17l10 5 10-5"/>
        <path d="M2 12l10 5 10-5"/>
    </svg>`,

    // Student
    student: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M22 10v6M2 10l10-5 10-5 10 5z"/>
        <path d="M6 12v5c3 3 9 3 12 0v-5"/>
    </svg>`,

    // Staff
    staff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
        <circle cx="9" cy="7" r="4"/>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>`,

    // Calendar
    calendar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>`,

    // History
    history: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <path d="M3 3v5h5"/>
        <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8"/>
        <path d="M12 7v5l4 2"/>
    </svg>`,

    // Save
    save: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
        <polyline points="17 21 17 13 7 13 7 21"/>
        <polyline points="7 3 7 8 15 8"/>
    </svg>`,

    // Comment
    comment: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="12" height="12">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>`,

    // Info
    info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="16" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>`,

    // ⭐ YANGI: Bell (dars xabari)
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
    </svg>`,

    // ⭐ YANGI: Bell Off
    bellOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        <path d="M18.63 13A17.89 17.89 0 0 1 18 8"/>
        <path d="M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14"/>
        <path d="M18 8a6 6 0 0 0-9.33-5"/>
        <line x1="1" y1="1" x2="23" y2="23"/>
    </svg>`,

    // ⭐ YANGI: Trash
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
    </svg>`,

    // ⭐ YANGI: Edit
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>`,

    // ⭐ YANGI: Warning
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        <line x1="12" y1="9" x2="12" y2="13"/>
        <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>`,

    // ⭐ YANGI: Send
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <line x1="22" y1="2" x2="11" y2="13"/>
        <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>`,

    // ⭐ YANGI: Clock
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
    </svg>`,

    // ⭐ YANGI: Check
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <polyline points="20 6 9 17 4 12"/>
    </svg>`,

    // ⭐ YANGI: Close
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
    </svg>`,

    // ⭐ YANGI: Bot (Telegram)
    bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <rect x="3" y="11" width="18" height="10" rx="2"/>
        <circle cx="12" cy="5" r="2"/>
        <path d="M12 7v4"/>
        <line x1="8" y1="16" x2="8" y2="16"/>
        <line x1="16" y1="16" x2="16" y2="16"/>
    </svg>`,

    // ⭐ YANGI: Channel
    channel: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M22 2L11 13"/>
        <polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>`,

    // ⭐ YANGI: Password (Key)
    key: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="14" height="14">
        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>`,

    // ⭐ YANGI: Table
    table: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="16" height="16">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
        <line x1="3" y1="9" x2="21" y2="9"/>
        <line x1="3" y1="15" x2="21" y2="15"/>
        <line x1="9" y1="3" x2="9" y2="21"/>
        <line x1="15" y1="3" x2="15" y2="21"/>
    </svg>`,

    // Empty state
    empty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" width="48" height="48">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
        <line x1="16" y1="2" x2="16" y2="6"/>
        <line x1="8" y1="2" x2="8" y2="6"/>
        <line x1="3" y1="10" x2="21" y2="10"/>
    </svg>`
};

// ============================================================
// STATUS META
// ============================================================
function getStatusMeta(status) {
    const map = {
        present: {
            label: 'Keldi',
            cls: 'present',
            icon: AttIcons.present
        },
        absent_reason: {
            label: 'Sababli',
            cls: 'reason',
            icon: AttIcons.reason
        },
        absent: {
            label: 'Kelmadi',
            cls: 'absent',
            icon: AttIcons.absent
        },
        not_marked: {
            label: 'Belgilanmagan',
            cls: 'not-marked',
            icon: AttIcons.notMarked
        }
    };
    return map[status] || map.not_marked;
}

// ============================================================
// ENTITY META
// ============================================================
function getEntityMeta(type) {
    const map = {
        teacher: {
            label: "O'qituvchi",
            icon: AttIcons.teacher,
            cls: 'teacher'
        },
        student: {
            label: "O'quvchi",
            icon: AttIcons.student,
            cls: 'student'
        },
        staff: {
            label: "Xodim",
            icon: AttIcons.staff,
            cls: 'staff'
        }
    };
    return map[type] || map.student;
}

// ============================================================
// LESSON STATUS META
// ============================================================
function getLessonStatusMeta(status) {
    const map = {
        upcoming: {
            label: 'Kutilmoqda',
            cls: 'upcoming',
            icon: AttIcons.clock,
            color: '#007aff'
        },
        active: {
            label: 'Hozir',
            cls: 'active',
            icon: AttIcons.bell,
            color: '#34c759'
        },
        finished: {
            label: 'Tugagan',
            cls: 'finished',
            icon: AttIcons.check,
            color: '#8e8e93'
        },
        cancelled: {
            label: 'Bekor qilingan',
            cls: 'cancelled',
            icon: AttIcons.close,
            color: '#ff3b30'
        }
    };
    return map[status] || map.upcoming;
}

// ============================================================
// NOTIFICATION STATUS META
// ============================================================
function getNotificationMeta(status) {
    const map = {
        sent: {
            label: 'Yuborilgan',
            cls: 'sent',
            icon: AttIcons.check,
            color: '#34c759'
        },
        pending: {
            label: 'Kutilmoqda',
            cls: 'pending',
            icon: AttIcons.clock,
            color: '#ff9500'
        },
        failed: {
            label: 'Xatolik',
            cls: 'failed',
            icon: AttIcons.warning,
            color: '#ff3b30'
        },
        not_sent: {
            label: 'Yuborilmagan',
            cls: 'not-sent',
            icon: AttIcons.bellOff,
            color: '#8e8e93'
        }
    };
    return map[status] || map.not_sent;
}

// ============================================================
// GLOBAL EXPORT
// ============================================================
window.AttIcons = AttIcons;
window.getStatusMeta = getStatusMeta;
window.getEntityMeta = getEntityMeta;
window.getLessonStatusMeta = getLessonStatusMeta;
window.getNotificationMeta = getNotificationMeta;

console.log('✅ attendance-icons.js yuklandi (v3.0)');
