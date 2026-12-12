
import { createClient } from
    "https://esm.sh/@supabase/supabase-js@2";

// ======================================
// 1. Supabase Configuration
// ======================================

const SUPABASE_URL =
    "https://dsazusepsysmigukbztk.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_gdZtIl9_hGCfQmI9NDJoFQ_z3H-F8gN";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// ======================================
// 2. DOM Elements
// ======================================

const navItems = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".content-section");

const pageTitle = document.getElementById("pageTitle");
const studentName = document.getElementById("studentName");

const logoutButton = document.getElementById("logoutButton");

const classCount = document.getElementById("classCount");
const requestCount = document.getElementById("requestCount");
const examCount = document.getElementById("examCount");

const classSearchInput = document.getElementById("classSearchInput");
const searchClassButton = document.getElementById("searchClassButton");

const searchResults = document.getElementById("searchResults");
const myClassesContainer = document.getElementById("myClassesContainer");
const myRequestsContainer = document.getElementById("myRequestsContainer");

const examsContainer = document.getElementById("examsContainer");

const messageBox = document.getElementById("message");

// ======================================
// 3. Helpers
// ======================================

function showMessage(message, type = "info") {
    messageBox.textContent = message;
    messageBox.hidden = false;

    const colors = {
        success: "#15803d",
        error: "#dc2626",
        info: "#2563eb"
    };

    messageBox.style.color = colors[type] || colors.info;
}

function clearMessage() {
    messageBox.textContent = "";
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function invokeStudentFunction(action, extraData = {}) {
    const { data, error } = await supabase.functions.invoke(
        "student-classes",
        {
            body: {
                action,
                ...extraData
            }
        }
    );

    if (error) {
        throw error;
    }

    if (!data?.success) {
        throw new Error(data?.error || "عملیات ناموفق بود.");
    }

    return data;
}

// ======================================
// 4. Navigation
// ======================================

const sectionTitles = {
    overview: "داشبورد دانش‌آموز",
    search: "جستجوی کلاس‌ها",
    "my-classes": "کلاس‌های من",
    requests: "درخواست‌های من",
    exams: "آزمون‌های من",
    results: "نتایج آزمون‌ها"
};

function openSection(sectionId) {
    const targetSection = document.getElementById(sectionId);

    if (!targetSection) return;

    sections.forEach(section => {
        section.hidden = section.id !== sectionId;
    });

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.section === sectionId
        );
    });

    pageTitle.textContent =
        sectionTitles[sectionId] || "پنل دانش‌آموز";

    clearMessage();

    if (sectionId === "my-classes") {
        loadMyClasses();
    }

    if (sectionId === "requests") {
        loadMyRequests();
    }

    if (sectionId === "exams") {
    loadMyExams();
}
}

navItems.forEach(item => {
    item.addEventListener("click", () => {
        openSection(item.dataset.section);
    });
});
 // Navigate to dedicated exams page
const examsPageButton = document.getElementById("examsPageButton");

if (examsPageButton) {
    examsPageButton.addEventListener("click", () => {
        window.location.href = "./exams/index.html";
    });
}

// ======================================
// 5. Authentication
// ======================================

async function checkAuthentication() {
    const {
        data: { session },
        error
    } = await supabase.auth.getSession();

    if (error || !session) {
        window.location.replace("../portal/login.html");
        return false;
    }

    const {
        data: { user },
        error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
        await supabase.auth.signOut();
        window.location.replace("../portal/login.html");
        return false;
    }

    return true;
}

// ======================================
// 6. Load Dashboard
// ======================================

async function loadDashboard() {
    try {
        const { data, error } = await supabase.functions.invoke(
            "student-dashboard",
            {
                body: {
                    action: "dashboard"
                }
            }
        );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(data?.error || "خطا در دریافت اطلاعات.");
        }

        const profile = data.profile || {};

        studentName.textContent =
            `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
            || "دانش‌آموز";

        classCount.textContent = data.stats?.class_count ?? 0;
        requestCount.textContent = data.stats?.request_count ?? 0;
        examCount.textContent = data.stats?.exam_count ?? 0;

    } catch (error) {
        console.error("Dashboard error:", error);
        showMessage(error.message || "خطا در دریافت اطلاعات داشبورد.", "error");
    }
}

// ======================================
// 7. Search Classes
// ======================================

async function searchClasses() {
    const query = classSearchInput.value.trim();

    searchResults.innerHTML = "<p>در حال جستجوی کلاس‌ها...</p>";

    try {
        const data = await invokeStudentFunction("search", {
            query
        });

        renderSearchResults(data.classes || []);

    } catch (error) {
        console.error("Search classes error:", error);

        searchResults.innerHTML = "";
        showMessage(error.message || "خطا در جستجوی کلاس‌ها.", "error");
    }
}

function renderSearchResults(classes) {
    searchResults.innerHTML = "";

    if (classes.length === 0) {
        searchResults.innerHTML =
            "<p>کلاسی با این مشخصات پیدا نشد.</p>";
        return;
    }

    classes.forEach(item => {
        const card = document.createElement("div");

        card.className = "student-class-card";

        card.innerHTML = `
            <h3>${escapeHTML(item.title)}</h3>

            <p>
                معلم:
                ${escapeHTML(item.teacher_name)}
            </p>

            <p>
                ${escapeHTML(item.description || "توضیحی ثبت نشده است.")}
            </p>

            <button
                class="join-class-button"
                data-class-id="${escapeHTML(item.id)}"
            >
                درخواست عضویت
            </button>
        `;

        searchResults.appendChild(card);
    });
}

searchClassButton.addEventListener("click", searchClasses);

classSearchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        searchClasses();
    }
});

// ======================================
// 8. Request Class Membership
// ======================================

searchResults.addEventListener("click", async event => {
    const button = event.target.closest(".join-class-button");

    if (!button) return;

    const classId = button.dataset.classId;

    button.disabled = true;
    button.textContent = "در حال ارسال...";

    try {
        const data = await invokeStudentFunction("request", {
            class_id: classId
        });

        showMessage(
            data.message || "درخواست عضویت ارسال شد.",
            "success"
        );

        button.textContent = "درخواست ارسال شد";

        await loadMyRequests();
        await loadDashboard();

    } catch (error) {
        console.error("Request membership error:", error);

        showMessage(error.message || "ارسال درخواست ناموفق بود.", "error");

        button.disabled = false;
        button.textContent = "درخواست عضویت";
    }
});

// ======================================
// 9. Load My Classes
// ======================================

async function loadMyClasses() {
    myClassesContainer.innerHTML = "<p>در حال دریافت کلاس‌ها...</p>";

    try {
        const data = await invokeStudentFunction("my_classes");

        renderMyClasses(data.classes || []);

    } catch (error) {
        console.error("Load my classes error:", error);

        myClassesContainer.innerHTML = "";
        showMessage(error.message || "خطا در دریافت کلاس‌ها.", "error");
    }
}

function renderMyClasses(classes) {
    myClassesContainer.innerHTML = "";

    if (classes.length === 0) {
        myClassesContainer.innerHTML =
            "<p>هنوز عضو هیچ کلاسی نشده‌اید.</p>";
        return;
    }

    classes.forEach(item => {
        const card = document.createElement("div");

        card.className = "student-class-card";

        card.innerHTML = `
            <h3>${escapeHTML(item.title)}</h3>

            <p>
                معلم:
                ${escapeHTML(item.teacher_name)}
            </p>

            <p>
                ${escapeHTML(item.description || "توضیحی ثبت نشده است.")}
            </p>

            <span>عضویت تأیید شده</span>
        `;

        myClassesContainer.appendChild(card);
    });
}

// ======================================
// 10. Load My Requests
// ======================================

async function loadMyRequests() {
    myRequestsContainer.innerHTML =
        "<p>در حال دریافت درخواست‌ها...</p>";

    try {
        const data = await invokeStudentFunction("my_requests");

        renderMyRequests(data.requests || []);

    } catch (error) {
        console.error("Load my requests error:", error);

        myRequestsContainer.innerHTML = "";
        showMessage(error.message || "خطا در دریافت درخواست‌ها.", "error");
    }
}

function renderMyRequests(requests) {
    myRequestsContainer.innerHTML = "";

    if (requests.length === 0) {
        myRequestsContainer.innerHTML =
            "<p>هنوز درخواستی ثبت نکرده‌اید.</p>";
        return;
    }

    const statuses = {
        pending: "در انتظار بررسی",
        approved: "تأیید شده",
        rejected: "رد شده"
    };

    requests.forEach(item => {
        const card = document.createElement("div");

        card.className = "student-class-card";

        card.innerHTML = `
            <h3>${escapeHTML(item.class_title)}</h3>

            <p>
                معلم:
                ${escapeHTML(item.teacher_name)}
            </p>

            <p>
                وضعیت:
                ${escapeHTML(statuses[item.status] || item.status)}
            </p>
        `;

        myRequestsContainer.appendChild(card);
    });
}


// ======================================
// Load My Exams
// ======================================

async function loadMyExams() {
    examsContainer.innerHTML = "<p>در حال دریافت آزمون‌ها...</p>";

    try {
        const { data, error } = await supabase.functions.invoke(
            "student-exams",
            { body: {} }
        );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(data?.error || "دریافت آزمون‌ها ناموفق بود.");
        }

        renderMyExams(data.exams || []);

        if (examCount) {
            examCount.textContent = (data.exams || []).filter(
                exam => exam.status === "active"
            ).length;
        }

    } catch (error) {
        console.error("Load student exams error:", error);

        examsContainer.innerHTML = "";
        showMessage(error.message || "خطا در دریافت آزمون‌ها.", "error");
    }
}

// ======================================
// Format Exam Date
// ======================================

function formatExamDate(value) {
    if (!value) return "نامشخص";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "نامشخص";

    return new Intl.DateTimeFormat("fa-IR", {
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}

// ======================================
// Render My Exams
// ======================================

function renderMyExams(exams) {
    examsContainer.innerHTML = "";

    if (!Array.isArray(exams) || exams.length === 0) {
        examsContainer.innerHTML = `
            <p class="empty-message">
                در حال حاضر آزمونی برای کلاس‌های شما ثبت نشده است.
            </p>
        `;
        return;
    }

    const statusInfo = {
        waiting: {
            label: "هنوز شروع نشده",
            className: "exam-status-waiting"
        },
        active: {
            label: "در حال برگزاری",
            className: "exam-status-active"
        },
        finished: {
            label: "پایان‌یافته",
            className: "exam-status-finished"
        }
    };

    exams.forEach(exam => {
        const status = statusInfo[exam.status] || {
            label: "وضعیت نامشخص",
            className: "exam-status-unknown"
        };

        const card = document.createElement("article");

        card.className = "student-class-card student-exam-card";

        
card.innerHTML = `
    <h3>${escapeHTML(exam.title || "آزمون بدون عنوان")}</h3>

    <p>کلاس: ${escapeHTML(exam.class_title || "نامشخص")}</p>

    <p>درس: ${escapeHTML(exam.subject_title || "نامشخص")}</p>

    <p>شروع: ${escapeHTML(formatExamDate(exam.start_time))}</p>

    <p>پایان: ${escapeHTML(formatExamDate(exam.end_time))}</p>

    <p>
        مدت آزمون پس از ورود:
        ${escapeHTML(exam.duration_minutes)} دقیقه
    </p>

    <p class="${status.className}">
        وضعیت: ${status.label}
    </p>

    ${
        exam.status === "active"
            ? `
                <button
                    type="button"
                    class="enter-student-exam-button"
                    data-exam-id="${escapeHTML(exam.id)}"
                >
                    ورود به آزمون
                </button>
            `
            : exam.status === "waiting"
                ? `
                    <button type="button" disabled>
                        هنوز زمان آزمون نرسیده است
                    </button>
                `
                : `
                    <button type="button" disabled>
                        مهلت آزمون به پایان رسیده است
                    </button>
                `
    }
`;


        examsContainer.appendChild(card);
    });
}

examsContainer.addEventListener("click", event => {
    const button = event.target.closest(
        ".enter-student-exam-button"
    );

    if (!button) return;

    const examId = button.dataset.examId;

    if (!examId) {
        showMessage("شناسه آزمون معتبر نیست.", "error");
        return;
    }

    window.location.href =
        `./exams/exam.html?exam_id=${encodeURIComponent(examId)}`;
});


// ======================================
// 11. Logout
// ======================================

logoutButton.addEventListener("click", async () => {
    const confirmed = confirm("آیا می‌خواهید از حساب خود خارج شوید؟");

    if (!confirmed) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
        showMessage("خروج از حساب ناموفق بود.", "error");
        console.error(error);
        return;
    }

    window.location.replace("../portal/login.html");
});

// ======================================
// 12. Initialize
// ======================================

async function initializeDashboard() {
    const authenticated = await checkAuthentication();

    if (!authenticated) return;

    openSection("overview");

    await loadDashboard();
}

initializeDashboard();
