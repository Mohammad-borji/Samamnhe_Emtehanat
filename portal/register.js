
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Supabase Configuration

const SUPABASE_URL =
    "https://dsazusepsysmigukbztk.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_gdZtIl9_hGCfQmI9NDJoFQ_z3H-F8gN";

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// DOM Elements

const registerForm = document.getElementById("registerForm");

const firstNameInput = document.getElementById("firstName");
const lastNameInput = document.getElementById("lastName");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");

const educationLevelSelect =
    document.getElementById("educationLevel");

const gradeSelect = document.getElementById("grade");

const studyFieldGroup =
    document.getElementById("studyFieldGroup");

const studyFieldSelect =
    document.getElementById("studyField");

const registerButton =
    document.getElementById("registerButton");

const registerMessage =
    document.getElementById("registerMessage");

// Grade Options

const gradeOptions = {
    primary: [
        { value: "grade_1", label: "اول" },
        { value: "grade_2", label: "دوم" },
        { value: "grade_3", label: "سوم" },
        { value: "grade_4", label: "چهارم" },
        { value: "grade_5", label: "پنجم" },
        { value: "grade_6", label: "ششم" }
    ],

    lower_secondary: [
        { value: "grade_7", label: "هفتم" },
        { value: "grade_8", label: "هشتم" },
        { value: "grade_9", label: "نهم" }
    ],

    upper_secondary: [
        { value: "grade_10", label: "دهم" },
        { value: "grade_11", label: "یازدهم" },
        { value: "grade_12", label: "دوازدهم" }
    ]
};

// Update Grade Options

educationLevelSelect.addEventListener("change", () => {

    const selectedLevel = educationLevelSelect.value;

    gradeSelect.innerHTML =
        '<option value="">انتخاب پایه</option>';

    const grades = gradeOptions[selectedLevel] || [];

    grades.forEach(grade => {

        const option = document.createElement("option");

        option.value = grade.value;
        option.textContent = grade.label;

        gradeSelect.appendChild(option);

    });

    gradeSelect.disabled = grades.length === 0;

    // Study field is only relevant for upper secondary

    const showStudyField =
        selectedLevel === "upper_secondary";

    studyFieldGroup.hidden = !showStudyField;

    studyFieldSelect.value = "";

});

// Register Student

registerForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    registerMessage.textContent = "";

    const studentData = {

        first_name: firstNameInput.value.trim(),

        last_name: lastNameInput.value.trim(),

        username: usernameInput.value.trim().toLowerCase(),

        password: passwordInput.value,

        education_level: educationLevelSelect.value,

        grade: gradeSelect.value,

        study_field:
            educationLevelSelect.value === "upper_secondary"
                ? (studyFieldSelect.value || null)
                : null

    };

    // Validation

    if (!/^[a-z0-9_]{3,30}$/.test(studentData.username)) {

        registerMessage.textContent =
            "نام کاربری باید ۳ تا ۳۰ کاراکتر و شامل حروف انگلیسی، عدد یا _ باشد.";

        return;

    }

    if (!/^\d{6,}$/.test(studentData.password)) {

        registerMessage.textContent =
            "رمز عبور باید حداقل ۶ رقم باشد.";

        return;

    }

    if (!studentData.education_level || !studentData.grade) {

        registerMessage.textContent =
            "لطفاً مقطع و پایه تحصیلی را انتخاب کنید.";

        return;

    }

    try {

        registerButton.disabled = true;

        registerButton.textContent =
            "در حال ثبت‌نام...";

        const { data, error } =
            await supabase.functions.invoke(
                "student-register",
                {
                    body: studentData
                }
            );

        if (error) {
            throw new Error(
                data?.error || "ثبت‌نام با خطا مواجه شد."
            );
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "ثبت‌نام انجام نشد."
            );
        }

        registerMessage.style.color = "#16a34a";

        registerMessage.textContent =
            "ثبت‌نام با موفقیت انجام شد. اکنون می‌توانید وارد سامانه شوید.";

        registerForm.reset();

        gradeSelect.innerHTML =
            '<option value="">ابتدا مقطع را انتخاب کنید</option>';

        gradeSelect.disabled = true;

        studyFieldGroup.hidden = true;

        // Redirect to login after a short delay

        setTimeout(() => {

            window.location.href = "login.html";

        }, 2000);

    } catch (error) {

        console.error("Registration error:", error);

        registerMessage.style.color = "#dc2626";

        registerMessage.textContent =
            error.message || "خطایی هنگام ثبت‌نام رخ داد.";

    } finally {

        registerButton.disabled = false;

        registerButton.textContent =
            "ایجاد حساب کاربری";

    }

});
