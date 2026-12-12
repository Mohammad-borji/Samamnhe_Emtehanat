
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// =====================================
// 1. Supabase Configuration
// =====================================

const SUPABASE_URL = "https://dsazusepsysmigukbztk.supabase.co";
const SUPABASE_KEY = "sb_publishable_gdZtIl9_hGCfQmI9NDJoFQ_z3H-F8gN";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// =====================================
// 2. DOM Elements
// =====================================

const navItems = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".content-section");
const pageTitle = document.getElementById("pageTitle");

const logoutButton = document.getElementById("logoutButton");

const teacherCount = document.getElementById("teacherCount");
const studentCount = document.getElementById("studentCount");
const activeCount = document.getElementById("activeCount");
const inactiveCount = document.getElementById("inactiveCount");

const teachersTableBody = document.getElementById("teachersTableBody");
const studentsTableBody = document.getElementById("studentsTableBody");
const usersTableBody = document.getElementById("usersTableBody");

const teacherSearch = document.getElementById("teacherSearch");
const studentSearch = document.getElementById("studentSearch");
const userSearch = document.getElementById("userSearch");

const createTeacherBox = document.getElementById("createTeacherBox");
const createTeacherForm = document.getElementById("createTeacherForm");

const showCreateTeacherButton = document.getElementById("showCreateTeacherButton");
const cancelCreateTeacherButton = document.getElementById("cancelCreateTeacherButton");

const createTeacherMessage = document.getElementById("createTeacherMessage");

// =====================================
// 3. State
// =====================================

let allUsers = [];
let currentUserId = null;

// =====================================
// 4. Helpers
// =====================================

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showMessage(element, message, success = false) {
    element.textContent = message;
    element.style.color = success ? "#16a34a" : "#dc2626";
}

function getFullName(user) {
    return `${user.first_name || ""} ${user.last_name || ""}`.trim() || "-";
}

function getRoleName(role) {
    const roles = {
        super_admin: "مدیر کل",
        teacher: "معلم",
        student: "دانش‌آموز"
    };

    return roles[role] || role || "-";
}

function getStatusHTML(isActive) {
    return isActive
        ? '<span class="status-active">فعال</span>'
        : '<span class="status-inactive">غیرفعال</span>';
}

function getToggleButton(user) {
    const nextStatus = !user.is_active;
    const label = nextStatus ? "فعال‌سازی" : "غیرفعال‌سازی";

    return `
        <button
            class="secondary-button toggle-user-button"
            data-user-id="${escapeHTML(user.id)}"
            data-active="${nextStatus}"
            style="padding:7px 12px;font-size:12px"
        >
            ${label}
        </button>
    `;
}

function getFilteredUsers(role, search = "") {
    const normalizedSearch = search.trim().toLowerCase();

    return allUsers.filter(user => {
        const matchesRole = !role || user.role === role;

        const searchableText = [
            user.first_name,
            user.last_name,
            user.username,
            user.phone
        ].join(" ").toLowerCase();

        const matchesSearch = searchableText.includes(normalizedSearch);

        return matchesRole && matchesSearch;
    });
}

// =====================================
// 5. Authentication Check
// =====================================

async function checkAuthentication() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.href = "index.html";
        return false;
    }

    currentUserId = data.session.user.id;

    return true;
}

// =====================================
// 6. Navigation
// =====================================

const sectionTitles = {
    overview: "نمای کلی",
    teachers: "مدیریت معلمان",
    students: "مدیریت دانش‌آموزان",
    users: "مدیریت کاربران"
};

navItems.forEach(button => {
    button.addEventListener("click", () => {
        const target = button.dataset.section;

        navItems.forEach(item => item.classList.remove("active"));
        button.classList.add("active");

        sections.forEach(section => {
            section.hidden = true;
        });

        const targetSection = document.getElementById(
            `${target}Section`
        );

        if (targetSection) {
            targetSection.hidden = false;
        }

        pageTitle.textContent = sectionTitles[target] || "داشبورد";
    });
});

// =====================================
// 7. Load Users From Supabase
// =====================================

async function loadUsers() {
    try {
        teachersTableBody.innerHTML =
            '<tr><td colspan="5">در حال دریافت اطلاعات...</td></tr>';

        studentsTableBody.innerHTML =
            '<tr><td colspan="6">در حال دریافت اطلاعات...</td></tr>';

        usersTableBody.innerHTML =
            '<tr><td colspan="5">در حال دریافت اطلاعات...</td></tr>';

        const { data, error } = await supabase.functions.invoke(
            "super-admin-users",
            {
                body: {
                    action: "list",
                    search: "",
                    role: ""
                }
            }
        );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(data?.error || "دریافت کاربران ناموفق بود.");
        }

        allUsers = data.users || [];

        renderDashboard();
        renderTeachers();
        renderStudents();
        renderAllUsers();

    } catch (error) {
        console.error("Load users error:", error);

        const message = "خطا در دریافت اطلاعات کاربران";

        teachersTableBody.innerHTML =
            `<tr><td colspan="5">${message}</td></tr>`;

        studentsTableBody.innerHTML =
            `<tr><td colspan="6">${message}</td></tr>`;

        usersTableBody.innerHTML =
            `<tr><td colspan="5">${message}</td></tr>`;
    }
}

// =====================================
// 8. Dashboard Statistics
// =====================================

function renderDashboard() {
    const teachers = allUsers.filter(user => user.role === "teacher");
    const students = allUsers.filter(user => user.role === "student");

    const activeUsers = allUsers.filter(user => user.is_active);
    const inactiveUsers = allUsers.filter(user => !user.is_active);

    teacherCount.textContent = teachers.length;
    studentCount.textContent = students.length;
    activeCount.textContent = activeUsers.length;
    inactiveCount.textContent = inactiveUsers.length;
}

// =====================================
// 9. Render Teachers
// =====================================

function renderTeachers() {
    const teachers = getFilteredUsers(
        "teacher",
        teacherSearch.value
    );

    if (!teachers.length) {
        teachersTableBody.innerHTML = `
            <tr>
                <td colspan="5">معلمی پیدا نشد.</td>
            </tr>
        `;
        return;
    }

    teachersTableBody.innerHTML = teachers.map(user => `
        <tr>
            <td>${escapeHTML(getFullName(user))}</td>
            <td>${escapeHTML(user.username)}</td>
            <td>-</td>
            <td>${getStatusHTML(user.is_active)}</td>
            <td>${getToggleButton(user)}</td>
        </tr>
    `).join("");
}

// =====================================
// 10. Render Students
// =====================================

function renderStudents() {
    const students = getFilteredUsers(
        "student",
        studentSearch.value
    );

    if (!students.length) {
        studentsTableBody.innerHTML = `
            <tr>
                <td colspan="6">دانش‌آموزی پیدا نشد.</td>
            </tr>
        `;
        return;
    }

    studentsTableBody.innerHTML = students.map(user => `
        <tr>
            <td>${escapeHTML(getFullName(user))}</td>
            <td>${escapeHTML(user.username)}</td>
            <td>-</td>
            <td>-</td>
            <td>${getStatusHTML(user.is_active)}</td>
            <td>${getToggleButton(user)}</td>
        </tr>
    `).join("");
}

// =====================================
// 11. Render All Users
// =====================================

function renderAllUsers() {
    const users = getFilteredUsers(
        null,
        userSearch.value
    );

    if (!users.length) {
        usersTableBody.innerHTML = `
            <tr>
                <td colspan="5">کاربری پیدا نشد.</td>
            </tr>
        `;
        return;
    }

    usersTableBody.innerHTML = users.map(user => `
        <tr>
            <td>${escapeHTML(getFullName(user))}</td>
            <td>${escapeHTML(user.username)}</td>
            <td>${escapeHTML(getRoleName(user.role))}</td>
            <td>${getStatusHTML(user.is_active)}</td>
            <td>${getToggleButton(user)}</td>
        </tr>
    `).join("");
}

// =====================================
// 12. Search
// =====================================

teacherSearch.addEventListener("input", renderTeachers);
studentSearch.addEventListener("input", renderStudents);
userSearch.addEventListener("input", renderAllUsers);

// =====================================
// 13. Create Teacher Form
// =====================================

showCreateTeacherButton.addEventListener("click", () => {
    createTeacherBox.hidden = false;
    createTeacherForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});

cancelCreateTeacherButton.addEventListener("click", () => {
    createTeacherBox.hidden = true;
    createTeacherForm.reset();
    createTeacherMessage.textContent = "";
});

createTeacherForm.addEventListener("submit", async event => {
    event.preventDefault();

    const submitButton = createTeacherForm.querySelector(
        'button[type="submit"]'
    );

    const teacherData = {
        action: "create_teacher",

        first_name: document.getElementById("teacherFirstName").value.trim(),
        last_name: document.getElementById("teacherLastName").value.trim(),
        username: document.getElementById("teacherUsername").value.trim(),
        password: document.getElementById("teacherPassword").value,
        phone: document.getElementById("teacherPhone").value.trim()
    };

    if (!/^[a-z0-9_]{3,30}$/i.test(teacherData.username)) {
        showMessage(
            createTeacherMessage,
            "نام کاربری باید ۳ تا ۳۰ کاراکتر و شامل حروف انگلیسی، عدد یا _ باشد."
        );
        return;
    }

    if (teacherData.password.length < 6) {
        showMessage(
            createTeacherMessage,
            "رمز عبور باید حداقل ۶ کاراکتر باشد."
        );
        return;
    }

    try {
        submitButton.disabled = true;
        submitButton.textContent = "در حال ایجاد حساب...";

        showMessage(createTeacherMessage, "در حال ارسال اطلاعات...", true);

        const { data, error } = await supabase.functions.invoke(
            "super-admin-users",
            {
                body: teacherData
            }
        );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(data?.error || "ایجاد حساب معلم ناموفق بود.");
        }

        const teacherCode = data.teacher?.teacher_code || "";

        showMessage(
            createTeacherMessage,
            `حساب معلم با موفقیت ایجاد شد. کد معلم: ${teacherCode}`,
            true
        );

        createTeacherForm.reset();

        await loadUsers();

    } catch (error) {
        console.error("Create teacher error:", error);

        showMessage(
            createTeacherMessage,
            error.message || "خطا در ایجاد حساب معلم"
        );

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "ایجاد حساب";
    }
});

// =====================================
// 14. Activate / Deactivate Users
// =====================================

document.addEventListener("click", async event => {
    const button = event.target.closest(".toggle-user-button");

    if (!button) return;

    const userId = button.dataset.userId;
    const nextStatus = button.dataset.active === "true";

    const actionText = nextStatus
        ? "فعال شود"
        : "غیرفعال شود";

    if (!confirm(`آیا مطمئن هستید این حساب ${actionText}؟`)) {
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "لطفاً صبر کنید...";

        const { data, error } = await supabase.functions.invoke(
            "super-admin-users",
            {
                body: {
                    action: "toggle",
                    user_id: userId,
                    is_active: nextStatus
                }
            }
        );

        if (error) {
            throw error;
        }

        if (!data || !data.success) {
            throw new Error(data?.error || "تغییر وضعیت حساب ناموفق بود.");
        }

        await loadUsers();

    } catch (error) {
        console.error("Toggle user error:", error);

        alert(error.message || "خطا در تغییر وضعیت حساب");

        await loadUsers();
    }
});

// =====================================
// 15. Logout
// =====================================

logoutButton.addEventListener("click", async () => {
    if (!confirm("آیا می‌خواهید از حساب خارج شوید؟")) {
        return;
    }

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error("Logout error:", error);
        alert("خروج از حساب با خطا مواجه شد.");
        return;
    }

    window.location.href = "index.html";
});

// =====================================
// 16. Start Dashboard
// =====================================

async function initDashboard() {
    const authenticated = await checkAuthentication();

    if (!authenticated) return;

    await loadUsers();
}

initDashboard();