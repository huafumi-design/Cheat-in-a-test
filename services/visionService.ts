import { FaceLandmarker, HandLandmarker, FilesetResolver, DrawingUtils } from '@mediapipe/tasks-vision';
import { DetectionResult, CheatAction } from '../types';

export class VisionService {
  private faceLandmarker: FaceLandmarker | null = null;
  private handLandmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement | null = null;
  private canvas: HTMLCanvasElement | null = null;
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private lastVideoTime = -1;
  private animationFrameId: number | null = null;

  public onResult: (result: DetectionResult, action: CheatAction) => void = () => {};

  async initialize() {
    // Cleanup existing instances if they exist to prevent context leaks
    if (this.faceLandmarker) {
      this.faceLandmarker.close();
      this.faceLandmarker = null;
    }
    if (this.handLandmarker) {
      this.handLandmarker.close();
      this.handLandmarker = null;
    }

    const filesetResolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
    );

    this.faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
        delegate: "GPU"
      },
      outputFaceBlendshapes: true,
      runningMode: "VIDEO",
      numFaces: 1
    });

    this.handLandmarker = await HandLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: "VIDEO",
      numHands: 1
    });
  }

  start(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
    this.video = video;
    this.canvas = canvas;
    this.canvasCtx = canvas.getContext('2d');
    this.predictWebcam();
  }

  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private predictWebcam = () => {
    // Basic null checks
    if (!this.faceLandmarker || !this.handLandmarker || !this.video || !this.canvasCtx || !this.canvas) {
      return;
    }

    // CRITICAL FIX: MediaPipe throws "ROI width and height must be > 0" if we pass 0-dimension video
    if (this.video.videoWidth === 0 || this.video.videoHeight === 0) {
      this.animationFrameId = requestAnimationFrame(this.predictWebcam);
      return;
    }
    
    // Check if video is playable
    if (this.video.paused || this.video.ended) {
      this.animationFrameId = requestAnimationFrame(this.predictWebcam);
      return;
    }

    if (this.video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = this.video.currentTime;
      
      try {
        const startTimeMs = performance.now();
        const faceResult = this.faceLandmarker.detectForVideo(this.video, startTimeMs);
        const handResult = this.handLandmarker.detectForVideo(this.video, startTimeMs);

        // Clear canvas
        this.canvasCtx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        const drawingUtils = new DrawingUtils(this.canvasCtx);

        // Draw Face
        if (faceResult.faceLandmarks) {
          for (const landmarks of faceResult.faceLandmarks) {
            drawingUtils.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_TESSELATION, { color: '#C0C0C070', lineWidth: 1 });
          }
        }

        // Draw Hands
        if (handResult.landmarks) {
          for (const landmarks of handResult.landmarks) {
            drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: '#00FF00', lineWidth: 3 });
            drawingUtils.drawLandmarks(landmarks, { color: '#FF0000', lineWidth: 1 });
          }
        }

        // Logic Processing
        const result = this.processLogic(faceResult, handResult);
        let action = CheatAction.NONE;
        if (result.isLookingDown && result.isHandOpen) action = CheatAction.CHEAT_SHEET;
        else if (result.isLookingRight) action = CheatAction.NEIGHBOR;

        this.onResult(result, action);
      } catch (error) {
        console.warn("Vision processing error (skipping frame):", error);
        // Continue loop even if this frame failed
      }
    }

    this.animationFrameId = requestAnimationFrame(this.predictWebcam);
  };

  private processLogic(faceResult: any, handResult: any): DetectionResult {
    let isLookingDown = false;
    let isLookingRight = false;
    let isHandOpen = false;
    let isHandVisible = false;

    // Head Pose Estimation (Simplified Geometry)
    if (faceResult.faceLandmarks && faceResult.faceLandmarks.length > 0) {
      const landmarks = faceResult.faceLandmarks[0];
      
      const nose = landmarks[1];
      const leftEye = landmarks[33];
      const rightEye = landmarks[263];
      const midEyeX = (leftEye.x + rightEye.x) / 2;
      const midEyeY = (leftEye.y + rightEye.y) / 2;

      // Simple 3D geometric approach for Pitch/Yaw
      const pitch = (nose.y - midEyeY) * 100;
      
      // Looking Right (Neighbor is on right of screen): Nose X increases.
      if (nose.x > midEyeX + 0.04) isLookingRight = true; 
      
      // Looking Down (Cheat sheet in lap): Nose Y increases significantly or Eye Look Down blendshape
      if (pitch > 0.1 || (nose.y > 0.7)) isLookingDown = true;
    }

    // Hand Gesture
    if (handResult.landmarks && handResult.landmarks.length > 0) {
      isHandVisible = true;
      const landmarks = handResult.landmarks[0];
      const wrist = landmarks[0];
      const tips = [4, 8, 12, 16, 20].map(i => landmarks[i]);
      
      const avgDist = tips.reduce((acc, tip) => {
         return acc + Math.sqrt(Math.pow(tip.x - wrist.x, 2) + Math.pow(tip.y - wrist.y, 2));
      }, 0) / 5;
      
      // Threshold for open hand
      if (avgDist > 0.2) isHandOpen = true; 
    }

    return { isLookingDown, isLookingRight, isHandOpen, isHandVisible };
  }
}

export const visionService = new VisionService();