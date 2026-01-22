const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const countDiv = document.getElementById("count");

let lastActionTime = 0;


/* Resize canvas to match video */
function resizeCanvas() {
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
}

/* Initialize MediaPipe Hands */
const hands = new Hands({
  locateFile: (file) =>
    `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
});


hands.setOptions({
  maxNumHands: 1,
  modelComplexity: 1,
  minDetectionConfidence: 0.7,
  minTrackingConfidence: 0.7,
});



/* When hand results are received */
hands.onResults((results) => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!results.multiHandLandmarks) return;

  results.multiHandLandmarks.forEach((landmarks, index) => {
    
    const handedness = results.multiHandedness[index].label;

    // Draw hand skeleton
    drawConnectors(ctx, landmarks, HAND_CONNECTIONS, {
      color: "#00ffcc",
      lineWidth: 3,
    });

    drawLandmarks(ctx, landmarks, {
      color: "#ff0066",
      lineWidth: 2,
    });

    // Count fingers accurately
    const fingerCount = countFingers(landmarks, handedness);
    countDiv.innerText = `Fingers: ${fingerCount}`;
    handleScroll(fingerCount);
  });
});



/* Improved finger counting logic */
function countFingers(landmarks, handedness) {
  let count = 0;
  // Index, Middle, Ring, Pinky
  const tips = [8, 12, 16, 20];
  const joints = [6, 10, 14, 18];
  // Vertical check for 4 fingers
  for (let i = 0; i < tips.length; i++) {
    if (landmarks[tips[i]].y < landmarks[joints[i]].y) {
      count++;
    }
  }
  // Thumb logic (left vs right hand)
  if (handedness === "Right") {
    if (landmarks[4].x < landmarks[3].x) count++;
  } else {
    if (landmarks[4].x > landmarks[3].x) count++;
  }

  return count;
}

/* Start camera */
const camera = new Camera(video, {
  onFrame: async () => {
    await hands.send({ image: video });
  },
  width: 640,
  height: 480,
});

camera.start();

function handleScroll(fingers) {
  const now = Date.now();

  // throttle scrolling (every 200ms)
  if (now - lastActionTime < 200) return;
  lastActionTime = now;

  if (fingers === 1) {
    // scroll down
    window.scrollBy({ top: 150, behavior: "smooth" });
  } 
  else if (fingers === 2) {
    // scroll up
    window.scrollBy({ top: -120, behavior: "smooth" });
  } 
  // 0 fingers → do nothing (stop)
}


/* Resize canvas once video is ready */
video.addEventListener("loadeddata", resizeCanvas);
