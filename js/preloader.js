const preloader = document.getElementById("preloader");

if (preloader) {

    if (sessionStorage.getItem("bookInitialized")) {

        preloader.remove();

    } else {

        const minimumDuration = 2500;
        const maximumDuration = 5000;
        const startTime = performance.now();

        function hidePreloader() {

            const elapsedTime = performance.now() - startTime;

            const remainingTime = Math.max(
                0,
                minimumDuration - elapsedTime
            );

            setTimeout(() => {

                preloader.classList.add("loaded");

                sessionStorage.setItem(
                    "bookInitialized",
                    "true"
                );

            }, remainingTime);
        }

        if (document.readyState === "complete") {
            hidePreloader();
        } else {
            window.addEventListener("load", hidePreloader, {
                once: true
            });
        }

        setTimeout(hidePreloader, maximumDuration);
    }
}