
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

const {
    data: { session },
    error
} = await supabase.auth.getSession();

console.log("Has session:", !!session);
console.log("User ID:", session?.user?.id);
console.log("Access token exists:", !!session?.access_token);
console.log("Refresh token exists:", !!session?.refresh_token);
console.log("Session error:", error?.message);
// ======================================
// 2. DOM Elements
// ======================================

const examsContainer = document.getElementById("examsContainer");
const totalExams = document.getElementById("totalExams");
const activeExams = document.getElementById("activeExams");
const finishedExams = document.getElementById("finishedExams");
const filterButtons = document.querySelectorAll(".filter-button");
const messageBox = document.getElementById("message");

// Exam page elements
const examTitle = document.getElementById("examTitle");
const examTimer = document.getElementById("examTimer");
const examInfo = document.getElementById("examInfo");
const questionsContainer = document.getElementById("questionsContainer");
const examMessage = document.getElementById("examMessage");
const submitExamButton = document.getElementById("submitExamButton");

// ======================================
// 3. State
// ======================================

let exams = [];
let currentFilter = "all";
let messageTimeout;

// Exam state
let currentExam = null;
let currentQuestions = [];
let currentSubmissionId = null;
let currentSessionToken = null;
let currentExpiresAt = null;

let examLocked = false;
let isSubmitting = false;
let timerInterval = null;

const saveTimers = new Map();
const saveChains = new Map();
const pendingSaves = new Set();

const activityCounters = new Map();

const SAVE_DELAY = 700;

// ======================================
// 4. Status Settings
// ======================================

const statusInfo = {
    waiting: {
        title: "در انتظار شروع",
        className: "status-waiting"
    },

    active: {
        title: "فعال",
        className: "status-active"
    },

    finished: {
        title: "پایان‌یافته",
        className: "status-finished"
    }
};

// ======================================
// 5. General Helpers
// ======================================

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showMessage(message) {
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.hidden = false;

    clearTimeout(messageTimeout);

    messageTimeout = setTimeout(() => {
        messageBox.hidden = true;
    }, 4000);
}

function showExamMessage(message) {
    if (!examMessage) return;

    examMessage.textContent = message;
    examMessage.hidden = false;
}

function hideExamMessage() {
    if (!examMessage) return;

    examMessage.hidden = true;
}

function formatDate(dateValue) {
    if (!dateValue) return "نامشخص";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "نامشخص";
    }

    return new Intl.DateTimeFormat("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric"
    }).format(date);
}

function formatTime(dateValue) {
    if (!dateValue) return "";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    return new Intl.DateTimeFormat("fa-IR", {
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}

function getErrorMessage(error) {
    return error?.message || "خطای نامشخص";
}

async function invokeFunction(functionName, options = {}) {
    const { data, error } = await supabase.functions.invoke(
        functionName,
        options
    );

    // Debug Logs
    console.log("========== FUNCTION DEBUG ==========");
    console.log("Function:", functionName);
    console.log("Function data:", data);
    console.log("Function error:", error);

    if (error?.context) {
        console.log("HTTP Status:", error.context.status);

        try {
            const response = error.context.clone();
            const body = await response.json();
            console.log("Server Response:", body);
        } catch (e) {
            console.log("Could not read response body:", e);
        }
    }

    console.log("====================================");

    if (error) {
        let serverMessage = error.message || "خطا در ارتباط با سرور";

        try {
            if (error.context) {
                const response = error.context.clone();
                const body = await response.json();

                serverMessage =
                    body.error ||
                    body.message ||
                    serverMessage;
            }
        } catch (e) {
            console.error("Could not read server error:", e);
        }

        const customError = new Error(serverMessage);
        customError.code = serverMessage;

        throw customError;
    }

    if (!data) {
        throw new Error("پاسخی از سرور دریافت نشد.");
    }

    if (data.success === false) {
        const customError = new Error(
            data.error || data.message || "عملیات ناموفق بود."
        );

        customError.code = data.error || data.message;

        throw customError;
    }

    return data;
}

function isExpiredError(error) {
    const message = String(
        error?.code || error?.message || ""
    );

    return (
        message.includes("SUBMISSION_EXPIRED") ||
        message.includes("EXAM_NOT_IN_PROGRESS") ||
        message.includes("EXAM_ALREADY_ENDED") ||
        message.includes("SUBMISSION_LOCKED")
    );
}
// ======================================
// 6. Exam List Statistics
// ======================================

function updateStatistics() {
    if (!totalExams || !activeExams || !finishedExams) {
        return;
    }

    totalExams.textContent = exams.length;

    activeExams.textContent = exams.filter(
        exam => exam.status === "active"
    ).length;

    finishedExams.textContent = exams.filter(
        exam => exam.status === "finished"
    ).length;
}

// ======================================
// 7. Render Exams
// ======================================

function renderExams(examList) {
    if (!examsContainer) return;

    examsContainer.innerHTML = "";

    if (examList.length === 0) {
        examsContainer.innerHTML = `
            <div class="empty-state">
                <h3>آزمونی پیدا نشد</h3>
                <p>در این دسته‌بندی آزمونی وجود ندارد.</p>
            </div>
        `;

        return;
    }

    examList.forEach(exam => {
        const status = statusInfo[exam.status];

        if (!status) return;

        const card = document.createElement("article");
        card.className = "exam-card";

        const startDate = formatDate(exam.start_time);
        const endDate = formatDate(exam.end_time);

        const startTime = formatTime(exam.start_time);
        const endTime = formatTime(exam.end_time);

        const subjectTitle = exam.subject_title || "بدون درس مشخص";
        const classTitle = exam.class_title || "بدون کلاس مشخص";

        const duration = Number(exam.duration_minutes) || 0;

        card.innerHTML = `
            <div class="exam-card-header">

                <div>
                    <h3>${escapeHTML(exam.title)}</h3>

                    <p class="exam-subject">
                        ${escapeHTML(subjectTitle)}
                    </p>
                </div>

                <span class="exam-status ${status.className}">
                    ${status.title}
                </span>

            </div>

            <div class="exam-details">

                <div class="exam-detail">
                    <span>کلاس</span>
                    <strong>${escapeHTML(classTitle)}</strong>
                </div>

                <div class="exam-detail">
                    <span>مدت آزمون</span>
                    <strong>${duration} دقیقه</strong>
                </div>

                <div class="exam-detail">
                    <span>تاریخ شروع</span>
                    <strong>
                        ${escapeHTML(startDate)}
                        ${escapeHTML(startTime)}
                    </strong>
                </div>

                <div class="exam-detail">
                    <span>تاریخ پایان</span>
                    <strong>
                        ${escapeHTML(endDate)}
                        ${escapeHTML(endTime)}
                    </strong>
                </div>

            </div>

            <div class="exam-card-footer">

                <span class="exam-duration">
                    ${
                        exam.status === "active"
                            ? "امکان شرکت در آزمون"
                            : exam.status === "waiting"
                                ? "هنوز زمان آزمون نرسیده"
                                : "مهلت آزمون پایان یافته"
                    }
                </span>

                ${
                    exam.status === "active"
                        ? `<button class="enter-exam-button" data-exam-id="${escapeHTML(exam.id)}">ورود به آزمون</button>`
                        : exam.status === "finished"
                            ? `<button class="enter-exam-button view-result-button" data-exam-id="${escapeHTML(exam.id)}" style="background:#0f172a;">مشاهده کارنامه و بازخورد</button>`
                            : `<button class="enter-exam-button" disabled>در انتظار</button>`
                }

            </div>
        `;

        examsContainer.appendChild(card);
    });
}

// ======================================
// 8. Filter Exams
// ======================================

function applyFilter() {
    if (currentFilter === "all") {
        renderExams(exams);
        return;
    }

    const filteredExams = exams.filter(
        exam => exam.status === currentFilter
    );

    renderExams(filteredExams);
}

if (examsContainer) {
    filterButtons.forEach(button => {
        button.addEventListener("click", () => {
            currentFilter = button.dataset.filter;

            filterButtons.forEach(item => {
                item.classList.remove("active");
            });

            button.classList.add("active");

            applyFilter();
        });
    });
}

// ======================================
// 9. Load Exams
// ======================================

async function loadExams() {
    if (!examsContainer) return;

    try {
        examsContainer.innerHTML = `
            <div class="empty-state">
                <p>در حال دریافت آزمون‌ها...</p>
            </div>
        `;

        const {
            data: { session },
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!session) {
            showMessage("ابتدا وارد حساب دانشجویی خود شوید.");

            examsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>نیاز به ورود</h3>
                    <p>برای مشاهده آزمون‌ها ابتدا وارد حساب خود شوید.</p>
                </div>
            `;

            return;
        }

        const data = await invokeFunction("student-exams", {
            method: "POST"
        });

        exams = Array.isArray(data.exams) ? data.exams : [];

        updateStatistics();
        applyFilter();

        if (exams.length === 0) {
            showMessage(
                data.message ||
                "هنوز آزمونی برای کلاس‌های شما ثبت نشده است."
            );
        }

    } catch (error) {
        console.error("Exams page error:", error);

        examsContainer.innerHTML = `
            <div class="empty-state">
                <h3>خطا در دریافت اطلاعات</h3>
                <p>${escapeHTML(getErrorMessage(error))}</p>
            </div>
        `;

        showMessage(getErrorMessage(error));
    }
}

// ======================================
// 10. Enter Exam
// ======================================

async function openStudentExamResult(examId) {
    if (!examsContainer) return;

    examsContainer.innerHTML = `
        <div class="empty-state">
            <p>در حال دریافت کارنامه و بازخورد...</p>
        </div>
    `;

    try {
        const data = await invokeFunction("student-exam-result", {
            body: { exam_id: examId }
        });

        const exam = data.exam || {};
        const result = data.result || {};
        const items = Array.isArray(data.items) ? data.items : [];

        const maxTotal = items.reduce((sum, item) => sum + Number(item.max_score || 0), 0);
        const finalScore = result.final_score ?? result.ai_score ?? 0;

        examsContainer.innerHTML = `
            <div style="grid-column: 1 / -1; display: flex; flex-direction: column; gap: 18px;">
                <div class="exam-card" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:14px;">
                    <div>
                        <button type="button" id="backToExamListBtn" class="back-button" style="margin-bottom:10px;">
                            → بازگشت به لیست آزمون‌ها
                        </button>
                        <h3 style="margin-bottom:4px;">کارنامه: ${escapeHTML(exam.title || "آزمون")}</h3>
                        ${result.teacher_feedback ? `<p class="exam-subject">یادداشت استاد: ${escapeHTML(result.teacher_feedback)}</p>` : ""}
                    </div>
                    <div style="background:var(--primary-soft); color:var(--primary); padding:12px 20px; border-radius:14px; text-align:center;">
                        <span style="font-size:12px; display:block;">نمره نهایی</span>
                        <strong style="font-size:26px; font-weight:800;">${escapeHTML(finalScore)}</strong>
                        <span style="font-size:12px;"> از ${escapeHTML(maxTotal)}</span>
                    </div>
                </div>

                ${items.map((item, idx) => `
                    <article class="question-card">
                        <div class="question-header">
                            <h3>سؤال ${item.order_number || idx + 1}</h3>
                            <span>نمره: ${escapeHTML(item.score_earned ?? 0)} از ${escapeHTML(item.max_score ?? 0)}</span>
                        </div>

                        <div class="question-text">${escapeHTML(item.question_text || "")}</div>

                        <div style="background:var(--bg-main); border:1px solid var(--border); border-radius:10px; padding:12px 14px; margin-bottom:12px;">
                            <strong style="font-size:13px; color:var(--text-secondary);">پاسخ شما:</strong>
                            <p style="margin-top:4px; white-space:pre-wrap;">${escapeHTML(item.student_answer || "پاسخی ثبت نشده است.")}</p>
                        </div>

                        ${item.ai_mistake ? `
                            <p style="color:var(--danger); font-size:13.5px; margin-top:8px;">
                                <strong>نکته / اشتباه:</strong> ${escapeHTML(item.ai_mistake)}
                            </p>
                        ` : ""}

                        ${item.ai_correction ? `
                            <p style="color:var(--success); font-size:13.5px; margin-top:6px;">
                                <strong>پاسخ صحیح / اصلاح پیشنهادی:</strong> ${escapeHTML(item.ai_correction)}
                            </p>
                        ` : ""}

                        ${item.teacher_feedback ? `
                            <p style="color:var(--primary); font-size:13.5px; margin-top:6px;">
                                <strong>بازخورد استاد:</strong> ${escapeHTML(item.teacher_feedback)}
                            </p>
                        ` : ""}
                    </article>
                `).join("")}
            </div>
        `;

        document.getElementById("backToExamListBtn")?.addEventListener("click", () => {
            applyFilter();
        });

    } catch (error) {
        console.error("Student result error:", error);
        showMessage(getErrorMessage(error));
        examsContainer.innerHTML = `
            <div class="empty-state">
                <h3>کارنامه در دسترس نیست</h3>
                <p style="margin-bottom:16px;">${escapeHTML(getErrorMessage(error))}</p>
                <button type="button" id="backToExamListBtn" class="back-button">بازگشت به لیست آزمون‌ها</button>
            </div>
        `;
        document.getElementById("backToExamListBtn")?.addEventListener("click", () => {
            applyFilter();
        });
    }
}

if (examsContainer) {
    examsContainer.addEventListener("click", event => {
        const resultBtn = event.target.closest(".view-result-button");
        if (resultBtn) {
            const examId = resultBtn.dataset.examId;
            if (examId) openStudentExamResult(examId);
            return;
        }

        const button = event.target.closest(".enter-exam-button");
        if (!button || button.disabled) return;

        const examId = button.dataset.examId;
        if (!examId) {
            showMessage("شناسه آزمون معتبر نیست.");
            return;
        }

        window.location.href =
            `./exam.html?exam_id=${encodeURIComponent(examId)}`;
    });
}

// ======================================
// 11. Initialize Activity Counters
// ======================================

function getActivityCounters(questionId) {
    if (!activityCounters.has(questionId)) {
        activityCounters.set(questionId, {
            typing_sessions: 0,
            paste_count: 0,
            copy_count: 0,
            cut_count: 0,
            delete_count: 0
        });
    }

    return activityCounters.get(questionId);
}

function incrementActivity(questionId, key) {
    if (!questionId) return;

    const counters = getActivityCounters(questionId);

    counters[key] += 1;
}

// ======================================
// 12. Render Questions
// ======================================

function renderQuestions(questions, answers = []) {
    if (!questionsContainer) return;

    const answerMap = new Map(
        answers.map(answer => [
            answer.question_id,
            answer
        ])
    );

    questionsContainer.innerHTML = "";

    if (!questions.length) {
        questionsContainer.innerHTML = `
            <div class="empty-state">
                <h3>سؤالی برای این آزمون ثبت نشده است.</h3>
            </div>
        `;

        return;
    }

    questions.forEach((question, index) => {
        const savedAnswer = answerMap.get(question.id) || {};

        const questionType = question.question_type || "essay";

        const card = document.createElement("article");
        card.className = "question-card";

        let answerHTML = "";

        // Essay
        if (questionType === "essay") {
            answerHTML = `
                <textarea
                    class="essay-answer"
                    data-question-id="${escapeHTML(question.id)}"
                    placeholder="پاسخ خود را اینجا بنویسید..."
                    rows="7"
                >${escapeHTML(savedAnswer.answer_text || "")}</textarea>
            `;
        }

        // Multiple Choice
        else if (questionType === "multiple_choice") {
            const options = Array.isArray(question.options)
                ? question.options
                : [];

            answerHTML = `
                <div class="options-list">
                    ${
                        options.map((option, optionIndex) => `
                            <label class="answer-option">
                                <input
                                    type="radio"
                                    name="question_${escapeHTML(question.id)}"
                                    value="${escapeHTML(option.id)}"
                                    data-question-id="${escapeHTML(question.id)}"
                                    data-answer-type="multiple_choice"
                                    ${savedAnswer.selected_option_id === option.id ? "checked" : ""}
                                >

                                <span>
                                    ${escapeHTML(option.option_text)}
                                </span>
                            </label>
                        `).join("")
                    }
                </div>
            `;
        }

        // True / False
        else if (questionType === "true_false") {
            const answerValue = savedAnswer.boolean_answer;

            answerHTML = `
                <div class="options-list">

                    <label class="answer-option">
                        <input
                            type="radio"
                            name="question_${escapeHTML(question.id)}"
                            value="true"
                            data-question-id="${escapeHTML(question.id)}"
                            data-answer-type="true_false"
                            ${answerValue === true ? "checked" : ""}
                        >

                        <span>صحیح</span>
                    </label>

                    <label class="answer-option">
                        <input
                            type="radio"
                            name="question_${escapeHTML(question.id)}"
                            value="false"
                            data-question-id="${escapeHTML(question.id)}"
                            data-answer-type="true_false"
                            ${answerValue === false ? "checked" : ""}
                        >

                        <span>غلط</span>
                    </label>

                </div>
            `;
        }

        else {
            answerHTML = `
                <p>نوع این سؤال پشتیبانی نمی‌شود.</p>
            `;
        }

        card.innerHTML = `
            <div class="question-header">

                <h3>
                    سؤال ${index + 1}
                </h3>

                <span>
                    ${Number(question.score) || 0} نمره
                </span>

            </div>

            <div class="question-text">
                ${escapeHTML(question.question_text)}
            </div>

            <div class="question-answer">
                ${answerHTML}
            </div>

        `;

        questionsContainer.appendChild(card);
    });
}

// ======================================
// 13. Read Current Answer
// ======================================

function getQuestionAnswer(questionId) {
    const question = currentQuestions.find(
        item => item.id === questionId
    );

    if (!question) {
        throw new Error("سؤال پیدا نشد.");
    }

    const questionType = question.question_type || "essay";

    if (questionType === "essay") {
        const textarea = questionsContainer.querySelector(
            `textarea[data-question-id="${CSS.escape(questionId)}"]`
        );

        return {
            answerText: textarea?.value || "",
            selectedOptionId: null,
            booleanAnswer: null
        };
    }

    if (questionType === "multiple_choice") {
        const selected = questionsContainer.querySelector(
            `input[data-question-id="${CSS.escape(questionId)}"]:checked`
        );

        return {
            answerText: "",
            selectedOptionId: selected?.value || null,
            booleanAnswer: null
        };
    }

    if (questionType === "true_false") {
        const selected = questionsContainer.querySelector(
            `input[data-question-id="${CSS.escape(questionId)}"]:checked`
        );

        return {
            answerText: "",
            selectedOptionId: null,
            booleanAnswer: selected
                ? selected.value === "true"
                : null
        };
    }

    throw new Error("نوع پاسخ معتبر نیست.");
}

// ======================================
// 14. Save Answer To Supabase
// ======================================

async function sendAnswer(questionId) {
    if (examLocked || !currentSubmissionId || !currentSessionToken) {
        return;
    }

    const answer = getQuestionAnswer(questionId);

    const counters = getActivityCounters(questionId);

    // Snapshot activity counters
    const activitySnapshot = {
        typing_sessions: counters.typing_sessions,
        paste_count: counters.paste_count,
        copy_count: counters.copy_count,
        cut_count: counters.cut_count,
        delete_count: counters.delete_count
    };

    const hasActivity = Object.values(activitySnapshot).some(
        value => value > 0
    );

    const payload = {
        submissionId: currentSubmissionId,
        sessionToken: currentSessionToken,
        questionId,
        answerText: answer.answerText,
        selectedOptionId: answer.selectedOptionId,
        booleanAnswer: answer.booleanAnswer,
        activity: hasActivity ? activitySnapshot : {}
    };

    try {
        await invokeFunction("save-answer", {
            body: payload
        });

        // فقط شمارنده‌هایی را کم می‌کنیم که در همین درخواست ارسال شده‌اند
        counters.typing_sessions = Math.max(
            0,
            counters.typing_sessions - activitySnapshot.typing_sessions
        );

        counters.paste_count = Math.max(
            0,
            counters.paste_count - activitySnapshot.paste_count
        );

        counters.copy_count = Math.max(
            0,
            counters.copy_count - activitySnapshot.copy_count
        );

        counters.cut_count = Math.max(
            0,
            counters.cut_count - activitySnapshot.cut_count
        );

        counters.delete_count = Math.max(
            0,
            counters.delete_count - activitySnapshot.delete_count
        );

        return true;

    } catch (error) {
        console.error("Save answer error:", error);

        if (isExpiredError(error)) {
            showExamMessage(
                "مهلت آزمون به پایان رسیده است. در حال ثبت نهایی..."
            );

            return false;
        }

        showExamMessage(
            "ذخیره پاسخ با خطا مواجه شد. پاسخ شما در صفحه باقی مانده است."
        );

        throw error;
    }
}

// ======================================
// 15. Queue Answer Saves
// ======================================

function runSave(questionId) {
    if (examLocked || !currentSubmissionId) {
        return Promise.resolve(false);
    }

    const previous = saveChains.get(questionId) ||
        Promise.resolve();

    const next = previous
        .catch(() => {})
        .then(() => sendAnswer(questionId));

    saveChains.set(questionId, next);

    pendingSaves.add(next);

    next.finally(() => {
        pendingSaves.delete(next);
    }).catch(() => {});

    return next;
}

function scheduleSave(questionId) {
    if (examLocked || !questionId) return;

    clearTimeout(saveTimers.get(questionId));

    const timer = setTimeout(() => {
        saveTimers.delete(questionId);

        runSave(questionId).catch(error => {
            console.error("Queued save failed:", error);
        });

    }, SAVE_DELAY);

    saveTimers.set(questionId, timer);
}

async function flushAllSaves() {
    // حذف تایمرهای ذخیره خودکار
    for (const timer of saveTimers.values()) {
        clearTimeout(timer);
    }

    saveTimers.clear();

    // ذخیره آخرین پاسخ تمام سؤال‌ها
    const tasks = currentQuestions.map(question => {
        return runSave(question.id);
    });

    const results = await Promise.allSettled(tasks);

    // هم خطای Promise و هم مقدار false را بررسی می‌کنیم
    return results.every(result =>
        result.status === "fulfilled" &&
        result.value !== false
    );
}

// ======================================
// 16. Question Activity Events
// ======================================

if (questionsContainer) {

    questionsContainer.addEventListener("input", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        if (event.target.matches(".essay-answer")) {
            incrementActivity(questionId, "typing_sessions");
            scheduleSave(questionId);
        }
    });

    questionsContainer.addEventListener("change", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        if (event.target.matches('input[type="radio"]')) {
            scheduleSave(questionId);
        }
    });

    questionsContainer.addEventListener("paste", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        incrementActivity(questionId, "paste_count");

        scheduleSave(questionId);
    });

    questionsContainer.addEventListener("copy", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        incrementActivity(questionId, "copy_count");

        scheduleSave(questionId);
    });

    questionsContainer.addEventListener("cut", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        incrementActivity(questionId, "cut_count");

        scheduleSave(questionId);
    });

    questionsContainer.addEventListener("keydown", event => {
        const questionId = event.target.dataset.questionId;

        if (!questionId || examLocked) return;

        if (
            event.key === "Backspace" ||
            event.key === "Delete"
        ) {
            incrementActivity(questionId, "delete_count");
        }
    });
}

// ======================================
// 17. Timer
// ======================================

function formatRemainingTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    const formatted =
        `${String(minutes).padStart(2, "0")}:` +
        `${String(remainingSeconds).padStart(2, "0")}`;

    return formatted.replace(/\d/g, digit =>
        "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]
    );
}

function startTimer() {
    if (!currentExpiresAt || !examTimer) return;

    clearInterval(timerInterval);

    function updateTimer() {
        const remaining = Math.max(
            0,
            Math.floor(
                (new Date(currentExpiresAt).getTime() - Date.now()) / 1000
            )
        );

        examTimer.textContent = formatRemainingTime(remaining);

        if (remaining <= 0) {
            clearInterval(timerInterval);

            showExamMessage(
                "زمان آزمون به پایان رسید. در حال ثبت نهایی پاسخ‌ها..."
            );

            submitExam(true);
        }
    }

    updateTimer();

    timerInterval = setInterval(updateTimer, 1000);
}

// ======================================
// 18. Lock Exam UI
// ======================================

function lockExamUI(message) {
    examLocked = true;

    clearInterval(timerInterval);

    for (const timer of saveTimers.values()) {
        clearTimeout(timer);
    }

    saveTimers.clear();

    if (questionsContainer) {
        questionsContainer
            .querySelectorAll("textarea, input, select")
            .forEach(element => {
                element.disabled = true;
            });
    }

    if (submitExamButton) {
        submitExamButton.disabled = true;
        submitExamButton.textContent = "آزمون ثبت شده است";
    }

    if (examTimer) {
        examTimer.textContent = "پایان آزمون";
    }

    showExamMessage(
        message || "آزمون شما با موفقیت ثبت شد."
    );
}

// ======================================
// 19. Submit Exam
// ======================================

async function submitExam(isAutomatic = false) {
    if (isSubmitting || examLocked) return;

    if (!isAutomatic) {
        const confirmed = window.confirm(
            "آیا از ثبت نهایی آزمون مطمئن هستید؟ پس از ثبت، امکان ویرایش پاسخ‌ها وجود ندارد."
        );

        if (!confirmed) return;
    }

    isSubmitting = true;

    if (submitExamButton) {
        submitExamButton.disabled = true;
        submitExamButton.textContent = "در حال ثبت...";
    }

    showExamMessage(
        isAutomatic
            ? "زمان آزمون به پایان رسیده است. در حال ثبت پاسخ‌ها..."
            : "در حال ذخیره پاسخ‌ها و ثبت نهایی آزمون..."
    );

    try {
        // ذخیره آخرین تغییرات
        const saved = await flushAllSaves();

if (!saved) {
    throw new Error(
        "بعضی پاسخ‌ها ذخیره نشده‌اند. لطفاً اتصال اینترنت را بررسی و دوباره تلاش کنید."
    );
}

        // درخواست ثبت نهایی
        await invokeFunction("submit-exam", {
            body: {
                submissionId: currentSubmissionId,
                sessionToken: currentSessionToken
            }
        });

        lockExamUI(
            isAutomatic
                ? "زمان آزمون به پایان رسید و پاسخ‌های شما ثبت نهایی شدند."
                : "آزمون شما با موفقیت ثبت نهایی شد."
        );

    } catch (error) {
        console.error("Submit exam error:", error);

        if (isExpiredError(error)) {
    showExamMessage(
        "مهلت آزمون پایان یافته است، اما ثبت نهایی از سمت سرور تأیید نشد. لطفاً وضعیت اتصال را بررسی کنید."
    );

    if (submitExamButton) {
        submitExamButton.disabled = false;
        submitExamButton.textContent = "تلاش مجدد برای ثبت";
    }
} else {
            showExamMessage(
                "ثبت آزمون با خطا مواجه شد: " +
                getErrorMessage(error) +
                " لطفاً اتصال اینترنت را بررسی کنید."
            );

            if (submitExamButton) {
                submitExamButton.disabled = false;
                submitExamButton.textContent = "ثبت نهایی آزمون";
            }
        }

    } finally {
        isSubmitting = false;
    }
}

if (submitExamButton) {
    submitExamButton.addEventListener("click", () => {
        submitExam(false);
    });
}

// ======================================
// 20. Start Or Resume Exam
// ======================================

async function initializeExamPage() {
    try {
        hideExamMessage();

        const params = new URLSearchParams(
            window.location.search
        );

        const examId = params.get("exam_id");

        if (!examId) {
            throw new Error("شناسه آزمون مشخص نیست.");
        }

        // بررسی ورود دانشجو
        const {
            data: { session },
            error: sessionError
        } = await supabase.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!session) {
            throw new Error(
                "برای شرکت در آزمون ابتدا وارد حساب خود شوید."
            );
        }

        showExamMessage("در حال آماده‌سازی آزمون...");

        // شروع یا ادامه آزمون
        const data = await invokeFunction(
            "student-start-exam",
            {
                body: {
                    exam_id: examId
                }
            }
        );

        currentExam = data.exam;
        currentSubmissionId = data.submissionId;
        currentSessionToken = data.sessionToken;
        currentExpiresAt = data.expiresAt;

        currentQuestions = Array.isArray(data.questions)
            ? data.questions
            : [];

        if (!currentSubmissionId || !currentSessionToken) {
            throw new Error(
                "اطلاعات نشست آزمون از سرور دریافت نشد."
            );
        }

        if (!currentExpiresAt) {
            throw new Error(
                "زمان پایان آزمون از سرور دریافت نشد."
            );
        }

        if (examTitle) {
            examTitle.textContent =
                currentExam?.title || "آزمون";
        }

        if (examInfo) {
            const duration = Number(
                currentExam?.durationMinutes
            ) || 0;

            examInfo.textContent =
                `مدت آزمون: ${duration} دقیقه`;
        }

        // نمایش سؤال‌ها و پاسخ‌های ذخیره‌شده
        renderQuestions(
            currentQuestions,
            Array.isArray(data.answers) ? data.answers : []
        );

        hideExamMessage();

        // بررسی زمان باقی‌مانده
        if (new Date(currentExpiresAt).getTime() <= Date.now()) {
            showExamMessage(
                "مهلت آزمون به پایان رسیده است. در حال ثبت نهایی..."
            );

            await submitExam(true);

            return;
        }

        // فعال‌کردن دکمه ثبت نهایی پس از شروع موفق آزمون
// فعال‌کردن دکمه ثبت نهایی پس از شروع موفق آزمون
if (submitExamButton) {
    submitExamButton.disabled = false;
    submitExamButton.textContent = "ثبت نهایی آزمون";
}

// شروع تایمر آزمون
startTimer();

        if (data.resumed) {
            showExamMessage(
                "آزمون قبلی شما بازیابی شد. می‌توانید ادامه دهید."
            );
        }

    } catch (error) {
        console.error("Initialize exam error:", error);

        showExamMessage(
            "خطا در شروع آزمون: " + getErrorMessage(error)
        );

        if (questionsContainer) {
            questionsContainer.innerHTML = `
                <div class="empty-state">
                    <h3>امکان شروع آزمون وجود ندارد</h3>
                    <p>${escapeHTML(getErrorMessage(error))}</p>
                </div>
            `;
        }

        if (submitExamButton) {
            submitExamButton.disabled = true;
        }
    }
}

// ======================================
// 21. Page Initialization
// ======================================

async function initializeExamsPage() {
    await loadExams();
}

const currentPage = document.body.dataset.page;

if (currentPage === "exam-list") {
    initializeExamsPage();
}

if (currentPage === "exam") {
    initializeExamPage();
}
