import { useEffect, useState } from "react";

interface SplashScreenProps {
  onComplete: () => void;
  duration?: number;
}

export default function SplashScreen({
  onComplete,
  duration = 3200,
}: SplashScreenProps) {
  const [phase, setPhase] = useState<"enter" | "hold" | "exit">("enter");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        const remaining = 100 - p;
        const step = remaining > 40 ? 3.5 : remaining > 15 ? 1.8 : 0.6;
        return Math.min(p + step, 100);
      });
    }, duration / 80);

    const holdTimer = setTimeout(() => setPhase("hold"), 400);
    const exitTimer = setTimeout(() => setPhase("exit"), duration - 600);
    const doneTimer = setTimeout(() => onComplete(), duration);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(holdTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [duration, onComplete]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "#0a0e1a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: phase === "exit" ? 0 : 1,
        transform: phase === "exit" ? "scale(1.04)" : "scale(1)",
        transition:
          phase === "exit" ? "opacity 0.6s ease, transform 0.6s ease" : "none",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `
          linear-gradient(rgba(0,212,168,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,212,168,0.03) 1px, transparent 1px)
        `,
          backgroundSize: "48px 48px",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 60% 50% at 50% 50%, rgba(0,212,168,0.07) 0%, transparent 70%)",
        }}
      />

      {[80, 130, 185].map((r, i) => (
        <div
          key={r}
          style={{
            position: "absolute",
            width: r * 2,
            height: r * 2,
            borderRadius: "50%",
            border: `1px solid rgba(0,212,168,${0.12 - i * 0.03})`,
            animation: `orbit${i} ${6 + i * 2}s linear infinite`,
            opacity: phase === "enter" ? 0 : 1,
            transition: `opacity 0.8s ease ${0.3 + i * 0.15}s`,
          }}
        />
      ))}

      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const rad = 155 + (i % 3) * 22;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: i % 3 === 0 ? 4 : 2.5,
              height: i % 3 === 0 ? 4 : 2.5,
              borderRadius: "50%",
              background: i % 3 === 0 ? "#00d4a8" : "rgba(245,166,35,0.8)",
              left: `calc(50% + ${x}px)`,
              top: `calc(50% + ${y}px)`,
              transform: "translate(-50%,-50%)",
              animation: `particlePulse ${1.8 + (i % 4) * 0.4}s ease-in-out infinite`,
              animationDelay: `${i * 0.15}s`,
              opacity: phase === "enter" ? 0 : 0.9,
              transition: `opacity 0.5s ease ${0.4 + i * 0.04}s`,
            }}
          />
        );
      })}

      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0,
          opacity: phase === "enter" ? 0 : 1,
          transform:
            phase === "enter"
              ? "scale(0.85) translateY(12px)"
              : "scale(1) translateY(0)",
          transition:
            "opacity 0.7s cubic-bezier(0.34,1.56,0.64,1), transform 0.7s cubic-bezier(0.34,1.56,0.64,1)",
        }}
      >
        <div style={{ position: "relative", marginBottom: 28 }}>
          <div
            style={{
              position: "absolute",
              inset: -20,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(0,212,168,0.15) 0%, transparent 70%)",
              animation: "glowPulse 2.5s ease-in-out infinite",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: -8,
              borderRadius: "50%",
              background:
                "radial-gradient(circle, rgba(212,166,50,0.12) 0%, transparent 65%)",
              animation: "goldPulse 3s ease-in-out infinite 0.5s",
            }}
          />
          <svg
            width="96"
            height="96"
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              filter: "drop-shadow(0 0 18px rgba(212,166,50,0.4))",
              animation: "hexFloat 4s ease-in-out infinite",
            }}
          >
            <path
              d="M48 6 L84 27 L84 69 L48 90 L12 69 L12 27 Z"
              stroke="url(#goldGrad)"
              strokeWidth="2.5"
              fill="none"
              strokeLinejoin="round"
            />
            <path
              d="M30 32 L40 62 L48 44 L56 62 L66 32"
              stroke="url(#goldGrad2)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <defs>
              <linearGradient
                id="goldGrad"
                x1="12"
                y1="6"
                x2="84"
                y2="90"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#f0c060" />
                <stop offset="50%" stopColor="#d4a032" />
                <stop offset="100%" stopColor="#f0c060" />
              </linearGradient>
              <linearGradient
                id="goldGrad2"
                x1="30"
                y1="32"
                x2="66"
                y2="62"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#f5d070" />
                <stop offset="100%" stopColor="#c89020" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 0,
            marginBottom: 8,
            opacity: phase === "enter" ? 0 : 1,
            transform: phase === "enter" ? "translateY(8px)" : "translateY(0)",
            transition: "opacity 0.6s ease 0.25s, transform 0.6s ease 0.25s",
          }}
        >
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              fontSize: 38,
              color: "#ffffff",
              letterSpacing: "-1px",
              lineHeight: 1,
            }}
          >
            Code
          </span>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              fontSize: 38,
              background: "linear-gradient(135deg, #f0c060, #d4a032, #f0c060)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              letterSpacing: "-1px",
              lineHeight: 1,
            }}
          >
            V
          </span>
          <span
            style={{
              fontFamily: "'Syne', sans-serif",
              fontWeight: 800,
              fontSize: 38,
              color: "#ffffff",
              letterSpacing: "-1px",
              lineHeight: 1,
            }}
          >
            ault
          </span>
        </div>

        <div
          style={{
            fontSize: 11,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.35)",
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 500,
            opacity: phase === "enter" ? 0 : 1,
            transition: "opacity 0.6s ease 0.45s",
          }}
        >
          Business Analytics as a Service
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 52,
          width: 280,
          opacity: phase === "enter" ? 0 : 1,
          transition: "opacity 0.5s ease 0.6s",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 10,
            fontSize: 11,
            fontFamily: "'DM Sans', sans-serif",
          }}
        >
          <span
            style={{ color: "rgba(255,255,255,0.35)", letterSpacing: "0.05em" }}
          >
            {progress < 30
              ? "Initialising platform…"
              : progress < 60
                ? "Loading analytics…"
                : progress < 85
                  ? "Syncing data…"
                  : "Ready"}
          </span>
          <span
            style={{
              color: "#00d4a8",
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {Math.round(progress)}%
          </span>
        </div>
        <div
          style={{
            height: 3,
            borderRadius: 99,
            background: "rgba(255,255,255,0.06)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              height: "100%",
              borderRadius: 99,
              background: "linear-gradient(90deg, #00d4a8, #d4a032)",
              width: `${progress}%`,
              transition: "width 0.15s ease",
              position: "relative",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.4) 50%, transparent 100%)",
                animation: "shimmer 1.2s ease-in-out infinite",
              }}
            />
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 24,
          fontSize: 10,
          color: "rgba(255,255,255,0.18)",
          fontFamily: "'DM Sans', sans-serif",
          letterSpacing: "0.08em",
          opacity: phase === "enter" ? 0 : 1,
          transition: "opacity 0.5s ease 0.8s",
        }}
      >
        POPIA Compliant · South Africa · © 2026 Codevault
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500&display=swap');

        @keyframes orbit0 {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes orbit1 {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        @keyframes orbit2 {
          from { transform: rotate(45deg); }
          to { transform: rotate(405deg); }
        }
        @keyframes glowPulse {
          0%,100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @keyframes goldPulse {
          0%,100% { opacity: 0.5; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes hexFloat {
          0%,100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes particlePulse {
          0%,100% { opacity: 0.3; transform: translate(-50%,-50%) scale(0.8); }
          50% { opacity: 1; transform: translate(-50%,-50%) scale(1.2); }
        }
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
      `}</style>
    </div>
  );
}
