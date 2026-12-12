
import { createClient } from
    "https://esm.sh/@supabase/supabase-js@2";

// ======================================
// Supabase Configuration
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
// DOM Elements
// ======================================

const loginForm = document.getElementById("loginForm");

const usernameInput = document.getElementById("username");

const passwordInput = document.getElementById("password");

const loginButton = document.getElementById("loginButton");

const errorMessage = document.getElementById("errorMessage");

// ======================================
// Login
// ======================================

loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    errorMessage.textContent = "";

    const username = usernameInput.value.trim().toLowerCase();

    const password = passwordInput.value;

    if (!username || !password) {
        errorMessage.textContent =
            "نام کاربری و رمز عبور را وارد کنید.";

        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "در حال ورود...";

    try {

        // ----------------------------------
        // Call Login Edge Function
        // ----------------------------------

        const { data, error } =
            await supabase.functions.invoke(
                "super-admin-login",
                {
                    body: {
                        username,
                        password
                    }
                }
            );

        if (error) {
            throw new Error(
                data?.error || "ورود ناموفق بود."
            );
        }

        if (!data || !data.success) {
            throw new Error(
                data?.error || "نام کاربری یا رمز عبور اشتباه است."
            );
        }

        // ----------------------------------
        // Check User Role
        // ----------------------------------

        if (data.user.role !== "super_admin") {
            throw new Error(
                "این حساب دسترسی ورود به پنل مدیر کل را ندارد."
            );
        }

        // ----------------------------------
        // Save Supabase Session
        // ----------------------------------

        const { error: sessionError } =
            await supabase.auth.setSession({
                access_token: data.session.access_token,
                refresh_token: data.session.refresh_token
            });

        if (sessionError) {
            throw sessionError;
        }

        // ----------------------------------
        // Redirect
        // ----------------------------------

        window.location.href = "dashboard.html";

    } catch (error) {

        console.error("Login error:", error);

        errorMessage.textContent =
            error.message || "خطا در ورود به سامانه.";

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "ورود به پنل";

    }

});
