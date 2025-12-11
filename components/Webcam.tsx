import React, { useEffect, useRef, useState } from 'react';
import { visionService } from '../services/visionService';
import { GameState } from '../types';

interface WebcamProps {
  gameState: GameState;
  onCheatAction: (data: any) => void;
}

const Webcam: React.FC<WebcamProps> = ({ gameState, onCheatAction }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [streamStarted, setStreamStarted] = useState(false);

  useEffect(() => {
    let activeStream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        await visionService.initialize();
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { width: 640, height: 480 } 
        });
        activeStream = stream;
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          
          // Use onloadeddata to ensure we have frame data before starting processing
          videoRef.current.onloadeddata = () => {
             if (!videoRef.current || !canvasRef.current) return;
             
             // Double check dimensions are valid
             if (videoRef.current.videoWidth > 0 && videoRef.current.videoHeight > 0) {
                setStreamStarted(true);
                // Set canvas size to match video
                canvasRef.current.width = videoRef.current.videoWidth;
                canvasRef.current.height = videoRef.current.videoHeight;
                visionService.start(videoRef.current, canvasRef.current);
             }
          };

          // Explicitly play to be safe, though autoPlay is set
          videoRef.current.play().catch(e => console.error("Video play error:", e));
        }
      } catch (err) {
        console.error("Error accessing webcam:", err);
        alert("需要摄像头权限才能进行游戏！");
      }
    };

    startCamera();

    visionService.onResult = (result, action) => {
      if (gameState === GameState.PLAYING) {
        onCheatAction({ result, action });
      }
    };

    return () => {
      visionService.stop();
      // Properly stop the camera stream
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [gameState, onCheatAction]);

  return (
    <div className="relative rounded-lg overflow-hidden border-4 border-slate-700 shadow-2xl bg-black">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className="w-full h-full object-cover transform -scale-x-100 opacity-80"
      />
      <canvas 
        ref={canvasRef} 
        className="absolute top-0 left-0 w-full h-full transform -scale-x-100"
      />
      {!streamStarted && (
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <p>正在初始化视觉系统...</p>
        </div>
      )}
      <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-2 py-1 rounded">
        摄像头监控中
      </div>
    </div>
  );
};

export default Webcam;