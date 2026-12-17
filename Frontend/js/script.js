
const API = "";

document.addEventListener("DOMContentLoaded", function () {

    const languageButton = document.getElementById("languageButton");
    const languageOptions = document.getElementById("languageOptions");
    const selectedLanguage = document.getElementById("selectedLanguage");

    const questionInput = document.getElementById("questionInput");
    const sendButton = document.getElementById("newChatButton");
    const chatbotLink = document.getElementById("chatbotLink");

    // ترجمه‌های سایت
    const translations = {

        fa: {
            home: "خانه",
            chatbot: "چت‌بات",
            login: "ورود به حساب",
            register: "ساخت حساب کاربری",
            editProfile: "ویرایش اطلاعات",
            logout: "خروج از حساب",
            welcome: "از تاریخ ایران بپرس!",
            description: "در تاریخ و تمدن ایران سفر کن...",
            question: "هر سوالی درباره تاریخ ایران داری بپرس..."
        },

        parsi: {
            home: "خانه",
            chatbot: "گفت‌وگوی هوشمند",
            login: "درآمد به حساب",
            register: "ساخت حساب کاربری",
            editProfile: "ویرایش شناسه",
            logout: "بیرون رفتن از حساب",
            welcome: "از تاریخ ایران بپرس!",
            description: "در تاریخ و تمدن ایران سفر کن...",
            question: "پرسش خویش درباره تاریخ ایران را بنویس..."
        },

        en: {
            home: "Home",
            chatbot: "AI Chatbot",
            login: "Login",
            register: "Create Account",
            editProfile: "Edit Profile",
            logout: "Logout",
            welcome: "Ask About Iranian History!",
            description: "Explore the history and civilization of Iran...",
            question: "Ask anything about Iranian history..."
        }

    };

    // تغییر زبان سایت
    function changeLanguage(language) {

        if (!translations[language]) {
            language = "fa";
        }

        localStorage.setItem("siteLanguage", language);

        document.documentElement.lang =
            language === "parsi" ? "fa" : language;

        document.documentElement.dir =
            language === "en" ? "ltr" : "rtl";

        // ترجمه نوشته‌ها
        document.querySelectorAll("[data-key]").forEach(function (element) {

            const key = element.getAttribute("data-key");

            if (translations[language][key]) {
                element.textContent = translations[language][key];
            }

        });

        // ترجمه کادر سؤال
        document.querySelectorAll("[data-placeholder]").forEach(function (element) {

            const key = element.getAttribute("data-placeholder");

            if (translations[language][key]) {
                element.placeholder = translations[language][key];
            }

        });

        // نمایش زبان انتخاب‌شده
        if (selectedLanguage) {

            if (language === "fa") {
                selectedLanguage.textContent = "فارسی";
            }
            else if (language === "parsi") {
                selectedLanguage.textContent = "پارسی";
            }
            else {
                selectedLanguage.textContent = "English";
            }

        }

    }

    // باز و بسته شدن منوی زبان
    if (languageButton && languageOptions) {

        languageButton.addEventListener("click", function () {
            languageOptions.classList.toggle("show");
        });

        document.querySelectorAll(".language-option").forEach(function (option) {

            option.addEventListener("click", function () {

                const language = this.getAttribute("data-code");

                changeLanguage(language);

                languageOptions.classList.remove("show");

            });

        });

        document.addEventListener("click", function (event) {

            if (
                !languageButton.contains(event.target) &&
                !languageOptions.contains(event.target)
            ) {
                languageOptions.classList.remove("show");
            }

        });

    }

    // زبان ذخیره‌شده
    const savedLanguage =
        localStorage.getItem("siteLanguage") || "fa";

    changeLanguage(savedLanguage);

    // بررسی ورود و انتقال کاربر
    function checkLogin() {

        fetch(API + "/profile", {
            method: "GET",
            credentials: "include"
        })

        .then(function (response) {

            if (response.ok) {
                window.location.href = "./chat.html";
            } else {
                window.location.href = "./login.html";
            }

        })

        .catch(function () {
            alert("ارتباط با سرور برقرار نشد.");
        });

    }

    // کلیک روی منوی چت‌بات
    if (chatbotLink) {

        chatbotLink.addEventListener("click", function (event) {

            event.preventDefault();

            checkLogin();

        });

    }

    // ارسال سؤال از صفحه اصلی
    function sendQuestion() {

        const question = questionInput.value.trim();

        if (question === "") {
            alert("لطفاً سؤال خود را بنویسید.");
            return;
        }

        // فقط زبان انتخاب‌شده ذخیره می‌شود.
        // متن سؤال ذخیره نمی‌شود.
        localStorage.setItem(
            "chatLanguage",
            localStorage.getItem("siteLanguage") || "fa"
        );

        checkLogin();

    }

    // کلیک روی دکمه ارسال
    if (sendButton && questionInput) {

        sendButton.addEventListener("click", function () {
            sendQuestion();
        });

    }

    // ارسال با Enter
    if (questionInput) {

        questionInput.addEventListener("keydown", function (event) {

            if (event.key === "Enter" && !event.shiftKey) {

                event.preventDefault();

                sendQuestion();

            }

        });

    }

});
const mobileMenuButton = document.getElementById("mobileMenuButton");
const mainMenu = document.querySelector(".menu");

if (mobileMenuButton && mainMenu) {

    mobileMenuButton.addEventListener("click", function () {

        mainMenu.classList.toggle("mobile-menu-open");

        if (mainMenu.classList.contains("mobile-menu-open")) {
            mobileMenuButton.textContent = "✕";
        } else {
            mobileMenuButton.textContent = "☰";
        }

    });

}