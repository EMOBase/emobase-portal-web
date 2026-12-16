import { useEffect, useState } from "react";

const isChristmasHoliday = (date: Date) => {
  const month = date.getMonth();
  const day = date.getDate();

  return month === 11 || (month === 0 && day <= 6);
};

const ChristmasHat: React.FC<{ className?: string }> = ({ className }) => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(isChristmasHoliday(new Date()));
  }, []);

  if (!show) return null;

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <linearGradient
          id="christmas-hat-red"
          x1="30"
          y1="20"
          x2="85.576729"
          y2="88.463959"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(0 0.46395596)"
        >
          <stop stopColor="#f06152" />
          <stop offset=".55" stopColor="#d63836" />
          <stop offset="1" stopColor="#b91f24" />
        </linearGradient>
        <linearGradient
          id="christmas-hat-brim"
          x1="20"
          y1="64"
          x2="70"
          y2="104"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#fffdf6" />
          <stop offset="1" stopColor="#e7dfcf" />
        </linearGradient>
      </defs>

      <g id="hat-body" transform="matrix(1.1 0 0 0.84 -5.8 8.8)">
        <path
          id="body"
          d="M 20,78.46 C 19.79,72.53 36.202179,29.439421 41.937099,26.204166 62.681231,14.501725 66.141665,19.403058 69.158024,20.711842 73.03511,22.394091 82.52277,30.772088 85.63277,34.652088 c 3.11,3.88 11.341033,24.382242 13.162825,30.437472 3.366795,11.190476 -0.0094,11.921285 1.334405,13.41044 4.33988,4.809209 -9.059964,-17.35949 -16.446776,-25.919297 -1.296137,-1.501959 2.631997,1.841602 -5.009006,-4.86686 -3.610404,-3.169775 -1.544652,2.240528 -0.982435,7.025267 C 78.119844,58.382088 80.549027,72.024179 79.14,73.013956 75.88,75.303956 54.95,81.08 49.53,81.62 44.11,82.16 20.21,84.39 20,78.46 Z"
          fill="url(#christmas-hat-red)"
          stroke="#211b18"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          id="body-highlight"
          d="M 27,72 C 30,55 39.356743,36.142237 45.821629,28.91379"
          fill="none"
          stroke="#ff9a8e"
          strokeWidth="5"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path
          id="path5"
          d="M 79.1,78.3 C 79.798058,64.00159 77.62482,47.078296 70.94465,30.576994"
          fill="none"
          stroke="#211b18"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
      </g>

      <g id="hat-brim" transform="matrix(1.1 0 0 0.84 -5.8 8.8)">
        <path
          id="brim"
          d="M8 84c0-12 10-20 24-20l34 4c12 1 18 8 16 17-2 9-10 13-20 11L32 96C18 94 8 92 8 84Z"
          fill="url(#christmas-hat-brim)"
          stroke="#211b18"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          id="brim-highlight"
          d="M18 82c4-8 14-12 24-12l28 3"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".7"
        />
      </g>

      <g id="hat-pompom" transform="translate(2 -1)">
        <circle
          id="pompom"
          cx="104.77945"
          cy="80.513847"
          r="10"
          fill="#fffdf6"
          stroke="#211b18"
          strokeWidth="4.5"
        />
        <path
          id="pompom-shadow"
          d="M99.78 84.51a8 8 0 0 0 10 0"
          fill="none"
          stroke="#d8d0c0"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>
    </svg>
  );
};

export default ChristmasHat;
