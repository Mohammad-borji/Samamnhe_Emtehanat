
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
const requestsContainer =
    document.getElementById("requestsContainer");

const refreshRequestsButton =
    document.getElementById("refreshRequestsButton");

const createSubjectForm =
    document.getElementById("createSubjectForm");

const subjectTitle =
    document.getElementById("subjectTitle");

const subjectDescription =
    document.getElementById("subjectDescription");

const saveSubjectButton =
    document.getElementById("saveSubjectButton");

const cancelSubjectButton =
    document.getElementById("cancelSubjectButton");

const subjectsContainer =
    document.getElementById("subjectsContainer");

const navItems = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".content-section");

const pageTitle = document.getElementById("pageTitle");
const teacherName = document.getElementById("teacherName");

const logoutButton =
    document.getElementById("logoutButton");

const classCount =
    document.getElementById("classCount");

const studentCount =
    document.getElementById("studentCount");

const examCount =
    document.getElementById("examCount");

const pendingCount =
    document.getElementById("pendingCount");

// Class Form Elements

const createClassButton =
    document.getElementById("createClassButton");

const createClassForm =
    document.getElementById("createClassForm");

const classTitleInput =
    document.getElementById("classTitle");

const classDescriptionInput =
    document.getElementById("classDescription");

const saveClassButton =
    document.getElementById("saveClassButton");

const cancelClassButton =
    document.getElementById("cancelClassButton");

const classesContainer =
    document.getElementById("classesContainer");

// Other Buttons

const createSubjectButton =
    document.getElementById("createSubjectButton");

const createExamButton =
    document.getElementById("createExamButton");

// ======================================
// 3. Notification System
// ======================================

let messageTimer;

function showMessage(message) {
    let messageElement =
        document.getElementById("dashboardMessage");

    if (!messageElement) {
        messageElement = document.createElement("div");
        messageElement.id = "dashboardMessage";
        document.body.appendChild(messageElement);
    }

    messageElement.textContent = message;
    messageElement.classList.add("show");

    clearTimeout(messageTimer);

    messageTimer = setTimeout(() => {
        messageElement.classList.remove("show");
    }, 3500);
}

// ======================================
// 4. Authentication
// ======================================

async function checkAuthentication() {
    try {
        const {
            data: { session },
            error
        } = await supabase.auth.getSession();

        if (error) {
            throw error;
        }

        if (!session) {
            window.location.replace("../portal/login.html");
            return null;
        }

        return session;

    } catch (error) {
        console.error("Authentication error:", error);

        window.location.replace("../portal/login.html");

        return null;
    }
}

// ======================================
// 5. Sidebar Navigation
// ======================================

const sectionTitles = {
    overview: "داشبورد",
    classes: "کلاس‌های من",
    subjects: "مدیریت درس‌ها",
    requests: "درخواست‌های عضویت",
    exams: "مدیریت آزمون‌ها",
    results: "نتایج و تصحیح"
};


function openSection(sectionId) {

    const targetSection = document.getElementById(sectionId);

    if (!targetSection) return;

    // Hide all sections
    sections.forEach(section => {
        section.classList.remove("active");
    });

    // Remove active state from navigation
    navItems.forEach(item => {
        item.classList.remove("active");
    });

    // Show selected section
    targetSection.classList.add("active");

    // Activate selected navigation item
    const activeItem = document.querySelector(
        `.nav-item[data-section="${sectionId}"]`
    );

    if (activeItem) {
        activeItem.classList.add("active");
    }

    // Update page title
    pageTitle.textContent =
        sectionTitles[sectionId] || "پنل معلم";

    // Load enrollment requests
    if (sectionId === "requests") {
        loadEnrollmentRequests();
    }

    // Load exams
    if (sectionId === "exams") {
        loadTeacherExams();
    }
    if (sectionId === "results") {
    loadResultsExamOptions();
}

}


navItems.forEach(item => {
    item.addEventListener("click", () => {
        openSection(item.dataset.section);
    });
});

// ======================================
// 6. Load Dashboard Data
// ======================================

async function loadDashboard() {
    try {
        const session = await checkAuthentication();

        if (!session) return false;

        teacherName.textContent = "در حال بارگذاری...";

        const { data, error } = await supabase.functions.invoke(
            "teacher-dashboard",
            {
                method: "POST"
            }
        );

        if (error) {
            const details = error.context
                ? await error.context.json().catch(() => null)
                : null;

            console.error("Dashboard server response:", details);

            throw new Error(
                details?.error ||
                error.message ||
                "خطا در دریافت اطلاعات داشبورد"
            );
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "پاسخ سرور معتبر نیست."
            );
        }

        // Teacher Information

        teacherName.textContent =
            data.teacher.full_name ||
            data.teacher.username ||
            "معلم";

        // Statistics

        classCount.textContent =
            data.stats.class_count ?? 0;

        studentCount.textContent =
            data.stats.student_count ?? 0;

        examCount.textContent =
            data.stats.exam_count ?? 0;

        pendingCount.textContent =
            data.stats.pending_grading_count ?? 0;

        // Store Data

        window.teacherDashboardData = data;

        // Render Classes

        renderClasses(data.classes || []);
        renderSubjects(data.subjects || []);
        

        console.log("Dashboard loaded:", data);

        return true;

    } catch (error) {
        console.error("Load dashboard error:", error);

        showMessage(
            error.message || "خطا در دریافت اطلاعات داشبورد."
        );

        return false;
    }
}

// ======================================
// 7. Render Classes
// ======================================

function renderClasses(classes) {
    classesContainer.replaceChildren();

    if (!classes.length) {
        const empty = document.createElement("p");

        empty.className = "empty-message";
        empty.textContent = "هنوز کلاسی ایجاد نکرده‌اید.";

        classesContainer.appendChild(empty);

        return;
    }

    const grid = document.createElement("div");

    grid.className = "classes-grid";

    classes.forEach(classItem => {
        const card = document.createElement("article");

        card.className = "class-card";

        const title = document.createElement("h3");

        title.textContent = classItem.title;

        const description = document.createElement("p");

        description.textContent =
            classItem.description || "بدون توضیحات";

        const footer = document.createElement("div");

        footer.className = "class-card-footer";

        const status = document.createElement("span");

        status.className = classItem.is_active
            ? "class-status"
            : "class-status inactive";

        status.textContent = classItem.is_active
            ? "فعال"
            : "غیرفعال";

        const date = document.createElement("span");

        date.className = "class-date";

        date.textContent = classItem.created_at
            ? new Date(classItem.created_at)
                .toLocaleDateString("fa-IR")
            : "";

        footer.append(status, date);

        card.append(title, description, footer);

        grid.appendChild(card);
    });

    classesContainer.appendChild(grid);
}

// ======================================
// 8. Create Class Form
// ======================================

// Show Form

createClassButton.addEventListener("click", () => {
    createClassForm.hidden = false;

    classTitleInput.focus();
});

// Hide Form

cancelClassButton.addEventListener("click", () => {
    createClassForm.reset();

    createClassForm.hidden = true;
});

// Submit Form

createClassForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = classTitleInput.value.trim();

    const description =
        classDescriptionInput.value.trim();

    if (!title) {
        showMessage("عنوان کلاس را وارد کن.");

        classTitleInput.focus();

        return;
    }

    saveClassButton.disabled = true;

    saveClassButton.textContent = "در حال ذخیره...";

    try {
        const { data, error } = await supabase.functions.invoke(
            "teacher-create-class",
            {
                method: "POST",
                body: {
                    title,
                    description
                }
            }
        );

        if (error) {
            const details = error.context
                ? await error.context.json().catch(() => null)
                : null;

            console.error("Create class response:", details);

            throw new Error(
                details?.error ||
                error.message ||
                "خطا در ایجاد کلاس"
            );
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "ایجاد کلاس ناموفق بود."
            );
        }

        showMessage("کلاس با موفقیت ایجاد شد.");

        createClassForm.reset();

        createClassForm.hidden = true;

        // Reload Dashboard Data

        await loadDashboard();

        // Open Classes Section

        openSection("classes");

    } catch (error) {
        console.error("Create class error:", error);

        showMessage(
            error.message || "خطا در ایجاد کلاس."
        );

    } finally {
        saveClassButton.disabled = false;

        saveClassButton.textContent = "ذخیره کلاس";
    }
});

// ======================================
// 9. Logout
// ======================================

logoutButton.addEventListener("click", async () => {
    const confirmed = confirm(
        "آیا از خروج از حساب مطمئن هستید؟"
    );

    if (!confirmed) return;

    logoutButton.disabled = true;

    logoutButton.textContent = "در حال خروج...";

    try {
        const { error } = await supabase.auth.signOut();

        if (error) {
            throw error;
        }

        window.location.replace("../portal/login.html");

    } catch (error) {
        console.error("Logout error:", error);

        showMessage("خروج از حساب با خطا مواجه شد.");

        logoutButton.disabled = false;

        logoutButton.textContent = "خروج از حساب";
    }
});

// ======================================
// 10. Temporary Actions
// ======================================

// ======================================
// Subjects Management
// ======================================

function renderSubjects(subjects) {
    if (!subjectsContainer) return;

    subjectsContainer.innerHTML = "";

    if (!subjects.length) {
        subjectsContainer.innerHTML = `
            <p class="empty-message">
                هنوز درسی ایجاد نکرده‌اید.
            </p>
        `;
        return;
    }

    const grid = document.createElement("div");
    grid.className = "classes-grid";

    subjects.forEach(subject => {
        const card = document.createElement("div");
        card.className = "class-card";

        const title = document.createElement("h3");
        title.textContent = subject.title;

        const description = document.createElement("p");
        description.textContent =
            subject.description || "بدون توضیحات";

        const date = document.createElement("small");
        date.textContent = subject.created_at
            ? new Date(subject.created_at).toLocaleDateString("fa-IR")
            : "";

        card.append(title, description, date);
        grid.appendChild(card);
    });

    subjectsContainer.appendChild(grid);
}


// Open form
if (createSubjectButton) {
    createSubjectButton.addEventListener("click", () => {
        createSubjectForm.hidden = false;
        subjectTitle.focus();
    });
}


// Close form
if (cancelSubjectButton) {
    cancelSubjectButton.addEventListener("click", () => {
        createSubjectForm.reset();
        createSubjectForm.hidden = true;
    });
}


// Create subject
if (createSubjectForm) {
    createSubjectForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const title = subjectTitle.value.trim();
        const description = subjectDescription.value.trim();

        if (!title) {
            showMessage("عنوان درس را وارد کنید.", "error");
            return;
        }

        saveSubjectButton.disabled = true;
        saveSubjectButton.textContent = "در حال ذخیره...";

        try {
            const { data, error } =
                await supabase.functions.invoke(
                    "teacher-create-subject",
                    {
                        body: {
                            title,
                            description
                        }
                    }
                );

            if (error) throw error;

            if (!data?.success) {
                throw new Error(
                    data?.error || "ایجاد درس ناموفق بود."
                );
            }

            showMessage("درس با موفقیت ایجاد شد.", "success");

            createSubjectForm.reset();
            createSubjectForm.hidden = true;

            await loadDashboard();

           openSection("subjects");

        } catch (error) {
            console.error("Create subject error:", error);

            showMessage(
                error.message || "خطا در ایجاد درس",
                "error"
            );

        } finally {
            saveSubjectButton.disabled = false;
            saveSubjectButton.textContent = "ذخیره درس";
        }
    });
}



// ======================================
// Enrollment Requests
// ======================================

async function loadEnrollmentRequests() {
    if (!requestsContainer) return;

    requestsContainer.innerHTML = `
        <p class="empty-message">در حال دریافت درخواست‌ها...</p>
    `;

    try {
        const { data, error } = await supabase.functions.invoke(
            "teacher-enrollment-requests",
            {
                body: {
                    action: "list"
                }
            }
        );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(data?.error || "دریافت درخواست‌ها ناموفق بود.");
        }

        renderEnrollmentRequests(data.requests || []);

    } catch (error) {
        console.error("Load requests error:", error);

        requestsContainer.innerHTML = `
            <p class="empty-message">
                دریافت درخواست‌ها با خطا مواجه شد.
            </p>
        `;
    }
}


function renderEnrollmentRequests(requests) {
    requestsContainer.innerHTML = "";

    const pendingRequests = requests.filter(
        request => request.status === "pending"
    );

    if (pendingRequests.length === 0) {
        requestsContainer.innerHTML = `
            <p class="empty-message">
                درخواست عضویت جدیدی وجود ندارد.
            </p>
        `;
        return;
    }

    const grid = document.createElement("div");
    grid.className = "classes-grid";

    pendingRequests.forEach(request => {
        const card = document.createElement("div");
        card.className = "class-card";

        const student = request.student || {};

        const name = document.createElement("h3");
        name.textContent =
            `${student.first_name || ""} ${student.last_name || ""}`.trim()
            || "دانش‌آموز";

        const classTitle = document.createElement("p");
        classTitle.textContent =
            `کلاس: ${request.class_title || "نامشخص"}`;

        const username = document.createElement("p");
        username.textContent =
            `نام کاربری: ${student.username || "نامشخص"}`;

        const grade = document.createElement("p");
        grade.textContent =
            `پایه: ${student.grade || "نامشخص"}`;

        const actions = document.createElement("div");
        actions.className = "form-actions";

        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.textContent = "تأیید";

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.textContent = "رد درخواست";

        approveButton.addEventListener("click", () => {
            reviewEnrollmentRequest(request.id, "approved");
        });

        rejectButton.addEventListener("click", () => {
            reviewEnrollmentRequest(request.id, "rejected");
        });

        actions.append(approveButton, rejectButton);

        card.append(name, classTitle, username, grade, actions);

        grid.appendChild(card);
    });

    requestsContainer.appendChild(grid);
}


async function reviewEnrollmentRequest(requestId, decision) {
    const confirmation = decision === "approved"
        ? "آیا از تأیید عضویت این دانش‌آموز مطمئن هستید؟"
        : "آیا از رد درخواست این دانش‌آموز مطمئن هستید؟";

    if (!confirm(confirmation)) return;

    try {
        const { data, error } = await supabase.functions.invoke(
            "teacher-enrollment-requests",
            {
                body: {
                    action: "review",
                    request_id: requestId,
                    decision
                }
            }
        );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(data?.error || "بررسی درخواست ناموفق بود.");
        }

        showMessage(data.message, "success");

        await loadEnrollmentRequests();
        await loadDashboard();

    } catch (error) {
        console.error("Review request error:", error);

        showMessage(
            error.message || "خطا در بررسی درخواست",
            "error"
        );
    }
}


// Refresh requests
if (refreshRequestsButton) {
    refreshRequestsButton.addEventListener(
        "click",
        loadEnrollmentRequests
    );
}



// ======================================
// TEACHER EXAM MANAGEMENT
// ======================================

//const createExamButton = document.getElementById("createExamButton");
const createExamFormContainer = document.getElementById("createExamFormContainer");
const createExamForm = document.getElementById("createExamForm");

const cancelExamButton = document.getElementById("cancelExamButton");
const saveExamButton = document.getElementById("saveExamButton");

const examTitleInput = document.getElementById("examTitle");
const examClassSelect = document.getElementById("examClass");
const examSubjectSelect = document.getElementById("examSubject");
const examStartTimeInput = document.getElementById("examStartTime");
const examEndTimeInput = document.getElementById("examEndTime");
const examDurationInput = document.getElementById("examDuration");

const teacherExamsContainer = document.getElementById("examsContainer");


// ======================================
// EXAM QUESTIONS ELEMENTS
// ======================================

const examsListView = document.getElementById("examsListView");
const examQuestionsView = document.getElementById("examQuestionsView");

const backToExamsButton = document.getElementById("backToExamsButton");
const selectedExamTitle = document.getElementById("selectedExamTitle");

const createQuestionButton = document.getElementById("createQuestionButton");
const createQuestionFormContainer = document.getElementById("createQuestionFormContainer");
const createQuestionForm = document.getElementById("createQuestionForm");

const cancelQuestionButton = document.getElementById("cancelQuestionButton");
const saveQuestionButton = document.getElementById("saveQuestionButton");

const questionType = document.getElementById("questionType");
const questionText = document.getElementById("questionText");
const questionScore = document.getElementById("questionScore");
const referenceAnswer = document.getElementById("referenceAnswer");
const gradingCriteria = document.getElementById("gradingCriteria");

const questionOptionsSection = document.getElementById("questionOptionsSection");
const questionOptionsContainer = document.getElementById("questionOptionsContainer");
const questionsContainer = document.getElementById("questionsContainer");
const addQuestionOptionButton = document.getElementById("addQuestionOptionButton");

let selectedExamId = null;
let selectedExam = null;
let editingQuestionId = null;


// ======================================
// 1. Open Form
// ======================================

if (createExamButton) {
    createExamButton.addEventListener("click", () => {
        createExamFormContainer.hidden = false;
        createExamButton.hidden = true;

        loadExamFormOptions();
    });
}

// ======================================
// 2. Close Form
// ======================================

if (cancelExamButton) {
    cancelExamButton.addEventListener("click", () => {
        createExamForm.reset();
        createExamFormContainer.hidden = true;
        createExamButton.hidden = false;
    });
}

// ======================================
// 3. Load Classes & Subjects
// ======================================

function loadExamFormOptions() {

    const dashboardData = window.teacherDashboardData;

    if (!dashboardData) {
        showMessage("اطلاعات پنل استاد هنوز بارگذاری نشده است.");
        return;
    }

    const classes = dashboardData.classes || [];
    const subjects = dashboardData.subjects || [];

    examClassSelect.innerHTML =
        '<option value="">انتخاب کلاس</option>';

    examSubjectSelect.innerHTML =
        '<option value="">انتخاب درس</option>';

    classes.forEach(item => {

        const option = document.createElement("option");

        option.value = item.id;
        option.textContent = item.title;

        examClassSelect.appendChild(option);
    });

    subjects.forEach(item => {

        const option = document.createElement("option");

        option.value = item.id;
        option.textContent = item.title;

        examSubjectSelect.appendChild(option);
    });

    if (classes.length === 0) {
        showMessage("ابتدا باید حداقل یک کلاس ایجاد کنید.");
    }

    if (subjects.length === 0) {
        showMessage("ابتدا باید حداقل یک درس ایجاد کنید.");
    }
}

// ======================================
// 4. Submit Exam
// ======================================

if (createExamForm) {

    createExamForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const title = examTitleInput.value.trim();
        const class_id = examClassSelect.value;
        const subject_id = examSubjectSelect.value;

        const start_time = new Date(
            examStartTimeInput.value
        ).toISOString();

        const end_time = new Date(
            examEndTimeInput.value
        ).toISOString();

        const duration_minutes = Number(
            examDurationInput.value
        );

        if (!title || !class_id || !subject_id) {
            showMessage("لطفاً تمام اطلاعات آزمون را وارد کنید.");
            return;
        }

        if (
            !examStartTimeInput.value ||
            !examEndTimeInput.value
        ) {
            showMessage("تاریخ شروع و پایان را مشخص کنید.");
            return;
        }

        if (
            new Date(end_time) <= new Date(start_time)
        ) {
            showMessage("تاریخ پایان باید بعد از تاریخ شروع باشد.");
            return;
        }

        if (
            !Number.isInteger(duration_minutes) ||
            duration_minutes < 1 ||
            duration_minutes > 1440
        ) {
            showMessage("مدت آزمون باید بین ۱ تا ۱۴۴۰ دقیقه باشد.");
            return;
        }

        try {

            saveExamButton.disabled = true;
            saveExamButton.textContent = "در حال ثبت...";

            const { data, error } = await supabase.functions.invoke(
                "teacher-create-exam",
                {
                    body: {
                        title,
                        class_id,
                        subject_id,
                        start_time,
                        end_time,
                        duration_minutes
                    }
                }
            );

            if (error) {
                throw error;
            }

            if (!data || !data.success) {
                throw new Error(
                    data?.error || "ثبت آزمون ناموفق بود."
                );
            }

            showMessage("آزمون با موفقیت ایجاد شد.");

            createExamForm.reset();

            createExamFormContainer.hidden = true;
            createExamButton.hidden = false;

            await loadTeacherExams();

        } catch (error) {

            console.error("Create exam error:", error);

            showMessage(
                error.message || "خطا در ایجاد آزمون."
            );

        } finally {

            saveExamButton.disabled = false;
            saveExamButton.textContent = "ثبت آزمون";

        }

    });

}

// ======================================
// 11. Initialize Dashboard
// ======================================

async function initializeDashboard() {
    openSection("overview");

    await loadDashboard();
}

initializeDashboard();



// ======================================
// LOAD TEACHER EXAMS
// ======================================

async function loadTeacherExams() {

    if (!teacherExamsContainer) return;

    teacherExamsContainer.innerHTML = `
        <p class="empty-message">در حال دریافت آزمون‌ها...</p>
    `;

    try {

        const { data, error } = await supabase.functions.invoke(
            "teacher-exams-list",
            {
                body: {}
            }
        );

        if (error) throw error;

        if (!data || !data.success) {
            throw new Error(
                data?.error || "دریافت آزمون‌ها ناموفق بود."
            );
        }

        const exams = data.exams || [];

        if (exams.length === 0) {
            teacherExamsContainer.innerHTML = `
                <p class="empty-message">
                    هنوز آزمونی ایجاد نکرده‌اید.
                </p>
            `;
            return;
        }

        teacherExamsContainer.innerHTML = "";

        exams.forEach(exam => {

            const card = document.createElement("div");
            card.className = "exam-card";

            const startDate = new Date(
                exam.start_time
            ).toLocaleString("fa-IR");

            const endDate = new Date(
                exam.end_time
            ).toLocaleString("fa-IR");

            const status = exam.is_active
                ? "فعال"
                : "غیرفعال";

            card.innerHTML = `
                <div class="exam-card-header">
                    <h3></h3>
                    <span class="exam-status"></span>
                </div>

                <p>
                    کلاس:
                    <strong class="exam-class"></strong>
                </p>

                <p>
                    درس:
                    <strong class="exam-subject"></strong>
                </p>

                <p>
                    شروع:
                    <span class="exam-start"></span>
                </p>

                <p>
                    پایان:
                    <span class="exam-end"></span>
                </p>

                <p>
                    مدت آزمون:
                    <strong class="exam-duration"></strong>
                    دقیقه
                </p>
            `;

            card.querySelector("h3").textContent = exam.title;
            card.querySelector(".exam-status").textContent = status;
            card.querySelector(".exam-class").textContent =
                exam.classes?.title || "نامشخص";
            card.querySelector(".exam-subject").textContent =
                exam.subjects?.title || "نامشخص";
            card.querySelector(".exam-start").textContent = startDate;
            card.querySelector(".exam-end").textContent = endDate;
            card.querySelector(".exam-duration").textContent =
                exam.duration_minutes;

            

// دکمه فعال‌سازی / غیرفعال‌سازی آزمون
const toggleExamButton = document.createElement("button");

toggleExamButton.type = "button";
toggleExamButton.textContent = exam.is_active
    ? "غیرفعال کردن آزمون"
    : "فعال‌سازی آزمون";

toggleExamButton.addEventListener("click", () => {
    toggleExamStatus(exam);
});

// دکمه مدیریت سؤالات
const manageQuestionsButton = document.createElement("button");

manageQuestionsButton.type = "button";
manageQuestionsButton.textContent = "مدیریت سؤالات";

manageQuestionsButton.addEventListener("click", () => {
    openExamQuestions(exam);
});

card.append(toggleExamButton, manageQuestionsButton);

teacherExamsContainer.appendChild(card);


        });

    } catch (error) {

        console.error("Load teacher exams error:", error);

        teacherExamsContainer.innerHTML = `
            <p class="empty-message">
                خطا در دریافت آزمون‌ها:
                ${error.message}
            </p>
        `;

    }
}




async function toggleExamStatus(exam) {

    const nextStatus = !exam.is_active;

    const confirmMessage = nextStatus
        ? "آیا از فعال‌سازی این آزمون مطمئن هستید؟"
        : "آیا از غیرفعال‌سازی این آزمون مطمئن هستید؟";

    if (!confirm(confirmMessage)) return;

    try {

        const { data, error } = await supabase.functions.invoke(
            "teacher-toggle-exam",
            {
                body: {
                    exam_id: exam.id,
                    is_active: nextStatus
                }
            }
        );

        if (error) {
            let errorMessage = error.message;

            if (error.context?.json) {
                try {
                    const details = await error.context.json();
                    errorMessage = details.error || errorMessage;
                } catch {
                    // استفاده از پیام اصلی خطا
                }
            }

            throw new Error(errorMessage);
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "تغییر وضعیت آزمون ناموفق بود."
            );
        }

        showMessage(data.message);

        // دریافت مجدد اطلاعات آزمون‌ها
        await loadTeacherExams();

    } catch (error) {

        console.error("Toggle exam status error:", error);

        showMessage(
            error.message || "خطا در تغییر وضعیت آزمون."
        );
    }
}


// ======================================
// EXAM QUESTIONS MANAGEMENT
// ======================================

// ورود به صفحه مدیریت سؤالات
async function openExamQuestions(exam) {

    selectedExam = exam;
    selectedExamId = exam.id;

    selectedExamTitle.textContent =
        `مدیریت سؤالات: ${exam.title}`;

    examsListView.hidden = true;
    examQuestionsView.hidden = false;

    createQuestionFormContainer.hidden = true;

    await loadExamQuestions();
}


// بازگشت به لیست آزمون‌ها
backToExamsButton.addEventListener("click", () => {

    examQuestionsView.hidden = true;
    examsListView.hidden = false;

    selectedExamId = null;
    selectedExam = null;
});


// دریافت سؤالات از سرور
async function loadExamQuestions() {

    if (!selectedExamId) return;

    questionsContainer.innerHTML =
        '<p class="empty-message">در حال دریافت سؤالات...</p>';

    try {

        const { data, error } = await supabase.functions.invoke(
            "teacher-exam-questions",
            {
                body: {
                    action: "list",
                    exam_id: selectedExamId
                }
            }
        );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(
                data?.error || "دریافت سؤالات ناموفق بود."
            );
        }

        renderExamQuestions(data.questions || []);

    } catch (error) {

        console.error("Load questions error:", error);

        questionsContainer.innerHTML = `
            <p class="empty-message">
                خطا در دریافت سؤالات: ${error.message}
            </p>
        `;
    }
}


// نمایش سؤالات
function renderExamQuestions(questions) {

    questionsContainer.innerHTML = "";

    if (!questions.length) {
        questionsContainer.innerHTML = `
            <p class="empty-message">
                هنوز سؤالی برای این آزمون ثبت نشده است.
            </p>
        `;
        return;
    }

    questions.forEach((question, index) => {

        const card = document.createElement("article");
        card.className = "exam-card";

        const title = document.createElement("h3");
        title.textContent = `سؤال ${index + 1}`;

        const text = document.createElement("p");
        text.textContent = question.question_text;

        const type = document.createElement("p");

        const typeNames = {
            essay: "تشریحی",
            multiple_choice: "چهارگزینه‌ای",
            true_false: "درست / نادرست"
        };

        type.textContent =
            `نوع سؤال: ${typeNames[question.question_type] || question.question_type}`;

        const score = document.createElement("p");
        score.textContent = `نمره: ${question.score}`;

        card.append(title, text, type, score);

        if (question.question_options?.length) {

            const optionsList = document.createElement("div");

            question.question_options.forEach(option => {

                const optionElement = document.createElement("p");

                optionElement.textContent =
                    `${option.is_correct ? "✓ " : ""}${option.option_text}`;

                optionsList.appendChild(optionElement);
            });

            card.appendChild(optionsList);
        }

        // دکمه‌های مدیریت سؤال
        const actions = document.createElement("div");
        actions.className = "form-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "ویرایش";

        editButton.addEventListener("click", () => {
            openQuestionForEdit(question);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "حذف";

        deleteButton.addEventListener("click", () => {
            deleteExamQuestion(question.id);
        });

        actions.append(editButton, deleteButton);
        card.appendChild(actions);

        questionsContainer.appendChild(card);
    });
}


// آماده‌سازی فرم برای سؤال جدید
function resetQuestionForm() {

    editingQuestionId = null;

    createQuestionForm.reset();

    questionOptionsContainer.innerHTML = "";

    updateQuestionTypeFields();

    saveQuestionButton.textContent = "ذخیره سؤال";
}


// باز کردن فرم ایجاد سؤال
createQuestionButton.addEventListener("click", () => {

    resetQuestionForm();

    createQuestionFormContainer.hidden = false;

    questionText.focus();
});


// باز کردن فرم ویرایش سؤال
function openQuestionForEdit(question) {

    editingQuestionId = question.id;

    createQuestionForm.reset();

    questionOptionsContainer.innerHTML = "";

    questionType.value = question.question_type;
    questionText.value = question.question_text || "";
    questionScore.value = question.score ?? "";
    referenceAnswer.value = question.reference_answer || "";
    gradingCriteria.value = question.grading_criteria || "";

    updateQuestionTypeFields();

    const options = question.question_options || [];

    if (question.question_type === "multiple_choice") {

        questionOptionsContainer.innerHTML = "";

        options.forEach(option => {
            addOptionRow(option.option_text, option.is_correct);
        });

    } else if (question.question_type === "true_false") {

        const rows = [
            ...questionOptionsContainer.querySelectorAll(".question-option-row")
        ];

        rows.forEach(row => {

            const optionInput = row.querySelector('input[type="text"]');

            const correctInput = row.querySelector('input[type="radio"]');

            const matchingOption = options.find(
                option => option.option_text === optionInput.value
            );

            correctInput.checked = Boolean(matchingOption?.is_correct);
        });
    }

    saveQuestionButton.textContent = "ذخیره تغییرات";

    createQuestionFormContainer.hidden = false;

    questionText.focus();
}




// بستن فرم
cancelQuestionButton.addEventListener("click", () => {

    resetQuestionForm();

    createQuestionFormContainer.hidden = true;
});


// تغییر نوع سؤال
questionType.addEventListener("change", updateQuestionTypeFields);


function updateQuestionTypeFields() {

    const type = questionType.value;

    questionOptionsContainer.innerHTML = "";

    if (type === "essay") {

        questionOptionsSection.hidden = true;
        return;
    }

    questionOptionsSection.hidden = false;

    if (type === "true_false") {

        addOptionRow("درست", false, true);
        addOptionRow("نادرست", false, true);

        addQuestionOptionButton.hidden = true;

    } else {

        addQuestionOptionButton.hidden = false;

        addOptionRow();
        addOptionRow();
    }
}


// افزودن گزینه جدید
function addOptionRow(text = "", isCorrect = false, fixed = false) {

    const row = document.createElement("div");
    row.className = "question-option-row";

    const optionInput = document.createElement("input");

    optionInput.type = "text";
    optionInput.placeholder = "متن گزینه";
    optionInput.value = text;
    optionInput.required = true;
    optionInput.disabled = fixed;

    const correctLabel = document.createElement("label");

    const correctInput = document.createElement("input");

    correctInput.type = "radio";
    correctInput.name = "correctQuestionOption";
    correctInput.checked = isCorrect;

    correctLabel.append(
        correctInput,
        document.createTextNode(" پاسخ صحیح")
    );

    row.append(optionInput, correctLabel);

    if (!fixed) {

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.textContent = "حذف";

        removeButton.addEventListener("click", () => {
            row.remove();
        });

        row.appendChild(removeButton);
    }

    questionOptionsContainer.appendChild(row);
}


// دکمه افزودن گزینه
addQuestionOptionButton.addEventListener("click", () => {

    const count =
        questionOptionsContainer.querySelectorAll(".question-option-row").length;

    if (count >= 10) {
        showMessage("حداکثر ۱۰ گزینه مجاز است.");
        return;
    }

    addOptionRow();
});


// ذخیره سؤال
createQuestionForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!selectedExamId) {
        showMessage("آزمونی انتخاب نشده است.");
        return;
    }

    const type = questionType.value;

    const question = {
        question_text: questionText.value.trim(),
        question_type: type,
        score: Number(questionScore.value),
        reference_answer: referenceAnswer.value.trim(),
        grading_criteria: gradingCriteria.value.trim()
    };

    if (
        !question.question_text ||
        !Number.isFinite(question.score) ||
        question.score <= 0
    ) {
        showMessage("متن سؤال و نمره معتبر وارد کنید.");
        return;
    }

    let options = [];

    if (type !== "essay") {

        const rows = [
            ...questionOptionsContainer.querySelectorAll(".question-option-row")
        ];

        options = rows.map(row => ({
            option_text: row.querySelector('input[type="text"]').value.trim(),
            is_correct: row.querySelector('input[type="radio"]').checked
        }));

        if (options.some(option => !option.option_text)) {
            showMessage("متن تمام گزینه‌ها را وارد کنید.");
            return;
        }

        if (options.length < 2 || options.length > 10) {
            showMessage("تعداد گزینه‌ها باید بین ۲ تا ۱۰ باشد.");
            return;
        }

        if (options.filter(option => option.is_correct).length !== 1) {
            showMessage("باید دقیقاً یک پاسخ صحیح مشخص کنید.");
            return;
        }
    }

    const isEditing = Boolean(editingQuestionId);

    try {

        saveQuestionButton.disabled = true;

        saveQuestionButton.textContent = isEditing
            ? "در حال ویرایش..."
            : "در حال ذخیره...";

        const requestBody = {
            action: isEditing ? "update" : "create",
            exam_id: selectedExamId,
            ...question,
            options
        };

        if (isEditing) {
            requestBody.question_id = editingQuestionId;
        }

        const { data, error } = await supabase.functions.invoke(
            "teacher-exam-questions",
            {
                body: requestBody
            }
        );

        if (error) {

            let details = null;

            if (error.context) {
                details = await error.context.json().catch(() => null);
            }

            throw new Error(details?.error || error.message);
        }

        if (!data?.success) {
            throw new Error(data?.error || "ذخیره سؤال ناموفق بود.");
        }

        showMessage(
            isEditing
                ? "تغییرات سؤال با موفقیت ذخیره شد."
                : "سؤال با موفقیت ثبت شد."
        );

        resetQuestionForm();

        createQuestionFormContainer.hidden = true;

        await loadExamQuestions();

    } catch (error) {

        console.error("Save question error:", error);

        showMessage(error.message || "خطا در ذخیره سؤال.");

    } finally {

        saveQuestionButton.disabled = false;

        saveQuestionButton.textContent = editingQuestionId
            ? "ذخیره تغییرات"
            : "ذخیره سؤال";
    }
});


// حذف سؤال
async function deleteExamQuestion(questionId) {

    const confirmed = confirm(
        "آیا از حذف این سؤال مطمئن هستید؟ این عملیات قابل بازگشت نیست."
    );

    if (!confirmed) return;

    try {

        const { data, error } = await supabase.functions.invoke(
            "teacher-exam-questions",
            {
                body: {
                    action: "delete",
                    exam_id: selectedExamId,
                    question_id: questionId
                }
            }
        );

        if (error) {

            let details = null;

            if (error.context) {
                details = await error.context.json().catch(() => null);
            }

            throw new Error(details?.error || error.message);
        }

        if (!data?.success) {
            throw new Error(data?.error || "حذف سؤال ناموفق بود.");
        }

        showMessage("سؤال با موفقیت حذف شد.");

        await loadExamQuestions();

    } catch (error) {

        console.error("Delete question error:", error);

        showMessage(error.message || "خطا در حذف سؤال.");
    }
}



async function testExamResults(examId) {
    try {
        const { data, error } =
            await supabase.functions.invoke(
                "teacher-exam-results",
                {
                    body: {
                        exam_id: examId
                    }
                }
            );

        if (error) {
            console.error("Function error:", error);
            throw error;
        }

        console.log("Exam results:", data);

        if (!data?.success) {
            throw new Error(data?.error);
        }

        console.log("Statistics:", data.statistics);
        console.log("Students:", data.students);

    } catch (error) {
        console.error("Test failed:", error);
    }
}


// ======================================
// TEACHER EXAM RESULTS
// ======================================

const resultsExamSelect =
    document.getElementById("resultsExamSelect");

const loadExamResultsButton =
    document.getElementById("loadExamResultsButton");

const resultsStatistics =
    document.getElementById("resultsStatistics");

const resultsContainer =
    document.getElementById("resultsContainer");


// ======================================
// AI GRADING CONTROLS
// ======================================

let gradingRunActive = false;
let gradingPauseRequested = false;
let gradingStopRequested = false;

let gradingProcessedCount = 0;

const gradingControls = document.createElement("div");

gradingControls.id = "gradingControls";

gradingControls.innerHTML = `
    <div class="class-card" style="margin: 20px 0; padding: 20px;">

        <h3>تصحیح هوشمند آزمون</h3>

        <p id="gradingStatus">
            برای شروع، یک آزمون انتخاب کنید.
        </p>

        <p id="gradingProgress">
            تعداد تصحیح‌شده: ۰
        </p>

        <div style="display:flex; gap:10px; flex-wrap:wrap;">

            <button
                type="button"
                id="startAIGradingButton"
            >
                شروع تصحیح هوشمند
            </button>

            <button
                type="button"
                id="pauseAIGradingButton"
                disabled
            >
                توقف موقت
            </button>

            <button
                type="button"
                id="stopAIGradingButton"
                disabled
            >
                توقف کامل
            </button>

            <button
                type="button"
                id="publishResultsButton"
                class="btn-primary"
                style="margin-right:auto; background:#15803d;"
            >
                انتشار نتایج تأییدشده برای دانشجویان
            </button>

        </div>

    </div>
`;

if (resultsStatistics) {
    resultsStatistics.insertAdjacentElement(
        "afterend",
        gradingControls
    );
}

const gradingStatus =
    document.getElementById("gradingStatus");

const gradingProgress =
    document.getElementById("gradingProgress");

const startAIGradingButton =
    document.getElementById("startAIGradingButton");

const pauseAIGradingButton =
    document.getElementById("pauseAIGradingButton");

const stopAIGradingButton =
    document.getElementById("stopAIGradingButton");

const publishResultsButton =
    document.getElementById("publishResultsButton");



// ======================================
// AI GRADING PROCESS
// ======================================

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function invokeAIGrading(examId) {

    const { data, error } =
        await supabase.functions.invoke(
            "ai-grade-exam",
            {
                body: {
                    exam_id: examId
                }
            }
        );

    if (error) {

        let details = null;

        if (error.context) {
            details = await error.context
                .json()
                .catch(() => null);
        }

        throw new Error(
            details?.error ||
            error.message ||
            "خطا در اجرای تصحیح هوشمند"
        );
    }

    if (!data?.success) {
        throw new Error(
            data?.error || "تصحیح هوشمند ناموفق بود."
        );
    }

    return data;
}

async function startAIGrading() {

    const examId = resultsExamSelect?.value;

    if (!examId) {
        showMessage("ابتدا یک آزمون انتخاب کنید.");
        return;
    }

    if (gradingRunActive) return;

    const confirmed = confirm(
        "آیا مطمئن هستید که می‌خواهید تصحیح هوشمند این آزمون را شروع کنید؟\n\n" +
        "این عملیات از AvalAI استفاده می‌کند و ممکن است هزینه API داشته باشد."
    );

    if (!confirmed) return;

    gradingRunActive = true;
    gradingPauseRequested = false;
    gradingStopRequested = false;
    gradingProcessedCount = 0;

    startAIGradingButton.disabled = true;
    pauseAIGradingButton.disabled = false;
    stopAIGradingButton.disabled = false;

    resultsExamSelect.disabled = true;

    gradingStatus.textContent =
        "تصحیح هوشمند شروع شد...";

    gradingProgress.textContent =
        "تعداد تصحیح‌شده: ۰";

    try {

        // محدودیت ایمنی برای هر بار اجرای عملیات
        const submittedCount = Number(
            window.currentExamResults?.statistics?.submitted_count || 100
        );

        const maxCalls = Math.max(
            1,
            Math.min(submittedCount, 200)
        );

        for (
            let i = 0;
            i < maxCalls;
            i++
        ) {

            if (gradingStopRequested) {
                break;
            }

            // توقف موقت
            while (
                gradingPauseRequested &&
                !gradingStopRequested
            ) {
                gradingStatus.textContent =
                    "تصحیح موقتاً متوقف شده است.";

                await delay(500);
            }

            if (gradingStopRequested) {
                break;
            }

            gradingStatus.textContent =
                "در حال تصحیح پاسخ بعدی...";

            const data = await invokeAIGrading(examId);

            // اگر پاسخ آماده‌ای وجود نداشته باشد
            if (data.processed !== true) {
                gradingStatus.textContent =
                    data.message ||
                    "پاسخ آماده تصحیح دیگری وجود ندارد.";

                break;
            }

            gradingProcessedCount++;

            gradingProgress.textContent =
                `تعداد تصحیح‌شده: ${gradingProcessedCount}`;

            // فاصله کوتاه بین درخواست‌ها
            await delay(700);
        }

        if (gradingStopRequested) {

            gradingStatus.textContent =
                "تصحیح توسط استاد متوقف شد.";

        } else if (gradingPauseRequested) {

            gradingStatus.textContent =
                "تصحیح متوقف شده است.";

        } else {

            gradingStatus.textContent =
                "فرایند تصحیح به پایان رسید.";
        }

    } catch (error) {

        console.error("AI grading error:", error);

        gradingStatus.textContent =
            "خطا: " + error.message;

        showMessage(error.message);

    } finally {

        gradingRunActive = false;
        gradingPauseRequested = false;
        gradingStopRequested = false;

        startAIGradingButton.disabled = false;
        pauseAIGradingButton.disabled = true;
        stopAIGradingButton.disabled = true;

        resultsExamSelect.disabled = false;

        // دریافت مجدد آمار و نتایج
        await loadExamResults();
    }
}

// شروع
startAIGradingButton.addEventListener(
    "click",
    startAIGrading
);

// توقف موقت / ادامه
pauseAIGradingButton.addEventListener(
    "click",
    () => {

        if (!gradingRunActive) return;

        gradingPauseRequested =
            !gradingPauseRequested;

        pauseAIGradingButton.textContent =
            gradingPauseRequested
                ? "ادامه تصحیح"
                : "توقف موقت";

        gradingStatus.textContent =
            gradingPauseRequested
                ? "در حال توقف موقت..."
                : "تصحیح ادامه پیدا می‌کند...";
    }
);

// توقف کامل
stopAIGradingButton.addEventListener(
    "click",
    () => {

        if (!gradingRunActive) return;

        gradingStopRequested = true;
        gradingPauseRequested = false;

        gradingStatus.textContent =
            "درخواست توقف ثبت شد؛ پاسخ در حال پردازش تکمیل می‌شود.";
    }
);


// دریافت فهرست آزمون‌ها برای بخش نتایج
async function loadResultsExamOptions() {

    if (!resultsExamSelect) return;

    resultsExamSelect.innerHTML =
        '<option value="">در حال دریافت آزمون‌ها...</option>';

    try {

        const { data, error } =
            await supabase.functions.invoke(
                "teacher-exams-list",
                {
                    body: {}
                }
            );

        if (error) throw error;

        if (!data?.success) {
            throw new Error(
                data?.error || "دریافت آزمون‌ها ناموفق بود."
            );
        }

        const exams = data.exams || [];

        resultsExamSelect.innerHTML =
            '<option value="">انتخاب آزمون</option>';

        exams.forEach(exam => {

            const option = document.createElement("option");

            option.value = exam.id;
            option.textContent = exam.title;

            resultsExamSelect.appendChild(option);

        });

        if (!exams.length) {
            resultsExamSelect.innerHTML =
                '<option value="">هنوز آزمونی وجود ندارد</option>';
        }

    } catch (error) {

        console.error("Load results exams error:", error);

        resultsExamSelect.innerHTML =
            '<option value="">خطا در دریافت آزمون‌ها</option>';

        showMessage(error.message);

    }
}


// ======================================
// نمایش لیست دانشجویان و جزئیات تصحیح
// ======================================

let selectedStudentIndex = null;

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

function renderExamStudents(students) {
    if (!resultsContainer) return;

    if (!students || students.length === 0) {
        resultsContainer.innerHTML = `
            <p class="empty-message">
                هنوز دانشجویی در این آزمون شرکت نکرده است.
            </p>
        `;
        return;
    }

    selectedStudentIndex = null;
    renderStudentsListView(students);
}

function renderStudentsListView(students) {
    const gradingStatusLabels = {
        pending: "در انتظار تصحیح",
        processing: "در حال تصحیح",
        ai_graded: "تصحیح‌شده (AI)",
        approved: "تأییدشده توسط استاد",
        failed: "خطا در تصحیح"
    };

    resultsContainer.innerHTML = `
        <div class="students-list-container">
            ${students.map((student, index) => {
                const submission = student.submission || {};
                const result = student.result;
                const fullName = `${submission.first_name || ""} ${submission.last_name || ""}`.trim() || "بدون نام";

                const totalScore = result?.final_score ?? result?.ai_score;
                const scoreDisplay = totalScore !== null && totalScore !== undefined ? totalScore : "—";

                const statusKey = result?.grading_status || "pending";
                const statusLabel = gradingStatusLabels[statusKey] || "ثبت نشده";

                return `
                    <div class="student-list-row" data-student-index="${index}">
                        <div class="student-list-info">
                            <strong>${index + 1}. ${escapeHTML(fullName)}</strong>
                            <span class="status-pill status-${escapeHTML(statusKey)}">${escapeHTML(statusLabel)}</span>
                            ${student.activity?.is_suspicious ? `<span class="status-pill status-failed">مشکوک (${student.activity.paste_count} Paste)</span>` : ""}
                        </div>

                        <div class="student-list-meta">
                            <span class="score-badge">نمره: <strong>${escapeHTML(scoreDisplay)}</strong></span>
                            <button type="button" class="btn-secondary view-student-btn" data-student-index="${index}">
                                مشاهده و ویرایش
                            </button>
                        </div>
                    </div>
                `;
            }).join("")}
        </div>
    `;

    resultsContainer.querySelectorAll(".view-student-btn, .student-list-row").forEach(el => {
        el.addEventListener("click", (e) => {
            e.stopPropagation();
            const idx = Number(el.dataset.studentIndex);
            selectedStudentIndex = idx;
            renderStudentDetailView(students, idx);
        });
    });
}

function renderStudentDetailView(students, index) {
    const student = students[index];
    if (!student) return;

    const submission = student.submission || {};
    const answers = (student.answers || []).slice().sort(
        (a, b) => (a.question?.order_number || 0) - (b.question?.order_number || 0)
    );
    const result = student.result;
    const fullName = `${submission.first_name || ""} ${submission.last_name || ""}`.trim() || "بدون نام";

    const maxExamScore = answers.reduce((sum, a) => sum + Number(a.question?.score || 0), 0);
    const initialTotal = result?.final_score ?? result?.ai_score ?? 0;

    const answersHTML = answers.map((answer) => {
        const question = answer.question || {};
        const grade = answer.grade || null;
        const maxScore = Number(question.score ?? 0);
        const currentScore = grade?.teacher_score ?? grade?.ai_score ?? 0;

        let answerText = answer.answer_text || "";

        if (answer.selected_option_id) {
            const questionOptions = question.question_options || question.options || [];
            const matchedOption = questionOptions.find(opt => opt.id === answer.selected_option_id);

            answerText =
                answer.selected_option_text ||
                answer.selected_option?.option_text ||
                matchedOption?.option_text ||
                `گزینه انتخاب‌شده (${answer.selected_option_id})`;
        }

        if (answer.boolean_answer !== null && answer.boolean_answer !== undefined) {
            answerText = answer.boolean_answer ? "درست" : "نادرست";
        }

        if (!String(answerText).trim()) {
            answerText = "دانشجو پاسخی ثبت نکرده است.";
        }

        return `
            <div class="student-answer-card" data-answer-id="${escapeHTML(answer.id)}">
                <div class="answer-question-header">
                    <strong>سؤال ${question.order_number || "-"}</strong>
                    <span>بارم: ${maxScore}</span>
                </div>

                <p class="question-text">${escapeHTML(question.question_text || "متن سؤال موجود نیست")}</p>

                <div class="student-answer-text">
                    <strong>پاسخ دانشجو:</strong>
                    <p>${escapeHTML(answerText)}</p>
                </div>

                ${grade?.ai_mistake ? `<p class="ai-note-error"><strong>اشتباه (AI):</strong> ${escapeHTML(grade.ai_mistake)}</p>` : ""}
                ${grade?.ai_correction ? `<p class="ai-note-success"><strong>اصلاح پیشنهادی (AI):</strong> ${escapeHTML(grade.ai_correction)}</p>` : ""}

                <div class="grade-edit-box">
                    <div class="form-group">
                        <label>نمره سؤال (از ${maxScore})</label>
                        <input
                            type="number"
                            class="answer-score-input"
                            data-answer-id="${escapeHTML(answer.id)}"
                            min="0"
                            max="${maxScore}"
                            step="0.25"
                            value="${currentScore}"
                        >
                    </div>
                    <div class="form-group">
                        <label>بازخورد استاد (اختیاری)</label>
                        <input
                            type="text"
                            class="answer-feedback-input"
                            data-answer-id="${escapeHTML(answer.id)}"
                            placeholder="یادداشت یا توضیح برای دانشجو..."
                            value="${escapeHTML(grade?.teacher_feedback ?? grade?.ai_feedback ?? "")}"
                        >
                    </div>
                </div>
            </div>
        `;
    }).join("");

    resultsContainer.innerHTML = `
        <article class="student-result-card">
            <div class="detail-top-actions">
                <button type="button" id="backToStudentsListBtn" class="btn-secondary">
                    → بازگشت به لیست دانشجویان
                </button>
                <span class="submission-status">
                    ${result?.grading_status === "approved" ? "تأییدشده" : "در انتظار تأیید استاد"}
                </span>
            </div>

            <div class="student-result-header">
                <div>
                    <h3>${escapeHTML(fullName)}</h3>
                    <small>شناسه: ${escapeHTML(submission.id || "-")}</small>
                </div>

                <div class="live-total-box">
                    <span>نمره کل:</span>
                    <strong id="liveTotalScore">${initialTotal}</strong>
                    <small>از ${maxExamScore}</small>
                </div>
            </div>

            ${(() => {
                const act = student.activity || {};
                return `
                    <div class="student-result-summary" style="border-bottom: 1px solid var(--border); margin-bottom: 16px;">
                        <span>تایپ: <strong>${act.typing_sessions ?? 0}</strong></span>
                        <span>Paste: <strong style="color:${(act.paste_count || 0) > 0 ? 'var(--danger)' : 'inherit'}">${act.paste_count ?? 0}</strong></span>
                        <span>Copy: <strong style="color:${(act.copy_count || 0) > 0 ? 'var(--danger)' : 'inherit'}">${act.copy_count ?? 0}</strong></span>
                        <span>Cut: <strong>${act.cut_count ?? 0}</strong></span>
                        <span>Delete: <strong>${act.delete_count ?? 0}</strong></span>
                        ${act.is_suspicious ? `<span class="status-pill status-failed">مشکوک: ${escapeHTML((act.suspicion_reasons || []).join(" | "))}</span>` : ""}
                    </div>
                `;
            })()}

            <div class="student-answers-list">
                ${answersHTML || "<p>پاسخی برای این دانشجو ثبت نشده است.</p>"}
            </div>

            <div class="approve-footer">
                <button type="button" id="saveAndApproveBtn" class="btn-primary">
                    ذخیره تغییرات و تأیید نهایی نمره
                </button>
            </div>
        </article>
    `;

    // بازگشت به لیست
    document.getElementById("backToStudentsListBtn")?.addEventListener("click", () => {
        renderStudentsListView(students);
    });

    // محاسبه زنده نمره کل هنگام ویرایش
    const scoreInputs = resultsContainer.querySelectorAll(".answer-score-input");
    const liveTotalEl = document.getElementById("liveTotalScore");

    function updateLiveTotal() {
        let sum = 0;
        scoreInputs.forEach(input => {
            const val = Number(input.value);
            if (Number.isFinite(val)) sum += val;
        });
        if (liveTotalEl) liveTotalEl.textContent = Number(sum.toFixed(2));
    }

    scoreInputs.forEach(input => input.addEventListener("input", updateLiveTotal));

    // ذخیره و تأیید نهایی
    const saveBtn = document.getElementById("saveAndApproveBtn");
    saveBtn?.addEventListener("click", async () => {
        const examId = resultsExamSelect?.value;
        if (!examId || !submission.id) return;

        const grades = Array.from(scoreInputs).map(input => {
            const answerId = input.dataset.answerId;
            const feedbackInput = resultsContainer.querySelector(
                `.answer-feedback-input[data-answer-id="${CSS.escape(answerId)}"]`
            );
            return {
                answer_id: answerId,
                score: Number(input.value) || 0,
                feedback: feedbackInput?.value.trim() || ""
            };
        });

        const finalScore = grades.reduce((acc, g) => acc + g.score, 0);

        saveBtn.disabled = true;
        saveBtn.textContent = "در حال ذخیره و تأیید...";

        try {
            const { data, error } = await supabase.functions.invoke(
                "teacher-approve-result",
                {
                    body: {
                        exam_id: examId,
                        submission_id: submission.id,
                        final_score: Number(finalScore.toFixed(2)),
                        grades
                    }
                }
            );

            if (error) {
                let details = null;
                if (error.context) {
                    details = await error.context.json().catch(() => null);
                }
                throw new Error(details?.error || error.message || "ذخیره نمره ناموفق بود.");
            }

            if (!data?.success) {
                throw new Error(data?.error || "ذخیره نمره ناموفق بود.");
            }

            showMessage("نمره با موفقیت ذخیره و تأیید نهایی شد.");
            await loadExamResults();
        } catch (err) {
            console.error("Approve result error:", err);
            showMessage(err.message || "خطا در ذخیره و تأیید نمره.");
            saveBtn.disabled = false;
            saveBtn.textContent = "ذخیره تغییرات و تأیید نهایی نمره";
        }
    });
}

// ======================================
// دریافت نتایج یک آزمون
// ======================================

async function loadExamResults() {
    const examId = resultsExamSelect?.value;

    if (!examId) {
        showMessage("ابتدا یک آزمون انتخاب کنید.");
        return;
    }

    resultsContainer.innerHTML =
        '<p class="empty-message">در حال دریافت نتایج...</p>';

    resultsStatistics.innerHTML = "";
    loadExamResultsButton.disabled = true;

    try {
        const { data, error } = await supabase.functions.invoke(
            "teacher-exam-results",
            {
                body: { exam_id: examId }
            }
        );

        if (error) {
            let details = null;
            if (error.context) {
                details = await error.context.json().catch(() => null);
            }
            throw new Error(
                details?.error || error.message || "دریافت نتایج ناموفق بود."
            );
        }

        if (!data?.success) {
            throw new Error(data?.error || "دریافت نتایج ناموفق بود.");
        }

        window.currentExamResults = data;
        const stats = data.statistics || {};

        resultsStatistics.innerHTML = `
            <div class="classes-grid">
                <div class="class-card"><h3>شرکت‌کنندگان</h3><p>${stats.submitted_count ?? 0}</p></div>
                <div class="class-card"><h3>تصحیح‌شده</h3><p>${stats.graded_count ?? 0}</p></div>
                <div class="class-card"><h3>تأییدشده</h3><p>${stats.approved_count ?? 0}</p></div>
                <div class="class-card"><h3>منتشرشده</h3><p>${stats.published_count ?? 0}</p></div>
                <div class="class-card"><h3>مشکوک به تقلب</h3><p>${stats.flagged_count ?? 0}</p></div>
                <div class="class-card"><h3>آماده تصحیح</h3><p>${stats.pending_count ?? 0}</p></div>
                <div class="class-card"><h3>در حال تصحیح</h3><p>${stats.processing_count ?? 0}</p></div>
                <div class="class-card"><h3>تصحیح ناموفق</h3><p>${stats.failed_count ?? 0}</p></div>
                <div class="class-card"><h3>بدون رکورد نتیجه</h3><p>${stats.missing_result_count ?? 0}</p></div>
                <div class="class-card"><h3>هنوز آماده نیست</h3><p>${stats.not_ready_count ?? 0}</p></div>
            </div>
        `;

        renderExamStudents(data.students || []);
        showMessage("نتایج آزمون با موفقیت دریافت شد.");

    } catch (error) {
        console.error("Load exam results error:", error);

        resultsContainer.innerHTML = `
            <p class="empty-message">${escapeHTML(error.message)}</p>
        `;

        showMessage(error.message);

    } finally {
        loadExamResultsButton.disabled = false;
    }
}

// کلیک روی دکمه نمایش نتایج
if (loadExamResultsButton) {
    loadExamResultsButton.addEventListener("click", loadExamResults);
}


// انتشار نتایج تأییدشده برای دانشجویان
if (publishResultsButton) {
    publishResultsButton.addEventListener("click", async () => {
        const examId = resultsExamSelect?.value;
        if (!examId) {
            showMessage("ابتدا یک آزمون انتخاب کنید.");
            return;
        }

        const confirmed = confirm(
            "آیا مطمئن هستید که می‌خواهید نتایج تأییدشده این آزمون را برای دانشجویان منتشر کنید؟"
        );
        if (!confirmed) return;

        publishResultsButton.disabled = true;
        publishResultsButton.textContent = "در حال انتشار...";

        try {
            const { data, error } = await supabase.functions.invoke(
                "teacher-publish-results",
                { body: { exam_id: examId } }
            );

            if (error) {
                let details = null;
                if (error.context) {
                    details = await error.context.json().catch(() => null);
                }
                throw new Error(details?.error || error.message || "انتشار نتایج ناموفق بود.");
            }

            if (!data?.success) {
                throw new Error(data?.error || "انتشار نتایج ناموفق بود.");
            }

            showMessage(data.message || "نتایج با موفقیت منتشر شدند.");
            await loadExamResults();
        } catch (err) {
            console.error("Publish results error:", err);
            showMessage(err.message || "خطا در انتشار نتایج.");
        } finally {
            publishResultsButton.disabled = false;
            publishResultsButton.textContent = "انتشار نتایج تأییدشده برای دانشجویان";
        }
    });
}
