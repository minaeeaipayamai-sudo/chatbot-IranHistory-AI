
document.addEventListener("DOMContentLoaded", function () {

    const guestButtons = document.getElementById("guestButtons");
    const userAccount = document.getElementById("userAccount");

    const accountButton = document.getElementById("accountButton");
    const accountMenu = document.getElementById("accountMenu");

    const logoutButton = document.getElementById("logoutButton");

    // بررسی وضعیت ورود
    fetch(API + "/profile", {
        method: "GET",
        credentials: "include"
    })

    .then(function (response) {

        if (!response.ok) {
            throw new Error("Not logged in");
        }

        return response.json();

    })

    .then(function (user) {

        // مخفی کردن ورود و ثبت‌نام
        guestButtons.style.display = "none";

        // نمایش پروفایل
        userAccount.style.display = "block";

        // نمایش حرف اول نام
        document.getElementById("avatarInitial").textContent =
            user.fullname.trim().charAt(0);

        // نمایش نام کاربری
        document.getElementById("menuUsername").textContent =
            user.username;

        // نمایش حرف اول در منو
        document.getElementById("menuAvatar").textContent =
            user.fullname.trim().charAt(0);

    })

    .catch(function (error) {

        guestButtons.style.display = "flex";
        userAccount.style.display = "none";

        console.log("وضعیت ورود:", error);

    })

    .finally(function () {

        document.body.classList.remove("checking-account");

    });


    // باز کردن منوی پروفایل
    accountButton.addEventListener("click", function () {
        accountMenu.classList.toggle("show");
    });


    // بستن منو با کلیک بیرون
    document.addEventListener("click", function (event) {

        if (!userAccount.contains(event.target)) {
            accountMenu.classList.remove("show");
        }

    });


    // خروج از حساب
    logoutButton.addEventListener("click", function () {

        fetch(API + "/logout", {
            method: "POST",
            credentials: "include"
        })

        .then(function (response) {

            if (response.ok) {
                window.location.href = "./index.html";
            } else {
                alert("خروج انجام نشد.");
            }

        })

        .catch(function () {
            alert("ارتباط با سرور برقرار نشد.");
        });

    });

});
