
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

const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const errorMessage = document.getElementById("errorMessage");

// Login

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    errorMessage.textContent = "";

    if (!username || !password) {
        errorMessage.textContent = "نام کاربری و رمز عبور را وارد کنید.";
        return;
    }

    try {

        loginButton.disabled = true;
        loginButton.textContent = "در حال ورود...";

        const { data, error } = await supabase.functions.invoke(
            "student-login",
            {
                body: {
                    username,
                    password
                }
            }
        );

        if (error) {
            throw new Error(
                data?.error || "نام کاربری یا رمز عبور اشتباه است."
            );
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "ورود به سامانه ناموفق بود."
            );
        }

        // Get user information

        const profile = data.profile || data.user || data;

        const role = profile.role;

        // Validate role

        if (!["teacher", "student"].includes(role)) {
            throw new Error("نوع حساب کاربری معتبر نیست.");
        }

        // Save Supabase session

        const accessToken =
            data.access_token || data.session?.access_token;

        const refreshToken =
            data.refresh_token || data.session?.refresh_token;

        if (!accessToken || !refreshToken) {
            throw new Error("اطلاعات نشست کاربری دریافت نشد.");
        }

        const { error: sessionError } =
            await supabase.auth.setSession({
                access_token: accessToken,
                refresh_token: refreshToken
            });

        if (sessionError) {
            throw sessionError;
        }

        // Redirect based on role

        if (role === "teacher") {
            window.location.href = "../teacher/index.html";
        }

        if (role === "student") {
            window.location.href = "../student/index.html";
        }

    } catch (error) {

        console.error("Login error:", error);

        errorMessage.textContent =
            error.message || "خطایی هنگام ورود رخ داد.";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "ورود به حساب";

    }

});
