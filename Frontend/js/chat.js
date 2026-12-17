
const API = "";

let currentConversationId = null;
let selectedLanguage = "fa";
let selectedFile = null;
let imageURL = null;

const translations = {
    fa: {
        welcome: "به IranHistory AI خوش آمدید",
        description: "درباره تاریخ، تمدن و فرهنگ ایران سؤال کنید.",
        question: "پیام خود را بنویسید...",
        newChat: "گفت‌وگوی جدید",
        history: "تاریخچه گفت‌وگوها",
        home: "بازگشت به صفحه اصلی",
        title: "دستیار هوشمند تاریخ ایران",
        loading: "در حال دریافت پاسخ...",
        createError: "ساخت گفت‌وگوی جدید انجام نشد.",
        chatError: "ارتباط با هوش مصنوعی برقرار نشد.",
        emptyChat: "ابتدا یک گفت‌وگوی جدید بسازید.",
        fileTitle: "انتخاب فایل"
    },

    parsi: {
        welcome: "به IranHistory AI خوش آمدی",
        description: "درباره تاریخ و فرهنگ ایران پرسش کن.",
        question: "پرسش خود را بنویس...",
        newChat: "گفت‌وگوی تازه",
        history: "پیشینه گفت‌وگوها",
        home: "بازگشت به خانه",
        title: "دستیار هوشمند تاریخ ایران",
        loading: "در حال آماده‌سازی پاسخ...",
        createError: "گفت‌وگوی تازه ساخته نشد.",
        chatError: "پیوند با هوش مصنوعی برقرار نشد.",
        emptyChat: "نخست یک گفت‌وگوی تازه بساز.",
        fileTitle: "گزینش پرونده"
    },

    en: {
        welcome: "Welcome to IranHistory AI",
        description: "Ask about Iranian history, civilization and culture.",
        question: "Write your message...",
        newChat: "New chat",
        history: "Chat history",
        home: "Back to home",
        title: "Iran History AI Assistant",
        loading: "Getting an answer...",
        createError: "Could not create a new conversation.",
        chatError: "Could not connect to AI.",
        emptyChat: "Please create a new conversation first.",
        fileTitle: "Choose file"
    }
};


// این تابع مستقیماً اجرا می‌شود
// چون فایل chat.js به‌صورت پویا بارگذاری می‌شود.
function initChat() {

    const messages = document.getElementById("messages");
    const messageInput = document.getElementById("messageInput");
    const sendButton = document.getElementById("sendButton");
    const newChatButton = document.getElementById("newChat");
    const historyList = document.getElementById("historyList");

    const sidebarToggle = document.getElementById("sidebarToggle");
    const sidebar = document.querySelector(".sidebar");

    const languageButton = document.getElementById("languageButton");
    const languageOptions = document.getElementById("languageOptions");
    const selectedLanguageText = document.getElementById("selectedLanguage");

    const fileInput = document.getElementById("fileInput");
    const fileButton = document.getElementById("fileButton");
    const filePreview = document.getElementById("filePreview");
    const fileName = document.getElementById("fileName");
    const imagePreview = document.getElementById("imagePreview");
    const removeFile = document.getElementById("removeFile");

    // عناصر پروفایل
    const userAccount = document.getElementById("userAccount");
    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");
    const logoutButton = document.getElementById("logoutButton");
    const avatarInitial = document.getElementById("avatarInitial");
    const menuUsername = document.getElementById("menuUsername");


    // تغییر زبان
    function applyLanguage(code) {

        if (!translations[code]) {
            code = "fa";
        }

        selectedLanguage = code;

        const t = translations[code];

        document.querySelectorAll("[data-key]").forEach(function(element) {
            const key = element.dataset.key;

            if (t[key]) {
                element.textContent = t[key];
            }
        });

        document.querySelectorAll("[data-placeholder]").forEach(function(element) {
            const key = element.dataset.placeholder;

            if (t[key]) {
                element.placeholder = t[key];
            }
        });

        if (selectedLanguageText) {
            selectedLanguageText.textContent = {
                fa: "فارسی",
                parsi: "پارسی",
                en: "English"
            }[code];
        }

        if (fileButton) {
            fileButton.title = t.fileTitle;
        }

        document.documentElement.dir = code === "en" ? "ltr" : "rtl";
        document.documentElement.lang = code === "en" ? "en" : "fa";

        document.body.classList.toggle("english", code === "en");

        localStorage.setItem("siteLanguage", code);
        localStorage.setItem("chatLanguage", code);
    }


    // منوی زبان
    if (languageButton && languageOptions) {

        languageButton.addEventListener("click", function(event) {
            event.stopPropagation();
            languageOptions.classList.toggle("show");
        });

        document.querySelectorAll(".language-option").forEach(function(option) {

            option.addEventListener("click", function() {
                applyLanguage(option.dataset.code);
                languageOptions.classList.remove("show");
            });

        });

        document.addEventListener("click", function(event) {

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
        localStorage.getItem("chatLanguage") ||
        localStorage.getItem("siteLanguage") ||
        "fa";

    applyLanguage(savedLanguage);


    // دریافت تاریخچه
    function loadConversations() {

        fetch(API + "/conversations", {
            credentials: "include"
        })

        .then(function(response) {
            if (!response.ok) {
                throw new Error("History error");
            }

            return response.json();
        })

        .then(function(data) {

            if (!historyList) return;

            historyList.innerHTML = "";

            const conversations = data.conversations || data;

            conversations.forEach(function(conversation) {

                const item = document.createElement("div");

                item.className = "history-item";
                item.textContent = conversation.title;

                if (conversation.id === currentConversationId) {
                    item.classList.add("active");
                }

                item.addEventListener("click", function() {
                    openConversation(conversation.id);
                });

                historyList.appendChild(item);

            });

        })

        .catch(function(error) {
            console.log("History error:", error);
        });

    }


    // ساخت گفت‌وگوی جدید
    function createConversation() {

        fetch(API + "/conversations", {

            method: "POST",
            credentials: "include",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                title: ""
            })

        })

        .then(function(response) {

            if (!response.ok) {
                throw new Error("Create error");
            }

            return response.json();

        })

        .then(function(data) {

            currentConversationId =
                data.conversation_id || data.id;

            showWelcome();
            loadConversations();

        })

        .catch(function(error) {

            console.log(error);
            alert(translations[selectedLanguage].createError);

        });

    }


    // پیام خوشامدگویی
    function showWelcome() {

        if (!messages) return;

        messages.innerHTML = "";

        const welcome = document.createElement("div");
        welcome.className = "welcome";

        const heading = document.createElement("h1");
        heading.textContent = translations[selectedLanguage].welcome;

        const description = document.createElement("p");
        description.textContent = translations[selectedLanguage].description;

        welcome.appendChild(heading);
        welcome.appendChild(description);

        messages.appendChild(welcome);

    }


    // باز کردن گفت‌وگوی قبلی
    function openConversation(id) {

        currentConversationId = id;

        fetch(API + "/messages/" + id, {
            credentials: "include"
        })

        .then(function(response) {

            if (!response.ok) {
                throw new Error("Messages error");
            }

            return response.json();

        })

        .then(function(data) {

            messages.innerHTML = "";

            const messageList = data.messages || data;

            if (messageList.length === 0) {
                showWelcome();
            }

            messageList.forEach(function(item) {

                addMessage(
                    item.message,
                    item.sender === "user" ? "user" : "ai"
                );

            });

            messages.scrollTop = messages.scrollHeight;

            loadConversations();

        })

        .catch(function(error) {
            console.log(error);
        });

    }


    // نمایش پیام
    function addMessage(text, sender) {

        if (!messages) return;

        const message = document.createElement("div");

        message.className = sender === "user"
            ? "message user-message"
            : "message ai-message";

        message.textContent = text;

        messages.appendChild(message);

        messages.scrollTop = messages.scrollHeight;

    }


    // پاک کردن فایل انتخاب‌شده
    function clearSelectedFile() {

        selectedFile = null;

        if (fileInput) {
            fileInput.value = "";
        }

        if (imageURL) {
            URL.revokeObjectURL(imageURL);
            imageURL = null;
        }

        if (imagePreview) {
            imagePreview.src = "";
            imagePreview.style.display = "none";
        }

        if (fileName) {
            fileName.textContent = "";
        }

        if (filePreview) {
            filePreview.style.display = "none";
        }

    }


    // ارسال پیام و فایل
    function sendMessage() {

        const question = messageInput.value.trim();

        if (!question && !selectedFile) return;

        if (!currentConversationId) {
            alert(translations[selectedLanguage].emptyChat);
            return;
        }

        const formData = new FormData();

        formData.append("question", question);
        formData.append("conversation_id", currentConversationId);
        formData.append("language", selectedLanguage);

        if (selectedFile) {
            formData.append("file", selectedFile);
        }

        const displayedMessage = selectedFile
            ? (question ? question + "\n" : "") + "فایل: " + selectedFile.name
            : question;

        addMessage(displayedMessage, "user");

        messageInput.value = "";

        sendButton.disabled = true;

        const loading = document.createElement("div");

        loading.className = "message ai-message";
        loading.textContent = translations[selectedLanguage].loading;

        messages.appendChild(loading);

        fetch(API + "/chat", {

            method: "POST",
            credentials: "include",
            body: formData

        })

        .then(function(response) {

            return response.json().then(function(data) {

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        data.error ||
                        translations[selectedLanguage].chatError
                    );
                }

                return data;

            });

        })

        .then(function(data) {

            loading.remove();

            addMessage(data.answer, "ai");

            clearSelectedFile();

            loadConversations();

        })

        .catch(function(error) {

            loading.textContent =
                error.message || translations[selectedLanguage].chatError;

            console.log(error);

        })

        .finally(function() {

            sendButton.disabled = false;
            messageInput.focus();

        });

    }


    // دکمه ارسال
    if (sendButton) {
        sendButton.addEventListener("click", sendMessage);
    }


    // ارسال با Enter
    if (messageInput) {

        messageInput.addEventListener("keydown", function(event) {

            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
            }

        });

    }


    // گفت‌وگوی جدید
    if (newChatButton) {
        newChatButton.addEventListener("click", createConversation);
    }


    // نوار کناری
    if (sidebarToggle && sidebar) {

        sidebarToggle.addEventListener("click", function() {
            sidebar.classList.toggle("hidden");
        });

    }


    // انتخاب فایل
    if (fileButton && fileInput) {

        fileButton.addEventListener("click", function() {
            fileInput.click();
        });

    }


    if (fileInput) {

        fileInput.addEventListener("change", function() {

            if (!fileInput.files.length) return;

            clearSelectedFile();

            selectedFile = fileInput.files[0];

            if (fileName) {
                fileName.textContent = selectedFile.name;
            }

            if (filePreview) {
                filePreview.style.display = "flex";
            }

            if (
                selectedFile.type.startsWith("image/") &&
                imagePreview
            ) {

                imageURL = URL.createObjectURL(selectedFile);

                imagePreview.src = imageURL;
                imagePreview.style.display = "block";

            }

        });

    }


    // حذف فایل
    if (removeFile) {
        removeFile.addEventListener("click", clearSelectedFile);
    }


    // باز و بسته کردن منوی پروفایل
    if (accountButton && accountMenu) {

        accountButton.addEventListener("click", function(event) {

            event.stopPropagation();
            accountMenu.classList.toggle("show");

        });

    }


    // بستن منوی پروفایل با کلیک بیرون
    document.addEventListener("click", function(event) {

        if (
            userAccount &&
            accountMenu &&
            !userAccount.contains(event.target)
        ) {
            accountMenu.classList.remove("show");
        }

    });


    // خروج از حساب
    if (logoutButton) {

        logoutButton.addEventListener("click", function() {

            fetch(API + "/logout", {
                method: "POST",
                credentials: "include"
            })

            .then(function(response) {

                if (response.ok) {
                    window.location.href = "./index.html";
                } else {
                    alert("خروج انجام نشد.");
                }

            })

            .catch(function() {
                alert("ارتباط با سرور برقرار نشد.");
            });

        });

    }


    // دریافت اطلاعات پروفایل و تاریخچه
    fetch(API + "/profile", {

        method: "GET",
        credentials: "include"

    })

    .then(function(response) {

        if (!response.ok) {
            window.location.replace("./login.html");
            throw new Error("Login required");
        }

        return response.json();

    })

    .then(function(user) {

        if (!user) return;

        // نمایش حرف اول نام
        if (avatarInitial && user.fullname) {
            avatarInitial.textContent =
                user.fullname.trim().charAt(0);
        }

        // نمایش نام کاربری
        if (menuUsername) {
            menuUsername.textContent = user.username;
        }

        // دریافت تاریخچه
        loadConversations();

    })

    .catch(function(error) {
        console.log("Profile error:", error);
    });

}


// اجرای مستقیم کد
initChat();
