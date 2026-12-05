/* =====================================================
   CARD4ME APP.JS
   PART 1A — CORE API + AUTHENTICATION FOUNDATION
===================================================== */


/* =====================================================
   COPY VIRTUAL ACCOUNT NUMBER
===================================================== */

function copyVirtualAccountNumber(accountNumber, button) {

    if (!accountNumber) {
        return;
    }

    navigator.clipboard.writeText(accountNumber)
        .then(() => {

            const originalText = button.textContent;

            button.textContent = "Copied";

            setTimeout(() => {
                button.textContent = originalText;
            }, 1500);
        })
        .catch(() => {

            showCard4MeAlert(
                "Unable to copy the account number. Please copy it manually.",
                "error",
                "Copy failed"
            );
        });
}

/* =====================================================
   API CONFIGURATION
===================================================== */


/* =====================================================
   CARD4ME PROFESSIONAL ALERTS
===================================================== */

function showCard4MeAlert(message, type = "info", title = "") {
    const existing = document.getElementById("card4meAlert");
    if (existing) existing.remove();

    const titles = {
        success: "Success",
        error: "Something went wrong",
        warning: "Attention",
        info: "CARD4ME"
    };

    const icons = {
        success: "✓",
        error: "!",
        warning: "!",
        info: "i"
    };

    const alertTitle = title || titles[type] || titles.info;
    const icon = icons[type] || icons.info;

    const box = document.createElement("div");
    box.id = "card4meAlert";
    box.className = `card4me-alert card4me-alert-${type}`;

    const iconElement = document.createElement("div");
    iconElement.className = "card4me-alert-icon";
    iconElement.textContent = icon;

    const contentElement = document.createElement("div");
    contentElement.className = "card4me-alert-content";

    const titleElement = document.createElement("strong");
    titleElement.textContent = alertTitle;

    const messageElement = document.createElement("span");
    messageElement.textContent = message;

    contentElement.appendChild(titleElement);
    contentElement.appendChild(messageElement);

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "card4me-alert-close";
    closeButton.setAttribute("aria-label", "Close notification");
    closeButton.textContent = "×";

    box.appendChild(iconElement);
    box.appendChild(contentElement);
    box.appendChild(closeButton);

    document.body.appendChild(box);

    requestAnimationFrame(() => {
        box.classList.add("show");
    });

    const close = () => {
        box.classList.remove("show");
        setTimeout(() => box.remove(), 250);
    };

    box.querySelector(".card4me-alert-close").addEventListener(
        "click",
        close
    );

    setTimeout(close, type === "error" ? 5000 : 3500);
}

const API_BASE =
    "https://card4me-backend-1.onrender.com";


/* =====================================================
   AUTHENTICATION STORAGE KEYS
===================================================== */

const AUTH_TOKEN_KEY =
    "card4me_token";

const AUTH_USER_KEY =
    "card4me_user";


/*
 * Legacy keys are kept for compatibility with
 * older CARD4ME pages.
 */

const LEGACY_LOGIN_KEY =
    "card4meLoggedIn";

const LEGACY_USER_KEY =
    "card4meUser";


/* =====================================================
   GET AUTH TOKEN
===================================================== */

function getToken() {

    try {

        return sessionStorage.getItem(
            AUTH_TOKEN_KEY
        );

    } catch (error) {

        console.warn(
            "Unable to read authentication token."
        );

        return null;

    }

}


/* =====================================================
   GET CURRENT USER
===================================================== */

function getUser() {

    try {

        const saved =
            sessionStorage.getItem(
                AUTH_USER_KEY
            ) ||
            localStorage.getItem(
                AUTH_USER_KEY
            );


        if (!saved) {

            return null;

        }


        const user =
            JSON.parse(saved);


        if (
            !user ||
            typeof user !== "object"
        ) {

            return null;

        }


        return user;

    } catch (error) {

        console.warn(
            "Unable to read saved user."
        );

        return null;

    }

}


/* =====================================================
   SAVE AUTHENTICATION
===================================================== */

function saveAuth(token, user) {

    if (!token || !user) {

        throw new Error(
            "Invalid authentication data."
        );

    }


    sessionStorage.setItem(
        AUTH_TOKEN_KEY,
        token
    );


    sessionStorage.setItem(
        AUTH_USER_KEY,
        JSON.stringify(user)
    );


    /*
     * Compatibility with older CARD4ME pages.
     */

    localStorage.setItem(
        LEGACY_LOGIN_KEY,
        "true"
    );


    localStorage.setItem(
        LEGACY_USER_KEY,
        JSON.stringify(user)
    );

}


/* =====================================================
   CLEAR AUTHENTICATION
===================================================== */

function clearAuth() {

    try {

        sessionStorage.removeItem(
            AUTH_TOKEN_KEY
        );

        sessionStorage.removeItem(
            AUTH_USER_KEY
        );

        localStorage.removeItem(
            AUTH_TOKEN_KEY
        );

        localStorage.removeItem(
            AUTH_USER_KEY
        );

        localStorage.removeItem(
            LEGACY_LOGIN_KEY
        );

        localStorage.removeItem(
            LEGACY_USER_KEY
        );

        /*
         * Payment/virtual-account information is
         * session-only and should disappear on logout.
         */

        sessionStorage.removeItem(
            "card4me_payment"
        );

        sessionStorage.removeItem(
            "card4me_virtual_account"
        );

    } catch (error) {

        console.warn(
            "Unable to completely clear authentication."
        );

    }

}


/* =====================================================
   CHECK LOGIN STATUS
===================================================== */

function isLoggedIn() {

    const token =
        getToken();

    const user =
        getUser();


    return Boolean(
        token &&
        user &&
        user.id
    );

}


/* =====================================================
   REQUIRE LOGIN
===================================================== */

function requireLogin() {

    if (
        !isLoggedIn()
    ) {

        window.location.replace(
            "login.html"
        );

        return false;

    }


    return true;

}


/* =====================================================
   API REQUEST HELPER
===================================================== */

async function apiRequest(
    url,
    options = {}
) {

    const requestOptions = {
        ...options
    };


    /*
     * Clone headers so the original options
     * object is not modified.
     */

    requestOptions.headers = {
        ...(options.headers || {})
    };


    /*
     * Add JSON content type when appropriate.
     */

    if (
        requestOptions.body &&
        typeof requestOptions.body === "string" &&
        !requestOptions.headers[
            "Content-Type"
        ]
    ) {

        requestOptions.headers[
            "Content-Type"
        ] =
            "application/json";

    }


    /*
     * Add authentication token.
     */

    const token =
        getToken();


    if (token) {

        requestOptions.headers[
            "Authorization"
        ] =
            `Bearer ${token}`;

    }


    let response;


    try {

        response =
            await fetch(
                `${API_BASE}${url}`,
                requestOptions
            );

    } catch (error) {

        throw new Error(
            "Unable to connect to CARD4ME. Please check your internet connection."
        );

    }


    let result =
        null;


    try {

        result =
            await response.json();

    } catch (error) {

        result = null;

    }


    /*
     * Authentication expired/invalid.
     */

    if (
        response.status === 401
    ) {

        clearAuth();


        /*
         * Don't redirect repeatedly if we are
         * already on the login page.
         */

        const currentPage =
            window.location.pathname
                .split("/")
                .pop()
                .toLowerCase();


        if (
            currentPage !== "login.html"
        ) {

            window.location.replace(
                "login.html"
            );

        }


        throw new Error(
            result?.message ||
            "Authentication required."
        );

    }


    /*
     * Other backend errors.
     */

    if (
        !response.ok
    ) {

        throw new Error(
            result?.message ||
            "CARD4ME request failed."
        );

    }


    return result;

}


/* =====================================================
   MONEY FORMATTER
===================================================== */

function money(amount) {

    const value =
        Number(amount);


    const safeValue =
        Number.isFinite(value)
            ? value
            : 0;


    try {

        return new Intl.NumberFormat(
            "en-NG",
            {
                style: "currency",
                currency: "NGN",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        ).format(
            safeValue
        );

    } catch (error) {

        return `₦${safeValue.toFixed(2)}`;

    }

}


/* =====================================================
   MOBILE MENU
===================================================== */

function toggleMenu() {

    const nav =
        document.getElementById("mainNav") ||
        document.getElementById("nav");

    const button =
        document.querySelector(".menu") ||
        document.querySelector(".menu-btn");

    if (!nav) {
        console.warn("Navigation element not found.");
        return;
    }

    const isOpen = nav.classList.toggle("active");

    nav.classList.toggle("open", isOpen);

    if (button) {
        button.setAttribute(
            "aria-expanded",
            String(isOpen)
        );
    }

}

/* =====================================================
   PART 1B — LOGIN + REGISTRATION + LOGOUT
===================================================== */


/* =====================================================
   LOGIN
===================================================== */

async function loginUser(event) {

    if (event) {
        event.preventDefault();
    }


    const emailInput =
        document.getElementById("email");

    const passwordInput =
        document.getElementById("password");

    const loginButton =
        document.getElementById("loginButton");


    const email =
        emailInput
            ? emailInput.value.trim().toLowerCase()
            : "";

    const password =
        passwordInput
            ? passwordInput.value
            : "";


    if (!email) {

        showCard4MeAlert("Please enter your email address.", "warning", "Email required");

        if (emailInput) {
            emailInput.focus();
        }

        return false;

    }


    if (!password) {

        showCard4MeAlert("Please enter your password.", "warning", "Password required");

        if (passwordInput) {
            passwordInput.focus();
        }

        return false;

    }


    if (loginButton) {

        loginButton.disabled = true;

        loginButton.textContent =
            "Signing in...";

    }


    try {

        const result =
            await apiRequest(
                "/api/auth/login",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        email: email,
                        password: password
                    })
                }
            );


        if (
            !result ||
            result.success === false
        ) {

            throw new Error(
                result?.message ||
                "Login failed."
            );

        }


        /*
         * Support both:
         *
         * result.token
         *
         * and:
         *
         * result.data.token
         */

        const token =
            result.token ||
            result?.data?.token;


        const user =
            result.user ||
            result?.data?.user;


        if (!token || !user) {

            throw new Error(
                "Login response was incomplete."
            );

        }


        saveAuth(
            token,
            user
        );

        localStorage.setItem(
            "card4me_show_welcome",
            "true"
        );


        /*
         * Go to dashboard only after
         * authentication has been saved.
         */

        showCard4MeAlert(
            "You have logged in successfully.",
            "success",
            "Login Successful"
        );

        window.location.replace(
            "dashboard.html"
        );


        return true;

    } catch (error) {

        console.warn(
            "Login failed:",
            error.message
        );


        showCard4MeAlert(error.message || "Unable to login. Please try again.", "error", "Login failed");


        if (loginButton) {

            loginButton.disabled =
                false;

            loginButton.textContent =
                "Login";

        }


        return false;

    }

}


/* =====================================================
   REGISTRATION
===================================================== */

async function registerUser(event) {

    if (event) {
        event.preventDefault();
    }


    const fullNameInput =
        document.getElementById("fullName");

    const emailInput =
        document.getElementById("email");

    const phoneInput =
        document.getElementById("phone");

    const referralCodeInput =
        document.getElementById("referralCode");

    /* =========================================
       AUTO-FILL REFERRAL CODE FROM URL
    ========================================= */

    if (referralCodeInput) {
        const params =
            new URLSearchParams(window.location.search);

        const referralFromUrl =
            (params.get("ref") || "")
                .trim()
                .toUpperCase();

        if (referralFromUrl) {
            referralCodeInput.value =
                referralFromUrl;
        }
    }

    const passwordInput =
        document.getElementById("password");

    const confirmPasswordInput =
        document.getElementById(
            "confirmPassword"
        );

    const registerButton =
        document.getElementById(
            "registerButton"
        );


    const fullName =
        fullNameInput
            ? fullNameInput.value.trim()
            : "";

    const email =
        emailInput
            ? emailInput.value.trim().toLowerCase()
            : "";

    const phone =
        phoneInput
            ? phoneInput.value
                .replace(/\s+/g, "")
                .trim()
            : "";

    const referralCode =
        referralCodeInput
            ? referralCodeInput.value
                .trim()
                .toUpperCase()
            : "";

    const password =
        passwordInput
            ? passwordInput.value
            : "";

    const confirmPassword =
        confirmPasswordInput
            ? confirmPasswordInput.value
            : "";


    if (!fullName) {

        showCard4MeAlert("Please enter your full name.", "warning", "Name required");

        if (fullNameInput) {
            fullNameInput.focus();
        }

        return false;

    }


    if (fullName.length < 2) {

        showCard4MeAlert("Please enter a valid full name.", "warning", "Invalid name");

        if (fullNameInput) {
            fullNameInput.focus();
        }

        return false;

    }


    if (!email) {

        showCard4MeAlert("Please enter your email address.", "warning", "Email required");

        if (emailInput) {
            emailInput.focus();
        }

        return false;

    }


    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if (
        !emailPattern.test(email)
    ) {

        showCard4MeAlert("Please enter a valid email address.", "warning", "Invalid email");

        if (emailInput) {
            emailInput.focus();
        }

        return false;

    }


    if (!phone) {

        showCard4MeAlert("Please enter your phone number.", "warning", "Phone required");

        if (phoneInput) {
            phoneInput.focus();
        }

        return false;

    }


    if (
        phone.length < 7 ||
        phone.length > 15
    ) {

        showCard4MeAlert("Please enter a valid phone number.", "warning", "Invalid phone number");

        if (phoneInput) {
            phoneInput.focus();
        }

        return false;

    }


    if (!password) {

        showCard4MeAlert("Please create a password.", "warning", "Password required");

        if (passwordInput) {
            passwordInput.focus();
        }

        return false;

    }


    if (password.length < 6) {

        showCard4MeAlert("Password must be at least 6 characters.", "warning", "Weak password");

        if (passwordInput) {
            passwordInput.focus();
        }

        return false;

    }


    /*
     * Only check confirmation when the
     * confirmation field exists.
     */

    if (
        confirmPasswordInput &&
        password !== confirmPassword
    ) {

        showCard4MeAlert("The passwords you entered do not match.", "warning", "Password mismatch");

        confirmPasswordInput.focus();

        return false;

    }


    if (registerButton) {

        registerButton.disabled =
            true;

        registerButton.textContent =
            "Creating account...";

    }


    try {

        const result =
            await apiRequest(
                "/api/auth/register",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        fullName: fullName,
                        email: email,
                        phone: phone,
                        password: password,
                        referralCode: referralCode || undefined
                    })
                }
            );


        if (
            !result ||
            result.success === false
        ) {

            throw new Error(
                result?.message ||
                "Registration failed."
            );

        }


        showCard4MeAlert(result.message || "Account created successfully. Please login.", "success", "Account created");


        /*
         * Registration does not automatically
         * create a login session.
         */

        window.location.replace(
            "login.html"
        );


        return true;

    } catch (error) {

        console.warn(
            "Registration failed:",
            error.message
        );


        const registrationError =
            error.message || "Unable to create your account.";

        const alreadyExists =
            /already exists|already registered|email.*exist|phone.*exist|duplicate/i.test(
                registrationError
            );

        showCard4MeAlert(
            registrationError,
            alreadyExists ? "warning" : "error",
            alreadyExists ? "User Already Exists" : "Registration failed"
        );


        if (registerButton) {

            registerButton.disabled =
                false;

            registerButton.textContent =
                "Create Account";

        }


        return false;

    }

}


/* =====================================================
   LOGOUT
===================================================== */

function logoutUser() {

    clearAuth();


    /*
     * Clear only CARD4ME session/payment
     * information. We do not touch unrelated
     * browser storage.
     */

    try {

        sessionStorage.clear();

    } catch (error) {

        console.warn(
            "Unable to clear session storage."
        );

    }


    window.location.replace(
        "login.html"
    );

}


/* =====================================================
   AUTO-ATTACH AUTH FORMS
===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const menuButton =
            document.querySelector(".menu") ||
            document.querySelector(".menu-btn");

        if (
            menuButton &&
            !menuButton.hasAttribute("onclick")
        ) {
            menuButton.addEventListener(
                "click",
                toggleMenu
            );
        }

        const loginForm =
            document.getElementById(
                "loginForm"
            );


        if (loginForm) {

            loginForm.addEventListener(
                "submit",
                loginUser
            );

        }


        const registerForm =
            document.getElementById(
                "registerForm"
            );


        if (registerForm) {

            registerForm.addEventListener(
                "submit",
                registerUser
            );

        }


        /*
         * Logout buttons can use:
         *
         * onclick="logoutUser()"
         *
         * or:
         *
         * data-action="logout"
         */

        const logoutButtons =
            document.querySelectorAll(
                '[data-action="logout"]'
            );


        logoutButtons.forEach(
            function (button) {

                button.addEventListener(
                    "click",
                    function (event) {

                        event.preventDefault();

                        logoutUser();

                    }
                );

            }
        );

    },
    { once: true }
);

/* =====================================================
   PART 1C — WALLET + FUNDING
===================================================== */


/* =====================================================
   LOAD WALLET BALANCE
===================================================== */

async function loadWallet() {

    const user =
        getUser();


    if (
        !user ||
        !user.id
    ) {

        throw new Error(
            "Authentication required."
        );

    }


    const result =
        await apiRequest(
            `/api/wallet/${encodeURIComponent(user.id)}`
        );


    if (
        !result ||
        result.success === false
    ) {

        throw new Error(
            result?.message ||
            "Unable to load wallet."
        );

    }


    /*
     * Support the backend response whether
     * balance is returned directly or inside data.
     */

    let balance;


    if (
        result?.data &&
        typeof result.data === "object"
    ) {

        balance =
            result.data.balance;

    }


    if (
        balance === undefined &&
        result.balance !== undefined
    ) {

        balance =
            result.balance;

    }

    if (
        balance === undefined &&
        result.wallet &&
        result.wallet.balanceNaira !== undefined
    ) {

        balance =
            result.wallet.balanceNaira;

    }


    const numericBalance =
        Number(balance);


    const safeBalance =
        Number.isFinite(numericBalance)
            ? numericBalance
            : 0;


    /*
     * Update wallet page balance.
     */

    const walletBalance =
        document.getElementById(
            "walletBalance"
        );


    if (walletBalance) {

        walletBalance.textContent =
            money(safeBalance);

    }


    /*
     * Update dashboard balance.
     */

    const dashBalance =
        document.getElementById(
            "dashBalance"
        );


    if (dashBalance) {

        dashBalance.textContent =
            money(safeBalance);

    }


    /*
     * This local value is ONLY a display cache.
     * The backend remains the source of truth.
     */

    try {

        localStorage.setItem(
            "card4me_balance",
            String(safeBalance)
        );

    } catch (error) {

        console.warn(
            "Unable to save balance display cache."
        );

    }


    return safeBalance;

}


/* =====================================================
   FUND WALLET
===================================================== */

async function fundWallet(event) {

    if (event) {

        event.preventDefault();

    }


    if (!requireLogin()) {

        return false;

    }


    const amountInput =
        document.getElementById(
            "fundAmount"
        );


    const submitButton =
        document.querySelector(
            "#fundWalletForm button[type='submit']"
        );


    const rawAmount =
        amountInput
            ? amountInput.value.trim()
            : "";


    const amount =
        Number(rawAmount);


    /*
     * Frontend validation.
     *
     * The backend must still validate
     * everything independently.
     */

    if (
        !Number.isFinite(amount) ||
        amount < 500
    ) {

        showCard4MeAlert(
            "Minimum wallet funding amount is ₦500.",
            "warning",
            "Amount too low"
        );

        if (amountInput) {

            amountInput.focus();

        }

        return false;

    }


    if (amount > 1000000) {

        showCard4MeAlert(
            "Maximum wallet funding amount is ₦1,000,000.",
            "warning",
            "Amount too high"
        );

        if (amountInput) {

            amountInput.focus();

        }

        return false;

    }


    if (submitButton) {

        submitButton.disabled =
            true;

        submitButton.textContent =
            "Processing...";

    }


    try {

        /*
         * This endpoint creates the Flutterwave
         * virtual account/payment information.
         *
         * It does NOT directly credit the wallet.
         */

        const result =
            await apiRequest(
                "/api/flutterwave/virtual-account",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        amount: amount
                    })
                }
            );


        if (
            !result ||
            result.success === false
        ) {

            throw new Error(
                result?.message ||
                "Unable to create funding account."
            );

        }


        /*
         * Support the known response structures.
         */

        const account =
            result?.data?.account ||
            result?.account ||
            result?.data;


        if (
            !account ||
            typeof account !== "object"
        ) {

            throw new Error(
                "Funding account information was not returned."
            );

        }


        const customerPayAmount =
            Number(
                account?.customerPayAmount ??
                0
            );

        const transferAmount =
            Number(
                account?.transferAmount ??
                customerPayAmount
            );


        /*
         * Store this only for temporary display.
         * It is NOT trusted as wallet balance.
         */

        try {

            sessionStorage.setItem(
                "card4me_virtual_account",
                JSON.stringify(account)
            );

        } catch (error) {

            console.warn(
                "Unable to save virtual account locally."
            );

        }


        displayVirtualAccount(
            account
        );

        /*
         * The backend returns the exact CARD4ME
         * funding reference. We watch this transaction
         * until Flutterwave confirms the payment and
         * the webhook credits the wallet.
         */
        if (account.reference) {

            startWalletFundingWatcher(
                account.reference,
                amount,
                transferAmount
            );
        }

        showCard4MeAlert(
            `Transfer exactly ₦${transferAmount.toLocaleString()} to the displayed account. Your CARD4ME wallet will be credited ₦${amount.toLocaleString()} after the payment is confirmed. The CARD4ME 10% funding fee is included.`,
            "success",
            "Funding account ready"
        );


        /*
         * Refresh the authoritative wallet balance.
         *
         * The balance should normally remain unchanged
         * until the payment is actually confirmed.
         */

        try {

            await loadWallet();

        } catch (error) {

            console.warn(
                "Wallet refresh failed after funding setup."
            );

        }


        return true;

    } catch (error) {

        console.warn(
            "Wallet funding failed:",
            error.message
        );


        showCard4MeAlert(
            error.message ||
            "Unable to start wallet funding.",
            "error",
            "Funding failed"
        );


        return false;

    } finally {

        if (submitButton) {

            submitButton.disabled =
                false;

            submitButton.textContent =
                "Fund Wallet";

        }

    }

}



/* =====================================================
   TRANSACTION RESULT
===================================================== */

function showCard4MeTransactionResult({
    status = "success",
    title = "",
    message = "",
    details = [],
    clearPhoneOnDone = false
} = {}) {

    const existing =
        document.getElementById("card4meTransactionResult");

    if (existing) {
        existing.remove();
    }

    const config = {
        success: {
            icon: "✅",
            title: title || "Transaction Successful"
        },
        failed: {
            icon: "❌",
            title: title || "Transaction Failed"
        },
        pending: {
            icon: "⏳",
            title: title || "Transaction Pending"
        }
    };

    const current =
        config[status] || config.success;

    const escape = (value) =>
        String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    const detailHtml =
        details
            .filter(item => item && item.label)
            .map(item => `
                <div class="card4me-transaction-detail">
                    <span>${escape(item.label)}</span>
                    <strong>${escape(item.value)}</strong>
                </div>
            `)
            .join("");

    const overlay =
        document.createElement("div");

    overlay.id =
        "card4meTransactionResult";

    overlay.className =
        "card4me-transaction-overlay";

    overlay.innerHTML = `
        <div class="card4me-transaction-card">

            <div class="card4me-transaction-icon">
                ${current.icon}
            </div>

            <h2>${escape(current.title)}</h2>

            <p class="card4me-transaction-message">
                ${escape(message)}
            </p>

            ${
                detailHtml
                    ? `
                        <div class="card4me-transaction-details">
                            ${detailHtml}
                        </div>
                    `
                    : ""
            }

            <button
                type="button"
                class="card4me-transaction-done"
                onclick="closeCard4MeTransactionResult(${clearPhoneOnDone})"
            >
                Done
            </button>

        </div>
    `;

    document.body.appendChild(overlay);
}


function closeCard4MeTransactionResult(clearPhone = false) {

    const element =
        document.getElementById(
            "card4meTransactionResult"
        );

    if (element) {
        element.remove();
    }

    if (clearPhone) {

        const phoneInput =
            document.getElementById("dphone");

        const networkSelect =
            document.getElementById("dnetwork");

        const planSelect =
            document.getElementById("bundle");

        const amountInput =
            document.getElementById("dataAmount");

        const planSelectBox =
            document.getElementById("card4mePlanSelect");

        const planTrigger =
            document.getElementById("card4mePlanTrigger");

        const planLabel =
            document.getElementById("card4mePlanLabel");

        const planMenu =
            document.getElementById("card4mePlanMenu");

        if (phoneInput) {
            phoneInput.value = "";
        }

        if (networkSelect) {
            networkSelect.value = "";
        }

        if (typeof filterDataPlans === "function") {
            filterDataPlans();
        }

        if (planSelect) {
            planSelect.value = "";
        }

        if (amountInput) {
            amountInput.value = "";
        }

        if (planLabel) {
            planLabel.textContent = "Select a data plan";
        }

        if (planMenu) {
            planMenu.innerHTML = "";
        }

        if (planSelectBox) {
            planSelectBox.classList.remove("open");
        }

        if (planTrigger) {
            planTrigger.setAttribute("aria-expanded", "false");
        }
    }
}


function maskCard4MePhone(phone) {

    const value =
        String(phone || "");

    if (value.length < 7) {
        return value;
    }

    return (
        value.slice(0, 3) +
        "••••" +
        value.slice(-4)
    );
}



/* =====================================================
   WALLET FUNDING STATUS WATCHER
===================================================== */

let card4meFundingWatcher = null;

function startWalletFundingWatcher(
    reference,
    walletAmount,
    amountPaid
) {

    if (!reference) {
        return;
    }

    if (card4meFundingWatcher) {

        clearInterval(
            card4meFundingWatcher
        );

        card4meFundingWatcher = null;
    }

    let checks = 0;

    const maxChecks = 120;

    const checkFunding = async () => {

        checks++;

        try {

            const result =
                await apiRequest(
                    "/api/flutterwave/funding-status/" +
                    encodeURIComponent(reference)
                );

            if (
                !result ||
                !result.success
            ) {
                return;
            }

            /*
             * Actual wallet funding confirmed.
             */
            if (
                result.status === "success" &&
                result.verified === true
            ) {

                clearInterval(
                    card4meFundingWatcher
                );

                card4meFundingWatcher = null;

                try {

                    sessionStorage.removeItem(
                        "card4me_virtual_account"
                    );

                } catch (_) {}

                try {

                    await loadWallet();

                } catch (error) {

                    console.warn(
                        "Wallet refresh after funding failed:",
                        error.message
                    );
                }

                showCard4MeTransactionResult({
                    status: "success",
                    title:
                        "Transaction Successful",
                    message:
                        "Your wallet has been funded successfully.",
                    details: [
                        {
                            label:
                                "Wallet credited",
                            value:
                                `₦${Number(
                                    result.walletAmount ||
                                    walletAmount ||
                                    0
                                ).toLocaleString("en-NG")}`
                        },
                        {
                            label:
                                "Amount paid",
                            value:
                                `₦${Number(
                                    result.amountPaid ||
                                    amountPaid ||
                                    0
                                ).toLocaleString("en-NG")}`
                        },
                        {
                            label:
                                "Transaction ID",
                            value:
                                result.transactionId ||
                                reference
                        }
                    ]
                });

                return;
            }

            /*
             * Backend-confirmed failure.
             */
            if (
                result.status === "failed"
            ) {

                clearInterval(
                    card4meFundingWatcher
                );

                card4meFundingWatcher = null;

                showCard4MeTransactionResult({
                    status: "failed",
                    title:
                        "Transaction Failed",
                    message:
                        "Your wallet funding transaction was not completed.",
                    details: [
                        {
                            label:
                                "Transaction ID",
                            value:
                                result.transactionId ||
                                reference
                        }
                    ]
                });

                return;
            }

            /*
             * Stop after approximately 10 minutes.
             * The backend remains authoritative.
             */
            if (checks >= maxChecks) {

                clearInterval(
                    card4meFundingWatcher
                );

                card4meFundingWatcher = null;

                showCard4MeTransactionResult({
                    status: "pending",
                    title:
                        "Transaction Pending",
                    message:
                        "We have not received final confirmation yet. Your wallet will only be credited after the payment is confirmed.",
                    details: [
                        {
                            label:
                                "Transaction ID",
                            value:
                                reference
                        }
                    ]
                });
            }

        } catch (error) {

            console.warn(
                "Funding status check failed:",
                error.message
            );
        }
    };

    /*
     * Check immediately, then every 5 seconds.
     */
    checkFunding();

    card4meFundingWatcher =
        setInterval(
            checkFunding,
            5000
        );
}


/* =====================================================
   DISPLAY VIRTUAL ACCOUNT
===================================================== */

function displayVirtualAccount(
    account
) {

    const details =
        document.getElementById(
            "virtualAccountDetails"
        );


    const content =
        document.getElementById(
            "virtualAccountContent"
        );


    if (!content) {

        return;

    }


    const accountNumber =
        account?.account_number ||
        account?.accountNumber ||
        account?.number ||
        "";


    const accountName =
        account?.account_name ||
        account?.accountName ||
        account?.name ||
        "";


    const bankName =
        account?.bank_name ||
        account?.bankName ||
        account?.bank ||
        "";


    const narration =
        account?.narration ||
        account?.reference ||
        "";


    const walletAmount =
        Number(account?.amount || 0);

    const fundingFee =
        Number(
            account?.fundingFee ??
            Math.round(walletAmount * 0.01 * 100) / 100
        );

    const customerPayAmount =
        Number(
            account?.customerPayAmount ??
            (walletAmount + fundingFee)
        );

    const transferAmount =
        Number(
            account?.transferAmount ??
            customerPayAmount
        );

    content.innerHTML = `
        <div class="virtual-account-card">

            <div class="virtual-account-row">
                <span>Wallet Funding</span>
                <strong>₦${walletAmount.toLocaleString()}</strong>
            </div>

            <div class="virtual-account-row">
                <span>CARD4ME Fee (1%)</span>
                <strong>₦${fundingFee.toLocaleString()}</strong>
            </div>

            <div class="virtual-account-row">
                <span>Amount to Transfer</span>
                <strong>₦${transferAmount.toLocaleString()}</strong>
            </div>

            <div class="virtual-account-row">
                <span>Bank</span>
                <strong>
                    ${escapeHtml(bankName || "Unavailable")}
                </strong>
            </div>

            <div class="virtual-account-row">
                <span>Account Name</span>
                <strong>
                    ${escapeHtml(accountName || "Unavailable")}
                </strong>
            </div>

            <div class="virtual-account-row">
                <span>Account Number</span>
                <strong>
                    ${escapeHtml(accountNumber || "Unavailable")}

                    ${
                        accountNumber
                            ? `
                                <button
                                    type="button"
                                    class="copy-account-button"
                                    onclick="copyVirtualAccountNumber('${escapeHtml(accountNumber)}', this)"
                                >
                                    Copy
                                </button>
                            `
                            : ""
                    }
                </strong>
            </div>

            ${
                narration
                    ? `
                        <div class="virtual-account-row">
                            <span>Reference</span>
                            <strong>
                                ${escapeHtml(narration)}
                            </strong>
                        </div>
                    `
                    : ""
            }

        </div>
    `;


    if (details) {

        details.style.display =
            "block";

    }

}


/* =====================================================
   LOAD SAVED VIRTUAL ACCOUNT
===================================================== */

function loadSavedVirtualAccount() {

    try {

        const saved =
            sessionStorage.getItem(
                "card4me_virtual_account"
            );


        if (!saved) {

            return null;

        }


        const account =
            JSON.parse(saved);


        if (
            !account ||
            typeof account !== "object"
        ) {

            return null;

        }


        displayVirtualAccount(
            account
        );


        return account;

    } catch (error) {

        console.warn(
            "Unable to restore virtual account."
        );

        return null;

    }

}

/* =====================================================
   PART 1D — TRANSACTIONS
===================================================== */


/* =====================================================
   LOAD TRANSACTIONS
===================================================== */

async function loadTransactions() {

    const user =
        getUser();


    if (
        !user ||
        !user.id
    ) {

        throw new Error(
            "Authentication required."
        );

    }


    const list =
        document.getElementById(
            "transactionsList"
        );


    const empty =
        document.getElementById(
            "emptyTransactions"
        );


    const loading =
        document.getElementById(
            "transactionsLoading"
        );


    const errorBox =
        document.getElementById(
            "transactionsError"
        );


    if (loading) {

        loading.style.display =
            "block";

    }


    if (errorBox) {

        errorBox.style.display =
            "none";

    }


    try {

        const result =
            await apiRequest(
                `/api/transactions/${encodeURIComponent(user.id)}`
            );


        if (
            !result ||
            result.success === false
        ) {

            throw new Error(
                result?.message ||
                "Unable to load transactions."
            );

        }


        /*
         * Support the different possible
         * backend response structures.
         */

        const transactions =
            Array.isArray(
                result?.data?.transactions
            )
                ? result.data.transactions

                : Array.isArray(
                    result?.data
                )
                    ? result.data

                    : Array.isArray(
                        result?.transactions
                    )
                        ? result.transactions

                        : [];


        if (loading) {

            loading.style.display =
                "none";

        }


        if (!list) {

            return transactions;

        }


        list.innerHTML =
            "";


        if (!transactions.length) {

            if (empty) {

                empty.style.display =
                    "block";

            }

            return [];

        }


        if (empty) {

            empty.style.display =
                "none";

        }


        transactions.forEach(
            function (transaction) {

                const html =
                    transactionHtml(
                        transaction
                    );


                if (html) {

                    list.insertAdjacentHTML(
                        "beforeend",
                        html
                    );

                }

            }
        );


        return transactions;

    } catch (error) {

        if (loading) {

            loading.style.display =
                "none";

        }


        if (errorBox) {

            errorBox.textContent =
                error.message ||
                "Unable to load transactions.";

            errorBox.style.display =
                "block";

        }


        console.warn(
            "Transaction loading failed:",
            error.message
        );


        throw error;

    }

}


/* =====================================================
   TRANSACTION HTML
===================================================== */

function transactionHtml(
    transaction
) {

    if (
        !transaction ||
        typeof transaction !== "object"
    ) {

        return "";

    }


    const type =
        escapeHtml(
            formatTransactionType(
                transaction.type
            )
        );


    const status =
        String(
            transaction.status ||
            "pending"
        )
            .trim()
            .toLowerCase();


    const safeStatus =
        escapeHtml(
            capitalize(status)
        );


    const numericAmount =
        Number(
            transaction.amount
        );


    const amount =
        money(
            Number.isFinite(
                numericAmount
            )
                ? numericAmount
                : 0
        );


    let transactionDetails =
        transaction.details ||
        "CARD4ME transaction";

    try {
        const parsedDetails =
            typeof transactionDetails === "string"
                ? JSON.parse(transactionDetails)
                : transactionDetails;

        if (
            parsedDetails &&
            typeof parsedDetails === "object"
        ) {
            transactionDetails =
                parsedDetails.type ||
                parsedDetails.description ||
                parsedDetails.narration ||
                "CARD4ME transaction";
        }
    } catch (error) {
        transactionDetails =
            String(transactionDetails);
    }

    const details =
        escapeHtml(
            transactionDetails
        );


    const reference =
        escapeHtml(
            transaction.reference ||
            "No reference"
        );


    const date =
        escapeHtml(
            formatTransactionDate(
                transaction.created_at ||
                transaction.createdAt
            )
        );


    let statusClass =
        "transaction-pending";


    if (
        status === "success" ||
        status === "successful" ||
        status === "completed"
    ) {

        statusClass =
            "transaction-success";

    }


    if (
        status === "failed" ||
        status === "cancelled" ||
        status === "canceled"
    ) {

        statusClass =
            "transaction-failed";

    }


    return `
        <article class="transaction-item">

            <div class="transaction-main">

                <h3>
                    ${type}
                </h3>

                <p>
                    ${details}
                </p>

                <small>
                    Ref: ${reference}
                </small>

                <small>
                    ${date}
                </small>

            </div>


            <div class="transaction-side">

                <strong>
                    ${amount}
                </strong>

                <span class="${statusClass}">
                    ${safeStatus}
                </span>

            </div>

        </article>
    `;

}


/* =====================================================
   FORMAT TRANSACTION TYPE
===================================================== */

function formatTransactionType(
    type
) {

    const value =
        String(
            type ||
            "transaction"
        )
            .trim()
            .toLowerCase();


    const types = {

        funding:
            "Wallet Funding",

        wallet_funding:
            "Wallet Funding",

        deposit:
            "Wallet Funding",

        airtime:
            "Airtime Purchase",

        airtime_purchase:
            "Airtime Purchase",

        data:
            "Data Purchase",

        data_purchase:
            "Data Purchase",

        service:
            "Service Purchase",

        virtual_account:
            "Virtual Account",

        payment:
            "Payment"

    };


    if (
        types[value]
    ) {

        return types[value];

    }


    return capitalize(
        value.replace(
            /[_-]+/g,
            " "
        )
    );

}


/* =====================================================
   FORMAT TRANSACTION DATE
===================================================== */

function formatTransactionDate(
    value
) {

    if (!value) {

        return "Date unavailable";

    }


    const date =
        new Date(value);


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "Date unavailable";

    }


    try {

        return date.toLocaleString(
            "en-NG",
            {
                dateStyle: "medium",
                timeStyle: "short"
            }
        );

    } catch (error) {

        return date.toLocaleString(
            "en-NG"
        );

    }

}


/* =====================================================
   CAPITALIZE TEXT
===================================================== */

function capitalize(
    value
) {

    const text =
        String(
            value || ""
        )
            .trim();


    if (!text) {

        return "";

    }


    return (
        text.charAt(0).toUpperCase() +
        text.slice(1)
    );

}


/* =====================================================
   HTML ESCAPE
===================================================== */

function escapeHtml(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}

/* =====================================================
   PART 1E — AIRTIME + DATA + SERVICES
===================================================== */


/* =====================================================
   CHECK WALLET BALANCE
===================================================== */

async function checkWalletBalance(
    amount
) {

    const user =
        getUser();


    if (
        !user ||
        !user.id
    ) {

        throw new Error(
            "Authentication required."
        );

    }


    const requestedAmount =
        Number(amount);


    if (
        !Number.isFinite(
            requestedAmount
        ) ||
        requestedAmount <= 0
    ) {

        throw new Error(
            "Invalid amount."
        );

    }


    const balance =
        await loadWallet();


    if (
        balance < requestedAmount
    ) {

        throw new Error(
            "Insufficient wallet balance."
        );

    }


    return true;

}


/* =====================================================
   GENERIC SERVICE PURCHASE
===================================================== */

async function purchaseService(
    config = {}
) {

    if (!requireLogin()) {

        return false;

    }


    const endpoint =
        config.endpoint;


    const amount =
        Number(config.amount);


    const payload =
        config.payload || {};


    if (!endpoint) {

        throw new Error(
            "Service endpoint is not configured."
        );

    }


    if (
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        throw new Error(
            "Please enter a valid amount."
        );

    }


    /*
     * Check the authoritative wallet balance
     * before attempting a purchase.
     */

    await checkWalletBalance(
        amount
    );


    const requiresTransactionPin = [
        "/api/airtime/purchase",
        "/api/data/purchase"
    ].includes(endpoint);

    let requestPayload = payload;

    if (requiresTransactionPin) {
        if (typeof window.card4meRequestTransactionPin !== "function") {
            throw new Error("Transaction PIN dialog is unavailable. Please refresh the page.");
        }

        const transactionPin = await window.card4meRequestTransactionPin();

        if (!transactionPin) {
            return false;
        }

        requestPayload = { ...payload, transactionPin };
    }

    const result =
        await apiRequest(
            endpoint,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify(
                    requestPayload
                )
            }
        );


    if (
        !result ||
        result.success === false
    ) {

        throw new Error(
            result?.message ||
            "Service purchase failed."
        );

    }


    /*
     * Refresh wallet after a successful
     * backend service transaction.
     */

    try {

        await loadWallet();

    } catch (error) {

        console.warn(
            "Wallet refresh after purchase failed."
        );

    }


    return result;

}


/* =====================================================
   AIRTIME PURCHASE
===================================================== */

async function airtimePurchase(
    event
) {

    if (event) {

        event.preventDefault();

    }


    const amountInput =
        document.getElementById(
            "airtimeAmount"
        );


    const phoneInput =
        document.getElementById(
            "airtimePhone"
        );


    const networkInput =
        document.getElementById(
            "airtimeNetwork"
        );


    const amount =
        Number(
            amountInput
                ? amountInput.value
                : 0
        );


    const phone =
        phoneInput
            ? phoneInput.value
                .replace(/\s+/g, "")
                .trim()
            : "";


    const network =
        networkInput
            ? networkInput.value.trim()
            : "";


    if (
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert(
            "Please enter a valid airtime amount."
        );

        return false;

    }


    if (!phone) {

        alert(
            "Please enter the phone number."
        );

        if (phoneInput) {

            phoneInput.focus();

        }

        return false;

    }


    if (!network) {

        alert(
            "Please select a network."
        );

        if (networkInput) {

            networkInput.focus();

        }

        return false;

    }


    /*
     * Show Processing immediately while the backend
     * contacts the provider and confirms the purchase.
     */
    showCard4MeTransactionResult({
        status: "pending",
        title: "Transaction Processing",
        message:
            "Your airtime purchase is being processed. Please wait for confirmation.",
        details: [
            {
                label: "Network",
                value: network
            },
            {
                label: "Phone",
                value: maskCard4MePhone(phone)
            },
            {
                label: "Amount",
                value:
                    `₦${amount.toLocaleString("en-NG")}`
            }
        ]
    });


    try {

        const result =
            await purchaseService(
                {
                    endpoint:
                        "/api/airtime/purchase",

                    amount:
                        amount,

                    payload: {
                        phone:
                            phone,

                        network:
                            network,

                        amount:
                            amount
                    }
                }
            );


        if (!result) {
            return false;
        }

        /*
         * Backend-confirmed pending transaction.
         */
        if (result?.pending === true) {

            showCard4MeTransactionResult({
                status: "pending",
                title: "Transaction Pending",
                message:
                    result.message ||
                    "Your airtime purchase is still being processed.",
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value:
                            maskCard4MePhone(phone)
                    },
                    {
                        label: "Amount",
                        value:
                            `₦${Number(
                                result.amount ||
                                amount
                            ).toLocaleString("en-NG")}`
                    },
                    {
                        label: "Transaction ID",
                        value:
                            result.transactionId ||
                            result.reference ||
                            "N/A"
                    }
                ]
            });

            return true;
        }


        /*
         * Backend-confirmed failure.
         */
        if (
            result?.status === "failed" ||
            result?.failed === true
        ) {

            showCard4MeTransactionResult({
                status: "failed",
                title: "Transaction Failed",
                message:
                    result.message ||
                    "The airtime purchase failed. Your wallet has been refunded.",
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value:
                            maskCard4MePhone(phone)
                    },
                    {
                        label: "Amount",
                        value:
                            `₦${Number(
                                result.amount ||
                                amount
                            ).toLocaleString("en-NG")}`
                    },
                    {
                        label: "Transaction ID",
                        value:
                            result.transactionId ||
                            result.reference ||
                            "N/A"
                    }
                ]
            });

            return false;
        }


        /*
         * Only show SUCCESS after the backend/provider
         * confirms the airtime purchase.
         */
        if (
            !result ||
            result.success === false
        ) {

            throw new Error(
                result?.message ||
                "Airtime purchase failed."
            );
        }


        showCard4MeTransactionResult({
            status: "success",
            title: "Transaction Successful",
            message:
                "Airtime purchase completed successfully.",
            details: [
                {
                    label: "Amount",
                    value:
                        `₦${Number(
                            result.amount ||
                            amount
                        ).toLocaleString("en-NG")}`
                },
                {
                    label: "Network",
                    value: network
                },
                {
                    label: "Phone",
                    value:
                        maskCard4MePhone(phone)
                },
                {
                    label: "Transaction ID",
                    value:
                        result.transactionId ||
                        result.reference ||
                        "N/A"
                }
            ]
        });


        return true;

    } catch (error) {

        console.warn(
            "Airtime purchase failed:",
            error.message
        );


        alert(
            error.message ||
            "Unable to purchase airtime."
        );


        return false;

    }

}


/* =====================================================
   DATA PURCHASE
===================================================== */

async function dataPurchase(
    event
) {

    if (event) {
        event.preventDefault();
    }

    const phoneInput =
        document.getElementById("dataPhone");

    const networkInput =
        document.getElementById("dataNetwork");

    const planInput =
        document.getElementById("dataPlan");

    const amountInput =
        document.getElementById("dataAmount");

    const phone =
        phoneInput
            ? phoneInput.value
                .replace(/\s+/g, "")
                .trim()
            : "";

    const network =
        networkInput
            ? networkInput.value.trim()
            : "";

    const plan =
        planInput
            ? planInput.value.trim()
            : "";

    const amount =
        Number(
            amountInput
                ? amountInput.value
                : 0
        );

    if (!phone) {

        alert("Please enter the phone number.");

        if (phoneInput) {
            phoneInput.focus();
        }

        return false;
    }

    if (!network) {

        alert("Please select a network.");

        if (networkInput) {
            networkInput.focus();
        }

        return false;
    }

    if (!plan) {

        alert("Please select a data plan.");

        if (planInput) {
            planInput.focus();
        }

        return false;
    }

    if (
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        alert("Please select a valid data plan.");

        return false;
    }

    try {

        const result =
            await purchaseService({
                endpoint:
                    "/api/data/purchase",

                amount:
                    amount,

                payload: {
                    phone:
                        phone,

                    network:
                        network,

                    planId:
                        String(plan),

                    amount:
                        amount
                }
            });

        /*
         * Backend-confirmed pending transaction.
         */
        if (result?.pending === true) {

            showCard4MeTransactionResult({
                status: "pending",
                title: "Transaction Pending",
                message:
                    result.message ||
                    "Your data purchase is still being processed.",
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value: maskCard4MePhone(phone)
                    },
                    {
                        label: "Transaction ID",
                        value:
                            result.transactionId ||
                            result.reference ||
                            "N/A"
                    }
                ]
            });

            return true;
        }

        /*
         * Backend-confirmed failure.
         */
        if (
            result?.status === "failed" ||
            result?.failed === true
        ) {

            showCard4MeTransactionResult({
                status: "failed",
                title: "Transaction Failed",
                message:
                    result.message ||
                    "The data purchase failed. Your wallet has been refunded.",
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value: maskCard4MePhone(phone)
                    },
                    {
                        label: "Transaction ID",
                        value:
                            result.transactionId ||
                            result.reference ||
                            "N/A"
                    }
                ]
            });

            return false;
        }

        /*
         * Only show SUCCESS when purchaseService()
         * has received a successful backend response.
         */
        if (
            !result ||
            result.success === false
        ) {
            throw new Error(
                result?.message ||
                "Data purchase failed."
            );
        }

        showCard4MeTransactionResult({
            status: "success",
            title: "Transaction Successful",
            message:
                "Data bundle purchased successfully.",
            details: [
                {
                    label: "Amount",
                    value:
                        `₦${Number(
                            result.amount ||
                            amount
                        ).toLocaleString("en-NG")}`
                },
                {
                    label: "Network",
                    value: network
                },
                {
                    label: "Phone",
                    value:
                        maskCard4MePhone(phone)
                },
                {
                    label: "Transaction ID",
                    value:
                        result.transactionId ||
                        result.reference ||
                        "N/A"
                }
            ]
        });

        return true;

    } catch (error) {

        console.warn(
            "Data purchase failed:",
            error.message
        );

        showCard4MeTransactionResult({
            status: "failed",
            title: "Transaction Failed",
            message:
                error.message ||
                "Unable to complete the data purchase."
        });

        return false;
    }
}


/* =====================================================
   OPEN SERVICE PAGE
===================================================== */

function openService(
    page
) {

    if (!page) {

        return;

    }


    const allowedPages = [

        "airtime.html",
        "data.html",
        "services.html",
        "wallet.html",
        "transaction.html",
        "dashboard.html"

    ];


    const cleanPage =
        String(page)
            .trim();


    /*
     * Only allow known CARD4ME pages.
     */

    if (
        !allowedPages.includes(
            cleanPage
        )
    ) {

        console.warn(
            "Blocked unknown service page."
        );

        return;

    }


    window.location.href =
        cleanPage;

}


/* =====================================================
   SERVICE FORM HELPER
===================================================== */

function setButtonLoading(
    button,
    loadingText = "Processing..."
) {

    if (!button) {

        return;

    }


    if (
        !button.dataset.originalText
    ) {

        button.dataset.originalText =
            button.textContent;

    }


    button.disabled =
        true;


    button.textContent =
        loadingText;

}


/* =====================================================
   RESTORE SERVICE BUTTON
===================================================== */

function restoreButton(
    button
) {

    if (!button) {

        return;

    }


    button.disabled =
        false;


    if (
        button.dataset.originalText
    ) {

        button.textContent =
            button.dataset.originalText;

    }

}


/* =====================================================
   NOTE
===================================================== */

/*
 * The airtime and data endpoints above are kept
 * for frontend compatibility.
 *
 * They should only be used for real purchases
 * after the corresponding backend provider
 * integration has been fully connected and tested.
 *
 * The frontend never directly deducts wallet money.
 * The backend must perform the actual transaction,
 * balance deduction and provider operation.
 */
 
 /* =====================================================
   PART 1F — COMPATIBILITY + FINALIZATION
===================================================== */


/* =====================================================
   GET CACHED BALANCE
===================================================== */

/*
 * Compatibility helper only.
 *
 * The backend wallet balance is authoritative.
 * This local value is only a temporary display cache.
 */

function getBalance() {

    try {

        const value =
            Number(
                localStorage.getItem(
                    "card4me_balance"
                )
            );


        return Number.isFinite(value)
            ? value
            : 0;

    } catch (error) {

        return 0;

    }

}


/* =====================================================
   SET CACHED BALANCE
===================================================== */

/*
 * This does NOT change the real wallet balance.
 * It only updates the local display cache.
 */

function setBalance(
    amount
) {

    const value =
        Number(amount);


    const safeValue =
        Number.isFinite(value)
            ? value
            : 0;


    try {

        localStorage.setItem(
            "card4me_balance",
            String(safeValue)
        );

    } catch (error) {

        console.warn(
            "Unable to save balance cache."
        );

    }


    return safeValue;

}


/* =====================================================
   GET LEGACY TRANSACTIONS
===================================================== */

/*
 * Older CARD4ME pages may still use this function.
 *
 * The transactions page itself uses the backend
 * through loadTransactions().
 */

function getTransactions() {

    try {

        const saved =
            localStorage.getItem(
                "card4me_tx"
            );


        if (!saved) {

            return [];

        }


        const transactions =
            JSON.parse(saved);


        return Array.isArray(
            transactions
        )
            ? transactions
            : [];

    } catch (error) {

        console.warn(
            "Unable to read cached transactions."
        );

        return [];

    }

}


/* =====================================================
   ADD LEGACY TRANSACTION
===================================================== */

/*
 * Compatibility helper for older frontend code.
 *
 * This does NOT create an official backend
 * transaction.
 */

function addTx(
    transaction
) {

    if (
        !transaction ||
        typeof transaction !== "object"
    ) {

        return false;

    }


    try {

        const transactions =
            getTransactions();


        transactions.unshift(
            transaction
        );


        /*
         * Keep only the most recent 100
         * cached records.
         */

        const limited =
            transactions.slice(
                0,
                100
            );


        localStorage.setItem(
            "card4me_tx",
            JSON.stringify(
                limited
            )
        );


        return true;

    } catch (error) {

        console.warn(
            "Unable to save cached transaction."
        );

        return false;

    }

}


/* =====================================================
   CURRENT USER COMPATIBILITY HELPER
===================================================== */

function currentUser() {

    return getUser();

}


/* =====================================================
   LOGIN CHECK COMPATIBILITY HELPER
===================================================== */

function checkLogin() {

    return isLoggedIn();

}


/* =====================================================
   LOGOUT COMPATIBILITY HELPER
===================================================== */

function logout() {

    logoutUser();

}


/* =====================================================
   PROTECT PAGE
===================================================== */

function protectPage() {

    return requireLogin();

}


/* =====================================================
   PAGE-SAFE LOGOUT BUTTONS
===================================================== */

function initializeLogoutButtons() {

    const logoutButtons =
        document.querySelectorAll(
            '[data-action="logout"], .logout-button'
        );


    logoutButtons.forEach(
        function (button) {

            /*
             * Prevent attaching the same handler
             * more than once.
             */

            if (
                button.dataset.card4meLogoutReady ===
                "true"
            ) {

                return;

            }


            button.dataset.card4meLogoutReady =
                "true";


            button.addEventListener(
                "click",
                function (event) {

                    event.preventDefault();

                    logoutUser();

                }
            );

        }
    );

}


/* =====================================================
   SAFE PAGE INITIALIZATION
===================================================== */

/*
 * IMPORTANT:
 *
 * Dashboard, wallet and transactions pages already
 * have their own secure initialization code.
 *
 * Therefore this function does NOT automatically
 * call loadWallet() or loadTransactions().
 *
 * This prevents duplicate API requests.
 */

function initializeCard4mePage() {

    initializeLogoutButtons();

    /*
     * Auto-fill referral code from registration URL.
     */
    const referralInput =
        document.getElementById("referralCode");

    if (
        referralInput &&
        window.location.pathname
            .toLowerCase()
            .endsWith("register.html")
    ) {

        const params =
            new URLSearchParams(
                window.location.search
            );

        const referralFromUrl =
            (params.get("ref") || "")
                .trim()
                .toUpperCase();

        if (referralFromUrl) {
            referralInput.value =
                referralFromUrl;
        }

    }


    /*
     * Restore a previously created virtual account
     * only when the wallet page is open.
     */

    const currentPage =
        window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();


    if (
        currentPage === "wallet.html"
    ) {

        loadSavedVirtualAccount();

    }

}


/* =====================================================
   FINAL DOM INITIALIZATION
===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        initializeCard4mePage();

    },
    { once: true }
);


/* =====================================================
   CARD4ME APP.JS COMPLETE
===================================================== */

/*
 * PART 1A  — Core API + Authentication
 * PART 1B  — Login + Registration + Logout
 * PART 1C  — Wallet + Funding
 * PART 1D  — Transactions
 * PART 1E  — Airtime + Data + Services
 * PART 1F  — Compatibility + Finalization
 *
 * Backend remains the source of truth for:
 * - Authentication
 * - Wallet balance
 * - Transactions
 * - Payment confirmation
 * - Service purchases
 *
 * Never trust localStorage for financial authority.
 */


/* =====================================================
   DATA PLANS
===================================================== */

let card4meDataPlans = [];

async function loadDataPlans() {

    const networkSelect = document.getElementById("dnetwork");
    const planSelect = document.getElementById("bundle");

    if (!networkSelect || !planSelect) {
        return;
    }

    try {

        const result = await apiRequest(
            "/api/data/plans",
            {
                method: "GET"
            }
        );

        if (!result || !result.success) {
            throw new Error(
                result?.message || "Unable to load data plans."
            );
        }

        card4meDataPlans = Array.isArray(result.plans)
            ? result.plans
            : [];

        const networks = [
            ...new Set(
                card4meDataPlans
                    .map(plan => String(plan.network || "").toUpperCase())
                    .filter(Boolean)
            )
        ];

        networkSelect.innerHTML =
            '<option value="">Select network</option>';

        networks.forEach(network => {

            const option =
                document.createElement("option");

            option.value = network;
            option.textContent = network;

            networkSelect.appendChild(option);

        });

        planSelect.innerHTML =
            '<option value="">Select data plan</option>';

        planSelect.disabled = true;

    } catch (error) {

        console.error(
            "CARD4ME: Unable to load data plans:",
            error
        );

    }

}


function filterDataPlans() {

    const networkSelect =
        document.getElementById("dnetwork");

    const planSelect =
        document.getElementById("bundle");

    const amountInput =
        document.getElementById("dataAmount");

    const button =
        document.getElementById("dataButton");

    if (
        !networkSelect ||
        !planSelect ||
        !amountInput ||
        !button
    ) {
        return;
    }

    const selectedNetwork =
        String(networkSelect.value || "").toUpperCase();

    planSelect.innerHTML =
        '<option value="">Select data plan</option>';

    amountInput.value = "";
    button.disabled = true;

    if (!selectedNetwork) {
        planSelect.disabled = true;
        return;
    }

    const plans =
        card4meDataPlans.filter(
            plan =>
                String(plan.network || "").toUpperCase() ===
                selectedNetwork
        );

    plans.forEach(plan => {

        const option =
            document.createElement("option");

        option.value = String(plan.plan_id);

        option.textContent =
            `${plan.data_size || plan.plan_name} - ₦${Number(plan.price).toLocaleString()}${plan.validity ? ` (${plan.validity})` : ""}${plan.is_agent ? " • Agent price" : ""}`;

        planSelect.appendChild(option);

    });

    planSelect.disabled = plans.length === 0;

    planSelect.onchange = function () {

        const selectedPlan =
            card4meDataPlans.find(
                plan =>
                    String(plan.plan_id) ===
                    String(planSelect.value)
            );

        if (!selectedPlan) {
            amountInput.value = "";
            button.disabled = true;
            return;
        }

        amountInput.value =
            Number(selectedPlan.price).toString();

        button.disabled = false;

    };

}


async function dataPurchase(event) {

    event.preventDefault();

    const phone =
        document.getElementById("dphone")?.value.trim();

    const network =
        document.getElementById("dnetwork")?.value;

    const planId =
        document.getElementById("bundle")?.value;

    if (!phone || !network || !planId) {
        alert("Please complete all data purchase fields.");
        return;
    }

    if (typeof window.card4meRequestTransactionPin !== "function") {
        alert("Transaction PIN dialog is unavailable. Please refresh the page.");
        return;
    }

    const transactionPin = await window.card4meRequestTransactionPin();

    if (!transactionPin) {
        return;
    }

    /*
     * Show Processing immediately while the backend
     * contacts the provider and confirms the purchase.
     */
    showCard4MeTransactionResult({
        status: "pending",
        title: "Transaction Processing",
        message:
            "Your data purchase is being processed. Please wait for confirmation.",
        details: [
            {
                label: "Network",
                value: network
            },
            {
                label: "Phone",
                value: maskCard4MePhone(phone)
            }
        ]
    });

    try {

        const result = await apiRequest(
            "/api/data/purchase",
            {
                method: "POST",
                body: JSON.stringify({
                    phone,
                    network,
                    planId: String(planId),
                    transactionPin
                })
            }
        );

        if (!result) {
            throw new Error("Data purchase failed.");
        }

        if (result.pending) {

            showCard4MeTransactionResult({
                status: "pending",
                title: "Transaction Pending",
                message:
                    result.message ||
                    "Your data purchase is still being processed.",
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value: maskCard4MePhone(phone)
                    },
                    {
                        label: "Transaction ID",
                        value:
                            result.transactionId ||
                            result.reference ||
                            "N/A"
                    }
                ]
            });

            return;
        }

        if (!result.success) {
            throw new Error(
                result.message ||
                "Data purchase failed."
            );
        }

        showCard4MeTransactionResult({
            status: "success",
            clearPhoneOnDone: true,
            title: "Transaction Successful",
            message:
                result.message ||
                "Data bundle purchased successfully.",
            details: [
                {
                    label: "Network",
                    value: network
                },
                {
                    label: "Phone",
                    value:
                        maskCard4MePhone(phone)
                },
                {
                    label: "Transaction ID",
                    value:
                        result.transactionId ||
                        result.reference ||
                        "N/A"
                }
            ]
        });

    } catch (error) {

        console.error(
            "CARD4ME: Data purchase error:",
            error
        );

        const message =
            error?.message ||
            "Data purchase failed.";

        const isConnectionError =
            message.includes("Unable to connect to CARD4ME");

        if (!isConnectionError) {

            showCard4MeTransactionResult({
                status: "failed",
                title: "Data Purchase Failed",
                message,
                details: [
                    {
                        label: "Network",
                        value: network
                    },
                    {
                        label: "Phone",
                        value: maskCard4MePhone(phone)
                    }
                ]
            });

            return;
        }

        showCard4MeTransactionResult({
            status: "pending",
            title: "Check Transaction Status",
            message:
                "We could not confirm the final status of this data purchase. Please check your transaction history before trying again. If your wallet was debited, do not purchase again until the status is confirmed.",
            details: [
                {
                    label: "Network",
                    value: network
                },
                {
                    label: "Phone",
                    value: maskCard4MePhone(phone)
                }
            ]
        });

    }

}

async function requeryPendingData(reference) {
    return await apiRequest("/api/data/requery", {
        method: "POST",
        body: JSON.stringify({ reference })
    });
}





window.findPendingDataTransaction = async function() {
    try {
        const result = await apiRequest("/api/transactions/4");
        console.log("TRANSACTIONS:", result);
        alert(JSON.stringify(result));
    } catch (error) {
        console.error("TRANSACTION LOOKUP ERROR:", error);
        alert("Lookup error: " + (error.message || error));
    }
};




window.showPendingSummary = async function() {
    try {
        const result = await apiRequest("/api/transactions/4");
        const list = result.transactions || result.data || [];

        const pending = list.find(t =>
            String(t.type || "").toLowerCase() === "data_purchase" &&
            String(t.status || "").toLowerCase() === "pending"
        );

        if (!pending) {
            alert("No pending data purchase found.");
            return;
        }

        alert(
            "ID: " + pending.id +
            "\nAmount: ₦" + pending.amount +
            "\nReference: " + pending.reference +
            "\nStatus: " + pending.status
        );
    } catch (error) {
        alert("Error: " + (error.message || error));
    }
};


window.showTransaction131 = async function() {
    try {
        const result = await apiRequest("/api/transactions/4");
        const list = result.transactions || result.data || [];
        const t = list.find(x => Number(x.id) === 131);

        if (!t) {
            alert("Transaction 131 not found.");
            return;
        }

        alert(
            "ID: " + t.id +
            "\nAmount: ₦" + t.amount +
            "\nReference: " + (t.reference || "MISSING") +
            "\nStatus: " + t.status +
            "\nDetails: " + (t.details || "EMPTY")
        );
    } catch (error) {
        alert("Error: " + (error.message || error));
    }
};


window.showTransaction131Copyable = async function() {
    try {
        const result = await apiRequest("/api/transactions/4");
        const list = result.transactions || result.data || [];
        const t = list.find(x => Number(x.id) === 131);

        if (!t) {
            alert("Transaction 131 not found.");
            return;
        }

        const text =
            "ID: " + t.id +
            "\nAmount: ₦" + t.amount +
            "\nReference: " + (t.reference || "MISSING") +
            "\nStatus: " + t.status +
            "\nDetails: " + (t.details || "EMPTY");

        const box = document.createElement("textarea");
        box.value = text;
        box.readOnly = true;
        box.style.cssText = "position:fixed;top:20px;left:5%;width:90%;height:220px;z-index:100000;padding:15px;font-size:14px;background:#111;color:#fff;border:2px solid #16a34a;border-radius:10px;";

        const copy = document.createElement("button");
        copy.textContent = "COPY";
        copy.style.cssText = "position:fixed;top:255px;left:5%;z-index:100001;padding:14px 25px;background:#16a34a;color:#fff;border:0;border-radius:10px;font-weight:bold;";
        copy.onclick = async function() {
            await navigator.clipboard.writeText(text);
            copy.textContent = "COPIED ✓";
        };

        document.body.appendChild(box);
        document.body.appendChild(copy);
        box.select();

    } catch (error) {
        alert("Error: " + (error.message || error));
    }
};





/* =====================================================
   CARD4ME FOUR-DIGIT TRANSACTION PIN DIALOG
===================================================== */

window.card4meRequestTransactionPin = function () {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");

        overlay.style.cssText = `
            position: fixed;
            inset: 0;
            z-index: 99999;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(0, 0, 0, 0.72);
        `;

        const panel = document.createElement("div");
        panel.style.cssText = `
            width: 100%;
            max-width: 360px;
            padding: 25px;
            border-radius: 16px;
            background: #fff;
            color: #17221d;
            box-shadow: 0 15px 50px rgba(0,0,0,.3);
        `;

        panel.innerHTML = `
            <h3 style="margin:0 0 8px;">Confirm Transaction PIN</h3>
            <p style="margin:0 0 18px;color:#65716a;">
                Enter your four-digit PIN to authorize this purchase.
            </p>
            <input
                id="card4mePurchasePin"
                type="password"
                inputmode="numeric"
                pattern="[0-9]{4}"
                maxlength="4"
                autocomplete="off"
                placeholder="Enter 4-digit PIN"
                aria-label="Four-digit Transaction PIN"
                style="box-sizing:border-box;width:100%;padding:14px;
                border:1px solid #cbd5ce;border-radius:9px;
                font-size:22px;letter-spacing:8px;text-align:center;"
            >
            <p id="card4mePinError"
               style="min-height:18px;color:#c62828;font-size:13px;"></p>
            <div style="display:flex;gap:10px;">
                <button type="button" id="card4mePinCancel"
                    style="flex:1;padding:12px;border:1px solid #ccd4ce;
                    border-radius:9px;background:#fff;">
                    Cancel
                </button>
                <button type="button" id="card4mePinConfirm"
                    style="flex:1;padding:12px;border:0;border-radius:9px;
                    background:#174b35;color:#fff;">
                    Confirm
                </button>
            </div>
        `;

        overlay.appendChild(panel);
        document.body.appendChild(overlay);

        const input = panel.querySelector("#card4mePurchasePin");
        const error = panel.querySelector("#card4mePinError");
        const confirm = panel.querySelector("#card4mePinConfirm");

        let finished = false;

        function finish(value) {
            if (finished) return;
            finished = true;
            overlay.remove();
            resolve(value);
        }

        input.addEventListener("input", () => {
            input.value = input.value.replace(/\D/g, "").slice(0, 4);
            error.textContent = "";
        });

        confirm.addEventListener("click", () => {
            const pin = input.value.trim();

            if (!/^\d{4}$/.test(pin)) {
                error.textContent = "Enter exactly four digits.";
                input.focus();
                return;
            }

            finish(pin);
        });

        panel.querySelector("#card4mePinCancel")
            .addEventListener("click", () => finish(null));

        input.addEventListener("keydown", (event) => {
            if (event.key === "Enter") confirm.click();
            if (event.key === "Escape") finish(null);
        });

        overlay.addEventListener("click", (event) => {
            if (event.target === overlay) finish(null);
        });

        input.focus();
    });
};

/* =====================================================
   CARD4ME NOTIFICATION CENTER
===================================================== */

(function initCard4MeNotifications() {

    function escapeNotificationText(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function notificationIcon(type) {
        const icons = {
            wallet: "💰",
            funding: "💰",
            airtime: "📱",
            data: "📶",
            refund: "↩️",
            security: "🔐",
            referral: "🎁",
            agent: "⭐",
            community: "🌐",
            announcement: "📢",
            promotion: "🎉",
            maintenance: "🛠️"
        };

        return icons[String(type || "").toLowerCase()] || "🔔";
    }

    function formatNotificationTime(dateValue) {
        if (!dateValue) return "";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "";
        }

        const diff =
            Math.max(0, Date.now() - date.getTime());

        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (seconds < 60) return "Just now";
        if (minutes < 60) return `${minutes}m ago`;
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;

        return date.toLocaleDateString(
            "en-NG",
            {
                day: "numeric",
                month: "short",
                year: "numeric"
            }
        );
    }

    function ensureNotificationUI() {
        if (!document.body) return;

        if (document.getElementById("card4meNotificationCenter")) {
            return;
        }

        const center = document.createElement("div");

        center.id = "card4meNotificationCenter";

        center.innerHTML = `
            <button
                type="button"
                id="card4meNotificationBell"
                class="card4me-notification-bell"
                aria-label="Notifications"
                aria-expanded="false"
            >
                <span class="card4me-notification-bell-icon">🔔</span>
                <span
                    id="card4meNotificationBadge"
                    class="card4me-notification-badge"
                    hidden
                >0</span>
            </button>

            <section
                id="card4meNotificationPanel"
                class="card4me-notification-panel"
                aria-hidden="true"
            >
                <div class="card4me-notification-header">

                    <div>
                        <span class="card4me-notification-label">
                            CARD4ME
                        </span>

                        <h2>Notifications</h2>
                    </div>

                    <button
                        type="button"
                        id="card4meMarkAllRead"
                        class="card4me-notification-mark-all"
                    >
                        Mark all read
                    </button>

                </div>

                <div
                    id="card4meNotificationList"
                    class="card4me-notification-list"
                >
                    <div class="card4me-notification-loading">
                        Loading notifications...
                    </div>
                </div>
            </section>
        `;

        const menuButton =
            document.querySelector(".menu, .menu-btn");

        if (menuButton && menuButton.parentElement) {
            menuButton.parentElement.insertBefore(
                center,
                menuButton
            );
        } else {
            document.body.appendChild(center);
        }

        const bell =
            document.getElementById(
                "card4meNotificationBell"
            );

        const panel =
            document.getElementById(
                "card4meNotificationPanel"
            );

        bell.addEventListener("click", async (event) => {
            event.stopPropagation();

            const open =
                panel.classList.toggle("show");

            bell.setAttribute(
                "aria-expanded",
                open ? "true" : "false"
            );

            panel.setAttribute(
                "aria-hidden",
                open ? "false" : "true"
            );

            if (open) {
                await loadCard4MeNotifications();
            }
        });

        panel.addEventListener(
            "click",
            event => event.stopPropagation()
        );

        document.addEventListener("click", () => {
            panel.classList.remove("show");

            bell.setAttribute(
                "aria-expanded",
                "false"
            );

            panel.setAttribute(
                "aria-hidden",
                "true"
            );
        });

        document.getElementById(
            "card4meMarkAllRead"
        ).addEventListener(
            "click",
            markAllCard4MeNotificationsRead
        );
    }

    async function loadCard4MeNotifications() {
        const list =
            document.getElementById(
                "card4meNotificationList"
            );

        if (!list) return;

        list.innerHTML = `
            <div class="card4me-notification-loading">
                Loading notifications...
            </div>
        `;

        try {
            const result =
                await apiRequest(
                    "/api/community/notifications"
                );

            if (
                !result ||
                !result.success
            ) {
                throw new Error(
                    result?.message ||
                    "Unable to load notifications."
                );
            }

            const notifications =
                Array.isArray(result.notifications)
                    ? result.notifications
                    : [];

            renderCard4MeNotifications(
                notifications
            );

            updateCard4MeNotificationBadge(
                notifications.filter(
                    notification =>
                        !notification.is_read
                ).length
            );

        } catch (error) {
            console.error(
                "Notification loading error:",
                error
            );

            list.innerHTML = `
                <div class="card4me-notification-empty">
                    <div>⚠️</div>
                    <strong>Unable to load notifications</strong>
                    <span>Please try again.</span>
                </div>
            `;
        }
    }

    function renderCard4MeNotifications(
        notifications
    ) {
        const list =
            document.getElementById(
                "card4meNotificationList"
            );

        if (!list) return;

        if (!notifications.length) {
            list.innerHTML = `
                <div class="card4me-notification-empty">
                    <div>🔔</div>
                    <strong>No notifications yet</strong>
                    <span>
                        Important CARD4ME updates will appear here.
                    </span>
                </div>
            `;
            return;
        }

        list.innerHTML =
            notifications.map(notification => {

                const unread =
                    !notification.is_read;

                return `
                    <article
                        class="card4me-notification-item ${unread ? "unread" : ""}"
                        data-notification-id="${Number(notification.id)}"
                    >

                        <button
                            type="button"
                            class="card4me-notification-main"
                            data-read-id="${Number(notification.id)}"
                        >

                            <span class="card4me-notification-icon">
                                ${notificationIcon(notification.type)}
                            </span>

                            <span class="card4me-notification-content">

                                <strong>
                                    ${escapeNotificationText(notification.title)}
                                </strong>

                                <span>
                                    ${escapeNotificationText(notification.message)}
                                </span>

                                <small>
                                    ${formatNotificationTime(notification.created_at)}
                                </small>

                            </span>

                            ${
                                unread
                                    ? `<span class="card4me-notification-dot"></span>`
                                    : ""
                            }

                        </button>

                        <button
                            type="button"
                            class="card4me-notification-delete"
                            data-delete-id="${Number(notification.id)}"
                            aria-label="Delete notification"
                        >
                            ×
                        </button>

                    </article>
                `;
            }).join("");

        list
            .querySelectorAll("[data-read-id]")
            .forEach(button => {
                button.addEventListener(
                    "click",
                    () => markCard4MeNotificationRead(
                        button.dataset.readId
                    )
                );
            });

        list
            .querySelectorAll("[data-delete-id]")
            .forEach(button => {
                button.addEventListener(
                    "click",
                    () => deleteCard4MeNotification(
                        button.dataset.deleteId
                    )
                );
            });
    }

    async function markCard4MeNotificationRead(
        notificationId
    ) {
        try {
            const result =
                await apiRequest(
                    `/api/community/notifications/${Number(notificationId)}/read`,
                    {
                        method: "POST"
                    }
                );

            if (!result || !result.success) {
                throw new Error(
                    result?.message ||
                    "Unable to update notification."
                );
            }

            await loadCard4MeNotifications();

        } catch (error) {
            console.error(
                "Mark notification read error:",
                error
            );
        }
    }

    async function markAllCard4MeNotificationsRead() {
        try {
            const result =
                await apiRequest(
                    "/api/notifications/read-all",
                    {
                        method: "POST"
                    }
                );

            if (!result || !result.success) {
                throw new Error(
                    result?.message ||
                    "Unable to mark notifications as read."
                );
            }

            await loadCard4MeNotifications();

        } catch (error) {
            console.error(
                "Mark all notifications read error:",
                error
            );
        }
    }

    async function deleteCard4MeNotification(
        notificationId
    ) {
        try {
            const result =
                await apiRequest(
                    `/api/notifications/${Number(notificationId)}`,
                    {
                        method: "DELETE"
                    }
                );

            if (!result || !result.success) {
                throw new Error(
                    result?.message ||
                    "Unable to delete notification."
                );
            }

            await loadCard4MeNotifications();

        } catch (error) {
            console.error(
                "Delete notification error:",
                error
            );
        }
    }

    async function loadCard4MeNotificationCount() {
        try {
            const result =
                await apiRequest(
                    "/api/notifications/unread-count"
                );

            if (
                result &&
                result.success
            ) {
                updateCard4MeNotificationBadge(
                    Number(result.unreadCount || 0)
                );
            }

        } catch (error) {
            console.error(
                "Notification count error:",
                error
            );
        }
    }

    function updateCard4MeNotificationBadge(
        count
    ) {
        const badge =
            document.getElementById(
                "card4meNotificationBadge"
            );

        if (!badge) return;

        const value =
            Math.max(0, Number(count) || 0);

        badge.textContent =
            value > 99 ? "99+" : String(value);

        badge.hidden =
            value === 0;
    }

    function initialize() {
        const user = getUser();
        const token = getToken();

        if (!user || !user.id || !token) {
            return;
        }

        ensureNotificationUI();

        loadCard4MeNotificationCount();

        window.card4meNotificationRefresh =
            loadCard4MeNotificationCount;

        window.card4meNotificationReload =
            loadCard4MeNotifications;

        window.setInterval(
            loadCard4MeNotificationCount,
            30000
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize
        );
    } else {
        initialize();
    }

})();
