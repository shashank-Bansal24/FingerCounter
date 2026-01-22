window.addEventListener("load", () => {

    // =======================
    // ELEMENTS
    // =======================
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");

    const debugCanvas = document.getElementById("debug-canvas");
    const debugCtx = debugCanvas.getContext("2d");

    const actionLabel = document.getElementById("actionLabel");
    const startBtn = document.getElementById("startBtn");

    canvas.width = 600;
    canvas.height = 400;
    debugCanvas.width = 320;
    debugCanvas.height = 240;

    // =======================
    // GAME STATE
    // =======================
    let activeFingers = 0;
    let paddleX = 250;

    const paddleWidth = 100;
    const paddleSpeed = 9;

    const ball = {
        x: 300,
        y: 200,
        dx: 4,
        dy: -4,
        radius: 8
    };

    let score = 0;
    let highScore = Number(localStorage.getItem("highScore")) || 0;
    let gameOver = false;

    // =======================
    // MEDIAPIPE
    // =======================
    const hands = new Hands({
        locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 0,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
    });

    hands.onResults((results) => {

        debugCtx.clearRect(0, 0, debugCanvas.width, debugCanvas.height);

        if (results.multiHandLandmarks?.length) {
            const lm = results.multiHandLandmarks[0];
            activeFingers = countExtendedFingers(lm);
        } else {
            activeFingers = 0;
        }

        actionLabel.innerText =
            activeFingers > 0 ? "RIGHT (Finger Up)" : "LEFT (Fist / No Hand)";
    });

    function countExtendedFingers(lm) {
        let count = 0;
        const tips = [8, 12, 16, 20];
        const joints = [6, 10, 14, 18];

        for (let i = 0; i < 4; i++) {
            if (lm[tips[i]].y < lm[joints[i]].y) count++;
        }

        if (Math.abs(lm[4].x - lm[3].x) > 0.04) count++;
        return count;
    }

    // =======================
    // CAMERA
    // =======================
    const videoElement = document.createElement("video");
    const camera = new Camera(videoElement, {
        onFrame: async () => {
            await hands.send({ image: videoElement });
        },
        width: 640,
        height: 480
    });

    // =======================
    // GAME LOOP
    // =======================
    function gameLoop() {

        // CLEAR FIRST
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // ===================
        // PADDLE MOVE
        // ===================
        if (!gameOver) {
            if (activeFingers > 0 && paddleX < canvas.width - paddleWidth) {
                paddleX += paddleSpeed;
            } else if (activeFingers === 0 && paddleX > 0) {
                paddleX -= paddleSpeed;
            }
        }

        // ===================
        // BALL MOVE
        // ===================
        if (!gameOver) {
            ball.x += ball.dx;
            ball.y += ball.dy;
        }

        // WALLS
        if (ball.x < ball.radius || ball.x > canvas.width - ball.radius)
            ball.dx *= -1;

        if (ball.y < ball.radius)
            ball.dy *= -1;

        // ===================
        // MISS → GAME OVER
        // ===================
        if (ball.y > canvas.height && !gameOver) {
            gameOver = true;

            if (score > highScore) {
                highScore = score;
                localStorage.setItem("highScore", highScore);
            }
        }

        // ===================
        // PADDLE HIT
        // ===================
        if (
            !gameOver &&
            ball.y + ball.radius >= canvas.height - 25 &&
            ball.x > paddleX &&
            ball.x < paddleX + paddleWidth
        ) {
            ball.dy *= -1;
            ball.y = canvas.height - 26;
            score++;
        }

        // ===================
        // DRAW
        // ===================
        // Paddle
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(paddleX, canvas.height - 20, paddleWidth, 12);

        // Ball
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fill();

        // Score UI
        ctx.fillStyle = "#ffffff";
        ctx.font = "16px Arial";
        ctx.fillText("Score: " + score, 10, 20);
        ctx.fillText("High Score: " + highScore, 10, 40);

        // GAME OVER OVERLAY
        if (gameOver) {
            ctx.fillStyle = "rgba(0,0,0,0.7)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = "#f87171";
            ctx.font = "28px Arial";
            ctx.fillText("GAME OVER", 200, 180);

            ctx.fillStyle = "#fff";
            ctx.font = "18px Arial";
            ctx.fillText("Final Score: " + score, 220, 220);
            ctx.fillText("Refresh to Restart", 210, 250);
        }

        requestAnimationFrame(gameLoop);
    }

    // =======================
    // START
    // =======================
    startBtn.addEventListener("click", () => {
        score = 0;
        gameOver = false;

        paddleX = 250;
        ball.x = 300;
        ball.y = 200;
        ball.dx = 4;
        ball.dy = -4;

        camera.start();
        gameLoop();

        startBtn.style.display = "none";
    });
});

